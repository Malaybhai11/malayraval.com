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

function Portrait() {
  return (
    <div className="portrait-stack" aria-hidden="true">
      <div className="print">
        <Image src="/malay-raval.webp" alt="" width={192} height={192} loading="eager" />
        <Signature />
      </div>
      <svg className="postmark" viewBox="0 0 195 108" fill="none" stroke="currentColor">
        <defs>
          <path id="postmark-top" d="M 11,54 A 43,43 0 0,1 97,54" />
          <path id="postmark-bottom" d="M 4,54 A 50,50 0 0,0 104,54" />
        </defs>
        <circle cx="54" cy="54" r="52" strokeWidth="2" />
        <circle cx="54" cy="54" r="36" />
        <text stroke="none" fill="currentColor" textAnchor="middle" fontSize="11" letterSpacing="2.5">
          <textPath href="#postmark-top" startOffset="50%">JAMNAGAR</textPath>
          <textPath href="#postmark-bottom" startOffset="50%">INDIA</textPath>
        </text>
        <g strokeWidth="2" strokeLinecap="round">
          <path d="M40 56a14 14 0 0 1 28 0M29 56h50M33 62h42M39 68h30M47 74h14M54 36v-7M43 39l-4-6M65 39l4-6M35 46l-5-3M73 46l5-3" />
          {[39, 49, 59, 69].map(y => <path key={y} d={"M98 "+y+"c32-16 51 16 94 0"} />)}
        </g>
      </svg>
    </div>
  );
}

export default function Home() {
  return (
    <main id="content" className="wrap home">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profile).replace(/</g, "\\u003c") }} />
      <section className="intro-section" aria-labelledby="name">
        <div className="identity">
          <p className="identity-meta">Software developer <span aria-hidden="true">/</span> Jamnagar, India</p>
          <h1 id="name">Malay Raval</h1>
        </div>
        <Portrait />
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
