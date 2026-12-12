"use client";

import { useState, type PointerEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { categories, projects, type Project } from "./data";
import { routingTrace } from "./labs/model";
import { ProjectLogo } from "./project-logo";
import { projectScreens, projectScreenPath } from "./project-screens";

function aimPreview(event: PointerEvent<HTMLElement>) {
  if (
    event.pointerType !== "mouse" ||
    !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches
  ) return;

  const stage = event.currentTarget;
  const bounds = stage.getBoundingClientRect();
  const x = Math.max(-1, Math.min(1, 2 * (event.clientX - bounds.left) / bounds.width - 1));
  const y = Math.max(-1, Math.min(1, 2 * (event.clientY - bounds.top) / bounds.height - 1));
  stage.style.setProperty("--tilt-x", `${-y * 7}deg`);
  stage.style.setProperty("--tilt-y", `${x * 9}deg`);
}

function resetPreview(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty("--tilt-x");
  event.currentTarget.style.removeProperty("--tilt-y");
}

export function Work() {
  const [selected, setSelected] = useState<(typeof categories)[number]>("All work");
  const visible = projects.filter((project) => selected === "All work" || project.group === selected);

  return (
    <>
      <div className="section-title work-title">
        <h2 id="work-heading">Selected work</h2>
        <div className="filters" role="group" aria-label="Filter projects">
          {categories.map((category) => (
            <button type="button" key={category} onClick={() => setSelected(category)} aria-pressed={selected === category}>
              <span className="filter-long">{category}</span>
              <span className="filter-short">{category === "Business software" ? "Business" : category === "Developer tools" ? "Dev tools" : category}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="sr-only" role="status">{visible.length} {visible.length === 1 ? "project" : "projects"}</p>
      <ul className="project-list" key={selected}>
        {visible.map((project, index) => (
          <li key={project.slug} style={{ animationDelay: index * 35 + "ms" }}>
            <ProjectSpread project={project} featured={visible.length % 2 === 1 && index === 0} />
          </li>
        ))}
      </ul>
    </>
  );
}

// Render the same example as Labs, so the preview stays legible and in sync.
function KeyKingPreview() {
  return (
    <div className="mini-trace">
      <div><strong>KeyKing SDK</strong><span>Mock providers</span></div>
      <ol aria-label="Example failover trace">
        {routingTrace("limited").map(step => (
          <li key={step.code}>
            <span className={"demo-state-" + step.state}>{step.code}</span>
            {step.title}
          </li>
        ))}
      </ol>
    </div>
  );
}

function ProjectSpread({ project, featured }: {project: Project; featured: boolean}) {
  const screen = projectScreens[project.slug];

  return (
    <article className={featured ? "project feature" : "project"}
      onPointerMove={aimPreview} onPointerLeave={resetPreview} onPointerCancel={resetPreview}>
      <div className={"project-thumb project-thumb-" + project.slug}>
        <div className="project-plane">
          <div className="project-screen-frame">
            {project.slug === "keyking" ? <KeyKingPreview /> : (
              <Image src={projectScreenPath(project.slug)} width={screen.width} height={screen.height}
                alt={screen.alt} loading={featured ? "eager" : "lazy"} />
            )}
          </div>
        </div>
      </div>
      <div className="project-copy">
        <div className="project-heading">
          <ProjectLogo project={project} />
          <h3><Link href={"/projects/" + project.slug + "/"} className="project-link">
            {project.title} <span className="project-arrow" aria-hidden="true">→</span>
          </Link></h3>
        </div>
        <p>{project.summary}</p>
        <div className="project-actions">
          {project.slug === "keyking" && <a href="#featured-lab">Try the demo ↓</a>}
          {project.slug === "ledgion-hrms" && <Link href="/labs/#attendance">Try a punch review →</Link>}
          {project.slug === "ledgion-campus" && <a href={project.href}>Visit Campus ↗</a>}
          {"source" in project && <a href={project.source} aria-label={"View " + project.title + " on GitHub"}>GitHub ↗</a>}
          {project.slug === "synapse" && <a href={project.href} aria-label="View Synapse OS on GitHub">GitHub ↗</a>}
        </div>
      </div>
    </article>
  );
}
