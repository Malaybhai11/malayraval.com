// Reviewed public projects and merged contributions. Keep source URLs out of the prompt.
function repo(id: string, name: string, text: string) {
  return {id, label:name, href:"https://github.com/Malaybhai11/" + name, text};
}

export const githubFacts = [
  repo("founder", "Malaybhai11", "Malay Raval founded Ledgion in Jamnagar, India. He builds developer tools and business software. His GitHub profile lists TypeScript, Rust, Tauri and Python."),
  repo("design", "malayraval.com", "Malay’s interaction design shines on this portfolio. He turned navigation into a miniature computer with a playable keyboard. Type a project to open it, ask a question to expand the sunset monitor, or try ls -a to find a hidden terminal. The same interface rewards curiosity and gets visitors to the work."),
  repo("pet", "web-slinger-pet", "Web-Slinger Pet turns the actual buttons, headings and cards on a page into anchor points for a swinging pixel character. Malay used TypeScript, Canvas 2D and Verlet rope physics with zero runtime dependencies. Take control and the autonomous animation resumes after four seconds."),
  repo("gateway", "keyking", "KeyKing connects Claude Code, Codex and OpenAI-compatible apps to a local AI gateway with encrypted keys and automatic provider fallback. A simulated HTTP 429 test demonstrates recovery."),
  repo("research", "synapse", "Synapse OS is a self-hosted AI notebook. It lets you search PDFs, websites, audio and video by meaning, ask questions, make notes and generate podcast episodes from the research."),
  repo("aavaran", "SIH2026-AAVARAN-26171", "Aavaran tackles SIH 2026 problem 26171 on privacy for browser agents. On-device models redact faces and personal data in screenshots and text. A remote model can act on placeholders while the browser substitutes the real details locally using WebGPU or WASM."),
  repo("carbonx", "SIH2025-CarbonX", "CarbonX is a Smart India Hackathon 2025 project for measuring, reporting and verifying blue carbon. It combines mobile field uploads, blockchain records, tokenized credits and a Next.js admin interface."),
  repo("ideon", "IdeonIDE", "Ideon is an experimental browser IDE built by two students. It combines real-time collaboration, AI assistance and in-browser execution through WebContainers."),
  repo("pdf", "pdf-organiser", "A Tauri, React and TypeScript desktop tool for batching PDFs by customer, previewing pages and exporting merged files from a queue."),
  repo("parts", "auto-parts-tracker", "A mobile-first workshop app links barcode scans to repair orders and caches scans offline. It uses Next.js, Supabase and ZXing."),
  repo("business", "biz-tracker", "Biz Tracker is a Next.js dashboard for small businesses such as restaurants and dairies. It covers inventory, expiry tracking, kitchen displays, delivery and sales analytics."),
  repo("domain", "domainlens", "DomainLens brings DNS, TLS, redirects and site health diagnostics into a Next.js dashboard."),
  repo("shieldify", "VikasSaptah2025-Shieldify", "Shieldify is a web application firewall project for Vikas Saptah 2025. It uses a reverse proxy to filter malicious HTTP requests."),
  repo("dsa", "DSA-In-Public", "Malay practices data structures and algorithms in C++ in public, organizing solutions around patterns and complexity, including arrays, strings, recursion, sorting and binary search."),
  repo("airavat", "airavat-security-services-website", "The Airavat Security Services site for Jamnagar pairs Next.js project listings with an admin panel for customer inquiries."),
  repo("airavat-original", "Airavat-Security-Service", "A second public Airavat Security Service repository documents the Next.js admin and inquiry management features."),
  repo("vold", "vold", "A Next.js site for Vold Energy Drink with separate flows for individual orders, bulk orders and distributors."),
  repo("drinkit", "dwarkadhish-drinkit", "A product site with a product showcase, group and donation information, and an About section."),
  repo("attendance", "Attendance_App", "Attendance App has employee profiles, camera management and a review area for unknown detections."),
  repo("skills", "SkillSync", "SkillSync outlines a personalized learning dashboard with goals, daily tasks, a Pomodoro timer and progress charts."),
  repo("skills-chat", "skill_sync_nextjs", "The Next.js SkillSync project includes sign-up, login and a chat interface."),
  repo("sheets", "SHEETS_TO_WHATSAPP", "A Next.js file upload interface that hands a document to an n8n workflow and displays its response."),
  repo("dairy", "Whatsapp_bot_professional", "A WhatsApp bot for dairy businesses handles registration, milk orders and bills. Admins can manage pricing and production, with records stored in MongoDB."),
  repo("anant", "Malaybhai11.ANANT-INSTITUTE.", "A static website for Anant Institute presents tutoring information, achievements and a photo gallery."),
  repo("earlier", "personal-portfolio", "Malay’s earlier portfolio used Next.js with separate hero, about and pricing components."),
  {id:"theme", label:"Mountain Onsen · Kana Dojo", href:"https://github.com/lingdojo/kana-dojo/pull/17445", text:"Malay contributed the Mountain Onsen theme to Kana Dojo, a Japanese learning platform. The project merged his theme. This is a concrete example of visual design for an existing product."},
  {id:"toast", label:"Robot Toast playground", href:"https://github.com/Pratham2703005/robot-toast/pull/9", text:"Malay added a Tailwind className demo to the Robot Toast playground so developers can see styling in action. The change was merged."},
  {id:"graphpilot", label:"GraphPilot", href:"https://github.com/graphpilot-oss/graphpilot/pull/89", text:"Malay contributed a merged dependency security fix to GraphPilot, a tool that maps code relationships for coding agents."},
  {id:"tabs", label:"Tab Wise", href:"https://github.com/Sid-1819/tab-wise/pull/22", text:"Malay contributed support for 35 more popular sites to Tab Wise’s domain list. The browser extension merged his change."},
];
