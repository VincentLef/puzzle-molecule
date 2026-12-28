import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import type { Molecule } from '../chem/molecule.ts';
import { parseCode } from '../chem/structure.ts';
import { judge, judgeReaction, reactionEnergy, reactionPar, settled } from '../game/rules.ts';
import { cutting, useGame, type Feedback, type Mode } from '../game/store.ts';
import { levels, type Level } from '../levels/index.ts';
import { reactions, type Reaction } from '../levels/reactions.ts';
import { syntheses } from '../levels/syntheses.ts';
import { Backdrop } from './Backdrop.tsx';
import { Board } from './Board.tsx';
import { DiscoveryMap, mapOf } from './DiscoveryMap.tsx';
import { Energy } from './Energy.tsx';
import { CodeFormula, CodeList, Formula } from './Formula.tsx';
import { MODES } from './modes.ts';
import { linkTo, replaceWith } from './route.ts';
import { Steps } from './Steps.tsx';
import { Thumb } from './Thumb.tsx';
import { useWide } from './useWide.ts';
import { Zoom } from './Zoom.tsx';

/** Time to read about an unstable form before it changes. Its shake in style.css starts a little earlier. */
const SETTLE_AFTER = 4000;

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
const nameOf = (level: Level, code: string) => level.forms.find((form) => form.code === code)!.name;

function hint(level: Level, molecule: Molecule): string {
  const verdict = judge(level, molecule);
  if (molecule.bonds.length === 0) return 'Drag an atom next to another to bond them.';
  switch (verdict.kind) {
    case 'hydrogens':
      return verdict.room > verdict.needed
        ? `There is room for ${verdict.room} hydrogens, but you have ${verdict.needed}. Add bonds.`
        : `There is only room for ${verdict.room} hydrogens, and you have ${verdict.needed}. Remove a bond.`;
    case 'pieces':
      return 'Everything must be one molecule. Tap a bond to change it.';
    case 'open':
      return `${plural(verdict.bondsLeft, 'bond')} to go.`;
    case 'form':
      return '';
  }
}

function reactionHint(mode: Mode, reaction: Reaction, molecule: Molecule, cuts: number): string {
  const verdict = judgeReaction(reaction, molecule);
  if (verdict.kind === 'open') return `${plural(verdict.bondsLeft, 'bond')} to make.`;
  if (verdict.kind === 'other' && cuts > 0) return 'Every bond is made, but these are not the molecules you need.';
  const cost = mode === 'reactions' ? ', which uses energy' : '';
  return `Tap a bond to cut it${cost}. Then drag atoms together to bond them another way.`;
}

