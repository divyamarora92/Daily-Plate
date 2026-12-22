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
