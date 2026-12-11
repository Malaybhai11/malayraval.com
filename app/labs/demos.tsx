"use client";

import { useEffect, useId, useState } from "react";
import { punchCases, reviewPunches, routes, routingTrace, type Route } from "./model";

export function FailoverDemo() {
  const [route, setRoute] = useState<Route>("limited");
  const [count, setCount] = useState(0);
  const [running, setRunning] = useState(false);
  const id = useId();
  const trace = routingTrace(route);

  useEffect(() => {
    if (!running) return;
    if (count >= trace.length) {
      const timer = window.setTimeout(() => setRunning(false), 0);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => setCount((value) => value + 1), 360);
    return () => window.clearTimeout(timer);
  }, [running, count, trace.length]);

  function run() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(trace.length);
      return;
    }
    setCount(1);
    setRunning(true);
  }

  return (
    <div className="demo-console">
      <div className="demo-toolbar"><span>KeyKing · Request trace</span><span className="demo-tag">Simulation</span></div>
      <div className="demo-controls">
        <label htmlFor={id}>Provider scenario</label>
        <select id={id} value={route} onChange={(event) => { setRunning(false); setCount(0); setRoute(event.target.value as Route); }}>
          {routes.map((option) => <option key={option.key} value={option.key}>{option.name}</option>)}
        </select>
        <button className="demo-run" type="button" onClick={run} disabled={running}>{running ? "Routing…" : count ? "Replay request" : "Run request"} <span aria-hidden="true">→</span></button>
      </div>
      {count ? (
        <ol className="demo-trace" aria-label="Request steps">
          {trace.slice(0, count).map((step) => (
            <li key={step.title}>
              <span className={`demo-code demo-state-${step.state}`}>{step.code}</span>
              <span><strong>{step.title}</strong><small>{step.detail}</small></span>
            </li>
          ))}
        </ol>
      ) : <p className="demo-idle">Choose a scenario and run one simulated API request.</p>}
      <p className="sr-only" role="status">{count === trace.length ? trace[trace.length - 1].detail : running ? "Simulating request." : ""}</p>
    </div>
  );
}

export function AttendanceDemo() {
  const id = useId();
  const [scenario, setScenario] = useState<(typeof punchCases)[number]["key"]>("paired");
  const [reviewed, setReviewed] = useState(false);
  const current = punchCases.find((item) => item.key === scenario) ?? punchCases[0];
  const result = reviewPunches(current.punches);

  return (
    <div className="demo-console demo-attendance">
      <div className="demo-toolbar"><span>Ledgion · Attendance review</span><span className="demo-tag">Sample data</span></div>
      <div className="demo-controls">
        <label htmlFor={id}>Punch scenario</label>
        <select id={id} value={scenario} onChange={(event) => { setReviewed(false); setScenario(event.target.value as typeof scenario); }}>
          {punchCases.map((option) => <option key={option.key} value={option.key}>{option.name}</option>)}
        </select>
        <button className="demo-run" type="button" onClick={() => setReviewed(true)}>Review punches <span aria-hidden="true">→</span></button>
      </div>
      <div className="demo-evidence">
        <p><strong>Sample shift</strong> 09:00–17:00 · 10 min grace</p>
        <ul aria-label="Captured timestamps">{current.punches.map((punch) => <li key={punch}><time>{punch}</time></li>)}</ul>
      </div>
      <div className="demo-review" role="status">
        {reviewed ? <><span className={`demo-code demo-state-${result.state}`}>{result.code}</span><span><strong>{result.label}</strong><small>{result.detail}</small></span></> : <span>Review the timestamps to see what the example policy returns.</span>}
      </div>
    </div>
  );
}
