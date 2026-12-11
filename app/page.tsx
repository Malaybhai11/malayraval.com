import type { Metadata } from "next";
import { github, linkedin } from "./data";
import { Work } from "./work";

export const metadata: Metadata = { alternates:{canonical:"/"} };

function Drawing() {
  return <figure className="drawing" aria-hidden="true">
    <div className="drawing-label"><span>FIG. 01</span><span>FROM INPUT TO OUTPUT</span></div>
    <svg viewBox="0 0 440 310" fill="none">
      <defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0v20" fill="none" stroke="#315087" strokeWidth=".65"/></pattern><marker id="tip" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="m0 0 6 3-6 3" fill="none" stroke="#aaccff" strokeWidth="1"/></marker></defs>
      <rect width="440" height="310" fill="url(#grid)"/>
      <g stroke="#7399dc" strokeWidth="1"><path d="M22 48V24h24m348 0h24v24m0 214v24h-24m-348 0H22v-24"/><path d="M61 154h61m205 0h61M220 27v44m0 168v43" strokeDasharray="3 5"/><circle cx="219" cy="155" r="111" strokeDasharray="3 5" opacity=".45"/></g>
      <g stroke="#aaccff" strokeWidth="1.2"><path d="m219 72 100 55-100 56-100-56 100-55Z" fill="#214d99"/><path d="m119 127 100 56 100-56v38l-100 56-100-56v-38Z" fill="#193b79"/><path d="m119 165 100 56 100-56v32l-100 56-100-56v-32Z" fill="#132c5b"/><path d="M219 183v70m-70-107 70-39 70 39m-115 14 45-25 45 25M91 94h45l32 18m122 100 34 18h48" strokeOpacity=".77"/><path d="M60 155h50m218 0h50" markerEnd="url(#tip)"/></g>
      <path d="m219 107 32 18-32 18-32-18 32-18Z" fill="#efbe57" stroke="#ffe6ab"/>
      <g fill="#efbe57"><circle cx="60" cy="155" r="4"/><circle cx="388" cy="155" r="4"/><circle cx="91" cy="94" r="3"/><circle cx="372" cy="230" r="3"/></g>
      <g fill="#b7cefa" fontFamily="monospace" fontSize="10" letterSpacing="1"><text x="43" y="179">IN</text><text x="372" y="179">OUT</text><text x="42" y="67">01 // INPUT</text><text x="307" y="260">03 // RESULT</text><text x="157" y="51">02 // SYSTEM</text></g>
    </svg>
    <figcaption><span>MR / WORKING DRAWINGS</span><span>NOT TO SCALE</span></figcaption>
  </figure>;
}

export default function Home() {
  return <main id="content">
    <section className="hero wrap" id="top" aria-labelledby="hero-heading">
      <div className="hero-copy">
        <p className="eyebrow"><span className="pin"/> SOFTWARE DEVELOPER <span className="sep">/</span> JAMNAGAR, IN</p>
        <h1 id="hero-heading">Software systems,<br/>not just <em>code.</em></h1>
        <p className="intro">I’m Malay Raval, founder of Ledgion. I build tools for developers and software for teams moving beyond spreadsheets.</p>
        <div className="hero-actions"><a className="primary" href="#work">Explore my work <span aria-hidden="true">↓</span></a><a className="text-link" href={github}>GitHub <span aria-hidden="true">↗</span></a></div>
      </div>
      <Drawing/>
    </section>
    <section id="work" className="section wrap" aria-labelledby="work-heading">
      <p className="eyebrow">01 <span className="sep">/</span> PROJECT INDEX</p>
      <div className="section-title"><h2 id="work-heading">Selected work<span>.</span></h2><p>From AI gateways to school finance.</p></div>
      <Work/>
    </section>
    <section id="about" className="section about wrap" aria-labelledby="about-heading">
      <div><p className="eyebrow">02 <span className="sep">/</span> ABOUT</p><h2 id="about-heading">Where I focus<span>.</span></h2></div>
      <div className="about-body"><p>I started Ledgion to build software around the work people already do. With HRMS and Campus, that means attendance, payroll and school operations. With KeyKing and Marshell, it means making day-to-day developer tooling easier to live with.</p><p>I like projects where the hard part is making the system make sense, not just shipping another screen.</p><a className="text-link" href="https://ledgion.in">Visit Ledgion <span aria-hidden="true">↗</span></a></div>
    </section>
    <section id="contact" className="contact wrap" aria-labelledby="contact-heading">
      <div><p className="eyebrow">03 <span className="sep">/</span> CONTACT</p><h2 id="contact-heading">Let’s talk<span>.</span></h2><p>Tell me what you’re building or what keeps getting in the way.</p></div>
      <div className="contact-links"><a className="primary" href="mailto:malay@ledgion.in">malay@ledgion.in <span aria-hidden="true">↗</span></a><a className="text-link" href={linkedin}>LinkedIn <span aria-hidden="true">↗</span></a></div>
    </section>
  </main>;
}
