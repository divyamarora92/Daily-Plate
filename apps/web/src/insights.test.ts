import test from "node:test";
import assert from "node:assert/strict";
import { detail, report } from "./insights.ts";
import { foods } from "./journal.ts";
import { calculate, example } from "./recipes.ts";
const entry = (kcal: number, fibre: number | null) => ({
  id: "x",
  slot: "Dinner",
  food: { ...foods[0], values: [kcal, 0, 0, 0, fibre] },
  amount: 1,
});
const book = {
  "2026-12-20": { entries: [entry(1800, 12)], complete: true },
  "2026-12-21": { entries: [entry(2000, null)], complete: true },
  "2026-12-22": { entries: [entry(500, 3)], complete: false },
};
test("complete days and per-nutrient denominators", () => {
  const kcal = report(book, "2026-12-22", 7, 0, {
    "2026-12-21": [1800, null, null, null, null],
  });
  assert.equal(kcal.average, 1900);
  assert.equal(kcal.count, 2);
  assert.equal(kcal.targetMean, 200);
  assert.equal(kcal.targetCount, 1);
  assert.equal(kcal.meals[0].kcal, 3800);
  const fibre = report(book, "2026-12-22", 7, 4, {});
  assert.equal(fibre.count, 1);
  assert.equal(fibre.average, 12);
  assert.equal(report(book, "2026-12-22", 7, 7, {}).average, null);
});
test("ingredient micronutrients use cooked yield with partial values unknown", () => {
  const recipe = structuredClone(example);
  for (const row of recipe.ingredients)
    row.extra = [100, 0, null, null, null, null];
  const food = calculate(recipe)!.food;
  const rows = [{ ...entry(0, 0), food }, entry(30, null)];
  assert.equal(detail(rows, 5).value, 152.5);
  assert.equal(detail(rows, 5).missing.length, 1);
  assert.equal(detail(rows, 6).value, 0);
  assert.equal(detail(rows, 7).value, null);
});
