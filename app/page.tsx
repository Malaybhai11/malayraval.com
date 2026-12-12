import type { Metadata } from "next";
import Link from "next/link";
import { email, github, linkedin } from "./data";
import { jsonLd, profilePage } from "./profile";
import { notes } from "./notes/data";
import { Work } from "./work";
import { LinkPreview } from "./link-preview";
import { FailoverDemo } from "./labs/demos";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <main id="content" className="wrap home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(profilePage("/")) }} />
      <section className="intro-section" aria-labelledby="name">
        <div className="identity">
          <p className="identity-meta">Software developer <span aria-hidden="true">/</span> Jamnagar, India</p>
          <h1 id="name">Malay Raval</h1>
        </div>
        <p className="manifesto">I like software that <em>shows its work.</em></p>
        <p className="bio">
          I build <LinkPreview href="https://ledgion.in/" slug="ledgion-hrms">Ledgion</LinkPreview> to help HR teams explain a payslip down to the original punch.{" "}
          <LinkPreview href="/projects/keyking/" slug="keyking">KeyKing</LinkPreview> tells me which AI provider answered.{" "}
          <LinkPreview href="/projects/marshell/" slug="marshell">Marshell</LinkPreview> lets me watch my coding agents work side by side.
        </p>
        <div className="social-links">
          <Link href="/labs/#ask-malay">Ask Malay <span aria-hidden="true">→</span></Link>
          <Link href="/about/">About me <span aria-hidden="true">→</span></Link>
          <Link href="/now/"><span className="now-long">What I’m working on</span><span className="now-short">Now</span> <span aria-hidden="true">→</span></Link>
          <a href={github}>GitHub <span aria-hidden="true">↗</span></a>
          <a href={linkedin}>LinkedIn <span aria-hidden="true">↗</span></a>
        </div>
      </section>

      <section id="work" className="section" aria-labelledby="work-heading">
        <Work />
      </section>

      <section id="featured-lab" className="section split" aria-labelledby="featured-lab-heading">
        <div>
          <h2 id="featured-lab-heading">Try KeyKing failover</h2>
          <p className="lab-home-intro">What happens when a provider hits a rate limit? Follow a request through the SDK without using a real API key.</p>
          <Link className="text-link" href="/labs/">All demos <span aria-hidden="true">→</span></Link>
        </div>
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
              <Link href={"/notes/" + note.slug + "/"} className="note-row">
                <span className="note-topic">{note.topic}</span>
                <span className="note-title">{note.title}</span>
                <span className="note-arrow" aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="about" className="section split contact-section" aria-labelledby="contact-heading">
        <h2 id="contact-heading">Get in touch</h2>
        <div id="contact">
          <p>Which tool do you keep open all day? What do you wish it did differently? I’d love to hear about it.</p>
          <a className="contact-link" href={"mailto:" + email}>{email} <span aria-hidden="true">↗</span></a>
        </div>
      </section>
    </main>
  );
}
