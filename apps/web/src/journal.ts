export type Food = {
  volume?: boolean;
  countOnly?: boolean;
  source?: string;
  url?: string;
  alias?: string;
  extra?: (number | null)[];
  recipe?: import("./recipes.ts").Recipe;
  name: string;
  unit: string;
  grams: number;
  values: (number | null)[];
  note: string;
  icon: number;
};
export type Entry = { id: string; food: Food; slot: string; amount: number };
export type Day = { entries: Entry[]; complete: boolean };
export type Book = Record<string, Day>;
export const empty: Day = { entries: [], complete: false };
export const slots = [
  "Breakfast",
  "Mid-morning",
  "Lunch",
  "Snacks",
  "Dinner",
  "Extras",
];
export const nutrients = ["Calories", "Protein", "Carbs", "Fat", "Fibre"];
export const foods: Food[] = [
  {
    name: "Home dal",
    unit: "katori",
    grams: 150,
    values: [163.6, 10.5, 24.895, 3.0425, 9.5575],
    note: "Cooked lentils, tomato, onion and oil. The 600 g cooked batch contains 654.4 kcal.",
    icon: 0,
  },
  {
    name: "Chocolate oats",
    unit: "bowl",
    grams: 300,
    values: [352, 13.1, 45.8, 12.95, 5],
    note: "50 g chocolate oats with 250 ml toned milk. One bowl is assumed to weigh 300 g.",
    icon: 1,
  },
  {
    name: "Paneer bowl",
    unit: "bowl",
    grams: 200,
    values: [315, 19, 19, 18, 4],
    note: "Paneer, capsicum, onion and spices. Sample values per 200 g bowl.",
    icon: 2,
  },
  {
    name: "Pomegranate",
    unit: "cup",
    grams: 200,
    values: [166, 3.4, 37.4, 2.4, 8],
    note: "Edible seeds only, weighed without the peel.",
    icon: 3,
  },
  {
    name: "Boiled eggs",
    unit: "egg",
    grams: 50,
    values: [78, 6.3, 0.6, 5.3, 0],
    note: "Whole boiled egg without shell.",
    icon: 4,
  },
  {
    name: "Plain curd",
    unit: "katori",
    grams: 100,
    values: [61, 3.5, 4.7, 3.3, 0],
    note: "Unsweetened plain curd.",
    icon: 5,
  },
  {
    name: "Sweet corn",
    unit: "cob",
    grams: 100,
    values: [96, 3.4, 21, 1.5, 2.4],
    note: "Boiled edible kernels without the cob.",
    icon: 6,
  },
  {
    name: "Steamed rice",
    unit: "katori",
    grams: 150,
    values: [195, 4, 42, 0.5, 0.6],
    note: "Cooked white rice. Use the cooked weight.",
    icon: 7,
  },
  {
    name: "Chapati",
    unit: "piece",
    grams: 40,
    values: [102, 4, 22, 0.8, 3],
    note: "One plain chapati made from 30 g atta, without ghee.",
    icon: 8,
  },
  {
    name: "Mixed nuts",
    unit: "handful",
    grams: 30,
    values: [182, 6, 6.3, 16.2, 2.1],
    note: "Unsalted mixed nuts. One sample handful is 30 g.",
    icon: 9,
  },
];
export function getZone() {
  try {
    const z = localStorage.getItem("plate.zone") || "Asia/Kolkata";
    new Intl.DateTimeFormat("en", { timeZone: z });
    return z;
  } catch {
    return "Asia/Kolkata";
  }
}
export function dayIn(zone: string, instant = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}
export const today = () => dayIn(getZone());
export const shift = (day: string, n: number) =>
  new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
export const format = (
  day: string,
  options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    day: "numeric",
    month: "short",
  },
) => new Date(day).toLocaleDateString("en-IN", { ...options, timeZone: "UTC" });
export const number = (v: number, digits = 1) =>
  v.toLocaleString("en-IN", { maximumFractionDigits: digits });
export function total(entries: Entry[], index = 0) {
  let value = 0,
    missing = 0;
  for (const { food, amount } of entries) {
    const n = food.values[index];
    if (n == null) missing++;
    else value += n * amount;
  }
  return { value, missing };
}
export function change(day: Day, id: string, item?: Entry): Day {
  const entries = day.entries.filter((e) => e.id !== id);
  if (item) {
    if (
      !Number.isFinite(item.amount) ||
      item.amount <= 0 ||
      item.food.values.some(
        (n) => n != null && !Number.isFinite(n * item.amount),
      )
    )
      throw Error("Invalid portion");
    const pos = day.entries.findIndex((e) => e.id === id);
    entries.splice(pos < 0 ? entries.length : pos, 0, item);
  }
  return { entries, complete: false };
}
export function week(book: Book, date: string) {
  const dates = Array.from({ length: 7 }, (_, i) => shift(date, i - 6));
  const completed = dates.filter(
    (d) => book[d]?.complete && book[d].entries.length,
  );
  return {
    dates,
    count: completed.length,
    average: completed.length
      ? completed.reduce((s, d) => s + total(book[d].entries).value, 0) /
        completed.length
      : null,
  };
}
export function read(raw: string | null): Book {
  const book = JSON.parse(raw ?? "{}");
  if (!book || typeof book !== "object" || Array.isArray(book))
    throw Error("Invalid journal");
  for (const [key, d] of Object.entries(book as Book)) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(key) ||
      !Array.isArray(d.entries) ||
      typeof d.complete !== "boolean"
    )
      throw Error("Invalid day");
    for (const e of d.entries)
      if (
        !slots.includes(e.slot) ||
        typeof e.id !== "string" ||
        !Number.isFinite(e.amount) ||
        e.amount <= 0 ||
        typeof e.food.name !== "string" ||
        typeof e.food.unit !== "string" ||
        !Number.isFinite(e.food.grams) ||
        e.food.grams <= 0 ||
        !Array.isArray(e.food.values) ||
        e.food.values.length !== 5 ||
        e.food.values[0] == null ||
        e.food.values.some((n) => n !== null && (!Number.isFinite(n) || n < 0))
      )
        throw Error("Invalid entry");
  }
  return book;
}
