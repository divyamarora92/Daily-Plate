import test from "node:test";
import assert from "node:assert/strict";
import { catalog, search, parseLine, scale } from "./catalog.ts";
test("reference data and aliases", () => {
  assert.ok(catalog.length > 3700);
  for (const f of catalog) {
    assert.ok(
      f.values.length === 5 &&
        f.values[0] !== null &&
        f.values.every((n) => n === null || n >= 0),
    );
  }
  assert.match(search("Rajma")[0].name, /kidney/);
  assert.equal(search("chicken raw")[0].values[0], 120);
  assert.equal(search("chicken cooked")[0].values[0], 165);
});
test("review missing amounts and reject mismatched units", () => {
  const r = parseLine("150 g dal", []);
  assert.equal(
    Number(r.raw) * scale(r.food!, r.unit) * r.food!.values[0]!,
    174,
  );
  assert.equal(parseLine("curd", []).raw, "");
  assert.ok(Number.isNaN(scale(r.food!, "ml")));
  assert.equal(scale({ ...r.food!, volume: true }, "l"), 10);
});
