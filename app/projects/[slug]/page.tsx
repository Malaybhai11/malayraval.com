import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { projects } from "../../data";
import { ProjectLogo } from "../../project-logo";
import { projectScreens, projectScreenPath } from "../../project-screens";

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({slug}) => ({slug}));
type Props = {params: Promise<{slug: string}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {slug}=await params;
  const p=projects.find(x=>x.slug===slug);
  return p ? {title:p.title, description:p.summary, alternates:{canonical:"/projects/"+p.slug+"/"}, openGraph:{title:p.title+" · Malay Raval",description:p.summary,url:"/projects/"+p.slug+"/",images:[{url:projectScreenPath(p.slug), ...projectScreens[p.slug]}]}} : {};
}

export default async function ProjectPage({params}: Props) {
  const {slug}=await params;
  const p=projects.find(x=>x.slug===slug);
  if (!p) notFound();
  const next=projects[(projects.indexOf(p)+1)%projects.length];
  const screen = projectScreens[p.slug];
  return <main id="content" className="detail wrap">
    <Link className="text-link breadcrumb" href="/#work">← All work</Link>
    <header className="detail-header">
      <div><p className="eyebrow">{p.group} <span className="sep">/</span> {p.label}</p><h1>{p.title}</h1><p className="intro">{p.headline}</p></div>
      <ProjectLogo project={p} large />
    </header>
    <figure className="project-screen">
      <a className="project-screen-link" href={projectScreenPath(p.slug)} aria-label={`Open full-size ${p.title} screenshot`}>
        <Image src={projectScreenPath(p.slug)} width={screen.width} height={screen.height} alt={screen.alt} sizes="(max-width: 752px) 95vw, 704px" />
      </a>
      <figcaption>{screen.caption}</figcaption>
    </figure>
    <div className="detail-body">
      <section><p className="eyebrow">01 / CONTEXT</p><h2>The problem</h2><p>{p.problem}</p></section>
      <section><p className="eyebrow">02 / APPROACH</p><h2>What I built</h2><p>{p.approach}</p></section>
    </div>
    <ul className="subjects" aria-label="Project topics">{p.subjects.map(subject=><li key={subject}>{subject}</li>)}</ul>
    <div className="hero-actions"><a className="primary" href={p.href}>{p.href.includes("github.com")?"View repository":"Visit project"} <span aria-hidden="true">↗</span></a>{"source" in p && <a className="text-link" href={p.source}>Source code ↗</a>}
      {p.slug === "keyking" && <>
        <Link className="text-link" href="/labs/#keyking">Simulate failover →</Link>
        <Link className="text-link" href="/notes/keyking-provider-failover/">How failover works →</Link>
      </>}
      {p.slug === "ledgion-hrms" && <>
        <Link className="text-link" href="/labs/#attendance">Try a punch review →</Link>
        <Link className="text-link" href="/notes/from-attendance-to-payroll/">From attendance to payroll →</Link>
      </>}
    </div>
    <div className="next-project"><span className="eyebrow">NEXT PROJECT</span><Link href={"/projects/"+next.slug+"/"}>{next.title} <span aria-hidden="true">↗</span></Link></div>
  </main>;
}
