export const UNLOCK_AMOUNT_KOBO = 50_000;

export const PRIVATE_COLUMNS = [
  "gifts.sender_display_name",
  "gift_messages.body",
] as const;

export type PaymentStatus =
  | "unpaid"
  | "pending"
  | "successful"
  | "failed"
  | "refunded";

export type RevealStatus =
  | "locked"
  | "awaiting_schedule"
  | "ready_to_reveal"
  | "revealed";

export type RevealMode = "immediate" | "scheduled";

export type ScreenStatus =
  | "locked_unpaid"
  | "paid_awaiting_schedule"
  | "ready_to_unlock"
  | "revealable"
  | "revealed";

export type TreeGate = {
  paymentStatus: PaymentStatus;
  revealStatus: RevealStatus;
  revealMode: RevealMode;
  revealAt: Date | null;
  isBlocked: boolean;
  isOwner: boolean;
};

export function isRevealTimeOpen(
  tree: Pick<TreeGate, "revealMode" | "revealAt">,
  now: Date,
): boolean {
  if (tree.revealMode === "immediate") {
    return true;
  }
  return tree.revealAt !== null && now >= tree.revealAt;
}

export function screenStatus(tree: TreeGate, now: Date): ScreenStatus {
  if (tree.isBlocked) {
    return "locked_unpaid";
  }
  if (
    tree.revealStatus === "revealed" &&
    tree.paymentStatus === "successful"
  ) {
    return "revealed";
  }
  const paid = tree.paymentStatus === "successful";
  const opened = isRevealTimeOpen(tree, now);
  if (paid && !opened) {
    return "paid_awaiting_schedule";
  }
  if (
    !paid &&
    tree.revealMode === "scheduled" &&
    tree.revealAt !== null &&
    now >= tree.revealAt
  ) {
    return "ready_to_unlock";
  }
  if (paid && opened) {
    return "revealable";
  }
  return "locked_unpaid";
}

export function canReadGifts(tree: TreeGate, now: Date): boolean {
  if (!tree.isOwner || tree.isBlocked) {
    return false;
  }
  if (tree.paymentStatus !== "successful") {
    return false;
  }
  return isRevealTimeOpen(tree, now);
}

export function revealStatusAfterSuccessfulPayment(
  mode: RevealMode,
  revealAt: Date | null,
  current: RevealStatus,
  now: Date,
): RevealStatus {
  if (current === "revealed") {
    return "revealed";
  }
  if (mode === "immediate" || (revealAt !== null && now >= revealAt)) {
    return "ready_to_reveal";
  }
  return "awaiting_schedule";
}

export function decidePayment(input: {
  event: "success" | "failed" | "other";
  amountKobo: number;
  signatureValid: boolean;
  alreadySuccessful: boolean;
}): { nextAttemptStatus: PaymentStatus; grantUnlock: boolean } {
  if (!input.signatureValid) {
    return { nextAttemptStatus: "pending", grantUnlock: false };
  }
  if (input.alreadySuccessful) {
    return { nextAttemptStatus: "successful", grantUnlock: false };
  }
  if (
    input.event === "success" &&
    input.amountKobo === UNLOCK_AMOUNT_KOBO
  ) {
    return { nextAttemptStatus: "successful", grantUnlock: true };
  }
  if (input.event === "failed" || input.event === "success") {
    return { nextAttemptStatus: "failed", grantUnlock: false };
  }
  return { nextAttemptStatus: "pending", grantUnlock: false };
}
