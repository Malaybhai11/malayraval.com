import type { Project } from "../data";

export type NoteFormat = "Ship note" | "Deep dive";

export const noteFormats = [
  { name: "Ship note", title: "Ship notes", description: "What changed and why it was worth shipping." },
  { name: "Deep dive", title: "Deep dives", description: "A closer look at one engineering decision at a time." },
] as const;

type Note = {
  slug: string;
  topic: string;
  format: NoteFormat;
  title: string;
  description: string;
  project?: Project["slug"];
  publishedAt?: string;
  publishedLabel?: string;
  includeKeyKingTrace?: boolean;
  links?: readonly { label: string; href: string }[];
  sections: readonly { heading: string; body: string }[];
};

export const notes: readonly Note[] = [
  {
    slug: "keyking-provider-failover",
    topic: "Developer tools",
    format: "Deep dive",
    title: "How KeyKing handles a provider rate limit",
    description: "What happens when the first provider says 429, and why the first streamed chunk is the cutoff.",
    project: "keyking",
    publishedAt: "2026-12-11",
    publishedLabel: "11 Dec 2026",
    includeKeyKingTrace: true,
    links: [
      { label: "Try the failover simulation", href: "/labs/#keyking" },
      { label: "Read the SDK failover test", href: "https://github.com/Malaybhai11/keyking/blob/main/apps/sdk/test/failover.test.ts" },
    ],
    sections: [
      {
        heading: "Put the fallback order in one place",
        body: "A rate limit used to be one more thing each app had to handle. With KeyKing’s Priority Ladder, the app calls the same interface and the SDK works down the provider-and-model pairs you configured. In the recorded test, OpenAI returns a simulated HTTP 429, so KeyKing tries Groq and the app receives a response from that second route.",
      },
      {
        heading: "Draw the line at the first chunk",
        body: "An upstream server can send successful headers and still fail before there is anything to show. For streaming, the SDK waits for the first chunk before handing that route to the caller. If an eligible failure happens before then, it can still try the next route. Once the caller starts receiving output, a later failure surfaces to the app rather than quietly stitching a second model’s answer onto the first.",
      },
      {
        heading: "Show which route actually answered",
        body: "Requested and served models can differ. The SDK reports the provider and model that answered alongside the attempts it made, so a developer can tell a recovered request from one that succeeded on the first try. The trace here uses mocked responses. It demonstrates routing behavior, not provider speed, availability, or cost.",
      },
    ],
  },
  {
    slug: "portfolio-preview-motion",
    topic: "Portfolio",
    format: "Ship note",
    title: "Project previews without the extra click",
    description: "The homepage now gives each project a quick look without making the link behave differently.",
    publishedAt: "2026-12-11",
    publishedLabel: "11 Dec 2026",
    links: [{ label: "See the portfolio", href: "/" }],
    sections: [
      {
        heading: "Give the project names something to show",
        body: "I kept the bio and project grid as they were. On a wider screen, hover over KeyKing, Marshell, or Ledgion in the bio and the link shows a real project screenshot and logo. The hover card can open above the link when there isn’t room below.",
      },
      {
        heading: "Keep the link a link",
        body: "Keyboard focus can show the same preview, Escape can dismiss it, and a tap can still go straight to the project. The tilt and drawn footer signature are small touches. Reduced-motion settings turn off the decorative movement without hiding content.",
      },
    ],
  },
  {
    slug: "one-local-gateway",
    format: "Deep dive",
    topic: "Developer tools",
    title: "Why put one local gateway in front of AI tools?",
    description: "A closer look at why KeyKing brings API keys and provider fallback into one place.",
    project: "keyking",
    sections: [
      {
        heading: "The problem is repeated setup",
        body: "Using several coding tools can mean maintaining a different list of credentials in each one. Change a provider and you have to remember which tools need updating. A local gateway moves that configuration to one place without asking those tools to become secret managers.",
      },
      {
        heading: "Keep provider choices out of the editor",
        body: "KeyKing is a local gateway for Claude Code, Codex and other OpenAI-compatible apps. It stores API keys encrypted and can fall back to another provider. The application can talk to the same gateway while the available providers change behind it.",
      },
    ],
  },
  {
    slug: "from-attendance-to-payroll",
    format: "Deep dive",
    topic: "Business software",
    title: "What gets lost between attendance and payroll",
    description: "Why Ledgion HRMS keeps the original attendance evidence in the same workspace as payroll review.",
    project: "ledgion-hrms",
    sections: [
      {
        heading: "A total isn’t the same as a record",
        body: "A payroll sheet may need a count of payable days, but a reviewer may need to know which punch changed the count. When attendance and salaries live in different spreadsheets, that review means switching files and reconstructing the inputs.",
      },
      {
        heading: "Let reviewers start with the evidence",
        body: "Ledgion HRMS puts attendance records and payroll workflows in the same workspace. Keeping the inputs visible makes the next question easier to answer: what happened that day, and does it need a correction before payroll is reviewed?",
      },
    ],
  },
];
