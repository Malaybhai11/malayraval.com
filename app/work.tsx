"use client";

import { useState } from "react";
import Link from "next/link";
import { categories, projects } from "./data";
import { Glyph } from "./glyph";

export function Work() {
  const [selected, setSelected] = useState<(typeof categories)[number]>("All work");
  const visible = projects.filter((project) => selected === "All work" || project.group === selected);

  return (
    <>
      <div className="filters" role="group" aria-label="Filter projects">
        {categories.map((category) => (
          <button type="button" key={category} onClick={() => setSelected(category)} aria-pressed={selected === category}>
            {category}
          </button>
        ))}
      </div>
      <p className="sr-only" role="status">{visible.length} {visible.length === 1 ? "project" : "projects"}</p>
      <ul className="project-list">
        {visible.map((project) => (
          <li key={project.slug}>
            <Link href={`/projects/${project.slug}/`} className="project">
              <span className={`project-glyph glyph-${project.glyph}`}><Glyph kind={project.glyph} /></span>
              <div className="project-text">
                <div className="project-heading"><h3>{project.title}</h3><span className="project-arrow" aria-hidden="true">↗</span></div>
                <p>{project.summary}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
