"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { projects, type Project } from "./data";
import { ProjectLogo } from "./project-logo";
import { projectScreenPath, projectScreens } from "./project-screens";

export function LinkPreview({ children, href, slug }: { children: ReactNode; href: string; slug: Project["slug"] }) {
  const root = useRef<HTMLSpanElement>(null);
  const project = projects.find((item) => item.slug === slug)!;
  const screen = projectScreens[slug];

  useEffect(() => {
    function dismiss(event: KeyboardEvent) {
      if (event.key === "Escape" && root.current?.matches(":hover, :focus-within")) {
        root.current.dataset.dismissed = "true";
      }
    }
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, []);

  function position() {
    const anchor = root.current;
    if (!anchor) return;
    const { left, width, bottom } = anchor.getBoundingClientRect();
    const center = left + width / 2;
    const safeCenter = Math.max(132, Math.min(center, document.documentElement.clientWidth - 132));
    anchor.style.setProperty("--preview-offset", `${safeCenter - center}px`);
    anchor.dataset.side = window.innerHeight - bottom >= 196 ? "below" : "above";
    delete anchor.dataset.dismissed;
  }

  return (
    <span className="link-preview" ref={root} onMouseEnter={position} onFocus={position}>
      {href.startsWith("/") ? <Link href={href}>{children}</Link> : <a href={href}>{children}</a>}
      <span className="link-preview-card" aria-hidden="true">
        <span className={`link-preview-image project-thumb-${slug}`}>
          <Image src={projectScreenPath(slug)} width={screen.width} height={screen.height} alt="" sizes="232px" />
        </span>
        <span className="link-preview-caption">
          <ProjectLogo project={project} />
          <span><strong>{project.title}</strong><small>{project.group}</small></span>
          <span className="link-preview-arrow">↗</span>
        </span>
      </span>
    </span>
  );
}
