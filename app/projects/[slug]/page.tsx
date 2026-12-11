import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { projects } from "../../data";
import { Glyph } from "../../glyph";

export const dynamicParams = false;
export const generateStaticParams = () => projects.map(({slug}) => ({slug}));
type Props = {params: Promise<{slug: string}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {slug}=await params;
  const p=projects.find(x=>x.slug===slug);
  return p ? {title:p.title, description:p.summary, alternates:{canonical:"/projects/"+p.slug+"/"}, openGraph:{title:p.title+" · Malay Raval",description:p.summary,url:"/projects/"+p.slug+"/",images:["/social.png"]}} : {};
}

export default async function ProjectPage({params}: Props) {
  const {slug}=await params;
  const p=projects.find(x=>x.slug===slug);
  if (!p) notFound();
  const next=projects[(projects.indexOf(p)+1)%projects.length];
  return <main id="content" className="detail wrap">
    <div id="top"><Link className="text-link" href="/#work">← All work</Link></div>
    <header className="detail-header">
      <div><p className="eyebrow">{p.group} <span className="sep">/</span> {p.label}</p><h1>{p.title}<span>.</span></h1><p className="intro">{p.headline}</p></div>
      <div className={"detail-glyph glyph-"+p.glyph}><Glyph kind={p.glyph}/></div>
    </header>
    <div className="detail-body">
      <section><p className="eyebrow">01 / CONTEXT</p><h2>The problem</h2><p>{p.problem}</p></section>
      <section><p className="eyebrow">02 / APPROACH</p><h2>What I built</h2><p>{p.approach}</p></section>
    </div>
    <ul className="subjects" aria-label="Project topics">{p.subjects.map(subject=><li key={subject}>{subject}</li>)}</ul>
    <div className="hero-actions"><a className="primary" href={p.href}>{p.href.includes("github.com")?"View repository":"Visit project"} <span aria-hidden="true">↗</span></a>{"source" in p && <a className="text-link" href={p.source}>Source code ↗</a>}</div>
    <div className="next-project"><span className="eyebrow">NEXT PROJECT</span><Link href={"/projects/"+next.slug+"/"}>{next.title} <span aria-hidden="true">↗</span></Link></div>
  </main>;
}
