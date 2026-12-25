import { isUuid, parseGift, readJson } from "@/lib/giftree/parse";
import { rpcErrorStatus } from "@/lib/giftree/rows";
import { guard, jsonError } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ id: string }> };

export async function POST(request: Request, context: Context) {
  return guard(async () => {
    const { id } = await context.params;
    if (!isUuid(id)) {
      return jsonError(404, "Tree not found.");
    }
    const parsed = parseGift(await readJson(request));
    if (!parsed.ok) {
      return jsonError(400, parsed.error);
    }

    const supabase = await createClient();
    const { data, error } = await supabase.rpc("submit_gift", {
      p_gift_space_id: id,
      p_catalogue_id: parsed.catalogueId,
      p_sender_display_name: parsed.senderDisplayName,
      p_is_anonymous: parsed.isAnonymous,
      p_body: parsed.body,
      p_client_request_id: parsed.clientRequestId,
    });
    if (error) {
      const status = rpcErrorStatus(error);
      const message =
        status === 404
          ? "This tree is not accepting gifts."
          : "The gift could not be sent.";
      return jsonError(status, message);
    }
    const row = Array.isArray(data) ? data[0] : null;
    if (!row || typeof row.gift_id !== "string") {
      return jsonError(400, "The gift could not be sent.");
    }
    return Response.json(
      { giftId: row.gift_id, created: row.created === true },
      { status: row.created === true ? 201 : 200 },
    );
  });
}
