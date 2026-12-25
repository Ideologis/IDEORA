import assert from "node:assert/strict";
import test from "node:test";
import {
  PRIVATE_COLUMNS,
  UNLOCK_AMOUNT_KOBO,
  canReadGifts,
  decidePayment,
  revealStatusAfterSuccessfulPayment,
  screenStatus,
  type TreeGate,
} from "./eligibility.ts";

const now = new Date("2026-12-25T12:00:00.000Z");
const future = new Date("2027-02-14T08:00:00.000Z");
const past = new Date("2026-12-12T08:00:00.000Z");

function tree(overrides: Partial<TreeGate> = {}): TreeGate {
  return {
    paymentStatus: "unpaid",
    revealStatus: "locked",
    revealMode: "immediate",
    revealAt: null,
    isBlocked: false,
    isOwner: true,
    ...overrides,
  };
}

test("private columns are the message body and the sender name", () => {
  assert.deepEqual(PRIVATE_COLUMNS, [
    "gifts.sender_display_name",
    "gift_messages.body",
  ]);
});

test("a failed or pending payment never opens gifts", () => {
  for (const paymentStatus of ["failed", "pending", "unpaid", "refunded"] as const) {
    const gate = tree({ paymentStatus, revealMode: "immediate" });
    assert.equal(canReadGifts(gate, now), false);
  }
});

test("immediate payment opens gifts for the owner only", () => {
  const paid = tree({
    paymentStatus: "successful",
    revealStatus: "ready_to_reveal",
  });
  assert.equal(canReadGifts(paid, now), true);
  assert.equal(canReadGifts({ ...paid, isOwner: false }, now), false);
  assert.equal(screenStatus(paid, now), "revealable");
});

test("a scheduled tree stays closed until both payment and time are true", () => {
  const paidEarly = tree({
    paymentStatus: "successful",
    revealStatus: "awaiting_schedule",
    revealMode: "scheduled",
    revealAt: future,
  });
  assert.equal(canReadGifts(paidEarly, now), false);
  assert.equal(screenStatus(paidEarly, now), "paid_awaiting_schedule");

  const unpaidLate = tree({
    paymentStatus: "unpaid",
    revealMode: "scheduled",
    revealAt: past,
  });
  assert.equal(canReadGifts(unpaidLate, now), false);
  assert.equal(screenStatus(unpaidLate, now), "ready_to_unlock");

  const paidLate = tree({
    paymentStatus: "successful",
    revealStatus: "ready_to_reveal",
    revealMode: "scheduled",
    revealAt: past,
  });
  assert.equal(canReadGifts(paidLate, now), true);
  assert.equal(screenStatus(paidLate, now), "revealable");
});

test("an already revealed tree stays open for the owner", () => {
  const revealed = tree({
    paymentStatus: "successful",
    revealStatus: "revealed",
    revealMode: "scheduled",
    revealAt: past,
  });
  assert.equal(canReadGifts(revealed, now), true);
  assert.equal(screenStatus(revealed, now), "revealed");
});

test("a blocked tree stays closed", () => {
  const blocked = tree({
    paymentStatus: "successful",
    revealStatus: "revealed",
    isBlocked: true,
  });
  assert.equal(canReadGifts(blocked, now), false);
  assert.equal(screenStatus(blocked, now), "locked_unpaid");
});

test("payment decision unlocks once and only for the server amount", () => {
  assert.deepEqual(
    decidePayment({
      event: "success",
      amountKobo: UNLOCK_AMOUNT_KOBO,
      signatureValid: true,
      alreadySuccessful: false,
    }),
    { nextAttemptStatus: "successful", grantUnlock: true },
  );
  assert.equal(
    decidePayment({
      event: "success",
      amountKobo: 100,
      signatureValid: true,
      alreadySuccessful: false,
    }).grantUnlock,
    false,
  );
  assert.equal(
    decidePayment({
      event: "success",
      amountKobo: UNLOCK_AMOUNT_KOBO,
      signatureValid: false,
      alreadySuccessful: false,
    }).grantUnlock,
    false,
  );
  assert.equal(
    decidePayment({
      event: "failed",
      amountKobo: UNLOCK_AMOUNT_KOBO,
      signatureValid: true,
      alreadySuccessful: false,
    }).grantUnlock,
    false,
  );
  assert.deepEqual(
    decidePayment({
      event: "success",
      amountKobo: UNLOCK_AMOUNT_KOBO,
      signatureValid: true,
      alreadySuccessful: true,
    }),
    { nextAttemptStatus: "successful", grantUnlock: false },
  );
});

test("successful payment sets reveal status from the schedule", () => {
  assert.equal(
    revealStatusAfterSuccessfulPayment("immediate", null, "locked", now),
    "ready_to_reveal",
  );
  assert.equal(
    revealStatusAfterSuccessfulPayment("scheduled", future, "locked", now),
    "awaiting_schedule",
  );
  assert.equal(
    revealStatusAfterSuccessfulPayment("scheduled", past, "locked", now),
    "ready_to_reveal",
  );
  assert.equal(
    revealStatusAfterSuccessfulPayment("immediate", null, "revealed", now),
    "revealed",
  );
});
