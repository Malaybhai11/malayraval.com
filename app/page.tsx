import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { email, github, linkedin } from "./data";
import { notes } from "./notes/data";
import { Work } from "./work";
import { LinkPreview } from "./link-preview";
import { FailoverDemo } from "./labs/demos";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <main id="content" className="wrap home">
      <section className="intro-section" aria-labelledby="name">
        <div className="identity">
          <Image src="/malay-raval.webp" alt="" width={64} height={64} className="portrait" loading="eager" />
          <div>
            <h1 id="name">Malay Raval</h1>
            <p className="identity-meta">Software developer <span aria-hidden="true">·</span> Jamnagar, India</p>
          </div>
        </div>
        <div className="bio">
          <p>I build software systems, not just code. At <LinkPreview href="https://ledgion.in/" slug="ledgion-hrms">Ledgion</LinkPreview>, I’m building software for teams that have outgrown spreadsheets.</p>
          <p>Outside that, I build the developer tools I want to use: <LinkPreview href="/projects/keyking/" slug="keyking">KeyKing</LinkPreview> for routing AI requests locally and <LinkPreview href="/projects/marshell/" slug="marshell">Marshell</LinkPreview> for keeping terminal-based coding agents together.</p>
        </div>
        <div className="social-links" aria-label="Find me elsewhere">
          <a href={github}>GitHub <span aria-hidden="true">↗</span></a>
          <a href={linkedin}>LinkedIn <span aria-hidden="true">↗</span></a>
          <a href={`mailto:${email}`}>Email <span aria-hidden="true">↗</span></a>
        </div>
      </section>

      <section id="work" className="section" aria-labelledby="work-heading">
        <div className="section-title">
          <h2 id="work-heading">Selected work</h2>
          <a className="text-link" href={github + "?tab=repositories"}>GitHub repos <span aria-hidden="true">↗</span></a>
        </div>
        <Work />
      </section>

      <section id="featured-lab" className="section" aria-labelledby="featured-lab-heading">
        <div className="section-title">
          <h2 id="featured-lab-heading">Try KeyKing failover</h2>
          <Link className="text-link" href="/labs/">All demos <span aria-hidden="true">→</span></Link>
        </div>
        <p className="lab-home-intro">See where a request goes when the first provider hits a rate limit.</p>
        <FailoverDemo />
      </section>

      <section id="notes" className="section" aria-labelledby="notes-heading">
        <div className="section-title">
          <h2 id="notes-heading">Build notes</h2>
          <Link className="text-link" href="/notes/">All notes <span aria-hidden="true">→</span></Link>
        </div>
        <ul className="note-list">
          {notes.map((note) => (
            <li key={note.slug}>
              <Link href={`/notes/${note.slug}/`} className="note-row">
                <span className="note-topic">{note.topic}</span>
                <span className="note-title">{note.title}</span>
                <span className="note-arrow" aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="about" className="section contact-section" aria-labelledby="contact-heading">
        <div id="contact" className="section-title"><h2 id="contact-heading">Get in touch</h2></div>
        <p>If you’re building a developer tool or trying to retire a spreadsheet your team depends on, I’d like to hear what’s getting in the way.</p>
        <a className="contact-link" href={`mailto:${email}`}>{email} <span aria-hidden="true">↗</span></a>
      </section>
    </main>
  );
}
