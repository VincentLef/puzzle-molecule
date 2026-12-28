import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import type { Molecule } from '../chem/molecule.ts';
import { parseCode } from '../chem/structure.ts';
import { judge, judgeReaction, reactionEnergy, reactionPar, settled } from '../game/rules.ts';
import { cutting, useGame, type Feedback, type Mode } from '../game/store.ts';
import type { Language } from '../i18n/language.ts';
import { useWords } from '../i18n/useWords.ts';
import { words, type Words } from '../i18n/words.ts';
import { levels, type Level } from '../levels/index.ts';
import { reactions, type Reaction } from '../levels/reactions.ts';
import { syntheses } from '../levels/syntheses.ts';
import { Backdrop } from './Backdrop.tsx';
import { Board } from './Board.tsx';
import { DiscoveryMap, mapOf } from './DiscoveryMap.tsx';
import { Energy } from './Energy.tsx';
import { CodeFormula, CodeList, Formula } from './Formula.tsx';
import { linkTo, replaceWith } from './route.ts';
import { Steps } from './Steps.tsx';
import { Thumb } from './Thumb.tsx';
import { useWide } from './useWide.ts';
import { Zoom } from './Zoom.tsx';

/** Time to read about an unstable form before it changes. Its shake in style.css starts a little earlier. */
const SETTLE_AFTER = 4000;

function hint(level: Level, molecule: Molecule, t: Words): string {
  const verdict = judge(level, molecule);
  if (molecule.bonds.length === 0) return t.hint.start;
  switch (verdict.kind) {
    case 'hydrogens':
      return t.hint.room(verdict.room, verdict.needed);
    case 'pieces':
      return t.hint.pieces;
    case 'open':
      return t.hint.toGo(verdict.bondsLeft);
    case 'form':
      return '';
  }
}

function reactionHint(mode: Mode, reaction: Reaction, molecule: Molecule, cuts: number, t: Words): string {
  const verdict = judgeReaction(reaction, molecule);
  if (verdict.kind === 'open') return t.hint.toMake(verdict.bondsLeft);
  if (verdict.kind === 'other' && cuts > 0) return t.hint.otherMolecules;
  return mode === 'reactions' ? t.hint.cutWithEnergy : t.hint.cut;
}

function feedbackText(
  level: Level,
  feedback: Feedback,
  done: boolean,
  cuts: number,
  par: number,
  language: Language,
): string {
  const { says } = words[language];
  const nameOf = (code: string) => level.forms.find((form) => form.code === code)!.name[language];
  switch (feedback.kind) {
    case 'reread':
      return nameOf(feedback.code);
    case 'repeat':
      return says.repeat(nameOf(feedback.code));
    case 'changed':
      return says.changed(nameOf(feedback.from), nameOf(feedback.code));
    case 'found':
      return done ? says.foundLast(nameOf(feedback.code)) : says.found(nameOf(feedback.code));
    case 'reacted':
      return cuts === par ? says.best(cuts) : says.reacted(cuts, par);
    case 'refused':
    case 'tired':
    case 'failed':
      return says[feedback.kind];
  }
}

/** Starts the level in the address, and shows it once the game has it on the board. */
export function Play({ mode, id }: { mode: Mode; id: string }) {
  const open = useGame((game) => game.open);
  const ready = useGame((game) => {
    const open = { find: game.level, reactions: game.reaction, synthesis: game.synthesis }[mode];
    return game.mode === mode && open.id === id;
  });
  // Before the first paint, so nothing flickers.
  useLayoutEffect(() => open(mode, id), [open, mode, id]);
  return ready ? <Playing /> : null;
}

