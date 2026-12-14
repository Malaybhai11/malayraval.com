import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { studies } from "../../case-studies";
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
  const study = studies[p.slug];
  const [x, y, width, height] = study.crop;
  return <main id="content" className="detail wrap">
    <Link className="text-link breadcrumb" href="/#projects">← All case studies</Link>
    <header className="detail-header">
      <div><p className="eyebrow">Case study <span className="sep">/</span> {p.group}</p><h1>{p.title}</h1><p className="intro">{p.headline}</p></div>
      <ProjectLogo project={p} large />
    </header>
    <div className="detail-body study-start">
      <section><p className="eyebrow">01 / Context</p><h2>The problem</h2><p>{p.problem}</p></section>
      <section><p className="eyebrow">02 / My role</p><h2>{study.role}</h2><p>{study.contribution}</p></section>
    </div>
    <figure className="project-screen">
      <a className="project-screen-link" href={projectScreenPath(p.slug)} aria-label={`Open full-size ${p.title} screenshot`}>
        <Image src={projectScreenPath(p.slug)} width={screen.width} height={screen.height} alt={screen.alt} sizes="(max-width: 752px) 95vw, 704px" />
      </a>
      <figcaption>{screen.caption}</figcaption>
    </figure>
    <section className="study-focus">
      <div>
        <p className="eyebrow">03 / Design decision</p>
        <h2>{study.decision}</h2>
        <p>{study.rationale}</p>
      </div>
      <div className="study-crop" style={{aspectRatio: width / height}}>
        <Image src={projectScreenPath(p.slug)} width={screen.width} height={screen.height} alt={study.detail}
          style={{width: (screen.width / width * 100) + "%", left: (-x / width * 100) + "%", top: (-y / height * 100) + "%"}} />
      </div>
    </section>
    <section className="study-result">
      <p className="eyebrow">04 / Outcome</p>
      <h2>What shipped</h2>
      <p>{study.outcome}</p>
      {study.proof && <a className="text-link" href={study.proof.href}>{study.proof.label} ↗</a>}
    </section>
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
