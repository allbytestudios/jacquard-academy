# The course

The lessons of Jacquard Academy, as notebook files (`.jnote`): readable text with code and tests. One file is one lesson, and this folder is their only place.
The program that shows them is part of [Jacquard Engine](https://github.com/allbytestudios/jacquard-engine), which has no lessons of its own.

- `O1-maps.jnote`: the lesson's id and title. The id and the names in `{# }` never change, because learners' progress is saved under them.
- `released: no` at the top of a file: the lesson hasn't been reviewed yet. The site shows it anyway.
- `words.json`: what every word and sign in the programs means, for "What's this?".
- `convert.mjs`: turns the older lessons into files. It goes when they are all here.

Every solution must pass its tests, and the first code must not. From a folder of jacquard-engine with the notebook: `node scripts/check-notebooks.mjs <files>`.

## License

The lessons and `words.json` are licensed under the [Creative Commons Attribution-ShareAlike 4.0 International license](https://creativecommons.org/licenses/by-sa/4.0/)
(CC BY-SA 4.0), unlike the code of this site. You may use and change them if you give credit, say what you changed, and share your version under the same license.

The lessons in this folder were written for this project. When one adapts someone else's text, it is listed here with its source and what was changed.
