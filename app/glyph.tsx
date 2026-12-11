import type { Project } from "./data";

export function Glyph({ kind }: { kind: Project["glyph"] }) {
  return <svg aria-hidden="true" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
    {kind === "key" && <><path d="M10 22a12 12 0 1 1 21 8l-1 4-15 15-7-7 5-5 5 1 4-5 1-3A12 12 0 0 1 10 22Z"/><circle cx="21" cy="21" r="3"/><path d="M37 17h16v30H33M47 25h-6m6 7h-6m6 7h-6"/></>}
    {kind === "shell" && <><rect x="7" y="11" width="50" height="41" rx="3"/><path d="M7 20h50M17 29l7 6-7 6m13 0h12m5-25h5"/></>}
    {kind === "ledger" && <><rect x="12" y="10" width="40" height="44" rx="2"/><path d="M12 21h40M23 29h19M23 37h19M23 45h19m-23-8h1m-1-8h1m-1 16h1"/></>}
    {kind === "campus" && <><path d="M6 25 32 12l26 13H6Zm4 25h44m-39 0V30m11 20V30m12 20V30m11 20V30M6 55h52"/><circle cx="32" cy="20" r="1"/></>}
    {kind === "nodes" && <><path d="m15 18 18 13 15-14M33 31l14 17m-14-17L17 46"/><circle cx="33" cy="31" r="6"/><circle cx="14" cy="17" r="4"/><circle cx="50" cy="16" r="4"/><circle cx="49" cy="49" r="4"/><circle cx="15" cy="48" r="4"/></>}
  </svg>;
}
