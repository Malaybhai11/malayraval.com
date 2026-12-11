import type { Metadata } from "next";
import Link from "next/link";
import { noteFormats, notes } from "./data";
import styles from "./notes.module.css";

const description = "What Malay Raval shipped and the engineering decisions behind KeyKing, Ledgion, and other projects.";

export const metadata: Metadata = {
  title: "Build notes",
  description,
  alternates: { canonical: "/notes/" },
  openGraph: { title: "Build notes · Malay Raval", description, url: "/notes/" },
};

export default function NotesPage() {
  return (
    <main id="content" className="detail wrap">
      <Link className="text-link breadcrumb" href="/">← Home</Link>
      <header className="detail-header">
        <p className="eyebrow">Writing</p>
        <h1>Build notes</h1>
        <p className="intro">What changed, how it works, and why I built it that way.</p>
      </header>
      {noteFormats.map((format) => (
        <section className={styles.group} key={format.name}>
          <h2>{format.title}</h2>
          <p>{format.description}</p>
          <ul className="note-list">
            {notes.filter((note) => note.format === format.name).map((note) => (
              <li key={note.slug}>
                <Link className="note-row" href={`/notes/${note.slug}/`}>
                  <span className="note-topic">{note.topic}</span>
                  <span className={styles.rowCopy}>
                    <span className="note-title">{note.title}</span>
                    <span className={styles.rowDescription}>{note.description}</span>
                  </span>
                  <span className="note-arrow" aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
