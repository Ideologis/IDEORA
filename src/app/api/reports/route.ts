import { parseReport, readJson } from "@/lib/giftree/parse";
import { rpcErrorStatus } from "@/lib/giftree/rows";
import { guard, jsonError } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  return guard(async () => {
    const parsed = parseReport(await readJson(request));
    if (!parsed.ok) {
      return jsonError(400, parsed.error);
    }
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("submit_report", {
      p_gift_space_id: parsed.giftSpaceId,
      p_gift_id: parsed.giftId,
      p_reason: parsed.reason,
      p_details: parsed.details,
    });
    if (error) {
      const status = rpcErrorStatus(error);
      return jsonError(
        status === 404 ? 404 : 400,
        status === 404 ? "Tree not found." : "The report could not be sent.",
      );
    }
    if (typeof data !== "string") {
      return jsonError(400, "The report could not be sent.");
    }
    return Response.json({ reportId: data }, { status: 201 });
  });
}
