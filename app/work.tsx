"use client";

import { useState, type PointerEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { categories, projects } from "./data";
import { ProjectLogo } from "./project-logo";
import { projectScreens, projectScreenPath } from "./project-screens";

function aimPreview(event: PointerEvent<HTMLDivElement>) {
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

function resetPreview(event: PointerEvent<HTMLDivElement>) {
  event.currentTarget.style.removeProperty("--tilt-x");
  event.currentTarget.style.removeProperty("--tilt-y");
}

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
      <ul className="project-list" key={selected}>
        {visible.map((project, index) => (
          <li key={project.slug} style={{ animationDelay: `${index * 35}ms` }}>
            <Link href={`/projects/${project.slug}/`} className="project">
              <div
                className={`project-thumb project-thumb-${project.slug}`}
                onPointerMove={aimPreview}
                onPointerLeave={resetPreview}
                onPointerCancel={resetPreview}
              >
                <div className="project-plane">
                  <div className="project-screen-frame">
                    <Image src={projectScreenPath(project.slug)} width={projectScreens[project.slug].width} height={projectScreens[project.slug].height} alt="" sizes="(max-width: 600px) 90vw, 300px" />
                  </div>
                </div>
              </div>
              <div className="project-card-copy">
                <ProjectLogo project={project} />
                <div className="project-text">
                  <div className="project-heading"><h3>{project.title}</h3><span className="project-arrow" aria-hidden="true">↗</span></div>
                  <p>{project.summary}</p>
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
