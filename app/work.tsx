"use client";

import { useState } from "react";
import Link from "next/link";
import { categories, projects } from "./data";
import { Glyph } from "./glyph";

export function Work() {
  const [selected, setSelected] = useState<(typeof categories)[number]>("All work");
  const visible = projects.filter(p => selected === "All work" || p.group === selected);
  return <>
    <div className="filters" role="group" aria-label="Filter projects">
      {categories.map(c => <button type="button" key={c} onClick={() => setSelected(c)} aria-pressed={selected === c}>{c}</button>)}
    </div>
    <p className="sr-only" role="status">{visible.length} {visible.length === 1 ? "project" : "projects"}</p>
    <ol className="project-list">
      {visible.map(p => <li key={p.slug}>
        <Link href={"/projects/" + p.slug + "/"} className="project">
          <span className="project-index">{String(projects.indexOf(p) + 1).padStart(2, "0")}</span>
          <span className={"project-glyph glyph-" + p.glyph}><Glyph kind={p.glyph}/></span>
          <div className="project-text"><span className="project-label">{p.group} / {p.label}</span><h3>{p.title}</h3><p>{p.summary}</p></div>
          <span className="project-arrow" aria-hidden="true">↗</span>
        </Link>
      </li>)}
    </ol>
  </>;
}
