export type Goals = (number | null)[];
export type Tracking = {
  targets: Record<string, Goals>;
  weights: Record<string, number>;
};
export const trackingKey = "dailyplate.tracking.v1";
export function validDate(d: string) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().slice(0, 10) === d
  );
}
export const positive = (v: number) => Number.isFinite(v) && v > 0;
export function readTracking(raw: string | null): Tracking {
  const x = JSON.parse(raw ?? '{"targets":{},"weights":{}}');
  if (
    !x ||
    ![x.targets, x.weights].every(
      (obj) =>
        obj &&
        typeof obj === "object" &&
        !Array.isArray(obj) &&
        Object.keys(obj).every(validDate),
    ) ||
    !Object.values(x.weights).every((v) => positive(v as number)) ||
    !Object.values(x.targets).every(
      (a) =>
        Array.isArray(a) &&
        a.length === 5 &&
        a.every((n) => n === null || positive(n)),
    )
  )
    throw Error("Invalid tracking data");
  return x;
}
export function effective(targets: Tracking["targets"], date: string) {
  const since = Object.keys(targets)
    .filter((d) => d <= date)
    .sort()
    .at(-1);
  return {
    since,
    goals: since ? targets[since] : ([null, null, null, null, null] as Goals),
  };
}
export function history(
  weights: Tracking["weights"],
  date: string,
  length = 30,
) {
  const first = Date.parse(date) - (length - 1) * 86400000;
  const points = Object.keys(weights)
    .filter((d) => d <= date && Date.parse(d) >= first)
    .sort()
    .map((d) => ({
      date: d,
      kg: weights[d],
      x: (Date.parse(d) - first) / 86400000,
    }));
  const delta = points.length > 1 ? points.at(-1)!.kg - points[0].kg : null;
  const average = points.length
    ? points.reduce((s, p) => s + p.kg, 0) / points.length
    : null;
  return { points, delta, average };
}
