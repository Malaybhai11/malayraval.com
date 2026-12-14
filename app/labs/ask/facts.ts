import { githubFacts } from "./github";

// Live chat uses these facts and renders model answers as plain text.
export const facts = [
  { id: "bio", label: "About Malay", href: "/about/",
    text: "Malay Raval is a software developer from Jamnagar, India. He builds business software at Ledgion and works on open-source developer tools." },
  { id: "projects", label: "Selected work", href: "/#work",
    text: "Malay’s projects include KeyKing for AI routing, Marshell for coding agents, Ledgion for workplace and school operations, and Synapse OS for research." },
  { id: "keyking", label: "KeyKing", href: "/projects/keyking/",
    text: "KeyKing’s desktop gateway keeps provider keys encrypted on the user’s machine. Its SDK lets an app route AI requests without running the desktop gateway." },
  { id: "failover", label: "Inside provider failover", href: "/notes/keyking-provider-failover/",
    text: "When a provider rate-limits a request, KeyKing can try the next configured provider before the first streamed chunk. Once output starts, it reports errors instead of splicing together two answers." },
  { id: "marshell", label: "Marshell", href: "/projects/marshell/",
    text: "Malay is part of the team behind Marshell. It puts terminal-based coding agents in one workspace so developers can see which agent needs attention." },
  { id: "hrms", label: "From attendance to payroll", href: "/notes/from-attendance-to-payroll/",
    text: "Ledgion HRMS keeps original attendance evidence alongside payroll review, so a reviewer can trace a changed total back to the punch that affected it." },
  { id: "campus", label: "Ledgion Campus", href: "/projects/ledgion-campus/",
    text: "Ledgion Campus brings school attendance, exams and fee collection together. Staff can follow a fee payment through to its receipt." },
  { id: "synapse", label: "Synapse OS", href: "/projects/synapse/",
    text: "Synapse OS is a self-hosted research notebook for searching and working across PDFs, web pages, audio and video." },
  { id: "now", label: "Now", href: "/now/",
    text: "On his Now page, Malay describes work on payroll review, tracing KeyKing’s provider choices, and making coding agents easier to manage in Marshell." },
  { id: "contact", label: "Contact", href: "/#contact",
    text: "Malay lists his public email and professional profiles on this site. Use the contact section to get in touch." },
  ...githubFacts,
];

export const maxQuestion = 220;
export function validQuestion(q: unknown): q is string {
  return typeof q === "string" && q.trim().length >= 3 && q.length <= maxQuestion &&
    !/[\u0000-\u001f\u007f]|https?:\/\/|@|(?:sk-|sk_[a-z0-9]{16,}|gsk_|kk_vault_|bearer\s+|AIza[\w-]{20}|AQ\.[\w.-]{16})|\d{7,}/i.test(q);
}
