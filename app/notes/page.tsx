import type { Metadata } from "next";
import Link from "next/link";
import { notes } from "./data";

export const metadata: Metadata = {
  title: "Build notes",
  description: "Short notes on the design decisions behind Malay Raval’s projects.",
  alternates: { canonical: "/notes/" },
  openGraph: { title: "Build notes · Malay Raval", url: "/notes/" },
};

export default function NotesPage() {
  return (
    <main id="content" className="detail wrap">
      <Link className="text-link breadcrumb" href="/">← Home</Link>
      <header className="detail-header">
        <p className="eyebrow">Writing</p>
        <h1>Build notes</h1>
        <p className="intro">Short notes on why the projects work the way they do.</p>
      </header>
      <ul className="note-list">
        {notes.map((note) => (
          <li key={note.slug}>
            <Link className="note-row" href={`/notes/${note.slug}/`}>
              <span className="note-topic">{note.topic}</span>
              <span className="note-title">{note.title}</span>
              <span className="note-arrow" aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
