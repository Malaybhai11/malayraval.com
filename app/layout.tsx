import type { Metadata } from "next";
import Link from "next/link";
import { github, linkedin, origin } from "./data";
import "./site.css";
import { KeyKingHandoff } from "./keyking-handoff";
import { Signature } from "./signature";

const description = "Malay Raval is a software developer in Jamnagar, India. Explore Ledgion, KeyKing and Marshell through working demos, project screenshots and engineering notes.";
export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: { default: "Malay Raval · Software developer behind Ledgion and KeyKing", template: "%s · Malay Raval" },
  description,
  openGraph: {
    type: "website", title: "Malay Raval · Software developer behind Ledgion and KeyKing", description, url: origin,
    images: [{ url: "/social.png", width: 1200, height: 630, alt: "Malay Raval · Developer tools and business software" }],
  },
  twitter: { card: "summary_large_image", creator: "@MalayRaval11" },
  icons: { icon: "/mark.svg" },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
    <head>
      <link rel="preload" href="/fonts/field-serif.woff" as="font" type="font/woff" crossOrigin="anonymous" />
      <link rel="preload" href="/fonts/nunito-sans-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
    </head>
    <body id="top">
      <a className="skip" href="#content">Skip to content</a>
      <KeyKingHandoff />
      <header className="site-header wrap">
        <Link className="brand" href="/" aria-label="Malay Raval home">
          <Signature />
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/#work">Work</Link>
          <Link href="/labs/">Labs</Link>
          <Link href="/notes/">Notes</Link>
          <Link href="/now/">Now</Link>
          <Link href="/#contact">Contact</Link>
        </nav>
      </header>
      {children}
      <footer className="site-footer wrap">
        <Signature />
        <div><Link href="/about/">About</Link><a href={github + "?tab=repositories"}>GitHub repos <span aria-hidden="true">↗</span></a><a href={linkedin}>LinkedIn <span aria-hidden="true">↗</span></a></div>
        <a href="#top" className="to-top" aria-label="Back to top">↑</a>
      </footer>
    </body></html>
  );
}
