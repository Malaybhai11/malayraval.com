"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { facts, maxQuestion, validQuestion } from "./facts";
import type { Answer } from "./lookup";
import styles from "./panel.module.css";

const prompts = ["How does KeyKing handle a rate limit?", "Who is Malay?", "Why build Ledgion?", "What is Marshell?"];
type Turn = { question:string; answer:Answer };
async function askLive(question: string, context: string[], signal: AbortSignal): Promise<Answer> {
  const response = await fetch("/api/ask-malay", {
    method: "POST", headers: { "Content-Type": "application/json", "X-Ask-Mode": "live-v1" },
    body: JSON.stringify({ question, context }), redirect: "error", credentials: "omit", signal,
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
  const [turns, setTurns] = useState<Turn[]>([]);
  const field = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const [state, setState] = useState<"checking" | "ready" | "busy" | "closed">("checking");
  const [providers,setProviders] = useState("");
  const [check, setCheck] = useState(0);
  useEffect(() => {
    const control = new AbortController();
    const timer = setTimeout(() => { control.abort(); setState("closed"); }, 5000);
    fetch("/api/ask-malay", {
      headers: {"X-Ask-Mode": "live-v1"}, credentials: "omit", cache: "no-store",
      signal: control.signal, redirect: "error",
    }).then(async r => {
      const details = r.ok && r.headers.get("content-type")?.startsWith("application/json") ? await r.json() : null;
      const chain = details?.providers;
      const ready = details?.ready === true && Array.isArray(chain) && chain.length && chain.length <= 2 &&
        chain.every(p=>["Inception","Groq","Gemini"].includes(p));
      if (!control.signal.aborted) {
        setProviders(ready ? chain.map((p:string)=>p==="Gemini"?"Google Gemini":p).join(" and, on fallback, ") : "");
        setState(ready ? "ready" : r.status === 429 ? "busy" : "closed");
      }
    }).catch(() => { if (!control.signal.aborted) setState("closed"); }).finally(() => clearTimeout(timer));
    return () => { clearTimeout(timer); control.abort(); };
  }, [check]);
  const task = useRef<AbortController | null>(null);
  useEffect(() => () => { const active = task.current; task.current = null; active?.abort(); }, []);

  async function run(raw: string) {
    if (task.current || state !== "ready") return;
    const q = raw.trim();
    setError("");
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
      const result = await askLive(q, turns.at(-1)?.answer.ids ?? [], control.signal);
      if (task.current === control) {
        setTurns(old => [...old.slice(-3),{question:q, answer:result}]);
        setQuestion("");
        if (result.outcome==="failed" && result.attempts.some(a => a.status === 402 || a.status === 401 || a.status === 403)) setState("closed");
      }
    } catch (e) {
      if (task.current === control) setError(e instanceof Error && e.message === "limit"
        ? "The chat limit was reached. Try again later."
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
        <h2 id="ask-heading">Ask anything about Malay</h2>
        <Link href="/projects/keyking/" className={styles.powered}>
          <img src="/project-logos/keyking.webp" alt="" width="22" height="19" />
          Powered by KeyKing SDK <Arrow diagonal />
        </Link>
      </div>
      {state === "ready" && <p className={styles.mode}>AI selects passages from my public work. Each answer quotes the source and links back to it.</p>}
      {state !== "ready" && <div className={styles.message} role="status">
        {state === "checking" ? "Checking chat availability…" : <>
          {state === "busy" ? "Chat has reached its limit. Try later." : "Live chat unavailable."}{" "}
          <Link href="/about/">About Malay →</Link>{" "}<Link href="/#work">View projects →</Link>{" "}
          <button type="button" className={styles.reset} onClick={()=>{setState("checking");setCheck(n=>n+1)}}>Check again</button>
        </>}
      </div>}
      {state === "ready" && <>
      <p id="ask-mode" className={styles.privacy}>Send shares your question, public facts and prior source IDs with {providers}. {providers === "Inception" && "If billing fails, KeyKing may retry through a separately authorized Inception account. "}Providers may retain them. Don’t include private details.</p>
      <form onSubmit={submit} className={styles.form} aria-busy={running}>
        <label htmlFor="malay-question" className="sr-only">Ask about Malay or his projects</label>
        <input ref={field} id="malay-question" type="text" value={question} maxLength={maxQuestion} readOnly={running}
          aria-describedby="ask-mode" placeholder={turns.length ? "Ask a follow-up…" : "Ask about my work…"} autoComplete="off" spellCheck={false}
          onChange={event => { setQuestion(event.target.value); setError(""); }} />
        <button type="submit" aria-disabled={running} aria-label={running ? "Routing…" : "Send"}>
          {running
            ? <><span className={styles.spinner} aria-hidden="true" />Routing…</>
            : <>Send <Arrow /></>}
        </button>
      </form>
      <div className={styles.samples} aria-label="Example questions">
        {prompts.map(prompt => (
          <button type="button" key={prompt} aria-disabled={running}
            data-active={question === prompt ? "" : undefined}
            onClick={() => {if (!running) {setQuestion(prompt);setError("");field.current?.focus()}}}>{prompt}</button>
        ))}
      </div>
      </>}
      {turns.length > 0 && <button type="button" className={styles.reset} disabled={running} onClick={() => {setTurns([]);setQuestion("");setError("");field.current?.focus()}}>Clear chat</button>}
      <div role="status" aria-live="polite" aria-atomic="true">
        {running && <span className="sr-only">Routing request through KeyKing.</span>}
        {error && <p className={styles.message}>{error} <Link href="/about/">About Malay →</Link></p>}
      </div>
      <div role="log" aria-label="Recent questions, newest first" aria-live="polite">
        {turns.slice().reverse().map(({question:asked,answer},index) => (
          <div className={styles.result} key={turns.length-index+":"+asked}>
            <p className={styles.question}>{asked}</p>
            {answer.ids.map(id => {
              const fact = facts.find(item => item.id === id);
              return fact && <div key={id} className={styles.fact}>
                <p>{fact.text}</p><Link href={fact.href}>Source: {fact.label} <Arrow /></Link>
              </div>;
            })}
            {!answer.ids.length && <p className={styles.message}>{answer.outcome === "unknown"
              ? "I couldn’t match that to Malay’s published work. Try a project name or ask where he’s based."
              : "No verified answer was available. Check the source directly."} <Link href="/about/">About Malay →</Link></p>}
            {answer.attempts.length > 0 && (
              <div className={styles.receipt}>
                <div className={styles.traceTitle}><strong>KeyKing SDK · Live</strong>
                  {answer.ms !== undefined && <span>{answer.ms} ms</span>}
                </div>
                {answer.attempts.length > 3 && <p>{answer.attempts.length} attempts · {answer.attempts.at(-1)?.ok ? "Fallback served" : "Not served"}</p>}
                <ol aria-label="SDK routing attempts" style={answer.attempts.length > 3 ? {maxHeight:"14rem", overflowY:"auto"}:undefined}>
                  {answer.attempts.map((a,index) => <li key={index} data-ok={a.ok}>
                    <span aria-hidden="true" className={styles.number}>{String(index + 1).padStart(2,"0")}</span>
                    <span className={styles.provider}><strong>{a.provider}</strong> <span className={styles.model}>{a.model}</span></span>
                    <span className={a.ok ? styles.served : styles.failed}>{a.ok ? (answer.fallback ? "Fallback served" : "Served") : [a.status, a.reason === "ratelimit" ? "Rate limit" : a.reason || "Failed"].filter(Boolean).join(" · ")}</span>
                  </li>)}
                </ol>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
