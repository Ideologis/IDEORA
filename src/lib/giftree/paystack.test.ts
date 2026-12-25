import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { paystackSignatureValid } from "./paystack.ts";

test("a webhook is accepted only when the signature matches", () => {
  const body = '{"event":"charge.success"}';
  const secret = "test-secret";
  const signature = createHmac("sha512", secret).update(body).digest("hex");
  assert.equal(paystackSignatureValid(body, signature, secret), true);
  assert.equal(paystackSignatureValid(body, `${signature}x`, secret), false);
  assert.equal(paystackSignatureValid(body, null, secret), false);
});
