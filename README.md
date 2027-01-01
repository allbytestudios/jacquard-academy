# Jacquard Academy

The website for [jacquardacademy.com](https://jacquardacademy.com): free coding lessons in JavaScript and TypeScript, with small games to build along the way.

The site is live. Deploys are started by hand: the "Build and deploy" workflow on GitHub.

- No accounts or ads. Progress stays in the learner's own browser. The site only keeps daily totals, such as how many finished a lesson or how long sessions are, and nothing about who did (`src/scripts/count.ts`, and `CountFunction` in `infra/site.yaml`).
- The lessons are in `course/`: a list for each book (`project.json`) and a `.jnote` file for each lesson. Class 101 is in `course/` itself, at `/book/`. The others are in a folder with their number, at `/book/201/` and so on. Every book there is on the front page; `state` in `src/lib/matrix.ts` must name it too.
- The games, the code editor and the frame that shows the lessons come from [Lasse Engine](https://github.com/allbytestudios/lasse-engine). This repo holds the lessons, the pages and the deploy.

## Working on it

```sh
npm install
npm run draft         # build with the lessons in ../jacquard-engine, committed or not
npm run draft:serve   # show it at http://localhost:4330/ (leave it running; after a new draft, reload the page)
npm test              # try the built site in Microsoft Edge
```

The public site is built only from the engine commit in `ENGINE_COMMIT`, which must be on the engine's `main` branch.

The engine still has the older lessons. Their addresses lead to the book, and what someone did in them counts there.
