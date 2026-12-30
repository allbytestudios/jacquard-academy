// Unreleased lessons, for whoever turned the preview on with ?preview=on. Import this before anything that looks at the lessons.
import { openPreview } from "@engine/preview";

export const previewing = openPreview();

function showBar(): void {
  const off = document.createElement("a");
  off.href = "?preview=off";
  off.textContent = "Turn off";
  const banner = document.createElement("p");
  banner.className = "draft";
  banner.append("Preview: you also see lessons that aren’t released yet, and every chapter is open. ", off);
  document.body.prepend(banner);
}

if (previewing) {
  // While new pages wait for release, Page.astro has this bar already.
  if (!document.querySelector(".draft.next")) showBar();
  // On the page of a book, what is "coming soon" to others becomes a link.
  for (const item of document.querySelectorAll<HTMLElement>("[data-draft]")) {
    const link = document.createElement("a");
    link.href = item.dataset.href!;
    link.textContent = item.querySelector(".name")!.textContent;
    item.querySelector(".name")!.replaceWith(link);
    item.classList.remove("later");
    if (item.matches("li")) item.dataset.topic = item.dataset.draft; // so that it gets its status
  }
  for (const soon of document.querySelectorAll<HTMLElement>("[data-soon-draft]")) soon.hidden = true;
}
