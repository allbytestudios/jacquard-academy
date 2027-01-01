# Lessons that are projects

Some chapters are small programs with several files. Their lessons lie in the project, beside its code.

| Folder | What it is |
|---|---|
| `201/battle` | The battle: the game at the end of 201's first chapter |
| `201/larger` | Larger programs: 201's fifth chapter. Its first lesson is still missing |

In each of them, `project/` is what the learner gets, and `finished/` has the files as they are when all tasks are done.

They aren't on the website yet. They need a newer version of [Lasse Engine](https://github.com/allbytestudios/lasse-engine) than the one it uses, so they aren't in `course/`, which the website reads.
To check them, from a folder of lasse-engine: `node scripts/check-notebooks.mjs --project <folder>/project/project.json --finished <folder>/finished`.

Everything in this folder is licensed under the [Creative Commons Attribution-ShareAlike 4.0 International license](https://creativecommons.org/licenses/by-sa/4.0/) (CC BY-SA 4.0), like the course.
