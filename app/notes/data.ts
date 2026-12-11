export const notes = [
  {
    slug: "one-local-gateway",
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
] as const;
