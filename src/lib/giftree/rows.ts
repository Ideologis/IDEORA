import {
  screenStatus,
  type PaymentStatus,
  type RevealMode,
  type RevealStatus,
  type ScreenStatus,
} from "@/lib/giftree/eligibility";

const PAYMENTS = new Set<PaymentStatus>([
  "unpaid",
  "pending",
  "successful",
  "failed",
  "refunded",
]);
const REVEALS = new Set<RevealStatus>([
  "locked",
  "awaiting_schedule",
  "ready_to_reveal",
  "revealed",
]);
const MODES = new Set<RevealMode>(["immediate", "scheduled"]);

export type OwnerTree = {
  id: string;
  title: string;
  recipientName: string;
  occasion: string;
  theme: string;
  slug: string;
  sharePath: string;
  revealMode: RevealMode;
  revealAt: string | null;
  paymentStatus: PaymentStatus;
  revealStatus: RevealStatus;
  screenStatus: ScreenStatus;
  giftCount: number;
  acceptingGifts: boolean;
  isBlocked: boolean;
};

export type PublicTree = {
  id: string;
  title: string;
  recipientName: string;
  occasion: string;
  theme: string;
  slug: string;
  giftCount: number;
  acceptingGifts: boolean;
  messagesLocked: true;
};

function record(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

export function toOwnerTree(value: unknown, now: Date): OwnerTree | null {
  const row = record(value);
  if (!row) {
    return null;
  }
  if (
    typeof row.id !== "string" ||
    typeof row.title !== "string" ||
    typeof row.recipient_name !== "string" ||
    typeof row.occasion !== "string" ||
    typeof row.theme !== "string" ||
    typeof row.slug !== "string" ||
    typeof row.gift_count !== "number" ||
    typeof row.accepting_gifts !== "boolean" ||
    typeof row.is_blocked !== "boolean" ||
    !PAYMENTS.has(row.payment_status as PaymentStatus) ||
    !REVEALS.has(row.reveal_status as RevealStatus) ||
    !MODES.has(row.reveal_mode as RevealMode)
  ) {
    return null;
  }
  const revealMode = row.reveal_mode as RevealMode;
  const revealAt = typeof row.reveal_at === "string" ? row.reveal_at : null;
  const paymentStatus = row.payment_status as PaymentStatus;
  const revealStatus = row.reveal_status as RevealStatus;
  const isBlocked = row.is_blocked;
  return {
    id: row.id,
    title: row.title,
    recipientName: row.recipient_name,
    occasion: row.occasion,
    theme: row.theme,
    slug: row.slug,
    sharePath: `/t/${row.slug}`,
    revealMode,
    revealAt,
    paymentStatus,
    revealStatus,
    screenStatus: screenStatus(
      {
        paymentStatus,
        revealStatus,
        revealMode,
        revealAt: revealAt ? new Date(revealAt) : null,
        isBlocked,
        isOwner: true,
      },
      now,
    ),
    giftCount: row.gift_count,
    acceptingGifts: row.accepting_gifts,
    isBlocked,
  };
}

export function toPublicTree(value: unknown): PublicTree | null {
  const row = record(value);
  if (!row) {
    return null;
  }
  if (
    typeof row.id !== "string" ||
    typeof row.title !== "string" ||
    typeof row.recipient_name !== "string" ||
    typeof row.occasion !== "string" ||
    typeof row.theme !== "string" ||
    typeof row.slug !== "string" ||
    typeof row.gift_count !== "number" ||
    typeof row.accepting_gifts !== "boolean"
  ) {
    return null;
  }
  return {
    id: row.id,
    title: row.title,
    recipientName: row.recipient_name,
    occasion: row.occasion,
    theme: row.theme,
    slug: row.slug,
    giftCount: row.gift_count,
    acceptingGifts: row.accepting_gifts,
    messagesLocked: true,
  };
}

export function rpcErrorStatus(error: {
  code?: string;
  message?: string;
}): number {
  if (error.code === "P0002" || error.message?.includes("not found")) {
    return 404;
  }
  if (error.code === "42501" || error.message?.includes("not eligible")) {
    return 403;
  }
  return 400;
}
