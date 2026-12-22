import { useState } from "react";
import { parseLine, search, scale, units, origin } from "./catalog.ts";
import { number, slots, type Food, type Entry } from "./journal.ts";
type Row = ReturnType<typeof parseLine>;
export function Quick({
  choices,
  meal,
  save,
  back,
}: {
  choices: Food[];
  meal: string;
  save: (rows: Entry[]) => void;
  back: () => void;
}) {
  const [rows, set] = useState<Row[]>([]),
    [slot, select] = useState(meal),
    [text, input] = useState("");
  function update(i: number, p: Partial<Row>) {
    set(rows.map((r, k) => (i === k ? { ...r, ...p } : r)));
  }
  const amounts = rows.map((r) =>
    r.food ? Number(r.raw) * scale(r.food, r.unit) : NaN,
  );
  const ok = (i: number) =>
    amounts[i] > 0 &&
    Number.isFinite(
      amounts[i] *
        Math.max(
          1,
          rows[i].food?.grams ?? 0,
          ...(rows[i].food?.values ?? []).map((n) => n ?? 0),
        ),
    );
  return (
    <div className="batch">
      <label>
        Meal
        <select value={slot} onChange={(e) => select(e.target.value)}>
          {slots.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <label>
        Foods and amounts
        <textarea
          rows={3}
          value={text}
          onChange={(e) => {
            input(e.target.value);
            set([]);
          }}
          placeholder="2 roti, 150 g dal, curd"
        />
      </label>
      <button
        className="finish"
        onClick={() =>
          set(
            text
              .split(/[,\n]/)
              .map((s) => s.trim())
              .filter(Boolean)
              .map((s) => parseLine(s, choices)),
          )
        }
      >
        Review list
      </button>
      {rows.length > 0 && (
        <small>
          Check every match and serving. Correct missing amounts before saving.
        </small>
      )}
      {rows.map((r, i) => (
        <fieldset key={i}>
          <legend>Item {i + 1}</legend>
          <input
            aria-label={"Search item " + (i + 1)}
            value={r.query}
            onChange={(e) =>
              update(i, { query: e.target.value, food: undefined })
            }
          />
          <select
            aria-label={"Match " + (i + 1)}
            value={r.food ? JSON.stringify(r.food) : ""}
            onChange={(e) =>
              update(i, {
                food: e.target.value ? JSON.parse(e.target.value) : undefined,
              })
            }
          >
            <option value="">Choose food</option>
            {[
              ...new Map(
                [
                  ...(r.food ? [r.food] : []),
                  ...search(r.query, choices, 12),
                ].map((f) => [JSON.stringify(f), f]),
              ).entries(),
            ].map(([id, f]) => (
              <option key={id} value={id}>
                {f.name} · {origin(f)}
              </option>
            ))}
          </select>
          <div className="pair">
            <input
              aria-label={"Amount " + (i + 1)}
              type="number"
              step="any"
              value={r.raw}
              onChange={(e) => update(i, { raw: e.target.value })}
            />
            <select
              aria-label={"Unit " + (i + 1)}
              value={r.unit}
              onChange={(e) => update(i, { unit: e.target.value })}
            >
              {[...new Set([r.unit, ...(r.food ? units(r.food) : [])])].map(
                (u) => (
                  <option key={u} value={u}>
                    {u === "serving" ? (r.food?.unit ?? u) : u}
                  </option>
                ),
              )}
            </select>
          </div>
          <small>
            {ok(i)
              ? number(amounts[i] * r.food!.values[0]!, 0) +
                " kcal · " +
                number(amounts[i] * r.food!.grams) +
                " " +
                (r.food!.volume ? "ml" : "g")
              : "Check food, unit and amount"}
          </small>
          <button
            className="danger"
            onClick={() => set(rows.filter((_, k) => i !== k))}
          >
            Remove item {i + 1}
          </button>
        </fieldset>
      ))}
      {rows.length > 0 && (
        <button
          className="primary"
          disabled={!rows.every((_, i) => ok(i))}
          onClick={() =>
            save(
              rows.map((r, i) => ({
                id: crypto.randomUUID(),
                slot,
                amount: amounts[i],
                food: r.food!,
              })),
            )
          }
        >
          Save meal
        </button>
      )}
      <button onClick={back}>Back to search</button>
    </div>
  );
}
