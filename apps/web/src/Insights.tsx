import { useState } from "react";
import { type Book, number, format, shift } from "./journal.ts";
import { type Tracking } from "./tracking.ts";
import { labels, measure, detail, report } from "./insights.ts";
export function Insights({
  book,
  date,
  targets,
  go,
}: {
  book: Book;
  date: string;
  targets: Tracking["targets"];
  go: (date: string) => void;
}) {
  const [index, select] = useState(0),
    [range, period] = useState(7);
  const stats = report(book, date, range, index, targets);
  const prior = report(book, shift(date, -range), range, index, targets);
  const unit = measure[index],
    fmt = (v: number | null) =>
      v === null ? "—" : number(v, index === 0 ? 0 : 2) + " " + unit;
  const { known, missing, value } = detail(book[date]?.entries ?? [], index);
  const max = Math.max(1, ...stats.days.map((d) => d.value ?? 0));
  const delta =
    stats.average !== null && prior.average !== null
      ? stats.average - prior.average
      : null;
  return (
    <section className="card analysis">
      <div className="row">
        <h2>Nutrition insights</h2>
        <select
          aria-label="Nutrient"
          value={index}
          onChange={(e) => select(Number(e.target.value))}
        >
          {labels.map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
      </div>
      <small>
        {format(date)} · {fmt(value)}{" "}
        {missing.length ? "known · " + missing.length + " missing" : ""}
      </small>
      <details>
        <summary>Food breakdown</summary>
        {!known.length && !missing.length && (
          <small>Log a meal to see its contribution.</small>
        )}
        {[...known, ...missing].map((c) => (
          <div className="row source" key={c.entry.id}>
            <span>
              {c.entry.food.name}
              <small>{c.entry.slot}</small>
            </span>
            <b>{c.amount === null ? "Unknown" : fmt(c.amount)}</b>
          </div>
        ))}
        <small>
          Totals use unrounded portions. Missing values are excluded.
        </small>
      </details>
      <div className="ranges">
        {[7, 14, 30].map((n) => (
          <button key={n} aria-pressed={range === n} onClick={() => period(n)}>
            {n} days
          </button>
        ))}
      </div>
      <div className="trends">
        {stats.days.map((d) => (
          <button
            key={d.date}
            aria-label={
              d.date +
              " " +
              d.status +
              " " +
              fmt(d.value) +
              (d.missing ? " partial" : "")
            }
            title={
              d.date +
              " · " +
              d.status +
              " · " +
              fmt(d.value) +
              (d.missing ? " partial" : "")
            }
            onClick={() => go(d.date)}
          >
            <span
              className={
                d.status === "Open" ? "striped" : d.missing ? "partial" : ""
              }
              style={{
                height:
                  d.value === null
                    ? "0%"
                    : Math.max(2, (d.value / max) * 100) + "%",
              }}
            />
          </button>
        ))}
      </div>
      <div className="row">
        <small>{format(stats.days[0].date)}</small>
        <small>{format(date)}</small>
      </div>
      <small>
        Solid bars show complete days. Stripes show open days. Orange indicates
        partial values on completed days.
      </small>
      <div className="insightNumbers">
        <div>
          <small>Daily average</small>
          <strong>{fmt(stats.average)}</strong>
          <small>
            {stats.count} of {stats.complete} completed days with full data
          </small>
        </div>
        <div>
          <small>Change vs prior {range} days</small>
          <strong>
            {delta !== null && delta > 0 ? "+" : ""}
            {fmt(delta)}
          </strong>
          <small>{prior.count} eligible days before this period</small>
        </div>
      </div>
      {stats.targetMean !== null && (
        <p>
          Average difference from the active target was{" "}
          {fmt(Math.abs(stats.targetMean))}{" "}
          {stats.targetMean < 0
            ? "below"
            : stats.targetMean > 0
              ? "above"
              : "off"}{" "}
          target across {stats.targetCount} days.
        </p>
      )}
      <details>
        <summary>Daily records</summary>
        {stats.days
          .slice()
          .reverse()
          .map((d) => (
            <button className="food" key={d.date} onClick={() => go(d.date)}>
              <span>
                {format(d.date)}
                <small>
                  {d.status}
                  {d.missing ? " · Partial" : ""}
                </small>
              </span>
              <b>{fmt(d.value)}</b>
            </button>
          ))}
      </details>
      {stats.energy > 0 && (
        <details>
          <summary>Calories by meal · {stats.complete} complete days</summary>
          {stats.meals.map((m) => (
            <div className="meter" key={m.slot}>
              <div className="row">
                <span>{m.slot}</span>
                <small>
                  {number(m.kcal, 0)} kcal ·{" "}
                  {number((100 * m.kcal) / stats.energy)}%
                </small>
              </div>
              <progress aria-label={m.slot} value={m.kcal} max={stats.energy} />
            </div>
          ))}
        </details>
      )}
    </section>
  );
}
