import type { Molecule } from '../chem/molecule.ts';
import type { Language } from '../i18n/language.ts';
import { words } from '../i18n/words.ts';
import { lessons } from '../levels/tutorial.ts';
import type { Level } from '../levels/build.ts';
import { connect, cycleBond, judge } from './rules.ts';
import type { Feedback } from './store.ts';

/** The move a hand shows on the board: drag one atom to another, or tap the bond between two. */
export interface Move {
  kind: 'drag' | 'tap';
  a: number;
  b: number;
}

/**
 * The first move on a shortest way to a form that is not found yet. Worked out from the
 * board, so the tutorial can go on from anything the player draws. Null when all are found.
 * It tries every drawing, so it is only for the few atoms of a lesson.
 */
export function nextMove(level: Level, molecule: Molecule, found: string[]): Move | null {
  if (level.forms.every(({ code }) => found.includes(code))) return null;
  const key = ({ bonds }: Molecule) =>
    bonds.map(({ a, b, order }) => `${Math.min(a, b)}-${Math.max(a, b)}:${order}`).sort().join();
  const seen = new Set([key(molecule)]);
  const queue: { molecule: Molecule; first: Move | null }[] = [{ molecule, first: null }];
  for (const { molecule: now, first } of queue) {
    const verdict = judge(level, now);
    if (first && verdict.kind === 'form' && !found.includes(verdict.code)) return first;
    const loose = (atom: number) => !now.bonds.some(({ a, b }) => a === atom || b === atom);
    const drags: [Move, Molecule | null][] = [];
    now.atoms.forEach((_, b) => {
      for (let a = b + 1; a < now.atoms.length; a++) {
        if (now.bonds.some((bond) => (bond.a === a && bond.b === b) || (bond.a === b && bond.b === a))) continue;
        // It looks most natural to bring the loose atom to the others.
        const [from, to] = loose(b) && !loose(a) ? [b, a] : [a, b];
        drags.push([{ kind: 'drag', a: from, b: to }, connect(now, a, b)]);
      }
    });
    const taps = now.bonds.map(({ a, b }, i): [Move, Molecule] => [{ kind: 'tap', a, b }, cycleBond(now, i)]);
    // Equally short ways: take wrong bonds off, then add atoms, then strengthen bonds.
    // Once a form is found it has to come apart, so all taps go first.
    const early = taps.filter(([, next]) => found.length > 0 || next.bonds.length < now.bonds.length);
    for (const [move, next] of [...early, ...drags, ...taps]) {
      if (!next || seen.has(key(next))) continue;
      seen.add(key(next));
      queue.push({ molecule: next, first: first ?? move });
    }
  }
  return null;
}

/** What the tutorial says about the board as it is now. */
export function instruction(
  level: Level,
  molecule: Molecule,
  found: string[],
  feedback: Feedback | null,
  /** Whether the player has already moved something on this board. */
  moved: boolean,
  language: Language,
): string {
  const says = words[language].lesson;
  if (feedback?.kind === 'refused') return says.refused;
  const move = nextMove(level, molecule, found);
  const { atoms, bonds } = molecule;
  const verdict = judge(level, molecule);
  const form = verdict.kind === 'form' ? level.forms.find(({ code }) => code === verdict.code) : undefined;
  const name = form?.name[language];

  if (level === lessons[0]) {
    if (!move) return says.finished(name ?? level.forms[0]!.name[language]);
    if (move.kind === 'drag') {
      if (bonds.length > 0) return says.dragSecond;
      return moved ? says.dragCloser : says.dragFirst;
    }
    if (atoms[move.a] === 'O' && atoms[move.b] === 'O') return says.wrongBond;
    return bonds.some(({ order }) => order > 1) ? says.doubleAgain : says.double;
  }

  if (!move) return says.allFound(name ?? level.forms.at(-1)!.name[language]);
  if (found.length === 0) {
    if (move.kind === 'tap') return says.tooFewDots;
    return bonds.length > 0 ? says.lastAtom : says.hydrogens;
  }
  if (name) return feedback?.kind === 'repeat' ? says.again(name) : says.oneMore(name);
  return move.kind === 'tap' ? says.keepTapping : says.newPlace;
}
