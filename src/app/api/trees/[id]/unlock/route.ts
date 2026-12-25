import { requireUser } from "@/lib/giftree/access";
import { isUuid } from "@/lib/giftree/parse";
import { initializePaystack } from "@/lib/giftree/paystack-checkout";
import { guard, jsonError } from "@/lib/http";
import { appOrigin, requirePaystack } from "@/lib/supabase/env";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  return guard(async () => {
    const { id } = await context.params;
    if (!isUuid(id)) {
      return jsonError(404, "Tree not found.");
    }
    const auth = await requireUser();
    if (auth.response) {
      return auth.response;
    }
    if (!auth.user.email) {
      return jsonError(400, "Add an email to this account before paying.");
    }
    const { paystackSecretKey } = requirePaystack();

    const created = await auth.supabase.rpc("create_unlock_attempt", {
      p_gift_space_id: id,
    });
    if (created.error) {
      return jsonError(404, "Tree not found.");
    }
    const attempt = Array.isArray(created.data) ? created.data[0] : null;
    if (!attempt || typeof attempt.reference !== "string") {
      return jsonError(400, "Payment could not be started.");
    }
    if (attempt.already_unlocked === true) {
      return Response.json({
        status: "successful",
        reference: attempt.reference,
        authorizationUrl: null,
        alreadyUnlocked: true,
      });
    }

    const authorizationUrl = await initializePaystack({
      secret: paystackSecretKey,
      email: auth.user.email,
      reference: attempt.reference,
      callbackUrl: `${appOrigin(request)}/dashboard/${id}/payment`,
      giftSpaceId: id,
    });
    if (!authorizationUrl) {
      await auth.supabase.rpc("mark_payment_failed", {
        p_reference: attempt.reference,
      });
      return jsonError(502, "Payment could not be started. You have not been charged.");
    }

    return Response.json({
      status: "pending",
      reference: attempt.reference,
      authorizationUrl,
      alreadyUnlocked: false,
    });
  });
}
