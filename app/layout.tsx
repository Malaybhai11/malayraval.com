import type { Metadata } from "next";
import Link from "next/link";
import { github, linkedin, origin } from "./data";
import "./site.css";

const description = "Malay Raval builds developer tools and business software. Explore KeyKing, Marshell, Ledgion and more.";
export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: { default: "Malay Raval · Software systems, not just code", template: "%s · Malay Raval" },
  description,
  openGraph: { type:"website", title:"Malay Raval · Selected work", description, url:origin, images:[{url:"/social.png",width:1200,height:630,alt:"Malay Raval / Software systems, not just code"}] },
  twitter: { card:"summary_large_image", creator:"@MalayRaval11" },
  icons: { icon:"/mark.svg" },
};

export default function Layout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="en"><body>
    <a className="skip" href="#content">Skip to content</a>
    <header className="site-header wrap">
      <Link className="brand" href="/" aria-label="Malay Raval home"><span className="brand-mark" aria-hidden="true">M<span>.</span></span><span>MALAY RAVAL</span></Link>
      <nav aria-label="Main navigation"><Link href="/#work">Work</Link><Link href="/#about">About</Link><Link href="/#contact" className="nav-contact">Contact <span aria-hidden="true">↗</span></Link></nav>
    </header>
    {children}
    <footer className="site-footer wrap"><span>© {new Date().getUTCFullYear()} Malay Raval</span><div><a href={github}>GitHub ↗</a><a href={linkedin}>LinkedIn ↗</a></div><a href="#top" className="to-top">Back to top ↑</a></footer>
  </body></html>;
}
