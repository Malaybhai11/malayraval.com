"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { categories, projects, type Project } from "./data";
import { projectScreens, projectScreenPath } from "./project-screens";

// Detail crops in native pixels from the same captures as the full project viewer.
// Position the fragments in CSS so touch, keyboard and mouse see the same work.
type Crop = [x: number, y: number, width: number, height: number];
const details: Record<Project["slug"], { line: string; crops: Crop[] }> = {
  keyking: {
    line: "Choose which AI provider takes over when the first one hits a limit.",
    crops: [[88, 457, 1267, 133], [88, 604, 1267, 133], [88, 751, 1267, 133]],
  },
  marshell: {
    line: "Watch four coding agents work without switching terminals.",
    crops: [[209, 41, 504, 174], [720, 367, 504, 174]],
  },
  "ledgion-hrms": {
    line: "Trace a day’s pay back to the punches behind it.",
    crops: [[132, 279, 583, 178], [1022, 148, 179, 44]],
  },
  "ledgion-campus": {
    line: "Follow a school fee from the front desk to the ledger.",
    crops: [[241, 190, 552, 116], [257, 522, 530, 131]],
  },
  synapse: {
    line: "Ask questions across articles, PDFs and recordings in one notebook.",
    crops: [[79, 145, 431, 341], [534, 145, 430, 335]],
  },
};

function CloseUp({ slug }: { slug: Project["slug"] }) {
  const screen = projectScreens[slug];
  return (
    <div className={"close-up close-up-" + slug} aria-hidden="true">
      {details[slug].crops.map(([x, y, width, height]) => (
        <div key={x + ":" + y} style={{ aspectRatio: width + "/" + height }}>
          <Image src={projectScreenPath(slug)} width={screen.width} height={screen.height}
            alt="" draggable={false} style={{
              width: (100 * screen.width / width) + "%",
              left: (-100 * x / width) + "%",
              top: (-100 * y / height) + "%",
            }} />
        </div>
      ))}
    </div>
  );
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
            <article className="project">
              <CloseUp slug={project.slug} />
              <div className="project-copy">
                <h3><Link href={"/projects/" + project.slug + "/"} className="project-link">
                  {project.title}<span className="project-arrow" aria-hidden="true">→</span>
                </Link></h3>
                <p>{details[project.slug].line}</p>
                <div className="project-actions">
                  {project.slug === "keyking" && <Link id="featured-lab" href="/labs/#keyking">Try the demo →</Link>}
                  {project.slug === "ledgion-hrms" && <Link href="/labs/#attendance">Try a punch review →</Link>}
                  {project.slug === "ledgion-campus" && <a href={project.href}>Visit Campus ↗</a>}
                  {"source" in project && <a href={project.source} aria-label={"View " + project.title + " on GitHub"}>GitHub ↗</a>}
                  {project.slug === "synapse" && <a href={project.href} aria-label="View Synapse OS on GitHub">GitHub ↗</a>}
                </div>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}
