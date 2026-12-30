/**
 * Whether everyone gets the new version of the pages. While this is false, only a browser that opened /?preview=on
 * shows it, until /?preview=off. It isn't a secret: it only keeps unreviewed work out of everyone's way.
 * In the pages, class "next" marks what is new and "now" what it replaces. The new title, the sharing details and the
 * sitemap can't differ per browser, so they wait for this too.
 */
export const RELEASED = false;
