import type { Project } from "./data";

export const projectScreens = {
  keyking: {
    width: 1440, height: 990,
    alt: "KeyKing Desktop Priority Routing screen with an ordered list of provider and model rules.",
    caption: "KeyKing Desktop’s actual Priority Routing interface, captured locally with example rules and no API keys.",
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
