"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { facts, maxQuestion, validQuestion } from "./facts";
import { askPortfolio, deskReply, readyProviders, type Turn } from "../../desk-ask";
import styles from "./panel.module.css";

const prompts = ["How does KeyKing handle a rate limit?", "Who is Malay?", "Why build Ledgion?", "What is Marshell?"];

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
  const consentToken=useRef("");
  const [check, setCheck] = useState(0);
  useEffect(() => {
    const control = new AbortController();
    const timer = setTimeout(() => { control.abort(); setState("closed"); }, 5000);
    readyProviders(control.signal).then(details => {
      if (control.signal.aborted) return;
      consentToken.current=details.consent;
      setState("ready");
    }).catch(e => {
      if (!control.signal.aborted) setState(e instanceof Error && e.message === "limit" ? "busy" : "closed");
    }).finally(() => clearTimeout(timer));
    return () => { clearTimeout(timer); control.abort(); };
  }, [check]);
  const task = useRef<AbortController | null>(null);
  useEffect(() => () => { const active = task.current; task.current = null; active?.abort(); }, []);

  async function run(raw: string) {
    if (task.current || state !== "ready") return;
    const q = raw.trim();
    setError("");
    const reply = deskReply(q, turns.at(-1));
    if (!reply?.terminal && !validQuestion(q) && !/^hi$/i.test(q)) {
      setError("Use 3–220 characters. Leave out private details, links and credentials.");
      return;
    }
    setQuestion(q);
    const control = new AbortController();
    task.current = control;
    setRunning(true);
    const timer = setTimeout(() => control.abort(), 17500);
    try {
      const result = reply ?? await askPortfolio(q,turns.at(-1)?.ids ?? [],consentToken.current,control.signal);
      if (task.current === control) {
        setTurns(old => [...old.slice(-3),result]);
        setQuestion("");
      }
    } catch (e) {
      if (task.current === control && e instanceof Error && e.message === "consent") {
        setError("Your previous consent expired. Review the disclosure and send again.");
        setState("checking");
        setCheck(n=>n+1);
      } else if (task.current === control) setError(e instanceof Error && e.message === "limit"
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
      </div>
      {state === "ready" && <p className={styles.mode}>AI answers questions about my work and links to its sources.</p>}
      {state !== "ready" && <div className={styles.message} role="status">
        {state === "checking" ? "Checking chat availability…" : <>
          {state === "busy" ? "Chat has reached its limit. Try later." : "Live chat unavailable."}{" "}
          <Link href="/about/">About Malay →</Link>{" "}<Link href="/#work">View projects →</Link>{" "}
          <button type="button" className={styles.reset} onClick={()=>{setState("checking");setCheck(n=>n+1)}}>Check again</button>
        </>}
      </div>}
      {state === "ready" && <>
      <p id="ask-mode" className={styles.privacy}>AI chat may retain questions. Leave out private details.</p>
      <form onSubmit={submit} className={styles.form} aria-busy={running}>
        <label htmlFor="malay-question" className="sr-only">Ask about Malay or his projects</label>
        <input ref={field} id="malay-question" type="text" value={question} maxLength={maxQuestion} readOnly={running}
          aria-describedby="ask-mode" placeholder={turns.length ? "Ask a follow-up…" : "Ask about my work…"} autoComplete="off" spellCheck={false}
          onChange={event => { setQuestion(event.target.value); setError(""); }} />
        <button type="submit" aria-disabled={running} aria-label={running ? "Asking…" : "Send"}>
          {running
            ? <><span className={styles.spinner} aria-hidden="true" />Asking…</>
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
        {running && <span className="sr-only">Finding an answer.</span>}
        {error && <p className={styles.message}>{error} <Link href="/about/">About Malay →</Link></p>}
      </div>
      <div role="log" aria-label="Recent questions, newest first" aria-live="polite">
        {turns.slice().reverse().map(({question:asked,text,ids,terminal},index) => (
          <div className={styles.result} key={turns.length-index+":"+asked}>
            <p className={styles.question}>{asked}</p>
            {terminal ? <p style={{whiteSpace:"pre-wrap",fontFamily:"var(--mono)"}}>{text}</p> : <p>{text}</p>}
            {ids.map(id => {
              const fact = facts.find(item => item.id === id);
              return fact && <div key={id} className={styles.fact}>
                <Link href={fact.href}>Source: {fact.label} <Arrow /></Link>
              </div>;
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
