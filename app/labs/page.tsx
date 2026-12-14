import type { Metadata } from "next";
import { AskMalay } from "./ask/panel";
import { SignalTracer, Timecard } from "./instruments";
import s from "./bench.module.css";

const description = "Trace a simulated AI provider failover with KeyKing, review sample Ledgion timecards and explore Malay Raval’s projects.";
export const metadata: Metadata = {
  title: "Labs",
  description,
  alternates: { canonical: "/labs/" },
  openGraph: { title: "Labs · Malay Raval", description, url: "/labs/" },
};

export default function LabsPage() {
  return (
    <main id="content" className={s.bench}>
      <header className={s.index}>
        <h1>Labs<span aria-hidden="true">.</span></h1>
        <nav aria-label="Experiments">
          <a href="#keyking"><span>01</span> KeyKing</a>
          <a href="#attendance"><span>02</span> Ledgion</a>
          <a href="#ask-malay"><span>03</span> Ask Malay</a>
        </nav>
      </header>
      <SignalTracer />
      <Timecard />
      <div className={s.chat}><AskMalay /></div>
    </main>
  );
}
