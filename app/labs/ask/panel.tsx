"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { facts, maxQuestion, validQuestion } from "./facts";
import type { Answer } from "./lookup";
import styles from "./panel.module.css";

const prompts = ["How does KeyKing handle a rate limit?", "Who is Malay?", "Why build Ledgion?", "What is Marshell?"];
const discover = process.env.NEXT_PUBLIC_ASK_LIVE === "1";

function preview(question: string, signal: AbortSignal): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const worker = new Worker("/ask-malay-demo.js");
    function cleanup() {
      signal.removeEventListener("abort", cancel);
      worker.terminate();
    }
    function cancel() { cleanup(); reject(new Error("Preview stopped")); }
    signal.addEventListener("abort", cancel, { once: true });
    worker.onerror = cancel;
    worker.onmessageerror = cancel;
    worker.onmessage = event => { cleanup(); resolve(event.data); };
    worker.postMessage(question);
  });
}

async function askLive(question: string, signal: AbortSignal): Promise<Answer> {
  const response = await fetch("/api/ask-malay", {
    method: "POST", headers: { "Content-Type": "application/json", "X-Ask-Mode": "live-v1" },
    body: JSON.stringify({ question }), redirect: "error", credentials: "omit", signal,
  });
  if (!response.ok) throw new Error(response.status === 429 ? "limit" : "unavailable");
  return response.json();
}

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <svg className={styles.arrow} aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d={diagonal ? "M3.5 12.5l9-9m-8 0h8v8" : "M1.5 8h13m-5-5 5 5-5 5"} stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

export function AskMalay() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  // Detection must never change how a typed question is sent. Even if the
  // backend is ready, the visitor explicitly chooses before any transmission.
  const [available, setAvailable] = useState(false);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!discover) return;
    const control = new AbortController();
    const timer = setTimeout(() => control.abort(), 4000);
    fetch("/api/ask-malay", {
      headers: {"X-Ask-Mode": "live-v1"}, credentials: "omit", cache: "no-store",
      signal: control.signal, redirect: "error",
    }).then(async r => {
      if (r.ok && r.headers.get("content-type")?.startsWith("application/json")
        && (await r.json()).ready === true && !control.signal.aborted) setAvailable(true);
    }).catch(() => {}).finally(() => clearTimeout(timer));
    return () => { clearTimeout(timer); control.abort(); };
  }, []);
  const task = useRef<AbortController | null>(null);
  useEffect(() => () => { const active = task.current; task.current = null; active?.abort(); }, []);

  async function run(raw: string) {
    if (task.current) return;
    const q = raw.trim();
    setAnswer(null); setError("");
    if (!validQuestion(q)) {
      setError("Use 3–220 characters. Leave out private details, links and credentials.");
      return;
    }
    setQuestion(q);
    const control = new AbortController();
    task.current = control;
    setRunning(true);
    const timer = setTimeout(() => control.abort(), 11500);
    try {
      const result = await (live ? askLive : preview)(q, control.signal);
      if (task.current === control) setAnswer(result);
    } catch (e) {
      if (task.current === control) setError(e instanceof Error && e.message === "limit"
        ? "The live request limit was reached. Try the local demo instead."
        : "The request couldn’t finish. Try again or open the About page.");
    } finally {
      clearTimeout(timer);
      if (task.current === control) { task.current = null; setRunning(false); }
    }
  }

  function submit(event: FormEvent) { event.preventDefault(); void run(question); }

  return (
    <section id="ask-malay" className={"lab-section " + styles.panel} aria-labelledby="ask-heading">
      <div className={styles.title}>
        <h2 id="ask-heading">Ask Malay</h2>
        <Link href="/projects/keyking/" className={styles.powered}>
          <img src="/project-logos/keyking.webp" alt="" width="22" height="19" />
          Powered by KeyKing SDK <Arrow diagonal />
        </Link>
      </div>
      <p id="ask-mode" key={live ? "live" : "local"} className={styles.mode}>{live
        ? "Live AI · OpenAI and, if needed, Groq select sources. Answers quote reviewed public facts. Don’t include private information."
        : "SDK runs locally · Simulated providers. Your question stays in this browser. Answers use keyword matches from Malay’s public pages, not live AI."}</p>
      {available && (
        <label className={styles.optIn}>
          <input type="checkbox" checked={live} disabled={running}
            onChange={event => { setLive(event.target.checked); setAnswer(null); setError(""); }} />
          <span>Use live AI. Send my question to OpenAI and, if needed, Groq. Providers may retain it.</span>
        </label>
      )}
      <form onSubmit={submit} className={styles.form} aria-busy={running}>
        <label htmlFor="malay-question" className="sr-only">Ask about Malay or his projects</label>
        <input id="malay-question" type="text" value={question} maxLength={maxQuestion} readOnly={running}
          aria-describedby="ask-mode" placeholder="Ask about my work…" autoComplete="off" spellCheck={false}
          onChange={event => { setQuestion(event.target.value); setAnswer(null); setError(""); }} />
        <button type="submit" aria-disabled={running} aria-label={running ? "Routing…" : live ? "Ask AI →" : "Ask →"}>
          {running
            ? <><span className={styles.spinner} aria-hidden="true" />Routing…</>
            : <>{live ? "Ask AI" : "Ask"} <Arrow /></>}
        </button>
      </form>
      <div className={styles.samples} aria-label="Example questions">
        {prompts.map(prompt => (
          <button type="button" key={prompt} aria-disabled={running}
            data-active={question === prompt && (running || answer !== null) ? "" : undefined}
            onClick={() => void run(prompt)}>{prompt}</button>
        ))}
      </div>
      <div role="status" aria-live="polite" aria-atomic="true">
        {running && <span className="sr-only">Routing request through KeyKing.</span>}
        {error && <p className={styles.message}>{error} <Link href="/about/">About Malay →</Link></p>}
        {answer && (
          <div className={styles.result}>
            {answer.ids.map(id => {
              const fact = facts.find(item => item.id === id);
              return fact && <div key={id} className={styles.fact}>
                <p>{fact.text}</p><Link href={fact.href}>Source: {fact.label} <Arrow /></Link>
              </div>;
            })}
            {!answer.ids.length && <p className={styles.message}>{answer.outcome === "unknown"
              ? "I couldn’t match that to Malay’s published work. Try a project name or ask where he’s based."
              : "No verified answer was available. Try again or check the source directly."} <Link href="/about/">About Malay →</Link></p>}
            {answer.attempts.length > 0 && (
              <div className={styles.receipt}>
                <div className={styles.traceTitle}><strong>KeyKing SDK · {live ? "Live" : "Simulated providers"}</strong>
                  {answer.ms !== undefined && <span>{answer.ms} ms{!live && " local"}</span>}
                </div>
                <ol aria-label="SDK routing attempts">
                  {answer.attempts.map((a,index) => <li key={index} data-ok={a.ok}>
                    <span aria-hidden="true" className={styles.number}>0{index + 1}</span>
                    <span className={styles.provider}><strong>{a.provider}</strong> <span className={styles.model}>{a.model}</span></span>
                    <span className={a.ok ? styles.served : styles.failed}>{a.ok ? (answer.fallback ? "Fallback served" : "Served") : [a.status, a.reason === "ratelimit" ? "Rate limit" : a.reason || "Failed"].filter(Boolean).join(" · ")}</span>
                  </li>)}
                </ol>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
