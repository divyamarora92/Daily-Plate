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
import { history } from "./tracking.ts";
test("weight trends use recorded dates only and exclude future readings", () => {
  const { points, delta, average } = history(
    { "2026-01-01": 91, "2026-01-02": 80, "2026-01-08": 78, "2026-01-09": 77 },
    "2026-01-08",
    7,
  );
  assert.deepEqual(
    points.map((p) => p.x),
    [0, 6],
  );
  assert.equal(average, 79);
  assert.equal(delta, -2);
  assert.equal(history({}, "2026-01-09").average, null);
});
