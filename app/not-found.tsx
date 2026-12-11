import Link from "next/link";
export default function NotFound() {
  return <main id="content" className="detail wrap"><div id="top" className="detail-header"><div><p className="eyebrow">404 / OFF THE GRID</p><h1>Page not found<span>.</span></h1><p className="intro">This page isn’t in the project index.</p><Link className="primary" href="/">Back to home <span aria-hidden="true">↗</span></Link></div></div></main>;
}
