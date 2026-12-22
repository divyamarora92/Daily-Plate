import data from "./usda.json" with { type: "json" };
import { foods, type Food } from "./journal.ts";
const aliases: Record<number, string> = {
  168462: "palak",
  168871: "bajra",
  168878: "chawal rice",
  168893: "atta",
  169134: "anar",
  169910: "aam mango",
  170000: "pyaz pyaaz",
  170026: "aloo",
  170567: "badam",
  171077: "chicken murgh raw",
  171284: "curd dahi",
  171477: "chicken murgh cooked",
  171844: "roti chapati phulka",
  171845: "naan",
  172421: "dal daal masoor",
  172430: "moongfali",
  172437: "arhar toor dal",
  173757: "kabuli chana chole",
  173904: "oats",
  174076: "paratha",
  174257: "moong dal",
  175194: "rajma",
  173424: "anda eggs boiled egg",
  171265: "doodh milk",
};
export const extras = [
  "Sodium (mg)",
  "Calcium (mg)",
  "Iron (mg)",
  "Potassium (mg)",
  "Vitamin C (mg)",
  "Total sugars (g)",
];
const paneer: Food = {
  name: "Amul High Protein Paneer",
  grams: 50,
  unit: "serving",
  values: [85, 12.5, null, 3, null],
  note: "Manufacturer figures per 50 g, checked 22 Dec 2026. Check your pack for changes.",
  source: "Amul",
  url: "https://shop.amul.com/en/product/amul-high-protein-paneer-400-g-or-pack-of-24",
  icon: -1,
};
export const catalog: Food[] = [
  ...foods,
  paneer,
  ...(data as [number, string, ...(number | null)[]][]).map(
    ([id, name, ...values]) => ({
      name,
      grams: 100,
      unit: "100 g",
      values: values.slice(0, 5),
      extra: values.slice(5),
      source: "USDA " + id,
      url: "https://fdc.nal.usda.gov/food-details/" + id + "/nutrients",
      alias: aliases[id],
      note: "SR Legacy · edible portion per 100 g. Exclude bones, peel and shells. Checked 22 Dec 2026.",
      icon: -1,
    }),
  ),
];
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const index = new Map(catalog.map((f) => [f, norm(f.name)]));
export function search(input: string, personal: Food[] = [], limit = 35) {
  const q = norm(input),
    words = q.split(" ");
  const ranked: { f: Food; score: number }[] = [];
  for (const f of [...personal, ...catalog]) {
    const name = index.get(f) ?? norm(f.name),
      alias = f.alias ?? "",
      hay = name + " " + alias;
    if (!words.every((w) => hay.includes(w))) continue;
    const score = !q
      ? 0
      : name === q
        ? 100
        : alias.split(" ").includes(q)
          ? 90
          : name.startsWith(q)
            ? 80
            : alias && words.every((w) => alias.includes(w))
              ? 70
              : name.includes(q)
                ? 40
                : 20;
    ranked.push({ f, score });
  }
  const out: Food[] = [],
    seen = new Set<string>();
  for (const { f } of ranked.sort((a, b) => b.score - a.score)) {
    const id = f.source?.startsWith("USDA") ? f.source : JSON.stringify(f);
    if (!seen.has(id)) {
      out.push(f);
      seen.add(id);
    }
    if (out.length >= limit) break;
  }
  return out;
}
export const basis = (f: Food) =>
  f.countOnly ? f.unit : f.volume ? "ml" : "g";
export const origin = (f: Food) =>
  f.source ??
  (f.recipe ? "My recipe" : f.icon < 0 ? "My label" : "Sample estimate");
export const units = (f: Food) => [
  "serving",
  ...(f.countOnly ? [] : f.volume ? ["ml", "l"] : ["g", "kg"]),
];
export function scale(f: Food, unit: string) {
  if (!units(f).includes(unit)) return NaN;
  return unit === "serving"
    ? 1
    : (unit === "kg" || unit === "l" ? 1000 : 1) / f.grams;
}
export function parseLine(s: string, personal: Food[]) {
  const m = s
    .trim()
    .match(/^(\d*\.?\d+)\s*(kg|ml|g|litres?|l)?(?=\s|$)\s*(.*)$/i);
  const query = m ? m[3] : s.trim();
  const options = search(query, personal, 8);
  let f = query ? options[0] : undefined;
  let unit = m?.[2]?.toLowerCase().replace(/^litres?$/, "l") || "serving";
  if (unit === "serving" && f?.unit === "100 g") {
    const match = foods.find(
      (x) =>
        norm(x.name) === norm(query) ||
        (query.toLowerCase() === "roti" && x.name === "Chapati"),
    );
    if (match) f = match;
  }
  return { query, food: f, unit, raw: m?.[1] ?? "" };
}
