import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import type { Molecule } from '../chem/molecule.ts';
import { parseCode } from '../chem/structure.ts';
import { cluesFor, type Clue } from '../game/clues.ts';
import { judge, judgeReaction, reactionPar, settled } from '../game/rules.ts';
import { mysteryLevels, useGame, type Feedback, type Mode } from '../game/store.ts';
import { levels, type Level } from '../levels/index.ts';
import { reactions, type Reaction } from '../levels/reactions.ts';
import { Board } from './Board.tsx';
import { DiscoveryMap, mapOf } from './DiscoveryMap.tsx';
import { CodeFormula, Formula } from './Formula.tsx';
import { Thumb } from './Thumb.tsx';
import { useWide } from './useWide.ts';

/** Time to read about an unstable form before it changes. Its shake in style.css starts a little earlier. */
const SETTLE_AFTER = 4000;

const MODES: [Mode, string][] = [
  ['find', 'Find them all'],
  ['mystery', 'Mystery'],
  ['reactions', 'Reactions'],
];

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
  return 'Tap a bond to cut it. Then drag atoms together to bond them another way.';
}

function guessReply(level: Level, code: string, clues: Clue[], shown: number): string {
  const wrong = clues.slice(0, shown).findIndex(({ fits }) => !fits.includes(code));
  return wrong === -1
    ? `${nameOf(level, code)} fits, but so do others. Ask for another clue, or try again.`
    : `${nameOf(level, code)} does not fit clue ${wrong + 1}.`;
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
    case 'solved':
      return `Yes, I am ${nameOf(level, feedback.code)}!`;
    case 'reacted':
      return cuts === par
        ? `Done with ${plural(cuts, 'cut')}, the fewest possible!`
        : `Done with ${plural(cuts, 'cut')}. It can be done with ${par}.`;
    case 'guess':
      return '';
  }
}

export function App() {
  const game = useGame();
  const { mode, level, molecule, feedback, found, here, mystery, reaction, reacted, cuts, past } = game;
  const wide = useWide();
  const map = useRef<HTMLDialogElement>(null);
  const nav = useRef<HTMLElement>(null);
  const clues = useMemo(
    () => (mode === 'mystery' ? cluesFor(level, mystery.code) : []),
    [mode, level, mystery.code],
  );
  const par = useMemo(() => reactionPar(reaction), [reaction]);

  const codes = found[level.id] ?? [];
  const known = level.forms.filter((form) => codes.includes(form.code));
  const done = known.length === level.forms.length;

  useEffect(() => {
    if (mode !== 'find' || !settled(level, molecule)) return;
    const timer = setTimeout(game.settle, SETTLE_AFTER);
    return () => clearTimeout(timer);
  }, [mode, level, molecule, game.settle]);

  // On a phone the levels are one row that scrolls sideways.
  useEffect(() => {
    nav.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [mode, level, reaction]);

  const text = !feedback
    ? mode === 'reactions'
      ? reactionHint(reaction, molecule, cuts)
      : hint(level, molecule)
    : feedback.kind === 'guess'
      ? guessReply(level, feedback.code, clues, mystery.shown)
      : feedbackText(level, feedback, done, cuts, par);
  const about =
    feedback?.kind === 'reacted'
      ? reaction.about
      : feedback && ['found', 'reread', 'changed', 'solved'].includes(feedback.kind) && 'code' in feedback
        ? level.forms.find((form) => form.code === feedback.code)!.about
        : null;

  const mapView = (onPick: (code: string) => void) => (
    <DiscoveryMap level={level} found={codes} here={here} onPick={onPick} />
  );

  let title: ReactNode;
  let count: string;
  let panel: ReactNode = null;
  let next: { label: string; go: () => void } | null = null;
  if (mode === 'find') {
    title = <>Build <Formula value={level.formula} /></>;
    count = `${known.length} of ${level.forms.length} found`;
    const following = levels[levels.indexOf(level) + 1];
    if (done && following) next = { label: 'Next level', go: () => game.openLevel(following.id) };
    if (level.links.length > 0 && wide) panel = mapView(game.revisit);
  } else if (mode === 'mystery') {
    title = <>Who am I? <Formula value={level.formula} /></>;
    const visibleClues = clues.slice(0, mystery.shown);
    count = `${visibleClues.at(-1)!.fits.length} of ${level.forms.length} fit`;
    if (mystery.solved) next = { label: 'New mystery', go: game.newMystery };
    panel = (
      <>
        <ol className="clues" aria-label="Clues">
          {visibleClues.map((clue) => <li key={clue.text}>{clue.text}</li>)}
        </ol>
        {mystery.shown < clues.length && !mystery.solved && (
          <button onClick={game.moreClues}>Another clue</button>
        )}
      </>
    );
  } else {
    title = reaction.name;
    count = plural(cuts, 'cut');
    const following = reactions[reactions.indexOf(reaction) + 1];
    if (feedback?.kind === 'reacted' && following) {
      next = { label: 'Next reaction', go: () => game.openReaction(following.id) };
    }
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
      <div className="modes" role="group" aria-label="Game mode">
        {MODES.map(([id, label]) => (
          <button key={id} aria-pressed={mode === id} onClick={() => game.setMode(id)}>{label}</button>
        ))}
      </div>

      <nav ref={nav} aria-label={mode === 'reactions' ? 'Reactions' : 'Levels'}>
        {mode === 'reactions'
          ? reactions.map((item) => (
              <button
                key={item.id}
                aria-current={item === reaction ? 'page' : undefined}
                onClick={() => game.openReaction(item.id)}
              >
                {item.name} {reacted[item.id] !== undefined && '✓'}
              </button>
            ))
          : (mode === 'mystery' ? mysteryLevels : levels).map((item) => (
              <button
                key={item.id}
                aria-current={item === level ? 'page' : undefined}
                onClick={() => game.openLevel(item.id)}
              >
                <Formula value={item.formula} />
                {mode === 'find' && ` ${found[item.id]?.length ?? 0}/${item.forms.length}`}
              </button>
            ))}
      </nav>

      <header>
        <h1>{title}</h1>
        <p className="count">{count}</p>
      </header>

      <div className="play">
        <Board />
        {panel && <aside className={mode}>{panel}</aside>}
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
        <button onClick={game.clear} disabled={mode === 'reactions' ? past.length === 0 : molecule.bonds.length === 0}>
          {mode === 'reactions' ? 'Start again' : 'Clear board'}
        </button>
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
