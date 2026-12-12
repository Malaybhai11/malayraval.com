import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { email, github, linkedin, origin } from "./data";
import { notes } from "./notes/data";
import { Work } from "./work";
import { LinkPreview } from "./link-preview";
import { FailoverDemo } from "./labs/demos";
import { Signature } from "./signature";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const profile = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: origin + "/",
  mainEntity: {
    "@type": "Person",
    name: "Malay Raval",
    jobTitle: "Software developer",
    url: origin + "/",
    image: origin + "/malay-raval.webp",
    homeLocation: { "@type": "Place", name: "Jamnagar, India" },
    sameAs: [github, linkedin],
  },
};

export default function Home() {
  return (
    <main id="content" className="wrap home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profile).replace(/</g, "\\u003c") }} />
      <section className="intro-section" aria-labelledby="name">
        <p className="identity-meta">Software developer <span aria-hidden="true">/</span> Jamnagar, India</p>
        <div className="seated-stage">
          <h1 id="name" className="seated-name">Malay Raval</h1>
          <span className="letter-contact" aria-hidden="true" />
          <Image className="seated-person" src="/malay-seated.webp"
            alt="An editorial portrait of Malay Raval in a white shirt and navy blazer, seated on his name"
            width={820} height={1230} sizes="(max-width: 600px) 144px, 235px" preload />
          <div className="seated-signature" aria-hidden="true"><Signature /></div>
        </div>
        <div className="bio">
          <p>At <LinkPreview href="https://ledgion.in/" slug="ledgion-hrms">Ledgion</LinkPreview>, I build tools for people who need to explain a payslip, trace a missed punch or find a school fee receipt.</p>
          <p>I also work on <LinkPreview href="/projects/keyking/" slug="keyking">KeyKing</LinkPreview> to route AI requests and <LinkPreview href="/projects/marshell/" slug="marshell">Marshell</LinkPreview> to keep my coding agents in one place.</p>
        </div>
        <div className="social-links">
          <Link href="/now/">What I’m working on <span aria-hidden="true">→</span></Link>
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
