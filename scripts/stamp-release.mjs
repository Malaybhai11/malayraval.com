import { execFileSync } from "node:child_process";
import { accessSync, writeFileSync } from "node:fs";

accessSync(new URL("../out/index.html", import.meta.url));
const revision = (process.env.WORKERS_CI_COMMIT_SHA ||
  execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" })).trim();
if (!/^[0-9a-f]{40}$/.test(revision)) throw new Error("Expected a full Git commit SHA");
writeFileSync(new URL("../out/release.txt", import.meta.url), revision + "\n");
console.log("Stamped release " + revision);
