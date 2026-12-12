export const routes = [
  { key: "limited", name: "Primary rate-limited" },
  { key: "healthy", name: "Primary healthy" },
  { key: "unavailable", name: "Both unavailable" },
] as const;

export type Route = typeof routes[number]["key"];
type Step = { title: string; detail: string; state: "route" | "ok" | "warn" | "stop"; code: string };

export function routingTrace(route: Route): Step[] {
  const start: Step = { title: "Choose primary", detail: "Start with the first provider in the policy.", state: "route", code: "01" };
  if (route === "healthy") {
    return [start, { title: "Primary responds", detail: "Return the response. No fallback was needed.", state: "ok", code: "200" }];
  }
  return [
    start,
    { title: "Primary rate-limited", detail: "This simulated 429 is eligible for fallback.", state: "warn", code: "429" },
    { title: "Try fallback", detail: "The policy allows one fallback attempt.", state: "route", code: "02" },
    route === "unavailable"
      ? { title: "No eligible providers left", detail: "Return an error instead of retrying forever.", state: "stop", code: "503" }
      : { title: "Fallback responds", detail: "Return the response to the original caller.", state: "ok", code: "200" },
  ];
}

export const punchCases = [
  { key: "paired", name: "On time", punches: ["08:58", "17:03"] },
  { key: "late", name: "Late arrival", punches: ["09:23", "17:02"] },
  { key: "missing", name: "Missing punch", punches: ["08:58"] },
  { key: "ambiguous", name: "Extra punch", punches: ["08:58", "12:46", "17:03"] },
] as const;

export function reviewPunches(punches: readonly string[]) {
  if (punches.length !== 2) {
    return {
      label: "Needs review",
      code: "Review",
      state: "warn",
      detail: punches.length < 2
        ? "There’s no reliable checkout. Leave the day unresolved rather than guessing."
        : "Three timestamps could describe different shifts or an extra scan. Don’t pick a pair automatically.",
    } as const;
  }
  return punches[0] > "09:10"
    ? { label: "Late arrival", code: "LC", state: "warn", detail: `${punches[0]} is past the 09:10 grace cutoff; the two punches are still preserved for review.` } as const
    : { label: "Present", code: "P", state: "ok", detail: "Two clear punches bracket the example shift. No review is needed in this simplified policy." } as const;
}
