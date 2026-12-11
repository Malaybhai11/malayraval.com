import type { Metadata } from "next";
import Link from "next/link";
import { AttendanceDemo, FailoverDemo } from "./demos";

const description = "Try a KeyKing provider failover and a Ledgion attendance review, using sample data in your browser.";
export const metadata: Metadata = {
  title: "Labs",
  description,
  alternates: { canonical: "/labs/" },
  openGraph: { title: "Labs · Malay Raval", description, url: "/labs/" },
};

export default function LabsPage() {
  return (
    <main id="content" className="wrap detail labs-page">
      <Link className="breadcrumb text-link" href="/">← Home</Link>
      <header className="detail-header">
        <p className="eyebrow">Interactive experiments</p>
        <h1>Labs</h1>
        <p className="intro">Try a small piece of the work. Both demos run in your browser, with no sign-in, API key, or live employee data.</p>
      </header>
      <section id="keyking" className="lab-section" aria-labelledby="keyking-lab-heading">
        <div className="lab-heading"><p className="eyebrow">01 / Developer tools</p><h2 id="keyking-lab-heading">What happens after a 429?</h2></div>
        <p>Pick a provider scenario and follow the request. Try the healthy path, then see what changes when the primary fails or both providers are unavailable.</p>
        <FailoverDemo />
        <Link className="text-link lab-related" href="/notes/keyking-provider-failover/">Read how KeyKing handles a rate limit <span aria-hidden="true">↗</span></Link>
      </section>
      <section id="attendance" className="lab-section" aria-labelledby="attendance-lab-heading">
        <div className="lab-heading"><p className="eyebrow">02 / Business software</p><h2 id="attendance-lab-heading">From raw punches to review</h2></div>
        <p>Try a normal day, a late arrival, or an incomplete record. This simplified policy shows when to classify a day and when to leave it for a person to review.</p>
        <AttendanceDemo />
        <Link className="text-link lab-related" href="/projects/ledgion-hrms/">Read about Ledgion HRMS <span aria-hidden="true">↗</span></Link>
      </section>
    </main>
  );
}
