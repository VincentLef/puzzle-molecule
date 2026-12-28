# Design

First mockups of the game's look: a blackboard drawn on in chalk. They are pictures of the screens, not the game itself. Open any file in `screens/` in a browser; the main buttons link from one screen to the next.

| Screen | Computer | Phone |
| --- | --- | --- |
| Title | [page](screens/title.html), [image](images/title.jpg) | [page](screens/phone-title.html), [image](images/phone-title.jpg) |
| Lessons | [page](screens/lessons.html), [image](images/lessons.jpg) | [page](screens/phone-lessons.html), [image](images/phone-lessons.jpg) |
| Puzzle | [page](screens/puzzle.html), [image](images/puzzle.jpg) | [page](screens/phone-puzzle.html), [image](images/phone-puzzle.jpg) |
| Too many bonds | [page](screens/too-many-bonds.html), [image](images/too-many-bonds.jpg) | |
| All forms found | [page](screens/all-forms-found.html), [image](images/all-forms-found.jpg) | [page](screens/phone-solved.html), [image](images/phone-solved.jpg) |

![Puzzle screen](images/puzzle.jpg)

## Choices

- **Atoms are chalk circles**, a coloured ring with the letter inside. The other styles considered are in [atom-styles](images/atom-styles.jpg).
- Colours: carbon `#f3f1e7`, hydrogen `#9fd0f2`, oxygen `#ff8f7d`, nitrogen and highlights `#f6d978`, quiet text `#b9c2bb`.
- Fonts, loaded from Google Fonts: Caveat Brush for titles, formulas and buttons, Patrick Hand for the rest.
- The atoms left to place are chalk sticks in the tray, next to the eraser.
- Open bonds are dashed yellow lines. A bond that breaks the valence rule is crossed out in red.
- "Puzzle Molecule" is a placeholder title.

## Changing the screens

The pages in `screens/` are generated, so edit `source/screens.py` and run it again:

```sh
pip install numpy pillow
python design/source/backgrounds.py    # board and tray textures, into assets/
python design/source/screens.py        # pages, into screens/
node design/source/screenshots.mjs     # pictures, into images/
```
