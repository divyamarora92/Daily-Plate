import { slots, shift, today, type Food } from "./journal.ts";
import { blank, validate, type Snapshot } from "./snapshot.ts";
type Label = [
  string,
  number,
  number | null,
  number | null,
  number | null,
  number | null,
  string?,
  number?,
];
type Item = { m: number; q: number; f: Label };
type Old = {
  days: Record<string, Item[]> | Item[][];
  weights?: Record<string, number>;
  recipes?: { name: string; items: Item[]; yield: number; bowl: number }[];
  done?: Record<string, boolean>;
  goals?: number[];
};
function convert(f: Label): Food {
  const [name, ...rest] = f,
    unit = f[6] || "g",
    bulk = unit === "g" || unit === "ml";
  return {
    name,
    values: rest.slice(0, 5) as number[],
    unit: bulk ? "100 " + unit : unit,
    grams: bulk ? 100 : (f[7] ?? 1),
    countOnly: !bulk && !f[7],
    volume: unit === "ml",
    icon: -1,
    note: "Imported from original Daily Plate journal",
  };
}
export function migrate(old: Old) {
  const data = blank(),
    date = (key: string) =>
      Array.isArray(old.days) ? shift("2026-12-21", Number(key)) : key;
  for (const [key, rows] of Object.entries(old.days)) {
    const d = date(key);
    data.journal[d] = {
      complete: !!rows.length && !!old.done?.[key],
      entries: rows.map(({ f, q, m }: Item, i: number) => {
        const food = convert(f);
        return {
          id: "legacy-" + d + "-" + i,
          slot: slots[m],
          food,
          amount: q / (food.unit.startsWith("100 ") ? 100 : 1),
        };
      }),
    };
  }
  for (const [k, n] of Object.entries(old.weights ?? {}))
    if (n) data.tracking.weights[date(k)] = n;
  if (old.goals?.length)
    data.tracking.targets[Object.keys(data.journal).sort()[0] ?? today()] =
      old.goals.map((n) => n || null);
  data.recipes = (old.recipes ?? []).map((r, i) => ({
    id: "legacy-recipe-" + i,
    version: 1,
    name: r.name,
    cooked: r.yield,
    bowl: r.bowl,
    ingredients: r.items.map(({ f, q }) => {
      const food = convert(f);
      if (food.countOnly || food.volume)
        throw Error("Recipe needs a measured gram basis");
      return {
        name: food.name,
        state: "As sold",
        grams: food.unit === "100 g" ? q : q * food.grams,
        per100: food.values.map((n) =>
          n === null ? null : (n * 100) / food.grams,
        ),
      };
    }),
  }));
  return validate(data);
}
export function backup(raw: string) {
  const s = JSON.parse(raw);
  if (s.version !== undefined && s.version !== 1)
    throw Error("Unsupported backup");
  if (s.days) return migrate(s);
  return validate({
    journal: s.journal,
    recipes: s.recipes ?? [],
    tracking: s.tracking ?? blank().tracking,
  });
}
export function csv(s: Snapshot) {
  const cell = (x: unknown) =>
    '"' +
    String(x ?? "")
      .replace(/^[\s]*[=+@-]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  return [
    [
      "Date",
      "Meal",
      "Food",
      "Quantity",
      "Unit",
      "Calories",
      "Protein g",
      "Carbohydrate g",
      "Fat g",
      "Fibre g",
    ],
    ...Object.entries(s.journal).flatMap(([d, day]) =>
      day.entries.map((e) => [
        d,
        e.slot,
        e.food.name,
        e.amount,
        e.food.unit,
        ...e.food.values.map((n) => (n === null ? "" : n * e.amount)),
      ]),
    ),
  ]
    .map((row) => row.map(cell).join(","))
    .join("\r\n");
}
