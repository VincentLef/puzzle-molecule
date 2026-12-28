import { useLayoutEffect, useMemo } from 'react';
import { useGame } from '../game/store.ts';
import { instruction, nextMove } from '../game/tutorial.ts';
import { useWords } from '../i18n/useWords.ts';
import { levels } from '../levels/index.ts';
import { lessons } from '../levels/tutorial.ts';
import { Backdrop } from './Backdrop.tsx';
import { Board } from './Board.tsx';
import { LevelFormula } from './Formula.tsx';
import { linkTo, replaceWith } from './route.ts';

const NONE: string[] = [];

/** Two small boards that teach the controls, then the goal. */
export function Tutorial() {
  const { level, molecule, feedback, found, past, undo, openTutorial, nextLesson, endTutorial } = useGame();
  const { language, t } = useWords();
  useLayoutEffect(openTutorial, [openTutorial]);
  const codes = found[level.id] ?? NONE;
  const ready = lessons.includes(level);
  const move = useMemo(() => (ready ? nextMove(level, molecule, codes) : null), [ready, level, molecule, codes]);
  // The board still holds the last level until the tutorial has opened.
  if (!ready) return null;

  const last = level === lessons.at(-1);
  const about = !move && feedback?.kind === 'found' && level.forms.find(({ code }) => code === feedback.code)!.about[language];
  const finish = () => {
    endTutorial();
    replaceWith(linkTo('find', levels[0]!.id));
  };

  return (
    <main>
      <Backdrop />
      <a className="back" href={linkTo('find')}>‹ {t.modes.find.name}</a>
      <header>
        <h1>{t.build} <LevelFormula level={level} /></h1>
        <p className="count">{t.found(codes.length, level.forms.length)}</p>
      </header>
      <div className="play">
        <Board guide={move} />
      </div>
      <p className="message lesson" role="status">
        {instruction(level, molecule, codes, feedback, past.length > 0, language)}
        {about && <span className="about">{about}</span>}
      </p>
      <footer>
        <button onClick={undo} disabled={past.length === 0}>{t.undo}</button>
        {!move && (
          <button className="primary" onClick={last ? finish : nextLesson}>
            {last ? t.nextLevel : t.continue}
          </button>
        )}
      </footer>
    </main>
  );
}
