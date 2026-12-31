/** The sitemap: the pages worth finding with a search engine. */
import { course, lessons, projects } from "@jacquard-engine/lessons";
import { bookPath, lessonPath } from "../lib/books";
import { RELEASED } from "../lib/release";

export const getStaticPaths = () => (RELEASED ? [{ params: { map: "sitemap" } }] : []);

export function GET({ site }: { site: URL }) {
  const paths = ["/", "/matrix/", "/about/", "/privacy/", ...course.map(({ id }) => bookPath(id)), ...[...Object.keys(lessons), ...Object.keys(projects)].map(lessonPath)];
  const urls = paths.map((path) => `  <url><loc>${new URL(path, site)}</loc></url>`).join("\n");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
}
