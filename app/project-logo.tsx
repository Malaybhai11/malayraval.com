import Image from "next/image";
import type { Project } from "./data";

export function ProjectLogo({ project, large = false }: { project: Project; large?: boolean }) {
  const size = large ? 72 : 38;
  return (
    <span className={`project-logo project-logo-${project.slug}${large ? " project-logo-large" : ""}`}>
      <Image src={`/project-logos/${project.slug}.webp`} width={size} height={size} alt="" />
    </span>
  );
}
