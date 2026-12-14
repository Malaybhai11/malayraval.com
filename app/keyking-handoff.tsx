"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const website = "https://keyking.ledgion.in/";
const caseStudy = "/projects/keyking";
const seconds = 10;

// This layout persists across Next links. Only an in-app route change can
// start the handoff. No marker in the URL, referrer, cookies or storage.
export function KeyKingHandoff() {
  const path = usePathname().replace(/\/$/, "") || "/";
  const previous = useRef(path);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function reset() {
      previous.current = location.pathname.replace(/\/$/, "") || "/";
      setOpen(false);
    }
    window.addEventListener("popstate", reset, true);
    window.addEventListener("pagehide", reset);
    return () => {
      window.removeEventListener("popstate", reset, true);
      window.removeEventListener("pagehide", reset);
    };
  }, []);

  useEffect(() => {
    setOpen(path === caseStudy && previous.current !== caseStudy);
    previous.current = path;
  }, [path]);

  const show = open && path === caseStudy;
  return <>
    <span role="status" className="sr-only">
      {show && "Opening keyking.ledgion.in in 10 seconds. Press Escape or choose Stay here to read the case study."}
    </span>
    {show && <Countdown stay={() => setOpen(false)} />}
  </>;
}

function Countdown({ stay }: { stay: () => void }) {
  const [remaining, setRemaining] = useState(seconds);
  const [hidden, setHidden] = useState(document.hidden);
  const [hover, setHover] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const paused = hidden || hover || keyboard;

  useEffect(() => {
    const visibility = () => setHidden(document.hidden);
    const key = (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented) return;
      if (event.key === "Escape") stay();
      if (event.key === "Tab") setKeyboard(true);
    };
    const pointer = () => setKeyboard(false);
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", pointer);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", pointer);
    };
  }, [stay]);

  useEffect(() => {
    if (paused) return;
    const tick = setInterval(() => {
      if (!document.hidden) setRemaining(value => Math.max(0, value - 1));
    }, 1000);
    return () => clearInterval(tick);
  }, [paused]);

  useEffect(() => {
    if (!paused && !remaining && !document.hidden && location.pathname.replace(/\/$/, "") === caseStudy) {
      stay();
      location.assign(website);
    }
  }, [paused, remaining, stay]);

  return <aside className="kk-trip" aria-label="Visit the KeyKing website"
    onPointerEnter={e => setHover(e.pointerType === "mouse")}
    onPointerLeave={() => setHover(false)}>
    <span className="kk-dial" aria-hidden="true">
      <svg viewBox="0 0 48 48">
        <circle cx="24" cy="24" r="21" />
        <circle cx="24" cy="24" r="21" pathLength="10" strokeDasharray="10" strokeDashoffset={seconds - remaining} />
      </svg>
      <b key={remaining}>{remaining}<small>s</small></b>
    </span>
    <div>
      <strong>{paused ? "Countdown paused" : "Opening KeyKing"}</strong>
      <span>keyking.ledgion.in</span>
      <span role="timer" className="sr-only">{remaining} seconds left</span>
    </div>
    <button type="button" onClick={stay}>Stay here</button>
    <a href={website} onClick={stay}>Open now <span aria-hidden="true">↗</span></a>
  </aside>;
}
