import { read, type Book, type Entry } from "./journal.ts";
import { parseRecipes, type Recipe } from "./recipes.ts";
import { readTracking, validDate, type Tracking } from "./tracking.ts";
export type Snapshot = { journal: Book; recipes: Recipe[]; tracking: Tracking };
export const blank = (): Snapshot => ({
  journal: {},
  recipes: [],
  tracking: readTracking(null),
});
export function validate(s: Snapshot): Snapshot {
  if (
    !s ||
    !s.journal ||
    !s.tracking ||
    !Array.isArray(s.recipes) ||
    s.recipes.length > 2000 ||
    JSON.stringify(s).length > 2500000
  )
    throw Error("Invalid backup");
  const journal = read(JSON.stringify(s.journal)),
    recipes = parseRecipes(JSON.stringify(s.recipes)),
    tracking = readTracking(JSON.stringify(s.tracking));
  const ids = new Set<string>();
  const unique = (id: string) => {
    if (typeof id !== "string" || !id || id.length > 160 || ids.has(id))
      throw Error("Duplicate ID");
    ids.add(id);
  };
  for (const r of recipes) unique(r.id);
  for (const [date, day] of Object.entries(journal)) {
    if (!validDate(date) || (day.complete && !day.entries.length))
      throw Error("Invalid date");
    for (const e of day.entries) {
      unique(e.id);
      const f = e.food;
      if (
        !f.name.trim() ||
        (f.source !== undefined && typeof f.source !== "string") ||
        (f.alias !== undefined && typeof f.alias !== "string") ||
        (f.volume !== undefined && typeof f.volume !== "boolean") ||
        (f.countOnly !== undefined && typeof f.countOnly !== "boolean") ||
        !Number.isFinite(f.grams * e.amount) ||
        !f.unit.trim() ||
        typeof f.note !== "string" ||
        !Number.isInteger(f.icon) ||
        f.icon < -1 ||
        f.icon > 9 ||
        (f.url &&
          !/^https:\/\/(fdc\.nal\.usda\.gov|shop\.amul\.com)\//.test(f.url)) ||
        (f.extra &&
          (!Array.isArray(f.extra) ||
            f.extra.length !== 6 ||
            f.extra.some(
              (n) => n !== null && (!Number.isFinite(n) || n < 0),
            ))) ||
        f.values.some((n) => n !== null && !Number.isFinite(n * e.amount))
      )
        throw Error("Invalid food");
      if (f.recipe) parseRecipes(JSON.stringify([f.recipe]));
    }
  }
  return { journal, recipes, tracking };
}
export const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
export type Conflict = { key: string; local: unknown; remote: unknown };
export function merge(
  base: Snapshot,
  local: Snapshot,
  remote: Snapshot,
  choices: Record<string, "local" | "remote"> = {},
) {
  const conflicts: Conflict[] = [];
  function pick<T>(key: string, b: T, l: T, r: T) {
    if (same(l, b)) return r;
    if (same(r, b) || same(l, r)) return l;
    if (!choices[key]) conflicts.push({ key, local: l, remote: r });
    return choices[key] === "remote" ? r : l;
  }
  function combine<T>(
    name: string,
    b: Record<string, T>,
    l: Record<string, T>,
    r: Record<string, T>,
  ) {
    const out: Record<string, T> = Object.create(null);
    for (const k of new Set([
      ...Object.keys(l),
      ...Object.keys(r),
      ...Object.keys(b),
    ])) {
      const v = pick(name + " " + k, b[k], l[k], r[k]);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  const result = blank();
  const rec = (s: Snapshot) =>
    Object.fromEntries(s.recipes.map((r) => [r.id, r]));
  result.recipes = Object.values(
    combine("Recipe", rec(base), rec(local), rec(remote)),
  );
  for (const k of ["targets", "weights"] as const) {
    if (k === "weights")
      result.tracking.weights = combine(
        k,
        base.tracking[k],
        local.tracking[k],
        remote.tracking[k],
      );
    else
      result.tracking.targets = combine(
        k,
        base.tracking[k],
        local.tracking[k],
        remote.tracking[k],
      );
  }
  for (const d of new Set([
    ...Object.keys(local.journal),
    ...Object.keys(remote.journal),
  ])) {
    const items = (s: Snapshot) =>
      Object.fromEntries((s.journal[d]?.entries ?? []).map((e) => [e.id, e]));
    const entries: Entry[] = Object.values(
      combine(d, items(base), items(local), items(remote)),
    );
    const l = local.journal[d],
      r = remote.journal[d],
      b = base.journal[d];
    const complete =
      !!entries.length &&
      !!pick(d + " completion", !!b?.complete, !!l?.complete, !!r?.complete) &&
      ((same(entries, l?.entries) && !!l?.complete) ||
        (same(entries, r?.entries) && !!r?.complete));
    result.journal[d] = { entries, complete };
  }
  return { result, conflicts };
}
