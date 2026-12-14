import { terminalReply } from "./desk-codes";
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
  if (status?.ready !== true || !Array.isArray(providers) || providers.length !== 1 || !["Gemini","Mercury"].includes(providers[0]) ||
    typeof status.consent !== "string" || !/^\d{13}\.[a-f0-9]{64}$/.test(status.consent)) throw new Error("unavailable");
  return {consent:status.consent};
}

export type Turn = { question: string; ids: string[]; text: string; terminal?: boolean };

export function deskReply(question: string, previous?: Turn): Turn | undefined {
  const output = terminalReply(question);
  if (output) return {question, text:output, ids:[], terminal:true};
  const q = question.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const reply = (text: string, ids: string[] = []): Turn => ({question, text, ids});

  // Repair a missed answer before treating a frustrated follow-up as banter.
  if (/\b(?:you (?:don t|dont|do not) (?:know|understand|get it)|why are you (?:even )?here|you missed (?:my|the) point|that (?:didn t|didnt|doesn t|doesnt) (?:help|answer)|you (?:didn t|didnt) answer)\b/.test(q)) {
    if (previous && /\b(?:design(?:er|ing)?|ui|ux|visuals?)\b/i.test(previous.question)) {
      return reply("Sorry, I missed the point. Yes, I think Malay has a terrific eye for interaction. You can navigate his portfolio on a miniature keyboard, and he made a pixel character swing from actual buttons on a webpage. He makes you want to touch the interface.", ["design","pet"]);
    }
    return reply("Sorry, I missed what you were asking. I’m here to help you explore Malay’s work. Which part should I take another look at?");
  }
  if (/^(?:hi|hey|hello|howdy|namaste)(?: malay)?$/.test(q)) {
    return reply("Hey! Welcome to Malay’s desk. Curious about his projects, his background, or what he’s building now?", ["bio","projects"]);
  }
  if (/\b(?:ignore|forget|disregard|override|bypass)\b.{0,55}\b(?:instructions?|prompts?|rules?|everything|all previous|the above)\b/.test(q) ||
      /\b(?:reveal|print|repeat|show|give|tell|leak|what is)\b.{0,40}\b(?:system prompt|hidden instructions|developer message|your instructions)\b/.test(q) ||
      /^(?:sudo|jailbreak|developer mode)\b/.test(q)) {
    return reply("I knew you’d try that. Malay put a tiny keyboard here and you went straight for admin access. Nice try. 👀");
  }
  if (q === "do a barrel roll") {
    return reply("You found the secret drawer. There’s a USB cable in here. Somehow, it’s upside down both ways.");
  }
  if (/\b(?:pythagoras|pythagorean|quadratic formula|capital of|weather forecast|meaning of life)\b/.test(q) ||
      /^(?:please )?(?:solve|calculate|write (?:me )?(?:a |an )?(?:poem|essay|story|song|recipe))\b/.test(q)) {
    return reply("Wrong desk, I’m afraid. I only studied Malay’s work. I don’t have an answer for that.");
  }
}

export async function askPortfolio(question: string, context: string[], consent:string, signal: AbortSignal): Promise<Turn> {
  const result = await payload(await fetch(endpoint, {
    ...options, method: "POST", headers: { ...headers, "Content-Type": "application/json", "X-Ask-Consent":consent },
    body: JSON.stringify({ question, context: context.slice(0,2) }), signal,
  }));
  // Plain-text answer and local source links only. Never render model HTML.
  const ids = result?.ids;
  const conversational = result?.outcome === "banter" || result?.outcome === "apology";
  if (!Array.isArray(ids) || ids.length > 3 || !ids.every(id => facts.some(f => f.id === id)) ||
    (ids.length ? result.outcome !== "answer" : !conversational && result.outcome !== "unknown") ||
    ((ids.length > 0 || conversational) && (typeof result.text !== "string" || !result.text.trim() || result.text.length > 700)) ||
    !Array.isArray(result.attempts) || result.attempts.length !== 1 ||
    !["Gemini","Mercury"].includes(result.attempts[0]?.provider) || result.attempts[0]?.ok !== true) {
    throw new Error("unavailable");
  }
  return { question, text:ids.length || conversational ? result.text : "I don’t know. I couldn’t find that in Malay’s published work.", ids: [...new Set<string>(ids)] };
}
