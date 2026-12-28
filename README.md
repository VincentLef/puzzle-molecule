# Puzzle Molecule

A browser puzzle game. Each level gives a formula. Bond its atoms within their valence limits, and find every way they can connect.

There are two ways to play:

- **Find them all:** a map links forms that are one moved bond apart, and shows where new ones are waiting. Some forms do not last and turn into another one.
- **Reactions:** cut and bond the molecules on the board until they have become others, before the energy runs out. Each cut uses one.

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

## Where things are

- `src/chem`: valence, the same-structure check, and the search for every form of a formula. No interface code.
- `src/levels`: `definitions.ts` is written by hand, `levels.json` is generated, with the links of the map. `reactions.ts` holds the reactions.
- `src/game`: board rules (`rules.ts`), atom placement (`layout.ts`) and state (`store.ts`).
- `src/ui`: React screens (`Menu`, `LevelList`, `Play`; `route.ts` keeps the current one in the address) and the SVG board. Colours and atom styles are in `style.css`.

## Add a level

Add the formula to `src/levels/definitions.ts` with `forms: {}` and run `npm run levels`. It lists the code of every form that still needs text. Give each one a `name` and an `about`, the short explanation shown when the player finds it, and run it again. If a molecule is unstable or has no real use, say so in `about`.

Forms are ways of connecting the atoms. Rings and unstable molecules count. Mirror images and cis/trans pairs count as one.

If a form is unstable and turns into another one in real life, give it `becomes` with the code of that form. It must be one moved bond away.

## Change the tutorial

Its two boards are in `src/levels/tutorial.ts`, and what it says is in `src/game/tutorial.ts`. The pointing hand works out the next move from the board, so it also helps after a wrong bond. It tries every drawing, so keep a board to about four loose atoms.

## Add a reaction

Add it to `src/levels/reactions.ts`, with the molecules before and after as structure codes. The fewest cuts are worked out by trying every way to match the atoms, so keep it to about ten atoms. The energy is that number plus two (`SPARE_ENERGY` in `src/game/rules.ts`), and doing it with the fewest cuts earns a star.
