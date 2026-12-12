import type { MetadataRoute } from "next";
import { origin, projects } from "./data";
import { notes } from "./notes/data";
export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: origin + "/" },
    { url: origin + "/about/" },
    ...projects.map(({ slug }) => ({ url: origin + "/projects/" + slug + "/" })),
    { url: origin + "/labs/" },
    { url: origin + "/now/" },
    { url: origin + "/notes/" },
    ...notes.map(({ slug }) => ({ url: origin + "/notes/" + slug + "/" })),
  ];
}