function Playing() {
  const game = useGame();
  const { mode, level, molecule, feedback, found, here, reaction, cuts, past, synthesis, step } = game;
  const { language, t } = useWords();
  const wide = useWide();
  const map = useRef<HTMLDialogElement>(null);
  // Only reactions have energy. Working out the least for a large synthesis step would take seconds.
  const par = useMemo(() => (mode === 'reactions' ? reactionPar(reaction) : 0), [mode, reaction]);

  const codes = found[level.id] ?? [];
  const known = level.forms.filter((form) => codes.includes(form.code));
  const done = known.length === level.forms.length;

  useEffect(() => {
    if (mode !== 'find' || !settled(level, molecule)) return;
    const timer = setTimeout(game.settle, SETTLE_AFTER);
    return () => clearTimeout(timer);
  }, [mode, level, molecule, game.settle]);

  const solved = feedback?.kind === 'reacted';
  const lastStep = mode === 'synthesis' && step === synthesis.steps.length - 1;
  const text = !feedback
    ? cutting(mode)
      ? reactionHint(mode, reaction, molecule, cuts, t)
      : hint(level, molecule, t)
    : solved && mode === 'synthesis'
      ? lastStep
        ? t.says.finished(synthesis.name[language])
        : t.says.stepDone(reaction.name[language])
      : feedbackText(level, feedback, done, cuts, par, language);
  const about =
    solved
      ? lastStep
        ? synthesis.about
        : reaction.about
      : feedback && ['found', 'reread', 'changed'].includes(feedback.kind) && 'code' in feedback
        ? level.forms.find((form) => form.code === feedback.code)!.about
        : null;

  /** The molecules to make. With `zoom`, the name of the first one, their drawings can be enlarged. */
  const goalList = (codes: string[], keep?: string[], zoom?: string) => (
    <ul className="goal" aria-label={t.goal}>
      {[...new Set(codes)].map((code) => {
        const times = codes.filter((other) => other === code).length;
        const drawn = parseCode(code).atoms.length > 1;
        const item = (
          <>
            {drawn && <Thumb code={code} />}
            <span>
              {times > 1 && `${times} × `}
              <CodeFormula code={code} />
              {keep && !keep.includes(code) && <em> {t.setAside}</em>}
            </span>
          </>
        );
        return (
          <li key={code}>
            {drawn && zoom ? <Zoom code={code} name={code === codes[0] ? zoom : undefined}>{item}</Zoom> : item}
          </li>
        );
      })}
    </ul>
  );

  const mapView = (onPick: (code: string) => void) => (
    <DiscoveryMap level={level} found={codes} here={here} onPick={onPick} />
  );

  let title: ReactNode;
  let count: ReactNode = null;
  let panel: ReactNode = null;
  let next: { label: string; go: () => void } | null = null;
  if (mode === 'find') {
    title = <>{t.build} <Formula value={level.formula} /></>;
    count = t.found(known.length, level.forms.length);
    const following = levels[levels.indexOf(level) + 1];
    if (done && following) next = { label: t.nextLevel, go: () => replaceWith(linkTo(mode, following.id)) };
    if (level.links.length > 0 && wide) panel = mapView(game.revisit);
  } else if (mode === 'synthesis') {
    const { steps } = synthesis;
    const last = step === steps.length - 1;
    title = t.make(synthesis.name[language]);
    if (solved) {
      const following = syntheses[syntheses.indexOf(synthesis) + 1];
      if (!last) next = { label: t.nextStep, go: game.nextStep };
      else if (following) next = { label: t.nextCompound, go: () => replaceWith(linkTo(mode, following.id)) };
    }
    panel = (
      <Steps at={step + 1}>
        <li className="done">
          <p className="note">{t.startWith} <CodeList codes={steps[0]!.add} /></p>
        </li>
        {steps.map((item, i) => {
          const brings = steps[i]!.add;
          const kept = i === steps.length - 1 ? undefined : item.keep ?? item.goal;
          return (
            <li
              key={i}
              className={i === step ? 'now' : i < step ? 'done' : 'later'}
              aria-current={i === step ? 'step' : undefined}
            >
              <p className="note">
                {t.step(i + 1)}
                {i > 0 && brings.length > 0 && <>{t.stepWith}<CodeList codes={brings} /></>}
                {i === step ? t.stepGoal : `. ${item.name[language]}`}
              </p>
              {goalList(item.goal, kept, i === step ? item.name[language] : undefined)}
            </li>
          );
        })}
      </Steps>
    );
  } else {
    title = reaction.name[language];
    const energy = reactionEnergy(reaction);
    count = <Energy left={energy - cuts} of={energy} />;
    const following = reactions[reactions.indexOf(reaction) + 1];
    if (solved && following) next = { label: t.nextReaction, go: () => replaceWith(linkTo(mode, following.id)) };
    if (feedback?.kind === 'failed') next = { label: t.tryAgain, go: () => game.open(mode, reaction.id) };
    panel = (
      <>
        <p className="note">{t.turnInto}</p>
        {goalList(reaction.goal)}
      </>
    );
  }

  const away = mapOf(level, codes, here).next;
  return (
    <main>
      <Backdrop />
      <a className="back" href={linkTo(mode)}>‹ {t.modes[mode].name}</a>

      <header>
        <h1>{title}</h1>
        {mode === 'find' && <div className="count">{count}</div>}
      </header>

      <div className="play">
        <div className="stage">
          {/* The energy is in the frame of the board, where the player is looking, but clear of the atoms. */}
          {mode === 'reactions' && <div className="gauge">{count}</div>}
          <Board />
        </div>
        {panel && <aside>{panel}</aside>}
      </div>

      <p className="message" role="status">
        {text}
        {about && <span className="about">{about[language]}</span>}
      </p>

      {mode === 'find' && level.links.length === 0 && (
        <ul className="collection" aria-label={t.formsFound}>
          {level.forms.map(({ code, name }) => (
            <li key={code}>
              {codes.includes(code) ? <button onClick={() => game.reread(code)}>{name[language]}</button> : <span>?</span>}
            </li>
          ))}
        </ul>
      )}

      <footer>
        <button onClick={game.undo} disabled={past.length === 0}>{t.undo}</button>
        {feedback?.kind !== 'failed' && (
          <button onClick={game.clear} disabled={cutting(mode) ? past.length === 0 : molecule.bonds.length === 0}>
            {cutting(mode) ? t.startAgain : t.clear}
          </button>
        )}
        {mode === 'find' && level.links.length > 0 && !wide && (
          <button onClick={() => map.current!.showModal()}>{t.map(away)}</button>
        )}
        {next && <button className="primary" onClick={next.go}>{next.label}</button>}
      </footer>

      {mode === 'find' && !wide && (
        <dialog ref={map} aria-label={t.mapLabel}>
          {mapView((code) => {
            map.current!.close();
            game.revisit(code);
          })}
          <button onClick={() => map.current!.close()}>{t.backToBoard}</button>
        </dialog>
      )}
    </main>
  );
}
