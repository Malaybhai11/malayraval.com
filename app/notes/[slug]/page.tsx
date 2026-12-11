import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { projects } from "../../data";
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
  return (
    <main id="content" className="detail wrap">
      <Link className="text-link breadcrumb" href="/notes/">← All notes</Link>
      <article>
        <header className="detail-header">
          <p className="eyebrow">{note.format} · {note.topic}</p>
          <h1>{note.title}</h1>
          <p className="intro">{note.description}</p>
          {note.publishedAt && <time className={styles.date} dateTime={note.publishedAt}>{note.publishedLabel}</time>}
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
