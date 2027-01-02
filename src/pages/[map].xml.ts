/** The sitemap: the pages worth finding with a search engine. */
import { bookPath, chapterPath, notebookPath, projectPath } from "../lib/books";
import { course } from "../lib/course";
import { books, hasOwnLessons, notebooks, projects } from "../lib/notebooks";

export const getStaticPaths = () => [{ params: { map: "sitemap" } }];

export function GET({ site }: { site: URL }) {
  const paths = ["/", "/matrix/", "/about/", "/privacy/", ...books.filter(({ project }) => hasOwnLessons(project)).map(({ number }) => bookPath(number)), ...course.map(({ id }) => chapterPath(id)), ...course.flatMap(({ milestone }) => milestone?.href ?? []),
    ...projects.map(({ number, name }) => projectPath(number, name)), ...notebooks.filter(({ project }) => project === undefined).map(({ id }) => notebookPath(id))];
  const urls = paths.map((path) => `  <url><loc>${new URL(path, site)}</loc></url>`).join("\n");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
}
