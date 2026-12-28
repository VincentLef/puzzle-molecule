import { canonicalCode } from '../chem/canonical.ts';
import {
  MAX_BOND_ORDER,
  countPieces,
  fillHydrogens,
  formulaAtoms,
  freeValences,
  isComplete,
  type Molecule,
} from '../chem/molecule.ts';
import { fewestCuts, moleculeOf, oneBondAway, parseCode, pieces, together } from '../chem/structure.ts';
import type { Level } from '../levels/build.ts';
import type { Reaction } from '../levels/reactions.ts';

/** The interaction rules of the board. Pure functions, so they are easy to change and test. */

export function startingMolecule({ formula, hydrogens }: Level): Molecule {
  const atoms = formulaAtoms(hydrogens === 'auto' ? { ...formula, H: 0 } : formula);
  return { atoms, bonds: [] };
}

/** Bonds two atoms, or strengthens their bond by one. Null when valence forbids it. */
export function connect(molecule: Molecule, a: number, b: number): Molecule | null {
  if (a === b) return null;
  const free = freeValences(molecule);
  if (free[a]! < 1 || free[b]! < 1) return null;
  const index = findBond(molecule, a, b);
  if (index === -1) {
    return { ...molecule, bonds: [...molecule.bonds, { a, b, order: 1 }] };
  }
  const order = molecule.bonds[index]!.order + 1;
  return order > MAX_BOND_ORDER ? null : withOrder(molecule, index, order);
}

/** Single, double, triple, then none. Skips straight to none when valence allows no more. */
export function cycleBond(molecule: Molecule, index: number): Molecule {
  const { a, b } = molecule.bonds[index]!;
  return (
    connect(molecule, a, b) ?? {
      ...molecule,
      bonds: molecule.bonds.filter((_, i) => i !== index),
    }
  );
}

/** Cuts one line of a bond, so a double bond becomes single and a single bond goes. */
export function cutBond(molecule: Molecule, index: number): Molecule {
  const order = molecule.bonds[index]!.order - 1;
  if (order > 0) return withOrder(molecule, index, order);
  return { ...molecule, bonds: molecule.bonds.filter((_, i) => i !== index) };
}

export type Verdict =
  | { kind: 'open'; bondsLeft: number }
  | { kind: 'pieces' }
  /** Auto-hydrogen levels: open bonds do not match the hydrogens to place. */
  | { kind: 'hydrogens'; room: number; needed: number }
  | { kind: 'form'; code: string };

/** Says how far the board is from a finished structure. */
export function judge(level: Level, molecule: Molecule): Verdict {
  let candidate = molecule;
  if (level.hydrogens === 'auto') {
    const room = freeValences(molecule).reduce((sum, free) => sum + free, 0);
    const needed = level.formula.H ?? 0;
    if (room !== needed) return { kind: 'hydrogens', room, needed };
    candidate = fillHydrogens(molecule);
  }
  if (isComplete(candidate)) return { kind: 'form', code: canonicalCode(candidate) };
  const open = freeValences(candidate).reduce((sum, free) => sum + free, 0);
  if (open === 0 && countPieces(candidate) > 1) return { kind: 'pieces' };
  return { kind: 'open', bondsLeft: Math.ceil(open / 2) };
}

/** One form of a level as a finished drawing, with its atoms in the order the board uses. */
export function formOnBoard(level: Level, code: string): Molecule {
  const { atoms } = startingMolecule(level);
  const form = level.hydrogens === 'auto' ? parseCode(code) : moleculeOf(code);
  const left = atoms.map((_, i) => i);
  const place = form.atoms.map((element) => left.splice(left.findIndex((i) => atoms[i] === element), 1)[0]!);
  return { atoms, bonds: form.bonds.map(({ a, b, order }) => ({ a: place[a]!, b: place[b]!, order })) };
}

/** The drawing after an unstable form has changed into the one it becomes. Null if it is not on the board. */
export function settled(level: Level, molecule: Molecule): { from: string; to: string; molecule: Molecule } | null {
  const verdict = judge(level, molecule);
  if (verdict.kind !== 'form') return null;
  const to = level.forms.find(({ code }) => code === verdict.code)?.becomes;
  const next = to && oneBondAway(molecule).find(({ code }) => code === to);
  return next ? { from: verdict.code, to: next.code, molecule: next.molecule } : null;
}

export const reactionStart = ({ start }: Reaction): Molecule => together(start.map(moleculeOf));
export const reactionPar = (reaction: Reaction): number =>
  reaction.cuts ??
  Math.min(...goalsOf(reaction).map((goal) => fewestCuts(reactionStart(reaction), together(goal.map(moleculeOf)))));

/**
 * Above this many atoms, matching two drawings atom by atom takes seconds, so the
 * board stops asking whether the goal is still within reach.
 */
const TOO_MANY_TO_MATCH = 14;

/** Energy a reaction gives on top of the least it can be done with. */
const SPARE_ENERGY = 2;
/** Each cut uses one energy. Making bonds is free. */
export const reactionEnergy = (reaction: Reaction): number => reactionPar(reaction) + SPARE_ENERGY;

/** Every set of molecules that finishes a reaction: its goal, and any other drawing of it. */
const goalsOf = ({ goal, same }: Reaction): string[][] => [goal, ...(same ?? [])];

/** Whether a goal can still be made from this drawing by only making bonds. */
export const withoutCuts = (reaction: Reaction, molecule: Molecule): boolean =>
  molecule.atoms.length > TOO_MANY_TO_MATCH ||
  goalsOf(reaction).some((goal) => fewestCuts(molecule, together(goal.map(moleculeOf))) === 0);

export type ReactionVerdict = { kind: 'open'; bondsLeft: number } | { kind: 'other' } | { kind: 'done' };

/** Says whether the molecules on the board are the ones the reaction should make. */
export function judgeReaction(reaction: Reaction, molecule: Molecule): ReactionVerdict {
  const open = freeValences(molecule).reduce((sum, free) => sum + free, 0);
  if (open > 0) return { kind: 'open', bondsLeft: Math.ceil(open / 2) };
  const made = pieces(molecule).map(canonicalCode).sort().join();
  const done = goalsOf(reaction).some((goal) => made === [...goal].sort().join());
  return { kind: done ? 'done' : 'other' };
}

function findBond({ bonds }: Molecule, a: number, b: number): number {
  return bonds.findIndex((bond) => (bond.a === a && bond.b === b) || (bond.a === b && bond.b === a));
}

function withOrder(molecule: Molecule, index: number, order: number): Molecule {
  return {
    ...molecule,
    bonds: molecule.bonds.map((bond, i) => (i === index ? { ...bond, order } : bond)),
  };
}
