import { paystackSignatureValid } from "@/lib/giftree/paystack";
import { isRecord } from "@/lib/giftree/parse";
import { guard, jsonError } from "@/lib/http";
import { createAdminClient } from "@/lib/supabase/admin";
import { requirePaystack } from "@/lib/supabase/env";

export async function POST(request: Request) {
  return guard(async () => {
    const { paystackSecretKey } = requirePaystack();
    const rawBody = await request.text();
    const signature = request.headers.get("x-paystack-signature");
    if (!paystackSignatureValid(rawBody, signature, paystackSecretKey)) {
      return jsonError(401, "Invalid payment signature.");
    }

    let payload: unknown;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return jsonError(400, "Payment event could not be read.");
    }
    if (!isRecord(payload) || !isRecord(payload.data)) {
      return jsonError(400, "Payment event could not be read.");
    }
    const reference = payload.data.reference;
    const amount = payload.data.amount;
    if (typeof reference !== "string" || typeof amount !== "number") {
      return jsonError(400, "Payment event could not be read.");
    }

    const event =
      payload.event === "charge.success"
        ? "success"
        : payload.event === "charge.failed"
          ? "failed"
          : "other";
    if (event === "other") {
      return Response.json({ applied: false });
    }

    const admin = createAdminClient();
    const { data, error } = await admin.rpc("apply_verified_payment", {
      p_reference: reference,
      p_event: event,
      p_amount_kobo: amount,
    });
    if (error) {
      return jsonError(
        error.code === "P0002" ? 500 : 400,
        "Payment could not be recorded.",
      );
    }
    const row = Array.isArray(data) ? data[0] : null;
    return Response.json({
      applied: row?.applied === true,
      paymentStatus: row?.payment_status ?? null,
      revealStatus: row?.reveal_status ?? null,
    });
  });
}
