import {
  type Book,
  type Entry,
  nutrients,
  shift,
  slots,
  total,
} from "./journal.ts";
import { extras } from "./catalog.ts";
import { type Tracking, effective } from "./tracking.ts";
export const labels = [...nutrients, ...extras.map((s) => s.split(" (")[0])];
export const measure = [
  "kcal",
  "g",
  "g",
  "g",
  "g",
  "mg",
  "mg",
  "mg",
  "mg",
  "mg",
  "g",
];
export function detail(entries: Entry[], i: number) {
  const contributions = entries.map((e) => {
    const n = i < 5 ? e.food.values[i] : e.food.extra?.[i - 5];
    return { entry: e, amount: n == null ? null : n * e.amount };
  });
  const known = contributions
    .filter((c) => c.amount !== null)
    .sort((a, b) => b.amount! - a.amount!);
  const missing = contributions.filter((c) => c.amount === null);
  const value = known.length
    ? known.reduce((sum, x) => sum + x.amount!, 0)
    : null;
  return { missing, known, value };
}
export function report(
  book: Book,
  date: string,
  length: number,
  index: number,
  targets: Tracking["targets"],
) {
  const days = Array.from({ length }, (_, i) => {
    const d = shift(date, i - length + 1),
      day = book[d],
      entries = day?.entries ?? [];
    const { value, missing } = detail(entries, index);
    const goal = effective(targets, d).goals[index] ?? null;
    return {
      date: d,
      goal,
      entries,
      value,
      missing: missing.length,
      status: !entries.length ? "Empty" : day.complete ? "Complete" : "Open",
    };
  });
  const complete = days.filter((d) => d.status === "Complete");
  const eligible = complete.filter((d) => d.value !== null && !d.missing);
  const average = eligible.length
    ? eligible.reduce((sum, d) => sum + d.value!, 0) / eligible.length
    : null;
  const targeted = eligible.filter((d) => d.goal !== null);
  const targetMean = targeted.length
    ? targeted.reduce((sum, d) => sum + (d.value! - d.goal!), 0) /
      targeted.length
    : null;
  const meals = slots
    .map((slot) => ({
      slot,
      kcal: complete.reduce(
        (sum, d) => sum + total(d.entries.filter((e) => e.slot === slot)).value,
        0,
      ),
    }))
    .filter((m) => m.kcal > 0);
  const energy = meals.reduce((s, m) => s + m.kcal, 0);
  return {
    days,
    complete: complete.length,
    count: eligible.length,
    average,
    targetMean,
    targetCount: targeted.length,
    meals,
    energy,
  };
}
