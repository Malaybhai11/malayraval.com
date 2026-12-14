import type { Project } from "./data";

type Study = {
  role: string;
  contribution: string;
  decision: string;
  rationale: string;
  // Native screenshot coordinates for the detail shown alongside the decision.
  crop: [number, number, number, number];
  detail: string;
  outcome: string;
  proof?: { label: string; href: string };
};

export const studies: Record<Project["slug"], Study> = {
  keyking: {
    role: "Open-source developer",
    contribution: "I worked on the desktop gateway and SDK, then recorded a simulated rate limit to show exactly when the SDK changes providers.",
    decision: "Let developers set the order",
    rationale: "An automatic retry is hard to trust if you can’t predict where a request will go. The desktop app shows an ordered list of models with their providers. Dragging a row changes its priority.",
    crop: [98, 466, 546, 260],
    detail: "The first two positions in the routing ladder, each with a drag handle and model name.",
    outcome: "In my SDK test, OpenAI returned a simulated 429 and Groq answered the same request. Once a provider starts streaming, the SDK stops switching. A visible interruption is preferable to quietly joining two models’ answers.",
    proof: {label:"Read the failover test", href:"https://github.com/Malaybhai11/keyking/blob/main/apps/sdk/test/failover.test.ts"},
  },
  marshell: {
    role: "Developer on the Marshell team",
    contribution: "I worked on terminal rendering, detection of installed command-line tools and the desktop release workflow.",
    decision: "Give each agent a permanent place",
    rationale: "Tabs give one terminal more room. A grid gives each agent less space but keeps the other sessions in sight. Each pane carries its own session label so you can check where you’re typing.",
    crop: [209, 41, 410, 145],
    detail: "A terminal pane with its session label, working directory and prompt.",
    outcome: "The desktop workspace shows four live terminals at once. I moved the terminal styles into the component that needs them, so the terminal brings its layout with it when it loads.",
    proof: {label:"See my terminal change", href:"https://github.com/Marshell-Workspace/Marshell/commit/27a3ac16518d5336efd156c56ab9225e81992f72"},
  },
  "ledgion-hrms": {
    role: "Founder and developer at Ledgion",
    contribution: "I work on attendance review and payroll, including how HR staff trace a payable day back to its original punches.",
    decision: "Put pending work above the totals",
    rationale: "A payroll total looks final even when someone still needs to review a request. The overview leads with the next action. The ledger below pairs each month with a status so a draft is easy to distinguish from an approved run.",
    crop: [146, 290, 411, 212],
    detail: "Payroll ledger with a draft for November and approved runs for October and September.",
    outcome: "In the demo workspace, November is still a draft. A reviewer can check the underlying attendance before approving it. Try the interactive example to see how a missing punch changes the review while the original record stays intact.",
  },
  "ledgion-campus": {
    role: "Founder and developer at Ledgion",
    contribution: "I work on school operations software, including the path from fee collection to a receipt and the accounts ledger.",
    decision: "Keep the daily tasks in reach",
    rationale: "Recording a payment and checking the books happen at different speeds. Collect fees and Record expense sit above the balances. Less frequent accounting tools stay collapsed until someone needs them.",
    crop: [253, 318, 435, 177],
    detail: "Daily work area with separate Record expense and Collect fees buttons.",
    outcome: "Staff can collect a fee, issue a receipt and check the day book from the same workspace. The overview separates cash, cheques and bank balances so the person closing the desk can check what’s actually in the drawer.",
  },
  synapse: {
    role: "Open-source developer",
    contribution: "I implemented note exports and worked on how the notebook splits long documents for search and handles empty text.",
    decision: "Keep the source beside the answer",
    rationale: "A full-width chat leaves plenty of room for an answer but hides the reading list. The notebook gives sources, notes and conversation separate columns so the researcher can check an answer while writing.",
    crop: [543, 156, 417, 215],
    detail: "Notes column with a Write Note action and a generated note marked AI Generated.",
    outcome: "Researchers can distinguish generated notes from their own writing and take the work out of the notebook. My export service supports Markdown for editing, CSV for spreadsheets and JSON for other software.",
    proof: {label:"See my export code", href:"https://github.com/Malaybhai11/synapse/commit/2a5d1b80a3c109d7f0cf6052b0e80e296cc1eafb"},
  },
};
