import { formulaParts, type Formula as FormulaValue } from '../chem/molecule.ts';
import { reactionPar } from '../game/rules.ts';
import { itemsOf, useGame, type Mode } from '../game/store.ts';
import { useWords } from '../i18n/useWords.ts';
import type { Level } from '../levels/index.ts';
import { reactions } from '../levels/reactions.ts';
import { Chalk } from './Chalk.tsx';
import { CodeList, Formula } from './Formula.tsx';
import { progressOf } from './modes.ts';
import { explain } from './explained.ts';
import { linkTo, TUTORIAL } from './route.ts';

const GROUPS: { name: 'one' | 'few' | 'many'; holds: (forms: number) => boolean }[] = [
  { name: 'one', holds: (forms) => forms === 1 },
  { name: 'few', holds: (forms) => forms === 2 || forms === 3 },
  { name: 'many', holds: (forms) => forms > 3 },
];

const spoken = (formula: FormulaValue) =>
  formulaParts(formula).map(([element, count]) => element + (count > 1 ? count : '')).join('');

function FindLevels() {
  const { found, taught } = useGame();
  const { t } = useWords();
  const levels = itemsOf('find');
  const count = ({ id }: Level) => found[id]?.length ?? 0;
  // The tutorial comes first, but not for someone who already plays without it.
  const learning = !taught && !levels.some((level) => count(level) > 0);
  const next = learning ? null : levels.find((level) => count(level) < level.forms.length);
  const groups = GROUPS.map(({ name, holds }) => (
    <section key={name}>
      <h2>{t.groups[name]}</h2>
      <ul>
        {levels.filter(({ forms }) => holds(forms.length)).map((level) => (
          <li key={level.id}>
            <a
              className={level === next ? 'next' : ''}
              href={linkTo('find', level.id)}
              aria-label={`${spoken(level.formula)}, ${t.found(count(level), level.forms.length)}`}
            >
              <strong><Formula value={level.formula} /></strong>
              <span className="dots">
                {level.forms.map(({ code }, i) => <i key={code} className={i < count(level) ? 'on' : ''} />)}
              </span>
            </a>
            {/* The formula itself starts the level, so its explanation has a button of its own. */}
            <button
              className="info"
              aria-label={t.explainFormula(spoken(level.formula))}
              title={t.explain}
              onClick={() => explain({ level })}
            >
              i
            </button>
          </li>
        ))}
      </ul>
    </section>
  ));
  return (
    <>
      <section>
        <h2>{t.startHere}</h2>
        <ul>
          <li>
            <a className={learning ? 'next' : ''} href={TUTORIAL} aria-label={t.tutorialLabel(taught)}>
              <strong>{t.tutorial}</strong>
              <span className="dots"><i className={taught ? 'on' : ''} /></span>
            </a>
          </li>
        </ul>
      </section>
      {groups}
    </>
  );
}

const PARS = new Map(reactions.map((reaction) => [reaction.id, reactionPar(reaction)]));

function ReactionLevels() {
  const reacted = useGame((game) => game.reacted);
  const { language, t } = useWords();
  const next = reactions.find(({ id }) => reacted[id] === undefined);
  return (
    <section>
      <ul className="wide">
        {reactions.map((reaction) => {
          const cuts = reacted[reaction.id];
          return (
            <li key={reaction.id}>
              <a className={reaction === next ? 'next' : ''} href={linkTo('reactions', reaction.id)}>
                <strong>{reaction.name[language]}</strong>
                <small>
                  {cuts === undefined ? t.notDone : t.doneWith(cuts)}
                  {cuts === PARS.get(reaction.id) && <span className="star" role="img" aria-label={t.star}> ★</span>}
                </small>
              </a>
              {/* Over the link, not in it: a formula is a button. Between them, a press reaches the link. */}
              <span className="equation"><CodeList codes={reaction.start} /> → <CodeList codes={reaction.goal} /></span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function SynthesisLevels() {
  const made = useGame((game) => game.made);
  const { language, t } = useWords();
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
                <strong>{name[language]}</strong>
                <small>
                  {done >= steps.length ? t.made : t.stepsDone(done, steps.length)}
                  {done >= steps.length && <span className="star" role="img" aria-label={t.star}> ★</span>}
                </small>
              </a>
              <span className="equation">
                <CodeList codes={steps[0]!.add} /> → {steps.map((step) => step.name[language]).join(' → ')}
              </span>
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
  const { t } = useWords();
  const { name, about } = t.modes[mode];
  const List = LISTS[mode];
  return (
    <main className="levels">
      <Chalk />
      <a className="back" href="#menu">‹ {t.menu}</a>
      <header>
        <h1 className="chalk">{name}</h1>
        <p className="count">{progressOf(mode, game, t)}</p>
      </header>
      <p className="note">{about}</p>
      <List />
    </main>
  );
}
