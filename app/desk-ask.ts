import { facts } from "./labs/ask/facts";

export const shortcuts = [
  { name: "KeyKing", path: "/projects/keyking/", aliases: ["key king"] },
  { name: "Marshell", path: "/projects/marshell/", aliases: [] },
  { name: "Ledgion", path: "https://ledgion.in/", aliases: ["ledgion company"] },
  { name: "Ledgion HRMS", path: "/projects/ledgion-hrms/", aliases: ["hrms"] },
  { name: "Ledgion Campus", path: "/projects/ledgion-campus/", aliases: ["campus"] },
  { name: "Synapse OS", path: "/projects/synapse/", aliases: ["synapse"] },
  { name: "Work", path: "/#work", aliases: ["projects"] },
  { name: "Labs", path: "/labs/", aliases: [] },
  { name: "Notes", path: "/notes/", aliases: [] },
  { name: "About", path: "/about/", aliases: ["about malay"] },
];

export function destinationFor(raw: string) {
  // No substring matching. Even "KeyKing?" is a question, not a link.
  const name = raw.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ")
    .replace(/^open /, "").replace(/^(ledgion|synapse|key)-(?=campus$|hrms$|os$|king$)/, "$1 ");
  return shortcuts.find(route => route.name.toLowerCase() === name || route.aliases.includes(name));
}

const endpoint = "/api/ask-malay";
const headers = { "X-Ask-Mode": "live-v1" };
const options = { credentials: "omit", cache: "no-store", mode: "same-origin", redirect: "error" } as const;

async function payload(response: Response) {
  if (response.status === 409) throw new Error("consent");
  if (response.status === 429) throw new Error("limit");
  if (!response.ok || !response.headers.get("Content-Type")?.startsWith("application/json")) {
    throw new Error("unavailable");
  }
  return response.json();
}

export async function readyProviders(signal: AbortSignal): Promise<{consent:string}> {
  const status = await payload(await fetch(endpoint, { ...options, signal, headers }));
  const providers = status?.providers;
  if (status?.ready !== true || !Array.isArray(providers) || providers.length !== 1 || providers[0] !== "Gemini" ||
    typeof status.consent !== "string" || !/^\d{13}\.[a-f0-9]{64}$/.test(status.consent)) throw new Error("unavailable");
  return {consent:status.consent};
}

export type Turn = { question: string; ids: string[]; text: string };

export function deskIntroduction(question: string): Turn | undefined {
  if (/^(?:hi|hey|hello|howdy|namaste)(?: malay)?[!.? ]*$/i.test(question)) {
    return {question, ids:["bio","projects"], text:"Hey! Welcome to Malay’s desk. Curious about his projects, his background, or what he’s building now?"};
  }
  if (/\b(?:malay|you|he)\b/i.test(question) &&
      /\b(?:good|bad|great|terrible|awful|poor|amazing|best|worst|skilled|competent|incompetent)\b/i.test(question) &&
      /\b(?:engineer|developer|programmer|coder)\b/i.test(question)) {
    return {
      question, ids:["failover"],
      text:"What makes you say that? Here’s one design choice to dig into. KeyKing can switch providers before a reply starts. After that, it reports a failure so you don’t get two different models’ answers stitched together.",
    };
  }
}

export function relatedReading(question: string): Turn | undefined {
  const words = new Set(question.toLowerCase().match(/[a-z0-9]+/g));
  const matches = facts.map(fact => ({
    fact, score: fact.tags.split(" ").filter(tag => words.has(tag)).length + Number(words.has(fact.id)),
  })).sort((a,b) => b.score - a.score);
  const best = matches[0];
  if (!best.score || best.score === matches[1].score) return;
  return {question, ids:[best.fact.id], text:"From the portfolio — " + best.fact.text};
}

export async function askPortfolio(question: string, context: string[], consent:string, signal: AbortSignal): Promise<Turn> {
  const result = await payload(await fetch(endpoint, {
    ...options, method: "POST", headers: { ...headers, "Content-Type": "application/json", "X-Ask-Consent":consent },
    body: JSON.stringify({ question, context: context.slice(0,2) }), signal,
  }));
  // Plain-text answer and local source links only. Never render model HTML.
  const ids = result?.ids;
  if (!Array.isArray(ids) || ids.length > 3 || !ids.every(id => facts.some(f => f.id === id)) ||
    (ids.length ? result.outcome !== "answer" : result.outcome !== "unknown") ||
    (ids.length > 0 && (typeof result.text !== "string" || !result.text.trim() || result.text.length > 700)) ||
    !Array.isArray(result.attempts) || result.attempts.length !== 1 ||
    result.attempts[0]?.provider !== "Gemini" || result.attempts[0]?.ok !== true) {
    throw new Error("unavailable");
  }
  return { question, text:ids.length ? result.text : "", ids: [...new Set<string>(ids)] };
}
