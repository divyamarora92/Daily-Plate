import test from "node:test";
import assert from "node:assert/strict";
import { calculate, example, parseRecipes } from "./recipes.ts";
import { total } from "./journal.ts";
test("use 600 g cooked yield even though inputs weigh 610 g", () => {
  const { food, batch } = calculate(example)!;
  assert.equal(batch[0], 654.4);
  assert.equal(food.values[0], 163.6);
  const entry = { id: "a", food, amount: 1.5, slot: "Lunch" };
  assert.equal(Math.round(total([entry]).value * 10), 2454);
  assert.equal(Math.round(total([{ ...entry, amount: 4 }]).value), 654);
});
test("changing the source cannot rewrite old snapshots", () => {
  const r = structuredClone(example),
    old = calculate(r)!.food;
  r.ingredients[1].grams = 20;
  assert.equal(old.recipe?.ingredients[1].grams, 10);
  assert.equal(old.values[0], 163.6);
  assert.equal(calculate(r)!.food.values[0], 186.1);
});
test("one unknown keeps a nutrient unknown, measured zero remains zero", () => {
  const r = structuredClone(example);
  for (const row of r.ingredients) row.per100[1] = 0;
  assert.deepEqual(calculate(r)!.food.values.slice(1), [0, null, null, null]);
  r.ingredients[0].per100[1] = null;
  assert.equal(calculate(r)!.food.values[1], null);
});
test("reject invalid weights, missing names and incomplete ingredients", () => {
  for (const patch of [
    { cooked: 0 },
    { bowl: 601 },
    { bowl: NaN },
    { ingredients: [] },
    { name: " " },
  ])
    assert.equal(calculate({ ...example, ...patch }), null);
  assert.throws(() => parseRecipes("[{}]"));
  assert.deepEqual(parseRecipes(JSON.stringify([example])), [example]);
});
