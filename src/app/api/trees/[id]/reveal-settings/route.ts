import { requireUser } from "@/lib/giftree/access";
import { isUuid, parseRevealSettings, readJson } from "@/lib/giftree/parse";
import { toOwnerTree } from "@/lib/giftree/rows";
import { guard, jsonError } from "@/lib/http";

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
    const parsed = parseRevealSettings(await readJson(request));
    if (!parsed.ok) {
      return jsonError(400, parsed.error);
    }

    const existing = await auth.supabase.rpc("owner_tree", { p_id: id });
    if (existing.error) {
      return jsonError(400, "The tree could not be loaded.");
    }
    const current = toOwnerTree(
      Array.isArray(existing.data) ? existing.data[0] : null,
      new Date(),
    );
    if (!current) {
      return jsonError(404, "Tree not found.");
    }
    if (current.revealStatus === "revealed") {
      return jsonError(409, "Reveal settings are fixed once gifts are open.");
    }

    const { error } = await auth.supabase
      .from("gift_spaces")
      .update({
        reveal_mode: parsed.revealMode,
        reveal_at: parsed.revealAt,
      })
      .eq("id", id);
    if (error) {
      return jsonError(400, "Reveal settings could not be saved.");
    }
    return Response.json({ ok: true });
  });
}
