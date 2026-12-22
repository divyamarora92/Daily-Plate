import test from "node:test";
import assert from "node:assert/strict";
import { foods, change, empty, week, read, total, shift } from "./journal.ts";
const e = { id: "1", slot: "Lunch", food: foods[0], amount: 1.5 };
const day = { entries: [e], complete: true };
test("round only the final total", () =>
  assert.equal(
    Math.round(total(Array(4).fill({ ...e, amount: 1 })).value),
    654,
  ));
test("partial macros preserve known amounts", () =>
  assert.deepEqual(
    total(
      [e, { ...e, food: { ...e.food, values: [100, null, null, null, null] } }],
      1,
    ),
    { value: 15.75, missing: 1 },
  ));
test("replace without duplication and reopen", () =>
  assert.deepEqual(change(day, e.id, { ...e, amount: 2 }), {
    entries: [{ ...e, amount: 2 }],
    complete: false,
  }));
test("delete last entry", () => assert.deepEqual(change(day, e.id), empty));
test("reject invalid portions", () => {
  for (const amount of [NaN, 0, -1, Infinity])
    assert.throws(() => change(empty, "1", { ...e, amount }));
});
test("calendar week crosses year and excludes open dates", () => {
  const w = week(
    {
      "2026-12-31": day,
      "2027-01-01": { ...day, complete: false },
      "2026-12-25": day,
    },
    "2027-01-01",
  );
  assert.equal(w.count, 1);
  assert.equal(Math.round(w.average!), 245);
  assert.equal(w.dates[0], "2026-12-26");
  assert.equal(shift("2024-03-01", -1), "2024-02-29");
});
test("empty week has no average", () =>
  assert.equal(week({}, "2026-12-21").average, null));
test("invalid storage fails closed", () => {
  for (const invalid of ["[", "[]", '{"bad":1}', "null"])
    assert.throws(() => read(invalid));
});
import { dayIn } from "./journal.ts";
test("a selected timezone changes the date boundary", () => {
  const t = new Date("2026-12-31T20:00:00Z");
  assert.equal(dayIn("Asia/Kolkata", t), "2027-01-01");
  assert.equal(dayIn("UTC", t), "2026-12-31");
});
