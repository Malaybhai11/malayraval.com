import type { Metadata } from "next";
import Link from "next/link";
import { github, linkedin, origin } from "./data";
import "./site.css";
import { Signature } from "./signature";

const description = "Malay Raval builds developer tools and business software. Explore KeyKing, Marshell, Ledgion and more.";
export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: { default: "Malay Raval · Software developer", template: "%s · Malay Raval" },
  description,
  openGraph: {
    type: "website", title: "Malay Raval · Software developer", description, url: origin,
    images: [{ url: "/social.png", width: 1200, height: 630, alt: "Malay Raval · Developer tools and business software" }],
  },
  twitter: { card: "summary_large_image", creator: "@MalayRaval11" },
  icons: { icon: "/mark.svg" },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en"><body id="top">
      <a className="skip" href="#content">Skip to content</a>
      <header className="site-header wrap">
        <Link className="brand" href="/" aria-label="Malay Raval home">
          <span className="brand-mark" aria-hidden="true">mr<span>.</span></span>
        </Link>
        <nav aria-label="Main navigation">
          <Link href="/#work">Work</Link>
          <Link href="/labs/">Labs</Link>
          <Link href="/notes/">Notes</Link>
          <Link href="/#contact">Contact</Link>
        </nav>
      </header>
      {children}
      <footer className="site-footer wrap">
        <Signature />
        <div><Link href="/now/">Now</Link><a href={github}>GitHub <span aria-hidden="true">↗</span></a><a href={linkedin}>LinkedIn <span aria-hidden="true">↗</span></a></div>
        <a href="#top" className="to-top" aria-label="Back to top">↑</a>
      </footer>
    </body></html>
  );
}
