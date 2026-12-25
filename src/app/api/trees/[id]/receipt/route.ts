import { requireUser } from "@/lib/giftree/access";
import { isUuid } from "@/lib/giftree/parse";
import { guard, jsonError } from "@/lib/http";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  return guard(async () => {
    const { id } = await context.params;
    if (!isUuid(id)) {
      return jsonError(404, "Tree not found.");
    }
    const auth = await requireUser();
    if (auth.response) {
      return auth.response;
    }
    const owned = await auth.supabase.rpc("owner_tree", { p_id: id });
    const owns = Array.isArray(owned.data) && owned.data.length > 0;
    if (owned.error || !owns) {
      return jsonError(404, "Tree not found.");
    }

    const { data, error } = await auth.supabase
      .from("payments")
      .select("provider_reference, amount_kobo, currency, verified_at, created_at")
      .eq("gift_space_id", id)
      .eq("status", "successful")
      .order("created_at", { ascending: false })
      .limit(1);
    if (error) {
      return jsonError(400, "The receipt could not be loaded.");
    }
    const payment = data?.[0];
    if (!payment) {
      return Response.json({ status: "unpaid" });
    }
    return Response.json({
      status: "successful",
      reference: payment.provider_reference,
      amountKobo: payment.amount_kobo,
      currency: payment.currency,
      verifiedAt: payment.verified_at,
    });
  });
}
