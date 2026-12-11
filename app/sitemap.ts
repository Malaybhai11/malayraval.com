import type { MetadataRoute } from "next";
import { origin, projects } from "./data";
export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  return [{url:origin+"/"},...projects.map(p=>({url:origin+"/projects/"+p.slug+"/"}))];
}
