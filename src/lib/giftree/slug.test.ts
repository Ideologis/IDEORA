import assert from "node:assert/strict";
import test from "node:test";
import { slugCandidate, slugifyTitle } from "./slug.ts";

test("a tree title becomes a readable slug", () => {
  assert.equal(slugifyTitle("Amaka's 21st"), "amakas-21st");
  assert.equal(slugCandidate("Amaka's 21st", 0), "amakas-21st");
  assert.equal(slugCandidate("Amaka's 21st", 1), "amakas-21st-2");
});

test("an empty title still gets a slug", () => {
  assert.equal(slugifyTitle("   "), "tree");
});
