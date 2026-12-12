import type { Project } from "./data";

export const projectScreens = {
  keyking: {
    width: 940, height: 370,
    alt: "KeyKing SDK trace showing a rate-limited OpenAI request falling back to Groq and returning a response.",
    caption: "Recorded SDK test with mock providers. The model names are historical examples, not a list of available routes.",
  },
  marshell: {
    width: 1232, height: 694,
    alt: "Marshell workspace showing four Claude Code terminals side by side.",
    caption: "Marshell desktop workspace with four agent terminals.",
  },
  "ledgion-hrms": {
    width: 1366, height: 837,
    alt: "Ledgion HRMS Work overview, with a review action and a monthly payroll ledger.",
    caption: "Ledgion HRMS work overview in a demo workspace with sample data.",
  },
  "ledgion-campus": {
    width: 1366, height: 860,
    alt: "Ledgion Campus accounting overview with fee collection, expenses and recorded funds.",
    caption: "Ledgion Campus accounting demo, captured locally with sample data.",
  },
  synapse: {
    width: 1440, height: 813,
    alt: "Synapse notebook with sources, generated notes and a conversation alongside them.",
    caption: "Synapse research notebook, from the project’s own documentation.",
  },
} satisfies Record<Project["slug"], { width: number; height: number; alt: string; caption: string }>;

export function projectScreenPath(slug: Project["slug"]) {
  return `/project-screens/${slug}.webp`;
}
