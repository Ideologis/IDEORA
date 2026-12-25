import { requireUser } from "@/lib/giftree/access";
import { isUuid } from "@/lib/giftree/parse";
import { toOwnerTree } from "@/lib/giftree/rows";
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
    const { data, error } = await auth.supabase.rpc("owner_tree", {
      p_id: id,
    });
    if (error) {
      return jsonError(400, "The tree could not be loaded.");
    }
    const row = Array.isArray(data) ? data[0] : null;
    const tree = row ? toOwnerTree(row, new Date()) : null;
    if (!tree) {
      return jsonError(404, "Tree not found.");
    }
    return Response.json({ tree });
  });
}
