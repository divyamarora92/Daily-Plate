import test from "node:test";
import assert from "node:assert/strict";
import { effective, readTracking } from "./tracking.ts";
test("targets start on their date and can be switched off", () => {
  const targets = {
    "2026-12-01": [1900, null, null, null, null],
    "2026-12-04": [null, null, null, null, null],
  };
  assert.equal(effective(targets, "2026-11-30").since, undefined);
  assert.equal(effective(targets, "2026-12-03").goals[0], 1900);
  assert.equal(effective(targets, "2026-12-04").goals[0], null);
});
test("invalid tracking data is rejected", () => {
  for (const weights of [{ "2026-02-29": 62 }, { "2026-12-01": 0 }])
    assert.throws(() => readTracking(JSON.stringify({ weights, targets: {} })));
});
