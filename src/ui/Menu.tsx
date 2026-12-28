import { useGame } from '../game/store.ts';
import { LANGUAGES, type Language } from '../i18n/language.ts';
import { useLanguage, useWords } from '../i18n/useWords.ts';
import { Chalk } from './Chalk.tsx';
import { MODES, progressOf } from './modes.ts';
import { linkTo } from './route.ts';

type Atom = [element: 'C' | 'N' | 'O', x: number, y: number];
/** Caffeine, laid out as in the title mockup. */
const ATOMS: Atom[] = [
  ['O', 213, 30], ['C', 213, 135], ['N', 122, 188], ['C', 30, 135], ['C', 122, 293], ['O', 30, 346], ['N', 213, 346],
  ['C', 213, 451], ['C', 305, 293], ['C', 305, 188], ['N', 405, 155], ['C', 438, 56], ['C', 468, 241], ['N', 405, 325],
];
const BONDS = [
  [0, 1, 2], [1, 2, 1], [2, 3, 1], [2, 4, 1], [4, 5, 2], [4, 6, 1], [6, 7, 1], [6, 8, 1], [8, 9, 2], [9, 1, 1],
  [9, 10, 1], [10, 11, 1], [10, 12, 1], [12, 13, 2], [13, 8, 1],
] as const;

function Caffeine() {
  return (
    <svg className="caffeine chalk" viewBox="0 0 498 481" aria-hidden="true">
      {BONDS.flatMap(([a, b, order]) => {
        const [, x1, y1] = ATOMS[a]!;
        const [, x2, y2] = ATOMS[b]!;
        const length = Math.hypot(x2 - x1, y2 - y1);
        return Array.from({ length: order }, (_, k) => {
          const shift = ((k - (order - 1) / 2) * 10) / length;
          const [dx, dy] = [-(y2 - y1) * shift, (x2 - x1) * shift];
          return <line key={`${a}-${b}-${k}`} className="stroke" x1={x1 + dx} y1={y1 + dy} x2={x2 + dx} y2={y2 + dy} />;
        });
      })}
      {ATOMS.map(([element, x, y], i) => (
        <g key={i} className={`atom-${element}`} transform={`translate(${x} ${y})`}>
          <circle className="disc" r={27} />
          <text className="symbol">{element}</text>
        </g>
      ))}
    </svg>
  );
}

function LanguagePicker() {
  const { language, t } = useWords();
  const speak = useLanguage((state) => state.speak);
  return (
    <div className="languages" role="group" aria-label={t.language}>
      {(Object.keys(LANGUAGES) as Language[]).map((each) => (
        <button key={each} lang={each} aria-pressed={each === language} onClick={() => speak(each)}>
          {LANGUAGES[each]}
        </button>
      ))}
    </div>
  );
}

export function Menu() {
  const game = useGame();
  const { t } = useWords();
  return (
    <main className="menu">
      <Chalk />
      <LanguagePicker />
      <Caffeine />
      <div className="choices">
        <h1 className="chalk">{t.title}</h1>
        <p className="note">{t.tagline}</p>
        <nav aria-label={t.modesLabel}>
          {MODES.map((mode) => (
            <a key={mode} href={linkTo(mode)}>
              <strong>{t.modes[mode].name}</strong>
              <span>{t.modes[mode].about}</span>
              <small>{progressOf(mode, game, t)}</small>
            </a>
          ))}
        </nav>
      </div>
    </main>
  );
}
