# Puzzle Molecule

A browser puzzle game. Each level gives a formula. Bond its atoms within their valence limits, and find every way they can connect.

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
- `src/levels`: `definitions.ts` is written by hand, `levels.json` is generated.
- `src/game`: board rules (`rules.ts`), atom placement (`layout.ts`) and state (`store.ts`).
- `src/ui`: React screens and the SVG board. Colours and atom styles are in `style.css`.

## Add a level

Add the formula to `src/levels/definitions.ts` with `forms: {}` and run `npm run levels`. It lists the code of every form that still needs text. Give each one a `name` and an `about`, the short explanation shown when the player finds it, and run it again. If a molecule is unstable or has no real use, say so in `about`.

Forms are ways of connecting the atoms. Rings and unstable molecules count. Mirror images and cis/trans pairs count as one.
