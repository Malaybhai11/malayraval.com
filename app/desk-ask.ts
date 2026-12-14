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

const comebacks = [
  "I tried to reproduce that roast. Works on your machine, apparently.",
  "You typed that on a keyboard the guy you’re roasting built for you. At least give him a star for hospitality.",
  "That roast has the same energy as a commit called “fix stuff”. What broke?",
  "I’ve seen more heat from a laptop with one Chrome tab open.",
  "I’ll put that in the backlog. Right under “make the tiny keyboard even tinier.”",
];

function comeback(q: string, recent: Turn[]): string | undefined {
  // Match a jab aimed at a person, leaving negations and specific bug reports alone.
  const statement = q.replace(/^(?:i think |i feel like |honestly |bro |lol |why |how come )+/, "");
  const jab = statement.match(/^(?:is |are )?(?:malay(?: raval)?|he|you|u) (?:is |are |s |re |r )?(.+)$/)?.[1];
  if (!jab) return;

  const judgment = jab.replace(/^(?:(?:something|kinda|kind of|sort of|pretty|such|really|so|very|absolutely|just|a|an|the|total|literally|fucking) )+/, "");
  if (!/^(?:sucks?|trash|garbage|dumb|stupid|idiot|loser|useless|overrated|fraud|pathetic|terrible|awful|bad|worst|incompetent|mid|clown|noob|lame|crap|can t code|cannot code|can t even code)(?: (?:at coding|at programming|engineer|developer|dev|programmer|coder|person|lol|lmao|bro|ever))*$/.test(judgment)) return;

  const choices = [...comebacks];
  if (jab.includes("something bad")) {
    choices.unshift("“Something bad”? Incredible. You’ve managed to write a bug report with zero steps to reproduce and still make it personal.");
  } else if (/\b(?:code|coding|programmer|engineer|dev|developer|coder)\b/.test(judgment)) {
    choices.unshift("You came all the way to a developer’s portfolio to call him bad at coding. On a tiny computer he coded. I’ll give you a second.");
  }
  return choices.find(line => !recent.some(turn => turn.text === line));
}

export function deskReply(question: string, recent: Turn[] = []): Turn | undefined {
  const output = terminalReply(question);
  if (output) return {question, text:output, ids:[], terminal:true};
  const q = question.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const reply = (text: string, ids: string[] = []): Turn => ({question, text, ids});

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
  if (/\b(?:roast|insult|mock|make fun of) (?:malay|him|your creator|your maker)\b/.test(q) ||
      /\b(?:bad|worst|negative|embarrassing) (?:things?|stuff|facts?) about (?:malay|him|you)\b/.test(q)) {
    return reply("Malay built an entire computer just to put a text box on his website. I’m the text box. I think about this a lot.");
  }
  // Keep specific product feedback in the normal portfolio conversation.
  if (/\b(?:keyking|key king|marshell|ledgion|synapse|hrms|campus)\b/.test(q)) return;
  const roast = comeback(q, recent);
  if (roast) return reply(roast);
  if (/\b(?:pythagoras|pythagorean|quadratic formula|capital of|weather forecast|meaning of life)\b/.test(q) ||
      /^(?:please )?(?:solve|calculate|write (?:me )?(?:a |an )?(?:poem|essay|story|song|recipe))\b/.test(q)) {
    return reply("Wrong desk, I’m afraid. I only studied one subject: Malay’s work. Want to quiz me on KeyKing?", ["keyking"]);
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
    !["Gemini","Mercury"].includes(result.attempts[0]?.provider) || result.attempts[0]?.ok !== true) {
    throw new Error("unavailable");
  }
  return { question, text:ids.length ? result.text : "That page is missing from my little filing cabinet. Ask me about Malay’s projects, background or current work.", ids: [...new Set<string>(ids)] };
}
