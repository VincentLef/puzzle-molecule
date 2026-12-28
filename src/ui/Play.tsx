import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import type { Molecule } from '../chem/molecule.ts';
import { parseCode } from '../chem/structure.ts';
import { judge, judgeReaction, reactionEnergy, reactionPar, settled } from '../game/rules.ts';
import { useGame, type Feedback, type Mode } from '../game/store.ts';
import { levels, type Level } from '../levels/index.ts';
import { reactions, type Reaction } from '../levels/reactions.ts';
import { Board } from './Board.tsx';
import { DiscoveryMap, mapOf } from './DiscoveryMap.tsx';
import { Energy } from './Energy.tsx';
import { CodeFormula, Formula } from './Formula.tsx';
import { MODES } from './modes.ts';
import { linkTo, replaceWith } from './route.ts';
import { Thumb } from './Thumb.tsx';
import { useWide } from './useWide.ts';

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

function reactionHint(reaction: Reaction, molecule: Molecule, cuts: number): string {
  const verdict = judgeReaction(reaction, molecule);
  if (verdict.kind === 'open') return `${plural(verdict.bondsLeft, 'bond')} to make.`;
  if (verdict.kind === 'other' && cuts > 0) return 'Every bond is made, but these are not the molecules you need.';
  return 'Tap a bond to cut it, which uses energy. Then drag atoms together to bond them another way.';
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
  const ready = useGame((game) => game.mode === mode && (mode === 'reactions' ? game.reaction : game.level).id === id);
  // Before the first paint, so nothing flickers.
  useLayoutEffect(() => open(mode, id), [open, mode, id]);
  return ready ? <Playing /> : null;
}

function Playing() {
  const game = useGame();
  const { mode, level, molecule, feedback, found, here, reaction, cuts, past } = game;
  const wide = useWide();
  const map = useRef<HTMLDialogElement>(null);
  const par = useMemo(() => reactionPar(reaction), [reaction]);

  const codes = found[level.id] ?? [];
  const known = level.forms.filter((form) => codes.includes(form.code));
  const done = known.length === level.forms.length;

  useEffect(() => {
    if (mode !== 'find' || !settled(level, molecule)) return;
    const timer = setTimeout(game.settle, SETTLE_AFTER);
    return () => clearTimeout(timer);
  }, [mode, level, molecule, game.settle]);

  const text = !feedback
    ? mode === 'reactions'
      ? reactionHint(reaction, molecule, cuts)
      : hint(level, molecule)
    : feedbackText(level, feedback, done, cuts, par);
  const about =
    feedback?.kind === 'reacted'
      ? reaction.about
      : feedback && ['found', 'reread', 'changed'].includes(feedback.kind) && 'code' in feedback
        ? level.forms.find((form) => form.code === feedback.code)!.about
        : null;

  const mapView = (onPick: (code: string) => void) => (
    <DiscoveryMap level={level} found={codes} here={here} onPick={onPick} />
  );

  let title: ReactNode;
  let count: ReactNode;
  let panel: ReactNode = null;
  let next: { label: string; go: () => void } | null = null;
  if (mode === 'find') {
    title = <>Build <Formula value={level.formula} /></>;
    count = `${known.length} of ${level.forms.length} found`;
    const following = levels[levels.indexOf(level) + 1];
    if (done && following) next = { label: 'Next level', go: () => replaceWith(linkTo(mode, following.id)) };
    if (level.links.length > 0 && wide) panel = mapView(game.revisit);
  } else {
    title = reaction.name;
    const energy = reactionEnergy(reaction);
    count = <Energy left={energy - cuts} of={energy} />;
    const following = reactions[reactions.indexOf(reaction) + 1];
    if (feedback?.kind === 'reacted' && following) {
      next = { label: 'Next reaction', go: () => replaceWith(linkTo(mode, following.id)) };
    }
    if (feedback?.kind === 'failed') next = { label: 'Try again', go: () => game.open(mode, reaction.id) };
    panel = (
      <>
        <p className="note">Turn everything on the board into:</p>
        <ul className="goal" aria-label="Goal">
          {[...new Set(reaction.goal)].map((code) => {
            const times = reaction.goal.filter((other) => other === code).length;
            return (
              <li key={code}>
                {parseCode(code).atoms.length > 1 && <Thumb code={code} />}
                <span>{times > 1 && `${times} × `}<CodeFormula code={code} /></span>
              </li>
            );
          })}
        </ul>
      </>
    );
  }

  const away = mapOf(level, codes, here).next;
  return (
    <main>
      <a className="back" href={linkTo(mode)}>‹ {MODES.find((item) => item.mode === mode)!.name}</a>

      <header>
        <h1>{title}</h1>
        <div className="count">{count}</div>
      </header>

      <div className="play">
        <Board />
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
          <button onClick={game.clear} disabled={mode === 'reactions' ? past.length === 0 : molecule.bonds.length === 0}>
            {mode === 'reactions' ? 'Start again' : 'Clear board'}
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
