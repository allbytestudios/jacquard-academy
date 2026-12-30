# Jacquard Academy

The website for [jacquardacademy.com](https://jacquardacademy.com): free coding lessons in JavaScript and TypeScript, with small games to build along the way.

The site is live. Deploys are started by hand: the "Build and deploy" workflow on GitHub.

- No accounts, tracking or ads. Progress stays in the learner's own browser.
- The lessons, games and code editor come from [Jacquard Engine](https://github.com/allbytestudios/jacquard-engine). This repo holds the pages and the deploy.

## Working on it

```sh
npm install
npm run draft         # build with the lessons in ../jacquard-engine, committed or not
npm run draft:serve   # show it at http://localhost:4330/ (leave it running; after a new draft, reload the page)
npm test              # try the built site in Microsoft Edge
```

### Trying new pages on the live site

New page designs can go live without everyone seeing them. Open [/?preview=on](https://jacquardacademy.com/?preview=on) to see them in
that browser, and `/?preview=off` to go back. `src/lib/release.ts` has the switch that shows them to everyone.

The public site is built only from the engine commit in `ENGINE_COMMIT`, which must be on the engine's `main` branch.

Lessons that aren't released yet go along. The same `?preview=on` shows them, and opens every book.
The engine's `packages/lessons/src/drafts.ts` lists them. See its `docs/LESSONS.md`.
