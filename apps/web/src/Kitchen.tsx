import { extras, search } from "./catalog.ts";
import { useState, useRef, useEffect } from "react";
import { type Food, number, nutrients } from "./journal.ts";
import {
  calculate,
  example,
  type Ingredient,
  type Recipe,
  parseRecipes,
  recipeKey,
} from "./recipes.ts";

const blank = (): Ingredient => ({
  name: "",
  state: "Raw",
  grams: 0,
  per100: nutrients.map(() => null),
});
function Builder({
  initial,
  close,
  submit,
}: {
  initial: Recipe;
  close: () => void;
  submit: (recipe: Recipe, log: boolean) => string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const [r, set] = useState(initial);
  const [error, warn] = useState("");
  const preview = calculate(r);
  function update(index: number, patch: Partial<Ingredient>) {
    set({
      ...r,
      ingredients: r.ingredients.map((item, i) =>
        index === i ? { ...item, ...patch } : item,
      ),
    });
  }
  return (
    <dialog
      className="builder"
      ref={dialog}
      onCancel={close}
      aria-labelledby="builder-title"
    >
      <div className="row">
        <h2 id="builder-title">
          {initial.version === 1 ? "New recipe" : "Edit recipe"}
        </h2>
        <button aria-label="Close recipe" onClick={close}>
          ×
        </button>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (preview)
            warn(
              submit(
                r,
                (e.nativeEvent as SubmitEvent).submitter?.id === "log-recipe",
              ),
            );
        }}
      >
        <label>
          Recipe name
          <input
            required
            maxLength={70}
            value={r.name}
            onChange={(e) => set({ ...r, name: e.target.value })}
          />
        </label>
        {!r.name && !r.ingredients[0]?.name && initial.version === 1 && (
          <button
            type="button"
            className="finish"
            onClick={() => set({ ...structuredClone(example), id: r.id })}
          >
            Try the sample dal recipe
          </button>
        )}
        <small>
          Enter edible weights, including cooking oil. Match each nutrition
          label to the state in which you weighed that ingredient.
        </small>
        {r.ingredients.map((row, i) => (
          <fieldset key={i}>
            <legend>Ingredient {i + 1}</legend>
            <select
              aria-label={"Fill ingredient " + (i + 1) + " from search"}
              value=""
              onChange={(e) => {
                const f = search(row.name, [], 24).filter((f) => f.source)[
                  Number(e.target.value)
                ];
                if (f)
                  update(i, {
                    name: f.name.slice(0, 70),
                    extra: f.extra?.map((v) =>
                      v === null ? null : (v * 100) / f.grams,
                    ),
                    state: /raw/i.test(f.name)
                      ? "Raw"
                      : /cooked|boiled|roasted/i.test(f.name)
                        ? "Cooked"
                        : "As sold",
                    per100: f.values.map((v) =>
                      v === null ? null : (v * 100) / f.grams,
                    ),
                  });
              }}
            >
              <option disabled value="">
                Type a name below, then choose a match
              </option>
              {search(row.name, [], 24)
                .filter((f) => f.source)
                .map((f, k) => (
                  <option key={k} value={k}>
                    {f.name} · {f.source}
                  </option>
                ))}
            </select>
            <label>
              Ingredient name
              <input
                maxLength={70}
                required
                value={row.name}
                onChange={(e) => update(i, { name: e.target.value })}
              />
            </label>
            <div className="pair">
              <label>
                Preparation
                <select
                  value={row.state}
                  onChange={(e) => update(i, { state: e.target.value })}
                >
                  {["Raw", "Cooked", "As sold"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Edible grams
                <input
                  required
                  type="number"
                  min="0"
                  step="any"
                  value={row.grams || ""}
                  onChange={(e) => update(i, { grams: Number(e.target.value) })}
                />
              </label>
            </div>
            <label>
              Calories per 100 g
              <input
                type="number"
                min="0"
                step="any"
                required
                value={row.per100[0] ?? ""}
                onChange={(e) =>
                  update(i, {
                    per100: [
                      e.target.value === "" ? null : Number(e.target.value),
                      ...row.per100.slice(1),
                    ],
                  })
                }
              />
            </label>
            <details>
              <summary>Macros per 100 g (optional)</summary>
              <div className="pair">
                {nutrients.slice(1).map((n, j) => (
                  <label key={n}>
                    {n} (g)
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={row.per100[j + 1] ?? ""}
                      onChange={(e) =>
                        update(i, {
                          per100: row.per100.map((v, k) =>
                            k !== j + 1
                              ? v
                              : e.target.value === ""
                                ? null
                                : Number(e.target.value),
                          ),
                        })
                      }
                    />
                  </label>
                ))}
              </div>
            </details>
            <details>
              <summary>Additional nutrients per 100 g</summary>
              <div className="pair">
                {extras.map((n, j) => (
                  <label key={n}>
                    {n}
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={row.extra?.[j] ?? ""}
                      onChange={(e) =>
                        update(i, {
                          extra: extras.map((_, k) =>
                            k === j
                              ? e.target.value === ""
                                ? null
                                : Number(e.target.value)
                              : (row.extra?.[k] ?? null),
                          ),
                        })
                      }
                    />
                  </label>
                ))}
              </div>
            </details>
            {r.ingredients.length > 1 && (
              <button
                type="button"
                className="danger"
                onClick={() =>
                  set({
                    ...r,
                    ingredients: r.ingredients.filter((_, j) => j !== i),
                  })
                }
              >
                Remove ingredient {i + 1}
              </button>
            )}
          </fieldset>
        ))}
        <button
          className="finish"
          type="button"
          onClick={() =>
            set({ ...r, ingredients: [...r.ingredients, blank()] })
          }
        >
          ＋ Add ingredient
        </button>
        <div className="pair">
          {(["cooked", "bowl"] as const).map((k) => (
            <label key={k}>
              {k === "cooked" ? "Cooked batch (g)" : "One katori (g)"}
              <input
                type="number"
                min="0"
                required
                step="any"
                value={r[k] || ""}
                onChange={(e) => set({ ...r, [k]: Number(e.target.value) })}
              />
            </label>
          ))}
        </div>
        <small>
          Weigh the finished food without the vessel. Portions assume an even
          mix. Log solids and gravy separately for uneven curries.
        </small>
        <section aria-live="polite">
          {preview ? (
            <>
              <b>{number(preview.food.values[0]!, 2)} kcal per katori</b>
              <small>
                {number(preview.batch[0]!, 2)} kcal × {r.bowl} g ÷ {r.cooked} g
              </small>
              <small>
                {nutrients
                  .slice(1)
                  .map(
                    (n, i) =>
                      n +
                      " " +
                      (preview.food.values[i + 1] === null
                        ? "—"
                        : number(preview.food.values[i + 1]!) + " g"),
                  )
                  .join(" · ")}
              </small>
            </>
          ) : r.cooked > 0 && r.bowl > r.cooked ? (
            "One katori cannot exceed the cooked batch."
          ) : (
            "Enter names, calories and positive weights to see the estimate."
          )}
        </section>
        {initial.version > 1 && (
          <small>
            Past meals keep their original ingredients and nutrition.
          </small>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="primary" id="log-recipe" disabled={!preview}>
          Save and review portion
        </button>
        <button disabled={!preview}>Save recipe only</button>
      </form>
    </dialog>
  );
}
export function Kitchen({
  kitchen,
  log,
}: {
  kitchen: {
    recipes: Recipe[];
    blocked: boolean;
    save: (r: Recipe[]) => string;
  };
  log: (food: Food) => void;
}) {
  const [draft, edit] = useState<Recipe>();
  const [removing, remove] = useState("");
  const [error, warn] = useState("");
  const { recipes, save, blocked } = kitchen;
  if (blocked)
    return (
      <section className="card" role="alert">
        Recipes could not be read. The saved copy was left untouched.
      </section>
    );
  return (
    <section className="card kitchen">
      <div className="row">
        <h2>My kitchen</h2>
        <button
          className="finish"
          onClick={() =>
            edit({
              id: crypto.randomUUID(),
              version: 1,
              name: "",
              cooked: 0,
              bowl: 0,
              ingredients: [blank()],
            })
          }
        >
          ＋ Recipe
        </button>
      </div>
      {!recipes.length && (
        <small>Cook once, then log by the katori or gram.</small>
      )}
      {recipes.map((r) => (
        <div key={r.id} className="saved">
          <button className="food" onClick={() => log(calculate(r)!.food)}>
            <span>
              {r.name}
              <small>
                {r.bowl} g · {number(calculate(r)!.food.values[0]!, 0)} kcal per
                katori
              </small>
            </span>
            <b>＋</b>
          </button>
          {removing === r.id ? (
            <>
              <small>Remove recipe? Logged meals stay.</small>
              <button
                className="danger"
                onClick={() => {
                  const msg = save(recipes.filter((x) => x.id !== r.id));
                  warn(msg);
                  if (!msg) remove("");
                }}
              >
                Remove
              </button>
              <button onClick={() => remove("")}>Cancel</button>
            </>
          ) : (
            <>
              <button onClick={() => edit({ ...r, version: r.version + 1 })}>
                Edit recipe
              </button>
              <button className="danger" onClick={() => remove(r.id)}>
                Delete
              </button>
            </>
          )}
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
      {draft && (
        <Builder
          initial={draft}
          close={() => edit(undefined)}
          submit={(r, review) => {
            const recipe = { ...r, name: r.name.trim() };
            if (
              recipes.some(
                (x) =>
                  x.id !== r.id &&
                  x.name.toLowerCase() === recipe.name.toLowerCase(),
              )
            )
              return "Choose a different name for this recipe.";
            const msg = save([recipe, ...recipes.filter((x) => x.id !== r.id)]);
            if (!msg) {
              edit(undefined);
              warn("");
              if (review) log(calculate(recipe)!.food);
            }
            return msg;
          }}
        />
      )}
    </section>
  );
}
