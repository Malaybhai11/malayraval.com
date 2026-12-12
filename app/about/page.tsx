import type { Metadata } from "next";
import Link from "next/link";
import { github, linkedin } from "../data";
import { jsonLd, profilePage } from "../profile";

const title = "About Malay Raval · Software developer in Jamnagar, India";
const description = "I’m Malay Raval, a software developer from Jamnagar, India. I build software at Ledgion and work on the open-source developer tools KeyKing and Marshell.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/about/" },
  openGraph: {
    type: "profile",
    title,
    description,
    url: "/about/",
    firstName: "Malay",
    lastName: "Raval",
    images: [{ url: "/social.png", width: 1200, height: 630, alt: "Malay Raval · Developer tools and business software" }],
  },
};

export default function AboutPage() {
  return (
    <main id="content" className="detail wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(profilePage("/about/")) }} />
      <Link className="text-link breadcrumb" href="/">← Home</Link>
      <header className="detail-header">
        <p className="eyebrow">About</p>
        <h1>Malay Raval</h1>
        <p className="intro">I’m a software developer from Jamnagar, India. I build business software at <a className="text-link" href="https://ledgion.in/">Ledgion</a> and work on open-source tools for developers.</p>
        <div className="hero-actions" style={{marginTop:"1rem"}}>
          <Link className="primary" href="/labs/#ask-malay">Ask about my work →</Link>
          <span className="eyebrow">Powered by KeyKing SDK</span>
        </div>
      </header>
      <div className="note-prose">
        <section>
          <h2>Why did this payslip change?</h2>
          <p>That’s the question I want <Link className="text-link" href="/projects/ledgion-hrms/">Ledgion HRMS</Link> to answer. If a day looks wrong, the reviewer should be able to <Link className="text-link" href="/notes/from-attendance-to-payroll/">trace it back to the original attendance punch</Link>. In <Link className="text-link" href="/projects/ledgion-campus/">Ledgion Campus</Link>, the same idea applies to a school fee and its receipt.</p>
        </section>
        <section>
          <h2>When a model hits a rate limit</h2>
          <p>I work on <Link className="text-link" href="/projects/keyking/">KeyKing</Link>, a desktop gateway and SDK for routing AI requests. A small detail matters here: the SDK can try another provider before the first piece of an answer arrives. I wrote about <Link className="text-link" href="/notes/keyking-provider-failover/">why it stops switching once the answer starts</Link>.</p>
        </section>
        <section>
          <h2>Four terminals, one workspace</h2>
          <p>I’m part of the team behind <Link className="text-link" href="/projects/marshell/">Marshell</Link>. I use it to keep coding agents side by side so I can see which one needs my attention. The <a className="text-link" href="https://github.com/Marshell-Workspace/Marshell">open-source edition</a> is on GitHub.</p>
        </section>
      </div>
      <nav className="hero-actions" aria-label="My profiles and current work">
        <a className="text-link" href={github} rel="me">GitHub · Malaybhai11 <span aria-hidden="true">↗</span></a>
        <a className="text-link" href={linkedin} rel="me">LinkedIn <span aria-hidden="true">↗</span></a>
        <Link className="text-link" href="/now/">What I’m working on <span aria-hidden="true">→</span></Link>
      </nav>
    </main>
  );
}
