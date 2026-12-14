"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type PointerEvent, type TouchEvent } from "react";
import { projects } from "./data";
import { projectScreens, projectScreenPath } from "./project-screens";
import { ProjectLogo } from "./project-logo";

const pad = (value: number) => String(value).padStart(2, "0");

export function ProjectViewer() {
  const [slide, setSlide] = useState({ index: 0, direction: 1 });
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const selected = projects[slide.index];
  const screen = projectScreens[selected.slug];

  function move(direction: number) {
    setSlide(current => ({ index: (current.index + direction + projects.length) % projects.length, direction }));
  }

  function finish(event: TouchEvent) {
    if (!start.current || event.changedTouches.length !== 1) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.current.x;
    const dy = end.clientY - start.current.y;
    start.current = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > 1.6 * Math.abs(dy)) {
      swiped.current = true;
      move(dx < 0 ? 1 : -1);
    }
  }

  function aim(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || !matchMedia("(prefers-reduced-motion: no-preference) and (hover:hover)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    event.currentTarget.style.setProperty("--lean", 5 * x + "deg");
    event.currentTarget.style.setProperty("--lift", -5 * y + "deg");
    event.currentTarget.style.setProperty("--glint", (50 + x * 66) + "%");
  }

  function reset(event: PointerEvent<HTMLDivElement>) {
    for (const prop of ["--lean", "--lift", "--glint"]) event.currentTarget.style.removeProperty(prop);
  }

  return (
    <>
      <div className="desk-tabs" role="group" aria-label="Choose a project">
        {projects.map((item, index) => (
          <button key={item.slug} type="button" aria-pressed={slide.index === index}
            onClick={() => setSlide({ index, direction: index >= slide.index ? 1 : -1 })}>
            <ProjectLogo project={item} />{item.title}
          </button>
        ))}
      </div>
      <div className="desk-exhibit">
        <div className="desk-slip desk-question" key={selected.slug + "-brief"}>
          <strong>The problem</strong>
          <p>{selected.problem}</p>
        </div>
        <div className="viewer" role="group" aria-label="Project viewer"
          onKeyDown={event => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
            event.preventDefault();
            move(event.key === "ArrowRight" ? 1 : -1);
          }}
          onPointerMove={aim} onPointerLeave={reset} onPointerCancel={reset}>
          <div className="viewer-bed" aria-hidden="true" />
          <div className="viewer-object">
            <div className="viewer-shell">
              <div className="viewer-label" aria-hidden="true">
                <i /> Project viewer
                <span className="viewer-count">{pad(slide.index + 1)} / {pad(projects.length)}</span>
              </div>
              <Link className="viewer-glass" href={"/projects/" + selected.slug + "/"}
                aria-label={"Explore " + selected.title} onTouchStart={event => {
                  swiped.current = false;
                  const touch = event.touches[0];
                  start.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
                }}
                onTouchEnd={finish} onTouchCancel={() => { start.current = null; }}
                onClick={event => {
                  if (swiped.current && event.detail !== 0) event.preventDefault();
                  swiped.current = false;
                }} onPointerDown={() => { swiped.current = false; }}>
                <span className="viewer-slide" key={selected.slug} data-direction={slide.direction}>
                  <Image src={projectScreenPath(selected.slug)} width={screen.width} height={screen.height}
                    alt={screen.alt} loading="eager" draggable={false} />
                </span>
              </Link>
              <div className="viewer-controls">
                <Link href={"/projects/" + selected.slug + "/"} className="viewer-subject" tabIndex={-1}>
                  <ProjectLogo project={selected} />
                  <span>{selected.title}</span>
                </Link>
                <div className="vents" aria-hidden="true" />
                <div className="viewer-keys">
                  {[-1, 1].map(direction => (
                    <button type="button" key={direction} aria-label={direction === 1 ? "Next project" : "Previous project"}
                      onClick={() => move(direction)}>
                      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                        <path d="M3 12h17M13 4.5 20.5 12 13 19.5" fill="none" stroke="currentColor"
                          strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <span className="sr-only" role="status" aria-atomic="true">{selected.title}, project {slide.index + 1} of {projects.length}. {screen.caption}</span>
        </div>
        <div className="desk-slip desk-answer" key={selected.slug + "-answer"}>
          <strong>My approach</strong>
          <p>{selected.summary}</p>
          <Link href={"/projects/" + selected.slug + "/"} aria-label={`Read ${selected.title} case study`}>Read case study →</Link>
        </div>
      </div>
    </>
  );
}
