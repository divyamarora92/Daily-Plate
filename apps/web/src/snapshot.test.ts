import { test } from "node:test";
import assert from "node:assert/strict";
import { blank, merge } from "./snapshot.ts";
import { backup, csv } from "./backup.ts";
import { foods, total } from "./journal.ts";
const entry = { id: "e", food: foods[0], amount: 1, slot: "Lunch" };
const d = "2026-12-21";
const original = blank();
original.journal[d] = { entries: [entry], complete: true };
test("keep independent offline edits and reopen completed days", () => {
  const a = structuredClone(original),
    b = structuredClone(original);
  a.journal[d].entries.push({ ...entry, id: "second" });
  b.journal[d].entries.push({ ...entry, id: "third" });
  const { result, conflicts } = merge(original, a, b);
  assert.equal(conflicts.length, 0);
  assert.equal(result.journal[d].entries.length, 3);
  assert.equal(result.journal[d].complete, false);
});
test("conflict between deletion and edit requires a choice", () => {
  const a = structuredClone(original),
    b = blank();
  a.journal[d].entries[0].amount = 2;
  const { conflicts } = merge(original, a, b);
  assert.equal(conflicts.length, 1);
  assert.equal(
    merge(original, a, b, { [conflicts[0].key]: "remote" }).result.journal[d]
      .entries.length,
    0,
  );
});
test("import twice keeps distinct IDs, dates and unknown nutrients", () => {
  const item = { m: 0, q: 50, f: ["=porridge", 400, null, 2, 3, 4] };
  const a = backup(JSON.stringify({ days: [[item, item]], weights: [80] }));
  const b = backup(JSON.stringify({ version: 1, ...a }));
  const merged = merge(blank(), a, b).result;
  assert.equal(merged.journal[d].entries.length, 2);
  assert.equal(total(merged.journal[d].entries).value, 400);
  assert.equal(total(merged.journal[d].entries, 1).missing, 2);
  assert.equal(merged.tracking.weights[d], 80);
  assert.ok(csv(a).includes("'=porridge"));
  assert.throws(() => backup('{"version":19}'));
  assert.throws(() =>
    backup('{"journal":{"2026-02-29":{"entries":[],"complete":false}}}'),
  );
});
