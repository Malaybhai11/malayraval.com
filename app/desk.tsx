"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKey } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { email, projects } from "./data";
import { askPortfolio, deskReply, destinationFor, readyProviders, relatedReading, shortcuts, type Turn } from "./desk-ask";
import { facts, maxQuestion as limit, validQuestion } from "./labs/ask/facts";
import { ProjectLogo } from "./project-logo";

export function MailPill() {
  const [status, setStatus] = useState("Copy");

  useEffect(() => {
    if (status === "Copy") return;
    const timer = setTimeout(() => setStatus("Copy"), 2600);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setStatus("Copied!");
    } catch {
      const range = document.createRange();
      const address = document.getElementById("desk-email");
      if (address) {
        range.selectNodeContents(address);
        window.getSelection()?.removeAllRanges();
        window.getSelection()?.addRange(range);
      }
      setStatus("Select & copy");
    }
  }

  return (
    <div className="mail-pill">
      <a href={"mailto:" + email} id="desk-email">{email}</a>
      <button type="button" onClick={copy} aria-live="polite">{status}</button>
    </div>
  );
}

export function DeskIcons() {
  const [tidy, setTidy] = useState(false);
  return (
    <div className="desk-icons">
      <button type="button" onClick={() => setTidy(!tidy)}>{tidy ? "Scatter icons" : "Tidy my desktop"}</button>
      <ul className={tidy ? "tidy" : ""} aria-label="Project shortcuts">
        {projects.map(project => (
          <li key={project.slug}>
            <Link href={"/projects/" + project.slug + "/"}>
              <ProjectLogo project={project} large />
              {project.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const rows = [
  ["Esc", ..."1234567890-=", "Backspace"],
  ["`", ..."qwertyuiop[]", "\\"],
  ["Caps", ..."asdfghjkl;'", "Enter"],
  ["Shift", ..."zxcvbnm,./", "Shift"],
  ["Help", "Work", "Labs", "Space", "Notes", "Left", "Right"],
];
const symbols = "`1234567890-=[]\\;',./";
const shifted = '~!@#$%^&*()_+{}|:"<>?';
const keyLabels: Record<string, string> = { Backspace: "⌫", Left: "←", Right: "→", Space: "space" };
const keySizes: Record<string, number> = {
  Backspace: 2, Caps: 1.75, Enter: 2.25, Shift: 2.5,
  Work: 1.75, Notes: 1.75, Labs: 1.75, Help: 1.75, Space: 6,
};

function keycap(key: string, shift: boolean, caps: boolean) {
  if (key.length > 1) return keyLabels[key] ?? key;
  if (shift && symbols.includes(key)) return shifted[symbols.indexOf(key)];
  return shift !== caps ? key.toUpperCase() : key;
}

function Ridgeline({ id = "dusk" }: { id?: string }) {
  return (
    <svg viewBox="0 0 360 116" preserveAspectRatio="none" className="desk-ridge" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0.22" y2="1">
          <stop stopColor="#0b163f" />
          <stop offset=".53" stopColor="#374898" />
          <stop offset=".82" stopColor="#a6688b" />
          <stop offset="1" stopColor="#ffb073" />
        </linearGradient>
        <linearGradient id={id + "-sun"} x2="0" y2="1">
          <stop stopColor="#fff7b8" />
          <stop offset="1" stopColor="#ff886b" />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} d="M0 0H360V116H0Z" />
      <circle cx="287" cy="65" r="31" fill={`url(#${id}-sun)`} />
      <g fill="#fff7e2">
        <path d="M245 18l1.5 5L251 24.5l-4.5 1.3-1.5 5-1.5-5-4.5-1.3 4.5-1.5z" />
        <circle cx="210" cy="16" r="1.2" /><circle cx="335" cy="24" r="1.3" />
        <circle cx="307" cy="13" r=".9" /><circle cx="262" cy="34" r=".85" />
        <circle cx="227" cy="44" r=".9" /><circle cx="317" cy="39" r=".9" />
      </g>
      <path fill="#af6777" d="M170 110l56-44 12 4 16-6 35 15 38-26 33-6v69Z" />
      <path fill="#514484" d="M0 94l28-12 13 4 13-6 27 15 44-9 22 3 33-15 30 9 32-6 27 9 26-7 45-24 20-4v65H0Z" />
      <path fill="#302e6a" d="M0 93l19-1 35 10 82-6 57-8 18 6 22-1 28 11 55-29 44-7v48H0Z" />
      <path fill="#10172c" d="M0 95l24 3 52 8 45-3 51-8 11-3 33 7 36 7 56-5 52-17v32H0Z" />
    </svg>
  );
}

export function Workstation() {
  const router = useRouter();
  const field = useRef<HTMLInputElement>(null);
  const pending = useRef<AbortController | null>(null);
  const [text, setText] = useState("");
  const [shift, setShift] = useState(false);
  const [caps, setCaps] = useState(false);
  const [pressed, setPressed] = useState("");
  const keyTimer = useRef<number | undefined>(undefined);
  function press(key: string) {
    window.clearTimeout(keyTimer.current);
    setPressed(key);
    keyTimer.current = window.setTimeout(() => setPressed(""), 120);
  }
  const consentToken=useRef("");
  const [mode, setMode] = useState<"browse" | "shortcuts" | "busy" | "answer" | "closed" | "limited" | "failed">("browse");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [offset, setOffset] = useState(0);
  const turn = turns[offset];
  const question = text.trim();
  const target = destinationFor(question);
  const help = !question || question.toLowerCase() === "help";
  const busy = mode === "busy";
  const action = target ? "Open" : help ? "Shortcuts" : "Ask";
  const monitor = useRef<HTMLDialogElement>(null);
  const composer = useRef<HTMLInputElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const [invalid, setInvalid] = useState(false);

  useEffect(() => () => { pending.current?.abort(); pending.current = null; }, []);
  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = 0;
    if (mode === "answer" && window.matchMedia("(pointer:fine)").matches) {
      composer.current?.focus({preventScroll:true});
    }
  }, [mode, offset, turn]);

  function expand() {
    const dialog = monitor.current!;
    const start = screen.current!.getBoundingClientRect();
    dialog.showModal();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const end = dialog.getBoundingClientRect();
    const x = start.left + start.width / 2 - end.left - end.width / 2;
    const y = start.top + start.height / 2 - end.top - end.height / 2;
    dialog.animate([
      { transform: `translate(${x}px,${y}px) skewY(5.59deg) scale(${start.width/end.width},${start.height/end.height})` },
      { transform: "none" },
    ], {duration:420, easing:"cubic-bezier(.18,.85,.26,1)"});
  }

  useEffect(() => {
    const input = field.current!;
    const visible = () => {
      const rect = input.getBoundingClientRect();
      return rect.width > 0 && rect.top >= 0 && rect.bottom <= window.innerHeight &&
        rect.left >= 0 && rect.right <= window.innerWidth;
    };

    // Only the first letter needs forwarding. Never capture Return, Space,
    // slash, a shortcut, a composition or an event from another control.
    function start(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
          event.isComposing || event.keyCode === 229 || !/^[\p{L}\p{N}]$/u.test(event.key) ||
          (event.target !== document.body && event.target !== document.documentElement) ||
          document.activeElement !== document.body || document.body.isContentEditable ||
          window.getSelection()?.isCollapsed === false || !window.matchMedia("(pointer:fine)").matches ||
          input.readOnly || !visible()) return;
      const { left, top, width, height } = input.getBoundingClientRect();
      if (document.elementFromPoint(left + width / 2, top + height / 2) !== input) return;
      input.focus({ preventScroll: true });
      if (document.activeElement !== input) return;
      event.preventDefault();
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? start;
      if (input.value.length - (end - start) + event.key.length > limit) return;
      input.setRangeText(event.key, start, end, "end");
      setText(input.value);
      setMode(m => m === "answer" ? m : "browse");
      press(event.key.toLowerCase());
    }
    function leaveDesk() {
      if (document.activeElement === input && !visible()) input.blur();
    }
    document.addEventListener("keydown", start);
    window.addEventListener("scroll", leaveDesk, { passive: true });
    return () => {
      window.clearTimeout(keyTimer.current);
      document.removeEventListener("keydown", start);
      window.removeEventListener("scroll", leaveDesk);
    };
  }, []);

  function edit(value: string) {
    setText(value);
    setInvalid(false);
  }

  function clear() {
    pending.current?.abort();
    pending.current = null;
    monitor.current?.close();
    setInvalid(false);
    setText("");
    setTurns([]);
    setOffset(0);
    consentToken.current = "";
    setMode("browse");
    setCaps(false);
    setShift(false);
    setPressed("");
    field.current?.blur();
  }

  function showAnswer(next: Turn) {
    setTurns(old => [next, ...old.slice(0, 3)]);
    setOffset(0);
    setText("");
    setMode("answer");
  }

  async function request() {
    if (pending.current) return;
    const reply = deskReply(question, turns);
    if (reply?.terminal) return showAnswer(reply);
    if (!validQuestion(question) && !/^hi$/i.test(question)) {
      setInvalid(true);
      composer.current?.focus();
      return;
    }
    if (reply) return showAnswer(reply);
    const control = new AbortController();
    pending.current = control;
    let timer = window.setTimeout(() => control.abort(), 5000);
    setMode("busy");
    try {
      const expiry = Number(consentToken.current.split(".")[0]);
      if (expiry <= Date.now() + 1000) {
        const disclosure = await readyProviders(control.signal);
        if (pending.current !== control) return;
        consentToken.current = disclosure.consent;
      }
      clearTimeout(timer);
      timer = window.setTimeout(() => control.abort(), 17500);
      const next = await askPortfolio(question, turn?.ids ?? [], consentToken.current, control.signal);
      if (pending.current !== control) return;
      showAnswer(next);
    } catch (error) {
      if (pending.current !== control) return;
      const connected = Boolean(consentToken.current);
      consentToken.current = "";
      const reading = relatedReading(question);
      if (reading) return showAnswer(reading);
      setMode(error instanceof Error && error.message === "limit" ? "limited" : connected ? "failed" : "closed");
    } finally {
      clearTimeout(timer);
      if (pending.current === control) pending.current = null;
    }
  }

  function run() {
    if (pending.current) return;
    if (target) {
      clear();
      if (target.path === "/projects/keyking/") router.push(target.path);
      else window.location.assign(target.path);
    } else if (help) {
      expand();
      setText("");
      setMode("shortcuts");
    } else {
      expand();
      void request();
    }
  }

  function type(key: string) {
    const input = field.current;
    if (!input) return;
    if (key === "Esc") return clear();
    if (pending.current) return;
    press(key);
    // Keep the virtual board usable on phones without summoning the OS keyboard.
    if (window.matchMedia("(pointer:fine)").matches) input.focus({ preventScroll: true });
    if (key === "Shift") return setShift(!shift);
    if (key === "Caps") return setCaps(!caps);
    if (key === "Enter") return run();

    const start = input.selectionStart ?? text.length;
    const end = input.selectionEnd ?? start;
    const previous = start - (Array.from(text.slice(0, start)).pop()?.length ?? 0);
    const next = end + (Array.from(text.slice(end))[0]?.length ?? 0);
    if (key === "Left" || key === "Right") {
      const position = key === "Left" ? (start < end ? start : previous) : (start < end ? end : next);
      input.setSelectionRange(position, position);
      return;
    }
    if (key === "Backspace") {
      input.setRangeText("", start === end ? previous : start, end, "end");
    } else if (key.length > 1 && key !== "Space") {
      input.setRangeText(key.toLowerCase(), 0, text.length, "end");
    } else {
      if (text.length - (end - start) >= limit) return;
      input.setRangeText(key === "Space" ? " " : keycap(key, shift, caps), start, end, "end");
    }
    setShift(false);
    edit(input.value);
  }

  function keyboard(event: ReactKey<HTMLInputElement>) {
    if (event.altKey || event.metaKey || event.ctrlKey || event.nativeEvent.isComposing || event.key === "Tab") return;
    const key = event.key;
    const index = shifted.indexOf(key);
    const names: Record<string, string> = { Escape: "Esc", " ": "Space", ArrowLeft: "Left", ArrowRight: "Right", CapsLock: "Caps" };
    press(names[key] ?? (index >= 0 ? symbols[index] : key.length === 1 ? key.toLowerCase() : key));

    if (key === "Enter") {
      event.preventDefault();
      if (!event.repeat) run();
    }
  }

  return (
    <div className="desk-station" role="group" aria-label="Interactive portfolio computer"
      onKeyDown={event => { if (event.key === "Escape" && !event.nativeEvent.isComposing && !monitor.current?.open) clear(); }}>
      <div className="desk-machine">
        <Image src="/malay-computer.webp" alt="" width={1000} height={800} preload unoptimized />
        <div className="desk-screen" ref={screen} data-asking={Boolean(question && !target && !help)}>
          <Ridgeline />
          <label className="desk-wake" htmlFor="desk-entry">Ask Malay</label>
          <div className="desk-compose">
            <input ref={field} id="desk-entry" aria-label="Ask about Malay or open a project" aria-describedby="desk-guide desk-privacy"
              placeholder={turns.length ? "Ask a follow-up" : "Type here…"}
              autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
              enterKeyHint="go" maxLength={limit} value={text} readOnly={busy}
              onChange={event => edit(event.target.value)} onKeyDown={keyboard}
              onBlur={() => setPressed("")} />
            <button type="button" aria-label={action} onClick={run} disabled={busy}>↵</button>
          </div>
          <div className="desk-feedback" role="status">
            {target ? <a href={target.path}>Open {target.name} ↗</a> :
              question ? "Enter to send" : "Project name or question"}
          </div>
        </div>
      </div>
      <p className="sr-only" id="desk-guide">Type a project or section name and press Enter to open. Press Enter to send a question. Escape closes and clears this conversation.</p>
      <div className="desk-keys" role="group" aria-label="On-screen keyboard">
        {rows.map((row, i) => (
          <div key={i}>
            {row.map((key, j) => (
              <button type="button" key={j} tabIndex={-1} style={{ flexGrow: keySizes[key] ?? 1 }}
                aria-label={key} aria-pressed={key === "Shift" ? shift : key === "Caps" ? caps : undefined}
                data-down={pressed === key} data-char={key.length === 1}
                onMouseDown={event => event.preventDefault()} onClick={() => type(key)}>
                {keycap(key, shift, caps)}
              </button>
            ))}
          </div>
        ))}
      </div>
      <dialog ref={monitor} className="desk-zoom" aria-labelledby="desk-heading"
        onCancel={event => { event.preventDefault(); clear(); }}
        onClick={event => { if (event.target === event.currentTarget) clear(); }}>
        <div className="desk-display">
          <header>
            <Ridgeline id="expanded-dusk" />
            <h2 id="desk-heading">{mode === "shortcuts" ? "Shortcuts" : "Ask Malay"}</h2>
            <button type="button" aria-label="Close and clear conversation" onClick={clear}>×</button>
          </header>
          {mode === "shortcuts" ? (
            <nav aria-label="Quick links">{shortcuts.map(route =>
              <a key={route.name} href={route.path}>{route.name} ↗</a>)}
              <small>Hidden files? Try <code>ls -a</code> on the desk.</small>
            </nav>
          ) : <>
            <div className="desk-transcript" ref={transcript} aria-live="polite">
              {mode === "busy" && <>
                <p className="desk-prompt">{question}</p>
                <p className="desk-thinking">Looking through Malay’s work<span>•••</span></p>
              </>}
              {mode === "closed" && <p>Chat is offline. <a href="/about/">About Malay ↗</a></p>}
              {mode === "limited" && <p>Chat limit reached. Try again later.</p>}
              {mode === "failed" && <p>Couldn’t get an answer. Try sending again.</p>}
              {mode === "answer" && turn && <article key={turn.question} className={turn.terminal ? "desk-terminal" : undefined}>
                <p className="desk-prompt">{turn.question}</p>
                <p>{turn.text}</p>
                {turn.ids.length > 0 && (
                  <div className="desk-sources">
                    {turn.ids.map(id => {
                      const fact = facts.find(item => item.id === id)!;
                      return <a key={id} href={fact.href}>{fact.label} ↗</a>;
                    })}
                  </div>
                )}
              </article>}
            </div>
            {mode === "answer" && turns.length > 1 && <div className="desk-history">
              <button type="button" disabled={offset === turns.length - 1} onClick={() => setOffset(i => i + 1)} aria-label="Older answer">←</button>
              {turns.length - offset} / {turns.length}
              <button type="button" disabled={offset === 0} onClick={() => setOffset(i => i - 1)} aria-label="Newer answer">→</button>
            </div>}
            <form onSubmit={event => {
              event.preventDefault();
              void request();
            }}>
              {invalid && <p role="alert">Use 3–220 characters. Leave out links, credentials and private details.</p>}
              <div className="desk-reply">
                <input ref={composer} aria-label="Your question" aria-describedby="desk-consent"
                  value={busy ? "" : text} readOnly={busy} maxLength={limit} autoComplete="off"
                  placeholder={mode === "busy" ? "Waiting for an answer…" : turn?.terminal ? "Enter a command or question…" : turn ? "Ask a follow-up…" : "Ask about Malay…"}
                  onChange={event => edit(event.target.value)} />
                <button type="submit" disabled={busy}>
                  {mode === "closed" || mode === "limited" ? "Retry" : "Send ↵"}
                </button>
              </div>
              <p className="desk-notice" id="desk-consent">
                AI chat may retain questions. Leave out private details.
              </p>
            </form>
          </>}
        </div>
      </dialog>
    </div>
  );
}
