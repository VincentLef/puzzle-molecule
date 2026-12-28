import { useLayoutEffect, useMemo } from 'react';
import { useGame } from '../game/store.ts';
import { instruction, nextMove } from '../game/tutorial.ts';
import { levels } from '../levels/index.ts';
import { lessons } from '../levels/tutorial.ts';
import { Backdrop } from './Backdrop.tsx';
import { Board } from './Board.tsx';
import { Formula } from './Formula.tsx';
import { linkTo, replaceWith } from './route.ts';

const NONE: string[] = [];

/** Two small boards that teach the controls, then the goal. */
export function Tutorial() {
  const { level, molecule, feedback, found, past, undo, openTutorial, nextLesson, endTutorial } = useGame();
  useLayoutEffect(openTutorial, [openTutorial]);
  const codes = found[level.id] ?? NONE;
  const ready = lessons.includes(level);
  const move = useMemo(() => (ready ? nextMove(level, molecule, codes) : null), [ready, level, molecule, codes]);
  // The board still holds the last level until the tutorial has opened.
  if (!ready) return null;

  const last = level === lessons.at(-1);
  const about = !move && feedback?.kind === 'found' && level.forms.find(({ code }) => code === feedback.code)!.about;
  const finish = () => {
    endTutorial();
    replaceWith(linkTo('find', levels[0]!.id));
  };

  return (
    <main>
      <Backdrop />
      <a className="back" href={linkTo('find')}>‹ Find them all</a>
      <header>
        <h1>Build <Formula value={level.formula} /></h1>
        <p className="count">{codes.length} of {level.forms.length} found</p>
      </header>
      <div className="play">
        <Board guide={move} />
      </div>
      <p className="message lesson" role="status">
        {instruction(level, molecule, codes, feedback, past.length > 0)}
        {about && <span className="about">{about}</span>}
      </p>
      <footer>
        <button onClick={undo} disabled={past.length === 0}>Undo</button>
        {!move && (
          <button className="primary" onClick={last ? finish : nextLesson}>
            {last ? 'Next level' : 'Continue'}
          </button>
        )}
      </footer>
    </main>
  );
}
