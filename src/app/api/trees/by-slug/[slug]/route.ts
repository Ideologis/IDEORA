import { toPublicTree } from "@/lib/giftree/rows";
import { guard, jsonError } from "@/lib/http";
import { createClient } from "@/lib/supabase/server";

type Context = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, context: Context) {
  return guard(async () => {
    const { slug } = await context.params;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
      return jsonError(404, "Tree not found.");
    }
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("public_tree", { p_slug: slug });
    if (error) {
      return jsonError(400, "The tree could not be loaded.");
    }
    const row = Array.isArray(data) ? data[0] : null;
    const tree = row ? toPublicTree(row) : null;
    if (!tree) {
      return jsonError(404, "Tree not found.");
    }
    return Response.json({ tree });
  });
}
