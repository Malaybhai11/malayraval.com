import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { origin, projects } from "../../data";
import { jsonLd, person } from "../../profile";
import { projectScreens, projectScreenPath } from "../../project-screens";
import { notes } from "../data";
import styles from "../notes.module.css";

export const dynamicParams = false;
export const generateStaticParams = () => notes.map(({ slug }) => ({ slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const note = notes.find((item) => item.slug === slug);
  if (!note) return {};
  return {
    title: note.title,
    authors: [{ name: person.name, url: "/about/" }],
    description: note.description,
    alternates: { canonical: `/notes/${slug}/` },
    openGraph: {
      type: "article",
      title: note.title,
      description: note.description,
      url: `/notes/${slug}/`,
      images: ["/social.png"],
      ...(note.publishedAt ? { publishedTime: `${note.publishedAt}T00:00:00+05:30` } : {}),
    },
  };
}

export default async function NotePage({ params }: Props) {
  const { slug } = await params;
  const note = notes.find((item) => item.slug === slug);
  if (!note) notFound();
  const project = projects.find((item) => item.slug === note.project);
  const article = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    url: origin + "/notes/" + note.slug + "/",
    headline: note.title,
    description: note.description,
    author: person,
    ...(note.publishedAt ? { datePublished: note.publishedAt } : {}),
  };
  return (
    <main id="content" className="detail wrap">
      <Link className="text-link breadcrumb" href="/notes/">← All notes</Link>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(article) }} />
      <article>
        <header className="detail-header">
          <p className="eyebrow">{note.format} · {note.topic}</p>
          <h1>{note.title}</h1>
          <p className="intro">{note.description}</p>
          <p className={styles.date}>
            By <Link className="text-link" href="/about/" rel="author">{person.name}</Link>
            {note.publishedAt && <> · <time dateTime={note.publishedAt}>{note.publishedLabel}</time></>}
          </p>
        </header>
        {note.includeKeyKingTrace && (
          <figure className={styles.trace}>
            <Image
              src={projectScreenPath("keyking")}
              width={projectScreens.keyking.width}
              height={projectScreens.keyking.height}
              sizes="(max-width: 750px) calc(100vw - 48px), 704px"
              alt="Recorded SDK test showing HTTP 429 from OpenAI, then a successful response from Groq."
            />
            <figcaption>Recorded KeyKing SDK test with mocked providers. No live requests or API credentials.</figcaption>
          </figure>
        )}
        <div className="note-prose">
          {note.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              <p>{section.body}</p>
            </section>
          ))}
        </div>
        <div className={styles.links}>
          {note.links?.map(({ href, label }) =>
            href.startsWith("/") ? (
              <Link className="text-link" key={href} href={href}>{label} <span aria-hidden="true">→</span></Link>
            ) : (
              <a className="text-link" key={href} href={href}>{label} <span aria-hidden="true">↗</span></a>
            ),
          )}
          {project && <Link className="text-link" href={`/projects/${project.slug}/`}>Explore {project.title} <span aria-hidden="true">→</span></Link>}
        </div>
      </article>
    </main>
  );
}
