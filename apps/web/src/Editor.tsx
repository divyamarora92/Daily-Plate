import { useRef, useEffect, useState } from "react";
import { nutrients, number, slots, type Food, type Entry } from "./journal.ts";
import {
  extras,
  search as find,
  origin,
  scale,
  basis,
  units,
} from "./catalog.ts";
import { Quick } from "./Quick";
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
  date: string;
  batch: (items: Entry[]) => void;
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
  date,
  batch,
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
  const [unit, toggle] = useState("serving"),
    [quick, fast] = useState(false),
    [volume, liquid] = useState(false),
    [bone, adjust] = useState("");
  const [custom, create] = useState(false);
  const amount = food
    ? Number(raw) * scale(food, unit) * (bone === "" ? 1 : Number(bone) / 100)
    : 0;
  const valid =
    food &&
    amount > 0 &&
    Number(bone) <= 100 &&
    Number.isFinite(amount * food.grams) &&
    food.values.every((v) => v === null || Number.isFinite(amount * v));
  const options = find(query, choices);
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
      <small>Journal date · {date}</small>
      {quick ? (
        <Quick
          choices={choices}
          meal={meal}
          save={batch}
          back={() => fast(false)}
        />
      ) : food ? (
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
              <small>
                {origin(food)} · {food.note}
                {food.url && (
                  <a href={food.url} target="_blank" rel="noreferrer">
                    Check source ↗
                  </a>
                )}
              </small>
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
                value={unit}
                onChange={(e) => {
                  const u = e.target.value;
                  input(
                    valid
                      ? String(
                          Number(
                            (
                              (Number(raw) * scale(food, unit)) /
                              scale(food, u)
                            ).toPrecision(12),
                          ),
                        )
                      : "",
                  );
                  toggle(u);
                }}
              >
                {units(food).map((u) => (
                  <option key={u} value={u}>
                    {u === "serving" ? food.unit : u}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {/chicken/i.test(food.name) && !food.volume && (
            <label>
              Bone-in edible yield (%)
              <input
                type="number"
                min="0"
                max="100"
                step="any"
                placeholder="Blank for edible weight"
                value={bone}
                onChange={(e) => adjust(e.target.value)}
              />
              <small>
                For total weight, enter your measured edible percentage. Saved
                portions use edible weight.
              </small>
            </label>
          )}
          <section aria-live="polite">
            {valid ? (
              <>
                <b>
                  {number(amount * food.grams, 2)} {basis(food)} ·{" "}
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
                  {food.extra?.map((x, i) =>
                    x === null ? null : (
                      <span key={i}>
                        {extras[i]} {number(x * amount, 2)} ·{" "}
                      </span>
                    ),
                  )}
                  {number(food.values[0]!, 2)} kcal per {food.grams}{" "}
                  {basis(food)}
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
                toggle("serving");
                adjust("");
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
                unit:
                  String(data.get("serving") || "serving").trim() || "serving",
                volume,
                extra: extras.map((n) =>
                  data.get(n) === "" ? null : Number(data.get(n)),
                ),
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
            <label>
              Serving name
              <input name="serving" placeholder="e.g. scoop" maxLength={28} />
            </label>
            <label>
              Basis
              <select
                value={volume ? "ml" : "g"}
                onChange={(e) => liquid(e.target.value === "ml")}
              >
                <option value="g">Weight (g)</option>
                <option value="ml">Volume (ml)</option>
              </select>
            </label>
            {["grams", ...nutrients].map((n, i) => (
              <label key={n}>
                {i === 0
                  ? volume
                    ? "Serving (ml)"
                    : "Serving (g)"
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
          <details>
            <summary>Additional nutrients per serving</summary>
            <div className="pair">
              {extras.map((n) => (
                <label key={n}>
                  {n}
                  <input type="number" name={n} min="0" step="any" />
                </label>
              ))}
            </div>
          </details>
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
          <button onClick={() => fast(true)}>Quick log list</button>
          {!options.length && (
            <small>
              No match. Try a different spelling or create your own label.
            </small>
          )}
          {options.map((f, i) => (
            <button className="food" key={i} onClick={() => setFood(f)}>
              <Dish food={f} />
              <span>
                {f.name}
                <small>
                  {origin(f)} · {f.grams} {basis(f)} · {number(f.values[0]!, 0)}{" "}
                  kcal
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