function feedbackText(level: Level, feedback: Feedback, done: boolean, cuts: number, par: number): string {
  switch (feedback.kind) {
    case 'refused':
      return 'No open bond left there. Each dot is one bond an atom can still make.';
    case 'reread':
      return nameOf(level, feedback.code);
    case 'repeat':
      return `You already found ${nameOf(level, feedback.code)}. Connect the atoms another way.`;
    case 'changed':
      return `${nameOf(level, feedback.from)} did not last. It turned into ${nameOf(level, feedback.code)}!`;
    case 'found': {
      const name = nameOf(level, feedback.code);
      return done ? `${name}! That is every form.` : `${name}! Now change the bonds to find another form.`;
    }
    case 'reacted':
      return cuts === par
        ? `★ Done with ${cuts} energy, the least possible!`
        : `Done with ${cuts} energy. Do it with ${par} to earn a star.`;
    case 'tired':
      return 'No energy left to cut. You can still make bonds.';
    case 'failed':
      return 'Out of energy! These atoms cannot become the goal without another cut.';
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
      ? reactionHint(mode, reaction, molecule, cuts)
      : hint(level, molecule)
    : solved && mode === 'synthesis'
      ? lastStep
        ? `${synthesis.name} is finished!`
        : `${reaction.name}! Keep it for the next step.`
      : feedbackText(level, feedback, done, cuts, par);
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
    <ul className="goal" aria-label="Goal">
      {[...new Set(codes)].map((code) => {
        const times = codes.filter((other) => other === code).length;
        const drawn = parseCode(code).atoms.length > 1;
        const item = (
          <>
            {drawn && <Thumb code={code} />}
            <span>
              {times > 1 && `${times} × `}
              <CodeFormula code={code} />
              {keep && !keep.includes(code) && <em> set aside</em>}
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
    title = <>Build <Formula value={level.formula} /></>;
    count = `${known.length} of ${level.forms.length} found`;
    const following = levels[levels.indexOf(level) + 1];
    if (done && following) next = { label: 'Next level', go: () => replaceWith(linkTo(mode, following.id)) };
    if (level.links.length > 0 && wide) panel = mapView(game.revisit);
  } else if (mode === 'synthesis') {
    const { steps } = synthesis;
    const last = step === steps.length - 1;
    title = <>Make {synthesis.name}</>;
    if (solved) {
      const following = syntheses[syntheses.indexOf(synthesis) + 1];
      if (!last) next = { label: 'Next step', go: game.nextStep };
      else if (following) next = { label: 'Next compound', go: () => replaceWith(linkTo(mode, following.id)) };
    }
    panel = (
      <Steps at={step + 1}>
        <li className="done">
          <p className="note">Start with <CodeList codes={steps[0]!.add} /></p>
        </li>
        {steps.map((item, i) => {
          const brings = steps[i]!.add;
          const kept = i === steps.length - 1 ? undefined : item.keep ?? item.goal;
          return (
            <li
              key={item.name}
              className={i === step ? 'now' : i < step ? 'done' : 'later'}
              aria-current={i === step ? 'step' : undefined}
            >
              <p className="note">
                Step {i + 1}
                {i > 0 && brings.length > 0 && <>, with <CodeList codes={brings} /></>}
                {i === step ? '. Turn the board into:' : `. ${item.name}`}
              </p>
              {goalList(item.goal, kept, i === step ? item.name : undefined)}
            </li>
          );
        })}
      </Steps>
    );
  } else {
    title = reaction.name;
    const energy = reactionEnergy(reaction);
    count = <Energy left={energy - cuts} of={energy} />;
    const following = reactions[reactions.indexOf(reaction) + 1];
    if (solved && following) next = { label: 'Next reaction', go: () => replaceWith(linkTo(mode, following.id)) };
    if (feedback?.kind === 'failed') next = { label: 'Try again', go: () => game.open(mode, reaction.id) };
    panel = (
      <>
        <p className="note">Turn everything on the board into:</p>
        {goalList(reaction.goal)}
      </>
    );
  }

  const away = mapOf(level, codes, here).next;
  return (
    <main>
      <Backdrop />
      <a className="back" href={linkTo(mode)}>‹ {MODES.find((item) => item.mode === mode)!.name}</a>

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
        {about && <span className="about">{about}</span>}
      </p>

      {mode === 'find' && level.links.length === 0 && (
        <ul className="collection" aria-label="Forms found">
          {level.forms.map(({ code, name }) => (
            <li key={code}>
              {codes.includes(code) ? <button onClick={() => game.reread(code)}>{name}</button> : <span>?</span>}
            </li>
          ))}
        </ul>
      )}

      <footer>
        <button onClick={game.undo} disabled={past.length === 0}>Undo</button>
        {feedback?.kind !== 'failed' && (
          <button onClick={game.clear} disabled={cutting(mode) ? past.length === 0 : molecule.bonds.length === 0}>
            {cutting(mode) ? 'Start again' : 'Clear board'}
          </button>
        )}
        {mode === 'find' && level.links.length > 0 && !wide && (
          <button onClick={() => map.current!.showModal()}>Map{away > 0 && ` (${away} new)`}</button>
        )}
        {next && <button className="primary" onClick={next.go}>{next.label}</button>}
      </footer>

      {mode === 'find' && !wide && (
        <dialog ref={map} aria-label="Map of forms">
          {mapView((code) => {
            map.current!.close();
            game.revisit(code);
          })}
          <button onClick={() => map.current!.close()}>Back to the board</button>
        </dialog>
      )}
    </main>
  );
}
