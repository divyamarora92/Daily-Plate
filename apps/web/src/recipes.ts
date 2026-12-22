import { nutrients, number, type Food } from "./journal.ts";

export type Ingredient = {
  extra?: (number | null)[];
  name: string;
  state: string;
  grams: number;
  per100: (number | null)[];
};
export type Recipe = {
  id: string;
  version: number;
  name: string;
  cooked: number;
  bowl: number;
  ingredients: Ingredient[];
};
export const recipeKey = "dailyplate.recipes.v1";
export const example: Recipe = {
  id: "sample",
  version: 1,
  name: "Example dal",
  cooked: 600,
  bowl: 150,
  ingredients: [
    {
      name: "Plain lentils",
      state: "Cooked",
      grams: 450,
      per100: [116, null, null, null, null],
    },
    {
      name: "Oil",
      state: "As sold",
      grams: 10,
      per100: [900, null, null, null, null],
    },
    {
      name: "Onion",
      state: "Raw",
      grams: 70,
      per100: [40, null, null, null, null],
    },
    {
      name: "Tomato",
      state: "Raw",
      grams: 80,
      per100: [18, null, null, null, null],
    },
  ],
};
function positive(n: number) {
  return Number.isFinite(n) && n > 0;
}
export function calculate(r: Recipe) {
  if (
    !r.name.trim() ||
    !r.ingredients.length ||
    !positive(r.cooked) ||
    !positive(r.bowl) ||
    r.bowl > r.cooked
  )
    return null;
  const batch: (number | null)[] = nutrients.map(() => 0);
  for (const row of r.ingredients) {
    if (
      (row.extra !== undefined &&
        (!Array.isArray(row.extra) ||
          row.extra.length !== 6 ||
          row.extra.some(
            (v) => v !== null && (!Number.isFinite(v) || v < 0),
          ))) ||
      !row.name.trim() ||
      !row.state.trim() ||
      !positive(row.grams) ||
      row.per100.length !== nutrients.length ||
      row.per100[0] == null
    )
      return null;
    for (let i = 0; i < batch.length; i++) {
      const n = row.per100[i],
        prior = batch[i];
      if (n !== null && (!Number.isFinite(n) || n < 0)) return null;
      batch[i] =
        prior === null || n === null ? null : prior + (n * row.grams) / 100;
    }
  }
  if (batch.some((n) => n !== null && !Number.isFinite(n))) return null;
  const values = batch.map((n) =>
    n === null ? null : n * (r.bowl / r.cooked),
  );
  const food: Food = {
    name: r.name.trim(),
    unit: "katori",
    grams: r.bowl,
    values,
    extra: Array.from({ length: 6 }, (_, i) => {
      let sum = 0;
      for (const row of r.ingredients) {
        const n = row.extra?.[i];
        if (n == null) return null;
        sum += (n * row.grams) / 100;
      }
      return sum * (r.bowl / r.cooked);
    }),
    icon: -1,
    recipe: structuredClone(r),
    note:
      "Recipe v" +
      r.version +
      " · " +
      number(batch[0]!, 2) +
      " kcal in " +
      r.cooked +
      " g cooked. One katori weighs " +
      r.bowl +
      " g.",
  };
  return { batch, food };
}
export function parseRecipes(raw: string | null): Recipe[] {
  const list = JSON.parse(raw ?? "[]");
  if (
    !Array.isArray(list) ||
    !list.every(
      (r) =>
        typeof r.id === "string" &&
        r.id &&
        Number.isSafeInteger(r.version) &&
        r.version > 0 &&
        Array.isArray(r.ingredients) &&
        calculate(r),
    )
  )
    throw Error("Invalid recipe data");
  return list;
}
