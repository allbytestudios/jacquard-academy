import { RELEASED } from "../lib/release";

export const GET = ({ site }: { site: URL }) => new Response(`User-agent: *\nAllow: /\n${RELEASED ? `\nSitemap: ${new URL("/sitemap.xml", site)}\n` : ""}`);
