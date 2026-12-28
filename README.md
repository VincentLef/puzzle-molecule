# Puzzle Molecule

A browser puzzle game. Each level gives a formula. Bond its atoms within their valence limits, and find every way they can connect.

There are three ways to play:

- **Find them all:** a map links forms that are one moved bond apart, and shows where new ones are waiting. Some forms do not last and turn into another one.
- **Reactions:** cut and bond the molecules on the board until they have become others, before the energy runs out. Each cut uses one.
- **Synthesis:** build a well-known compound from basic molecules in several steps. What a step makes stays on the board for the next step. Cuts are free here.

## Run it

Needs Node 22.18 or later.

```sh
npm install
npm run dev -- --host   # --host lets a phone on the same Wi-Fi open it
```

| Command | What it does |
| --- | --- |
| `npm test` | Chemistry, rules and layout tests |
| `npm run e2e` | Plays the game in Chromium, by mouse and by touch. First time: `npx playwright install chromium` |
| `npm run build` | Type check, then static site in `dist/` |
| `npm run levels` | Rebuilds `src/levels/levels.json` from `definitions.ts` |

## Put it online

Each merge to `main` runs the tests, builds the game and publishes it at https://vincentlef.github.io/puzzle-molecule/ (`.github/workflows/deploy.yml`). In the repository settings, the source under Pages must be "GitHub Actions".

## Where things are

- `src/chem`: valence, the same-structure check, and the search for every form of a formula. No interface code.
- `src/levels`: `definitions.ts` is written by hand, `levels.json` is generated, with the links of the map. `reactions.ts` holds the reactions and `syntheses.ts` the multi-step syntheses.
- `src/game`: board rules (`rules.ts`), atom placement (`layout.ts`) and state (`store.ts`).
- `src/i18n`: the languages. `en.ts` and `fr.ts` hold the words of the interface, and `useWords.ts` the language in use, which follows the browser until the player picks one in the menu.
- `src/music`: the background music, an original piece made for the game, and what plays it. It loops without a gap, starts at the first tap and stops while the game is out of view.
- `src/ui`: React screens (`Menu`, `LevelList`, `Play`; `route.ts` keeps the current one in the address) and the SVG board. Colours are in `style.css`. The chalk atoms and bonds of the board are drawn once on a canvas in `chalk.ts` and shown as images, so they stay smooth to drag. The faint notes and eraser marks behind them are in `Backdrop.tsx`.

## Translate

Names and explanations of molecules are next to each other in every language in `src/levels`, as `{ en: '…', fr: '…' }`. Everything else is in `src/i18n`. The type check fails if a language misses a text. In French, `npm test` checks for a non-breaking space before `! ? : ; %` and for curly apostrophes. Keep texts about as long as the English ones, so the board keeps its size on a phone.

To add a language, add it to `src/i18n/language.ts` and follow the type errors.

## Add a level

Add the formula to `src/levels/definitions.ts` with `forms: {}` and run `npm run levels`. It lists the code of every form that still needs text. Give each one a `name` and an `about`, the short explanation shown when the player finds it, both in English (`en`) and French (`fr`), and run it again. If a molecule is unstable or has no real use, say so in `about`.

Forms are ways of connecting the atoms. Rings and unstable molecules count. Mirror images and cis/trans pairs count as one.

If a form is unstable and turns into another one in real life, give it `becomes` with the code of that form. It must be one moved bond away.

## Change the tutorial

Its two boards are in `src/levels/tutorial.ts`, what it says is under `lesson` in `src/i18n/en.ts` and `fr.ts`, and when it says it is in `src/game/tutorial.ts`. The pointing hand works out the next move from the board, so it also helps after a wrong bond. It tries every drawing, so keep a board to about four loose atoms.

## Explain a molecule

A press on a formula opens a dialog that says what the molecule is and what it is used for. A form of a "Find them all" level uses its text in `definitions.ts`. Every other molecule that a reaction or a synthesis shows needs one in `src/levels/molecules.ts`, by its structure code, and `npm test` fails if it is missing. Check the facts against a source. The formula of a level only names the forms the player has found.

## Add a reaction

Add it to `src/levels/reactions.ts`, with the molecules before and after as structure codes. The fewest cuts are worked out by trying every way to match the atoms, so keep it to about ten atoms. The energy is that number plus two (`SPARE_ENERGY` in `src/game/rules.ts`), and doing it with the fewest cuts earns a star.

## Add a synthesis

Add it to `src/levels/syntheses.ts`. A synthesis is a list of steps, and each step is a small
reaction: `add` puts new molecules on the board beside what the last step kept, `goal` is
everything the step must make, and `keep` says which of those go on to the next step. The
last step's `name` is the name of the compound.

Every code in `goal` must be the canonical code of that molecule, the same form the board
produces. `npm test` checks that a step's atoms balance, that its goal is reachable, and that
nothing starts the board already solved.

A ring can be drawn with its double bonds in two places, and both are the same molecule, so
list the other drawing in `same` or the step will refuse a right answer.
