"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { punchCases, reviewPunches, routes, routingTrace, type Route } from "./model";
import s from "./bench.module.css";

function CaseSwitches({ legend, cases, selected, choose }: {
  legend: string;
  cases: readonly { key: string; name: string }[];
  selected: string;
  choose: (index: number) => void;
}) {
  return (
    <fieldset className={s.switches}>
      <legend className="sr-only">{legend}</legend>
      {cases.map(({ key, name }, index) => (
        <label key={key}>
          <input type="radio" name={legend} checked={selected === key} onChange={() => choose(index)} />
          {name}
          <span aria-hidden="true">{String.fromCharCode(65 + index)}</span>
        </label>
      ))}
    </fieldset>
  );
}

function ModuleLabel({ number, slug, name }: { number: string; slug: string; name: string }) {
  return (
    <p className={s.label}>
      <span>{number} /</span>
      <Link href={"/projects/" + slug + "/"}>
        <img src={"/project-logos/" + slug + ".webp"} alt="" width="24" height="24" />{name}
      </Link>
    </p>
  );
}

export function SignalTracer() {
  const [route, setRoute] = useState<Route>("limited");
  const trace = routingTrace(route);
  // Start with a complete example. Changing the switch replays from step one.
  const [step, setStep] = useState(trace.length);
  const [run, setRun] = useState(0);
  const running = step < trace.length;
  const primary = trace[1];
  const fallback = trace[3];
  const last = trace[step - 1];

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setStep(n => n + 1), 440);
    return () => window.clearTimeout(timer);
  }, [step, run, running]);

  function replay(next: Route) {
    setRoute(next);
    setRun(n => n + 1);
    setStep(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? routingTrace(next).length : 1);
  }

  return (
    <section className={s.station} id="keyking" aria-labelledby="keyking-lab-heading">
      <div className={s.intro}>
        <ModuleLabel number="01" slug="keyking" name="KeyKing SDK" />
        <h2 id="keyking-lab-heading">What happens after a 429?</h2>
        <p>When an AI provider hits its rate limit, KeyKing can try a backup. Change the scenario to follow one request.</p>
      </div>
      <CaseSwitches legend="Provider scenario" cases={routes} selected={route} choose={i => replay(routes[i].key)} />
      <div className={s.stage}>
        <div className={s.machine}>
          <div className={s.face}>
            <i className={s.light} aria-hidden="true" />Signal tracer
            <span>Mock providers</span>
          </div>
          <div className={s.bezel}>
            <div className={s.screen}>
              <div className={s.readout}><span>Request 01</span><span>{step > 2 ? "02 attempts" : "01 attempt"}</span></div>
              <div className={s.plot} key={run} aria-hidden="true">
                <svg viewBox="0 0 500 170" fill="none" preserveAspectRatio="none">
                  <path className={s.guide} d="M14 56H210C266 56 221 118 282 118H485M170 56H485" />
                  <path className={s.signal} pathLength="1" d="M14 56H83L90 47L98 69L109 29L119 80L129 56H170" />
                  {step >= 2 && !fallback && <path className={s.signal} pathLength="1" d="M170 56H485" />}
                  {step >= 3 && <path className={s.signal} pathLength="1" d="M170 56H210C266 56 221 118 282 118H340" />}
                  {step >= 4 && <path className={s.signal} data-state={fallback.state} pathLength="1" d="M340 118H402L410 108L421 135L431 92L440 138L448 118H485" />}
                </svg>
                <span className={s.origin} />
                <span className={s.primary} data-state={step >= 2 ? primary.state : "idle"}>
                  <strong>{step >= 2 ? primary.code : "···"}</strong>Primary
                </span>
                <span className={s.backup} data-state={step >= 4 ? fallback.state : "idle"}>
                  <strong>{step >= 4 ? fallback.code : "–––"}</strong>Fallback
                </span>
                <span className={s.end} data-state={running ? "idle" : last.state} data-direct={!fallback} />
              </div>
              <div className={s.verdict} data-state={last.state}>
                <span aria-hidden="true">&gt;</span> {last.title}
              </div>
            </div>
          </div>
          <div className={s.deck}>
            <div className={s.logo}><img alt="" src="/project-logos/keyking.webp" width="36" height="32" />KeyKing</div>
            <i aria-hidden="true" />
            <button type="button" aria-disabled={running} onClick={() => { if (!running) replay(route); }}>
              <svg viewBox="0 0 12 14" aria-hidden="true"><path d="M1 1v12l10-6z" fill="currentColor" /></svg>
              {running ? "Routing…" : "Run request"}
            </button>
          </div>
        </div>
        <span role="status" className="sr-only">
          {running ? "Simulating request." : trace.map(t => t.title + ": " + t.detail).join(" ")}
        </span>
      </div>
      <div className={s.more}>
        <Link href="/notes/keyking-provider-failover/">How failover works ↗</Link>
        <details>
          <summary>Request steps</summary>
          <ol>
            {trace.slice(0, step).map(t => <li key={t.title}><b>{t.code}</b> {t.detail}</li>)}
          </ol>
        </details>
      </div>
    </section>
  );
}

export function Timecard() {
  const [selected, setSelected] = useState(0);
  const example = punchCases[selected];
  const result = reviewPunches(example.punches);

  return (
    <section className={s.station + " " + s.second} id="attendance" aria-labelledby="attendance-lab-heading">
      <div className={s.intro}>
        <ModuleLabel number="02" slug="ledgion-hrms" name="Ledgion HRMS" />
        <h2 id="attendance-lab-heading">From raw punches to review</h2>
        <p>Try a shift with a missing checkout. Should the software fill in the blank, or flag it for a person?</p>
      </div>
      <CaseSwitches legend="Punch scenario" cases={punchCases} selected={example.key} choose={setSelected} />
      <div className={s.stage}>
        <div className={s.stack}>
          <div className={s.paper}>
            <div className={s.paperTitle}><span>Timecard</span>Sample data</div>
            <div className={s.hours}>Shift 09:00–17:00 <span>10 min grace</span></div>
            <ul className={s.punches} aria-label="Captured timestamps">
              {[0,1,2].map(i => (
                <li key={i}><span>Scan 0{i + 1}</span>
                  {example.punches[i] ? <time>{example.punches[i]}</time> : <span aria-label="No scan">––:––</span>}
                </li>
              ))}
            </ul>
            <div className={s.response} role="status" aria-atomic="true">
              <strong key={example.key} data-state={result.state}>
                {result.code !== "Review" && result.code + " / "}{result.label}
              </strong>
              <p>{result.detail}</p>
            </div>
          </div>
        </div>
      </div>
      <div className={s.more}>
        <Link href="/projects/ledgion-hrms/">Explore Ledgion HRMS ↗</Link>
      </div>
    </section>
  );
}
