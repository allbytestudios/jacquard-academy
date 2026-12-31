# The course

The lessons of Jacquard Academy, as notebook files (`.jnote`): readable text with code and tests. One file is one lesson, and this folder is their only place.
The program that shows them is part of [Lasse Engine](https://github.com/allbytestudios/lasse-engine), which has no lessons of its own.

- `O1-maps.jnote`: the lesson's id and title. The id and the names in `{# }` never change, because learners' progress is saved under them.
- `released: no` at the top of a file: the lesson hasn't been reviewed yet. If there's an older version of it, the chapter keeps linking to that one, and this one only shows under `/notebooks/`.
- `words.json`: what every word and sign in the programs means, for "What's this?".
- `convert.mjs`: turns the older lessons into files. It goes when they are all here.

Every solution must pass its tests, and the first code must not. From a folder of lasse-engine: `node scripts/check-notebooks.mjs <files>`.

## License

The lessons and `words.json` are licensed under the [Creative Commons Attribution-ShareAlike 4.0 International license](https://creativecommons.org/licenses/by-sa/4.0/)
(CC BY-SA 4.0), unlike the code of this site. You may use and change them if you give credit, say what you changed, and share your version under the same license.

### Sources

Most lessons were written for this project. These three adapt someone else's text:

| Lesson | Source |
|---|---|
| T6 Limits of types | Adapted from [Reading 1: Static Checking](https://web.mit.edu/6.102/www/sp25/classes/01-static-checking/) |
| F2 Types for function inputs and result | Adapted from [Reading 4: Specifications](https://web.mit.edu/6.102/www/sp25/classes/04-specifications/) |
| F5 Writing test cases | Adapted from [Reading 2: Testing](https://web.mit.edu/6.102/www/sp25/classes/02-testing/) |

The three readings are from MIT's course [6.102 Software Construction](https://web.mit.edu/6.102/www/sp25/), Spring 2025. They were "collaboratively
authored by Rob Miller and Max Goldman, with contributions from" others, who are named at the end of each reading, and are licensed under CC BY-SA 4.0.
MIT doesn't endorse this project.

**What was changed:** the lessons are much shorter, in simpler words and with new examples and exercises.

- **T6** takes the three moments at which a mistake can be found (static, dynamic, no checking), the rule that types can't check one particular
  value, the limits of `number`, and writing down assumptions.
- **F2** takes the parts of a specification (signature, what it requires, what it gives back), who is responsible for which part, saying what and not
  how, the idea of `find`, and empty arrays in place of `null`.
- **F5** takes why trying everything or anything doesn't work, dividing inputs into groups, testing borders, writing tests first, and running them again after changes.

## Which language

The programs are TypeScript, but the lessons teach ideas that work in other languages, too: types, enumerations, functions, and why you'd use them. So the texts say "the type checker" or "the computer", and name a language only where it does something in its own way, or in a link to a reference. The lesson T1 explains where TypeScript comes from.
