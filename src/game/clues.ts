import { parseCode, type Structure } from '../chem/structure.ts';
import type { Level } from '../levels/build.ts';

/** What a molecule says about one of its features, or null when the feature does not apply to it. */
type Feature = (structure: Structure) => string | null;

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
const some = (count: number, one: string, many = `${one}s`) => `${WORDS[count] ?? count} ${count === 1 ? one : many}`;

const touching = ({ bonds }: Structure, atom: number): number[] =>
  bonds.flatMap(({ a, b }) => (a === atom ? [b] : b === atom ? [a] : []));

const features: Feature[] = [
  ({ atoms, bonds }) => (bonds.length >= atoms.length ? 'Some of my atoms form a ring.' : 'I have no ring.'),
  ({ bonds }) => {
    const most = Math.max(1, ...bonds.map(({ order }) => order));
    return ['', 'All my bonds are single.', 'I have a double bond.', 'I have a triple bond.'][most]!;
  },
  ({ atoms, hydrogens }) => {
    if (!atoms.includes('O')) return null;
    const count = atoms.filter((element, i) => element === 'O' && hydrogens[i]! > 0).length;
    const oxygens = atoms.filter((element) => element === 'O').length;
    if (count === 0) return `No hydrogen touches my ${oxygens === 1 ? 'oxygen' : 'oxygens'}.`;
    return `I have ${some(count, 'O–H group')}.`;
  },
  (structure) => {
    const { atoms } = structure;
    if (atoms.filter((element) => element === 'O').length < 2) return null;
    const pair = structure.bonds.some(({ a, b }) => atoms[a] === 'O' && atoms[b] === 'O');
    return pair ? 'My two oxygens touch each other.' : 'My two oxygens do not touch.';
  },
  (structure) => {
    const most = Math.max(...structure.atoms.map((_, i) => touching(structure, i).length));
    return `Without the hydrogens, my busiest atom touches ${some(most, 'other')}.`;
  },
  ({ atoms, hydrogens }) => {
    const count = atoms.filter((element, i) => element === 'C' && hydrogens[i] === 3).length;
    return `I have ${some(count, 'carbon')} with three hydrogens.`;
  },
  (structure) => {
    const oxygen = structure.atoms.indexOf('O');
    if (oxygen === -1) return null;
    const counts = touching(structure, oxygen)
      .filter((atom) => structure.atoms[atom] === 'C')
      .map((atom) => structure.hydrogens[atom]!);
    if (structure.atoms.lastIndexOf('O') !== oxygen || counts.length === 0) return null;
    return `The ${counts.length === 1 ? 'carbon' : 'carbons'} next to my oxygen ${
      counts.length === 1 ? 'has' : 'have'
    } ${some(counts.reduce((sum, count) => sum + count, 0), 'hydrogen')}${counts.length === 1 ? '' : ' in all'}.`;
  },
];

export interface Clue {
  text: string;
  /** The forms that fit this clue and all the ones before it. */
  fits: string[];
}

/**
 * Clues for one form of a level, from vague to exact. Each one rules out at least
 * one more form, until a single form is left. The last clue is what it is used for.
 */
export function cluesFor({ forms }: Pick<Level, 'forms'>, target: string): Clue[] {
  const structures = new Map(forms.map(({ code }) => [code, parseCode(code)]));
  const goal = structures.get(target)!;
  let fits = forms.map(({ code }) => code);
  const clues: Clue[] = [];
  while (fits.length > 1) {
    const options = features.flatMap((feature) => {
      const text = feature(goal);
      if (text === null) return [];
      const left = fits.filter((code) => feature(structures.get(code)!) === text);
      return left.length < fits.length ? [{ text, fits: left }] : [];
    });
    if (options.length === 0) break;
    // The vaguest clue first, so the player has something to work out.
    const next = options.reduce((best, option) => (option.fits.length > best.fits.length ? option : best));
    clues.push(next);
    fits = next.fits;
  }
  const { about } = forms.find(({ code }) => code === target)!;
  return [...clues, { text: about, fits }];
}
