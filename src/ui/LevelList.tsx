import type { ReactNode } from 'react';
import { formulaParts, type Formula as FormulaValue } from '../chem/molecule.ts';
import { reactionPar } from '../game/rules.ts';
import { itemsOf, useGame, type Mode } from '../game/store.ts';
import type { Level } from '../levels/index.ts';
import { reactions } from '../levels/reactions.ts';
import { Chalk } from './Chalk.tsx';
import { CodeFormula, Formula } from './Formula.tsx';
import { MODES, progressOf } from './modes.ts';
import { linkTo, TUTORIAL } from './route.ts';

const GROUPS: { name: string; holds: (forms: number) => boolean }[] = [
  { name: 'One form', holds: (forms) => forms === 1 },
  { name: 'Two or three', holds: (forms) => forms === 2 || forms === 3 },
  { name: 'Five or more', holds: (forms) => forms > 3 },
];

const spoken = (formula: FormulaValue) =>
  formulaParts(formula).map(([element, count]) => element + (count > 1 ? count : '')).join('');

function FindLevels() {
  const { found, taught } = useGame();
  const levels = itemsOf('find');
  const count = ({ id }: Level) => found[id]?.length ?? 0;
  // The tutorial comes first, but not for someone who already plays without it.
  const learning = !taught && !levels.some((level) => count(level) > 0);
  const next = learning ? null : levels.find((level) => count(level) < level.forms.length);
  const groups = GROUPS.map(({ name, holds }) => (
    <section key={name}>
      <h2>{name}</h2>
      <ul>
        {levels.filter(({ forms }) => holds(forms.length)).map((level) => (
          <li key={level.id}>
            <a
              className={level === next ? 'next' : ''}
              href={linkTo('find', level.id)}
              aria-label={`${spoken(level.formula)}, ${count(level)} of ${level.forms.length} found`}
            >
              <strong><Formula value={level.formula} /></strong>
              <span className="dots">
                {level.forms.map(({ code }, i) => <i key={code} className={i < count(level) ? 'on' : ''} />)}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  ));
  return (
    <>
      <section>
        <h2>Start here</h2>
        <ul>
          <li>
            <a className={learning ? 'next' : ''} href={TUTORIAL} aria-label={`Tutorial, ${taught ? 'done' : 'not done yet'}`}>
              <strong>Tutorial</strong>
              <span className="dots"><i className={taught ? 'on' : ''} /></span>
            </a>
          </li>
        </ul>
      </section>
      {groups}
    </>
  );
}

function Side({ codes }: { codes: string[] }): ReactNode {
  return [...new Set(codes)].map((code, i) => {
    const times = codes.filter((other) => other === code).length;
    return (
      <span key={code}>
        {i > 0 && ' + '}
        {times > 1 && `${times} `}
        <CodeFormula code={code} />
      </span>
    );
  });
}

const PARS = new Map(reactions.map((reaction) => [reaction.id, reactionPar(reaction)]));

function ReactionLevels() {
  const reacted = useGame((game) => game.reacted);
  const next = reactions.find(({ id }) => reacted[id] === undefined);
  return (
    <section>
      <ul className="wide">
        {reactions.map((reaction) => {
          const cuts = reacted[reaction.id];
          return (
            <li key={reaction.id}>
              <a className={reaction === next ? 'next' : ''} href={linkTo('reactions', reaction.id)}>
                <strong>{reaction.name}</strong>
                <span><Side codes={reaction.start} /> → <Side codes={reaction.goal} /></span>
                <small>
                  {cuts === undefined ? 'Not done yet' : `Done with ${cuts} energy`}
                  {cuts === PARS.get(reaction.id) && <span className="star" role="img" aria-label="Star"> ★</span>}
                </small>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function SynthesisLevels() {
  const made = useGame((game) => game.made);
  const syntheses = itemsOf('synthesis');
  const next = syntheses.find(({ id, steps }) => (made[id] ?? 0) < steps.length);
  return (
    <section>
      <ul className="wide">
        {syntheses.map((synthesis) => {
          const { id, name, steps } = synthesis;
          const done = made[id] ?? 0;
          return (
            <li key={id}>
              <a className={synthesis === next ? 'next' : ''} href={linkTo('synthesis', id)}>
                <strong>{name}</strong>
                <span><Side codes={steps[0]!.add} /> → {steps.map(({ name: made }) => made).join(' → ')}</span>
                <small>
                  {done >= steps.length ? 'Made' : `${done} of ${steps.length} steps done`}
                  {done >= steps.length && <span className="star" role="img" aria-label="Star"> ★</span>}
                </small>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const LISTS = { find: FindLevels, reactions: ReactionLevels, synthesis: SynthesisLevels };

export function LevelList({ mode }: { mode: Mode }) {
  const game = useGame();
  const { name, about } = MODES.find((item) => item.mode === mode)!;
  const List = LISTS[mode];
  return (
    <main className="levels">
      <Chalk />
      <a className="back" href="#menu">‹ Menu</a>
      <header>
        <h1 className="chalk">{name}</h1>
        <p className="count">{progressOf(mode, game)}</p>
      </header>
      <p className="note">{about}</p>
      <List />
    </main>
  );
}
