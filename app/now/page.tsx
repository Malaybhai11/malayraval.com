import type { Metadata } from "next";
import Link from "next/link";

const description = "What Malay Raval is working on now across Ledgion, KeyKing, and Marshell.";

export const metadata: Metadata = {
  title: "Now",
  description,
  alternates: { canonical: "/now/" },
  openGraph: { title: "Now · Malay Raval", description, url: "/now/" },
};

export default function NowPage() {
  return (
    <main id="content" className="detail wrap">
      <Link className="text-link breadcrumb" href="/">← Home</Link>
      <header className="detail-header">
        <p className="eyebrow">Updated <time dateTime="2026-12-11">11 Dec 2026</time></p>
        <h1>What I’m working on now</h1>
        <p className="intro">A short snapshot of what’s on my desk in Jamnagar.</p>
      </header>
      <div className="note-prose">
        <section>
          <h2><Link className="text-link" href="/projects/ledgion-hrms/">Ledgion</Link></h2>
          <p>I’m working on the path from a raw attendance punch to a reviewed payroll. The part I care about right now is making it clear why a day was counted a certain way, so an HR team can fix it before payroll runs.</p>
        </section>
        <section>
          <h2><Link className="text-link" href="/projects/keyking/">KeyKing</Link></h2>
          <p>I’m making the SDK’s routing easier to understand. I recorded what a provider rate limit looks like in a test, then wrote about <Link className="text-link" href="/notes/keyking-provider-failover/">where automatic failover should stop</Link>.</p>
        </section>
        <section>
          <h2><Link className="text-link" href="/projects/marshell/">Marshell</Link></h2>
          <p>I’m exploring what makes several terminal-based coding agents feel like one workspace instead of a pile of windows.</p>
        </section>
      </div>
    </main>
  );
}
