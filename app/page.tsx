import type { Metadata } from "next";
import Link from "next/link";
import { MailPill, DeskIcons, Workstation } from "./desk";
import "./folio.css";
import { email, github, linkedin } from "./data";
import { jsonLd, profilePage } from "./profile";
import { notes } from "./notes/data";
import { ProjectViewer } from "./project-viewer";
import { Work } from "./work";
import { LinkPreview } from "./link-preview";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <main id="content" className="wrap home folio">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(profilePage("/")) }} />
      <MailPill />
      <section className="desk-intro" aria-labelledby="name">
        <p className="desk-role">Software developer <span>·</span> Founder of Ledgion</p>
        <p className="desk-lead">Want to know what I build?<br /><span>Ask my desk.</span></p>
        <p className="desk-caption"><span>I build developer tools and business software.{" "}<a href="#projects">See case studies ↓</a></span>
          <span id="desk-privacy">AI chat may retain questions. Leave out private details.</span></p>
        <div className="desk-stage">
          <Workstation />
          <span className="desk-scrawl" aria-hidden="true">
            <span>Try KeyKing</span><span>Tap to type</span>
            <svg viewBox="0 0 102 46" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
              <path pathLength="1" d="M3 2c14 39 62 39 56 19-6-23-33 28 38 17m-10-7 11 7-12 6"/>
            </svg>
          </span>
          <Link href="/about/" className="desk-badge">
            Hi, I’m <h1 id="name">Malay Raval</h1>
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <a className="desk-down" href="#about" aria-label="More about me">↓</a>
      </section>

      <section id="about" className="desk-story" aria-label="What I build">
        <p className="desk-hint">What I build</p>
        <p className="desk-statement">
          I build <LinkPreview href="https://ledgion.in/" slug="ledgion-hrms">Ledgion</LinkPreview> to help HR teams explain a payslip.{" "}
          <LinkPreview href="/projects/keyking/" slug="keyking">KeyKing</LinkPreview> shows which AI provider answered.{" "}
          <LinkPreview href="/projects/marshell/" slug="marshell">Marshell</LinkPreview> puts coding agents side by side.
        </p>
        <div className="social-links">
          <Link href="/labs/#ask-malay">Ask Malay <span aria-hidden="true">→</span></Link>
          <Link href="/about/">About me</Link>
          <a href={github}>GitHub <span aria-hidden="true">↗</span></a>
          <a href={linkedin}>LinkedIn <span aria-hidden="true">↗</span></a>
        </div>
      </section>

      <section id="work" className="section desk-show" aria-labelledby="viewer-heading">
        <h2 id="viewer-heading">From my desktop <span>to yours.</span></h2>
        <ProjectViewer />
      </section>

      <section id="projects" className="section" aria-labelledby="work-heading">
        <Work />
      </section>

      <section id="notes" className="section" aria-labelledby="notes-heading">
        <div className="section-title">
          <h2 id="notes-heading">Build notes</h2>
          <Link className="text-link" href="/notes/">All notes <span aria-hidden="true">→</span></Link>
        </div>
        <ul className="note-list">
          {notes.map((note) => (
            <li key={note.slug}>
              <Link href={"/notes/" + note.slug + "/"} className="note-row">
                <span className="note-topic">{note.topic}</span>
                <span className="note-title">{note.title}</span>
                <span className="note-arrow" aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="contact" className="section desk-contact" aria-labelledby="contact-heading">
        <h2 id="contact-heading">What’s on <span>your desktop?</span></h2>
        <p>Tell me about the tool you keep open all day, and what you wish it did differently.</p>
        <DeskIcons />
        <div>
          <a className="contact-link" href={"mailto:" + email}>{email} <span aria-hidden="true">↗</span></a>
        </div>
      </section>
    </main>
  );
}
