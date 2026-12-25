import type { RevealMode } from "@/lib/giftree/eligibility";

export const OCCASIONS = [
  "birthday",
  "graduation",
  "matriculation",
  "friendship",
  "christmas",
  "valentines",
  "farewell",
  "end_of_semester",
  "congratulations",
  "custom",
] as const;

export const THEMES = ["evergreen", "sunrise", "midnight"] as const;

export type Occasion = (typeof OCCASIONS)[number];
export type Theme = (typeof THEMES)[number];

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed.length < 1 || trimmed.length > max) {
    return null;
  }
  return trimmed;
}

export function parseEmail(value: unknown): string | null {
  const email = text(value, 320)?.toLowerCase() ?? null;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return null;
  }
  return email;
}

export function parseCreateTree(value: unknown):
  | {
      ok: true;
      title: string;
      recipientName: string;
      occasion: Occasion;
      theme: Theme;
      revealMode: RevealMode;
      revealAt: string | null;
    }
  | { ok: false; error: string } {
  if (!isRecord(value) || value.feeAcknowledged !== true) {
    return { ok: false, error: "Acknowledge the N500 unlock fee to continue." };
  }
  const title = text(value.title, 120);
  const recipientName = text(value.recipientName, 80);
  if (!title || !recipientName) {
    return { ok: false, error: "Add a tree title and who it is for." };
  }
  if (
    typeof value.occasion !== "string" ||
    !OCCASIONS.includes(value.occasion as Occasion)
  ) {
    return { ok: false, error: "Choose an occasion." };
  }
  if (
    typeof value.theme !== "string" ||
    !THEMES.includes(value.theme as Theme)
  ) {
    return { ok: false, error: "Choose a theme." };
  }
  if (value.revealMode !== "immediate" && value.revealMode !== "scheduled") {
    return { ok: false, error: "Choose when gifts should be revealed." };
  }
  if (value.revealMode === "immediate") {
    return {
      ok: true,
      title,
      recipientName,
      occasion: value.occasion as Occasion,
      theme: value.theme as Theme,
      revealMode: "immediate",
      revealAt: null,
    };
  }
  if (typeof value.revealAt !== "string") {
    return { ok: false, error: "Choose a reveal date." };
  }
  const revealAt = new Date(value.revealAt);
  if (Number.isNaN(revealAt.getTime()) || revealAt.getTime() <= Date.now()) {
    return { ok: false, error: "Choose a reveal date in the future." };
  }
  return {
    ok: true,
    title,
    recipientName,
    occasion: value.occasion as Occasion,
    theme: value.theme as Theme,
    revealMode: "scheduled",
    revealAt: revealAt.toISOString(),
  };
}

export function parseRevealSettings(value: unknown):
  | { ok: true; revealMode: RevealMode; revealAt: string | null }
  | { ok: false; error: string } {
  if (!isRecord(value)) {
    return { ok: false, error: "Choose when gifts should be revealed." };
  }
  if (value.revealMode === "immediate") {
    return { ok: true, revealMode: "immediate", revealAt: null };
  }
  if (value.revealMode !== "scheduled") {
    return { ok: false, error: "Choose when gifts should be revealed." };
  }
  if (typeof value.revealAt !== "string") {
    return { ok: false, error: "Choose a reveal date." };
  }
  const revealAt = new Date(value.revealAt);
  if (Number.isNaN(revealAt.getTime()) || revealAt.getTime() <= Date.now()) {
    return { ok: false, error: "Choose a reveal date in the future." };
  }
  return {
    ok: true,
    revealMode: "scheduled",
    revealAt: revealAt.toISOString(),
  };
}

export function parseGift(value: unknown):
  | {
      ok: true;
      catalogueId: string;
      senderDisplayName: string | null;
      isAnonymous: boolean;
      body: string;
      clientRequestId: string;
    }
  | { ok: false; error: string } {
  if (!isRecord(value)) {
    return { ok: false, error: "The gift could not be read." };
  }
  if (typeof value.catalogueId !== "string" || !isUuid(value.catalogueId)) {
    return { ok: false, error: "Choose a gift." };
  }
  if (typeof value.clientRequestId !== "string" || !isUuid(value.clientRequestId)) {
    return { ok: false, error: "The gift could not be read." };
  }
  const body = text(value.body, 1000);
  if (!body) {
    return { ok: false, error: "Write a message." };
  }
  const isAnonymous = value.isAnonymous === true;
  if (isAnonymous) {
    return {
      ok: true,
      catalogueId: value.catalogueId,
      senderDisplayName: null,
      isAnonymous,
      body,
      clientRequestId: value.clientRequestId,
    };
  }
  const senderDisplayName = text(value.senderDisplayName, 80);
  if (!senderDisplayName) {
    return { ok: false, error: "Add your name, or send the gift anonymously." };
  }
  return {
    ok: true,
    catalogueId: value.catalogueId,
    senderDisplayName,
    isAnonymous,
    body,
    clientRequestId: value.clientRequestId,
  };
}

export function parseReport(value: unknown):
  | {
      ok: true;
      giftSpaceId: string;
      giftId: string | null;
      reason: string;
      details: string | null;
    }
  | { ok: false; error: string } {
  if (!isRecord(value)) {
    return { ok: false, error: "The report could not be read." };
  }
  if (typeof value.giftSpaceId !== "string" || !isUuid(value.giftSpaceId)) {
    return { ok: false, error: "Choose a tree to report." };
  }
  const reason = text(value.reason, 80);
  if (!reason) {
    return { ok: false, error: "Choose a reason." };
  }
  let giftId: string | null = null;
  if (value.giftId !== undefined && value.giftId !== null) {
    if (typeof value.giftId !== "string" || !isUuid(value.giftId)) {
      return { ok: false, error: "The report could not be read." };
    }
    giftId = value.giftId;
  }
  const details =
    value.details === undefined || value.details === null
      ? null
      : text(value.details, 1000);
  if (value.details !== undefined && value.details !== null && !details) {
    return { ok: false, error: "Report details are too long." };
  }
  return { ok: true, giftSpaceId: value.giftSpaceId, giftId, reason, details };
}
