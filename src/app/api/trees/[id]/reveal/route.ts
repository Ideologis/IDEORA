import { requireUser } from "@/lib/giftree/access";
import { canReadGifts } from "@/lib/giftree/eligibility";
import { isUuid } from "@/lib/giftree/parse";
import { rpcErrorStatus, toOwnerTree } from "@/lib/giftree/rows";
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
    const loaded = await auth.supabase.rpc("owner_tree", { p_id: id });
    if (loaded.error) {
      return jsonError(400, "The tree could not be loaded.");
    }
    const now = new Date();
    const tree = toOwnerTree(
      Array.isArray(loaded.data) ? loaded.data[0] : null,
      now,
    );
    if (!tree) {
      return jsonError(404, "Tree not found.");
    }

    const open = canReadGifts(
      {
        paymentStatus: tree.paymentStatus,
        revealStatus: tree.revealStatus,
        revealMode: tree.revealMode,
        revealAt: tree.revealAt ? new Date(tree.revealAt) : null,
        isBlocked: tree.isBlocked,
        isOwner: true,
      },
      now,
    );
    if (!open) {
      return jsonError(403, "Gifts are still locked.", {
        screenStatus: tree.screenStatus,
      });
    }

    const revealed = await auth.supabase.rpc("reveal_tree_gifts", {
      p_gift_space_id: id,
    });
    if (revealed.error) {
      const status = rpcErrorStatus(revealed.error);
      if (status === 403) {
        return jsonError(403, "Gifts are still locked.", {
          screenStatus: tree.screenStatus,
        });
      }
      return jsonError(status === 404 ? 404 : 400, "Gifts could not be opened.");
    }

    const gifts = (Array.isArray(revealed.data) ? revealed.data : []).map(
      (row) => ({
        giftId: row.gift_id,
        senderName: row.sender_name,
        isAnonymous: row.is_anonymous,
        catalogueName: row.catalogue_name,
        body: row.body,
        createdAt: row.created_at,
      }),
    );
    return Response.json({
      title: tree.title,
      giftCount: tree.giftCount,
      screenStatus: "revealed",
      gifts,
    });
  });
}
