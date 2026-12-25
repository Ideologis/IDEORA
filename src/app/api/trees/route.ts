import { requireUser } from "@/lib/giftree/access";
import { parseCreateTree, readJson } from "@/lib/giftree/parse";
import { toOwnerTree } from "@/lib/giftree/rows";
import { slugCandidate } from "@/lib/giftree/slug";
import { guard, jsonError } from "@/lib/http";

function isUniqueSlug(error: { code?: string; message?: string }) {
  return (
    error.code === "23505" ||
    error.message?.includes("gift_spaces_slug") === true
  );
}

export async function GET() {
  return guard(async () => {
    const auth = await requireUser();
    if (auth.response) {
      return auth.response;
    }
    const { data, error } = await auth.supabase.rpc("owner_trees");
    if (error) {
      return jsonError(400, "Your trees could not be loaded.");
    }
    const now = new Date();
    const trees = (Array.isArray(data) ? data : [])
      .map((row) => toOwnerTree(row, now))
      .filter((row) => row !== null);
    return Response.json({ trees });
  });
}

export async function POST(request: Request) {
  return guard(async () => {
    const auth = await requireUser();
    if (auth.response) {
      return auth.response;
    }
    const parsed = parseCreateTree(await readJson(request));
    if (!parsed.ok) {
      return jsonError(400, parsed.error);
    }

    for (let attempt = 0; attempt < 8; attempt += 1) {
      const slug = slugCandidate(parsed.title, attempt);
      const { data, error } = await auth.supabase
        .from("gift_spaces")
        .insert({
          owner_id: auth.user.id,
          title: parsed.title,
          recipient_name: parsed.recipientName,
          occasion: parsed.occasion,
          theme: parsed.theme,
          reveal_mode: parsed.revealMode,
          reveal_at: parsed.revealAt,
          slug,
          fee_acknowledged_at: new Date().toISOString(),
        })
        .select("id, slug")
        .single();
      if (!error && data) {
        return Response.json(
          { id: data.id, slug: data.slug, sharePath: `/t/${data.slug}` },
          { status: 201 },
        );
      }
      if (!error || !isUniqueSlug(error)) {
        return jsonError(400, "The tree could not be created.");
      }
    }
    return jsonError(409, "That link is already in use. Try a different title.");
  });
}
