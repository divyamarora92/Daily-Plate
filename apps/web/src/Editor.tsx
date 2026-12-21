import { useRef, useEffect, useState } from "react";
import {
  foods,
  nutrients,
  number,
  slots,
  type Food,
  type Entry,
} from "./journal.ts";
import { art } from "./art.ts";

export function Dish({ food }: { food: Food }) {
  return food.icon < 0 ? (
    <span className="dish custom">✦</span>
  ) : (
    <span
      className="plate"
      dangerouslySetInnerHTML={{ __html: art(food.icon) }}
    />
  );
}
type Props = {
  entry?: Entry;
  initial?: Food;
  meal: string;
  choices: Food[];
  close: () => void;
  save: (e?: Entry) => void;
  error: string;
};
export function Editor({
  entry,
  initial,
  meal,
  choices,
  close,
  save,
  error,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const [food, setFood] = useState(entry?.food ?? initial);
  const [query, search] = useState("");
  const [slot, select] = useState(entry?.slot ?? meal);
  const [raw, input] = useState(String(entry?.amount ?? 1));
  const [grams, toggle] = useState(false);
  const [custom, create] = useState(false);
  const amount = Number(raw) / (grams && food ? food.grams : 1);
  const valid =
    food &&
    amount > 0 &&
    Number.isFinite(amount * food.grams) &&
    food.values.every((v) => v === null || Number.isFinite(amount * v));
  const options = [
    ...new Map(
      [...choices, ...foods].map((f) => [JSON.stringify(f), f]),
    ).values(),
  ].filter((f) => f.name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <dialog ref={ref} onCancel={close} aria-labelledby="editor">
      <div className="row">
        <h2 id="editor">
          {entry
            ? "Edit entry"
            : food
              ? "Review portion"
              : custom
                ? "Custom food"
                : "Log food"}
        </h2>
        <button aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      {food ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (valid)
              save({
                id: entry?.id ?? crypto.randomUUID(),
                food,
                amount,
                slot,
              });
          }}
        >
          <div className="food">
            <Dish food={food} />
            <div>
              <b>{food.name}</b>
              <small>{food.note}</small>
            </div>
          </div>
          {food.recipe && (
            <details>
              <summary>View recipe snapshot</summary>
              {food.recipe.ingredients.map((row, i) => (
                <small key={i}>
                  {row.name} · {row.state} · {row.grams} g × {row.per100[0]}{" "}
                  kcal / 100 g
                </small>
              ))}
              <small>
                Calories are summed before rounding. A missing ingredient value
                leaves that nutrient unknown.
              </small>
            </details>
          )}
          <label>
            Meal
            <select value={slot} onChange={(e) => select(e.target.value)}>
              {slots.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <div className="pair">
            <label>
              Portion
              <input
                autoFocus
                type="number"
                step="any"
                required
                min="0"
                value={raw}
                onChange={(e) => input(e.target.value)}
              />
            </label>
            <label>
              Unit
              <select
                value={grams ? "g" : "serving"}
                onChange={(e) => {
                  const g = e.target.value === "g";
                  toggle(g);
                  input(
                    valid
                      ? String(
                          Number(
                            (amount * (g ? food.grams : 1)).toPrecision(12),
                          ),
                        )
                      : "",
                  );
                }}
              >
                <option value="serving">{food.unit}</option>
                <option value="g">grams</option>
              </select>
            </label>
          </div>
          <section aria-live="polite">
            {valid ? (
              <>
                <b>
                  {number(amount * food.grams, 2)} g ·{" "}
                  {number(amount * food.values[0]!, 0)} kcal
                </b>
                <small>
                  {food.values
                    .slice(1)
                    .map(
                      (n, i) =>
                        nutrients[i + 1] +
                        " " +
                        (n == null ? "—" : number(n * amount) + " g"),
                    )
                    .join(" · ")}
                </small>
                <small>
                  {food.values[0]} kcal per {food.grams} g
                </small>
              </>
            ) : (
              "Enter a positive portion."
            )}
          </section>
          <button className="primary" disabled={!valid}>
            {entry ? "Save changes" : "Add to journal"}
          </button>
          {entry ? (
            <button type="button" className="danger" onClick={() => save()}>
              Delete entry
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setFood(undefined);
                toggle(false);
                input("1");
              }}
            >
              Choose another food
            </button>
          )}
        </form>
      ) : custom ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const name = String(data.get("name")).trim();
            if (name)
              setFood({
                name,
                unit: "serving",
                grams: Number(data.get("grams")),
                values: nutrients.map((n) =>
                  data.get(n) === "" ? null : Number(data.get(n)),
                ),
                note: "Your nutrition values per serving",
                icon: -1,
              });
          }}
        >
          <label>
            Food name
            <input
              name="name"
              maxLength={70}
              required
              pattern={".*\\S.*"}
              defaultValue={query}
            />
          </label>
          <small>
            Use the same serving for every field. Leave unknown macros blank.
          </small>
          <div className="pair">
            {["grams", ...nutrients].map((n, i) => (
              <label key={n}>
                {i === 0
                  ? "Serving (g)"
                  : i === 1
                    ? "Energy (kcal)"
                    : n + " (g)"}
                <input
                  type="number"
                  step="any"
                  min={i === 0 ? 0.001 : 0}
                  required={i < 2}
                  name={n}
                />
              </label>
            ))}
          </div>
          <button className="primary">Review portion</button>
          <button type="button" onClick={() => create(false)}>
            Back to search
          </button>
        </form>
      ) : (
        <>
          <input
            autoFocus
            type="search"
            aria-label="Find food"
            placeholder="Search dal, rice, eggs…"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <button className="link" onClick={() => create(true)}>
            ＋ Create custom food
          </button>
          {options.map((f, i) => (
            <button className="food" key={i} onClick={() => setFood(f)}>
              <Dish food={f} />
              <span>
                {f.name}
                <small>
                  {f.grams} g · {number(f.values[0]!, 0)} kcal
                </small>
              </span>
            </button>
          ))}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </dialog>
  );
}
