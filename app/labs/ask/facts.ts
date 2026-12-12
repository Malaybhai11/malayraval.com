// Only public, hand-reviewed copy and relative source links can reach an answer.
// Provider output is a short list of IDs, never rendered text or HTML.
export const facts = [
  { id: "bio", label: "About Malay", href: "/about/", tags: "who about intro background city located location live where based from india jamnagar developer software",
    text: "Malay Raval is a software developer from Jamnagar, India. He builds business software at Ledgion and works on open-source developer tools." },
  { id: "projects", label: "Selected work", href: "/#work", tags: "portfolio projects project built builds build work works products tools open source",
    text: "Malay’s projects include KeyKing for AI routing, Marshell for coding agents, Ledgion for workplace and school operations, and Synapse OS for research." },
  { id: "keyking", label: "KeyKing", href: "/projects/keyking/", tags: "keyking key king sdk ai gateway local desktop vault encrypted keys routing api",
    text: "KeyKing’s desktop gateway keeps provider keys encrypted on the user’s machine. Its SDK lets an app route AI requests without running the desktop gateway." },
  { id: "failover", label: "Inside provider failover", href: "/notes/keyking-provider-failover/", tags: "429 limit limits rate limited fallback failover switch switches retry streaming stream chunk routing",
    text: "When a provider rate-limits a request, KeyKing can try the next configured provider before the first streamed chunk. Once output starts, it reports errors instead of splicing together two answers." },
  { id: "marshell", label: "Marshell", href: "/projects/marshell/", tags: "marshell coding agents terminal terminals workspace command line",
    text: "Malay is part of the team behind Marshell. It puts terminal-based coding agents in one workspace so developers can see which agent needs attention." },
  { id: "hrms", label: "From attendance to payroll", href: "/notes/from-attendance-to-payroll/", tags: "hrms salary payroll attendance payslip pay punch punches ledgion",
    text: "Ledgion HRMS keeps original attendance evidence alongside payroll review, so a reviewer can trace a changed total back to the punch that affected it." },
  { id: "campus", label: "Ledgion Campus", href: "/projects/ledgion-campus/", tags: "campus school student education fees fee finance receipt exams ledgion",
    text: "Ledgion Campus brings school attendance, exams and fee collection together. Staff can follow a fee payment through to its receipt." },
  { id: "synapse", label: "Synapse OS", href: "/projects/synapse/", tags: "synapse notebook research self hosted pdf documents audio video",
    text: "Synapse OS is a self-hosted research notebook for searching and working across PDFs, web pages, audio and video." },
  { id: "now", label: "Now", href: "/now/", tags: "currently current lately recently now working focus next",
    text: "On his Now page, Malay describes work on payroll review, tracing KeyKing’s provider choices, and making coding agents easier to manage in Marshell." },
  { id: "contact", label: "Contact", href: "/#contact", tags: "contact reach email hire collaborate linkedin github",
    text: "Malay lists his public email and professional profiles on this site. Use the contact section to get in touch." },
];

export const maxQuestion = 220;
export function validQuestion(q: unknown): q is string {
  return typeof q === "string" && q.trim().length >= 3 && q.length <= maxQuestion &&
    !/[\u0000-\u001f\u007f]|https?:\/\/|@|(?:sk-|gsk_|kk_vault_|bearer\s+)|\d{7,}/i.test(q);
}

export function localMatches(question: string): string[] {
  const terms = new Set(question.toLowerCase().match(/[a-z0-9]+/g));
  if (/\b(age|birthday|private|password|family|wife|address|income|phone|religion|politics|secret|earnings|net worth)\b/i.test(question)) return [];
  const ranked = facts.map(f => ({
    id: f.id, score: f.tags.split(" ").reduce((n, term) => n + (terms.has(term) ? 1 : 0), 0),
  })).filter(f => f.score > 0).sort((a, b) => b.score - a.score);
  if (!ranked.length) return [];
  // Answer one focused question. If Ledgion alone was requested, show both products.
  if (terms.has("ledgion") && ranked[0].score === 1) return ["hrms", "campus"];
  if (terms.has("keyking") && /\b(limit|429|fallback|failover|streaming|rate)\b/i.test(question)) return ["failover"];
  if (terms.has("marshell")) return ["marshell"];
  if (terms.has("keyking")) return ["keyking"];
  if (terms.has("synapse")) return ["synapse"];
  if (terms.has("working") && terms.has("on")) return ["now"];
  return [ranked[0].id];
}
