# Lessons that are projects

Some chapters are small programs with several files. Their lessons lie in the project, beside its code.

| Folder | What it is |
|---|---|
| `101/battleship` | Battleship: the game at the end of 101's fourth chapter. The learner's files are in `sea` |
| `101/tic-tac-toe` | Tic-tac-toe: a game in 101's sixth chapter. The learner's files are in `rules` |
| `101/snake` | Snake: the game at the end of 101. The learner's files are in `rules` |
| `201/battle` | The battle: the game at the end of 201's first chapter |
| `201/larger` | Larger programs: 201's fifth chapter. |
| `201/outside` | Choosing the outside: 201's sixth chapter |
| `201/animals` | Past the animals: the board game at the end of 201. Its ready-made files have `"given": true` in `project.json` |
| `208/apples` | Falling apples: 208's first chapter, a game of catching. The learner's files are in `rules` |
| `208/hop` | Hop: 208's second chapter, a game of jumping. The learner's files are in `rules` |
| `208/fireflies` | Fireflies: 208's third chapter, a game of collecting in a garden at night. The learner's files are in `rules` |
| `208/garden` | The living garden: 208's fourth chapter, the same garden with movement, sound and a camera. The learner's files are in `life` |

The pictures in `201/animals` were made for this project with an AI image tool.

In each of them, `project/` is what the learner gets, and `finished/` has the files as they are when all tasks are done.

On the website, each one has its own page, such as `/book/201/battle/`. In the list of its book, `course/201/project.json`, its lessons have a `link` to it instead of a `path`, such as `/book/201/larger/#into-files`. Their ids are the same in both lists.
To check them, from a folder of lasse-engine: `node scripts/check-notebooks.mjs --project <folder>/project/project.json --finished <folder>/finished`.

Everything in this folder is licensed under the [Creative Commons Attribution-ShareAlike 4.0 International license](https://creativecommons.org/licenses/by-sa/4.0/) (CC BY-SA 4.0), like the course.
