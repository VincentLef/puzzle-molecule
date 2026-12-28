import { beforeEach, describe, expect, it } from 'vitest';
import { fillHydrogens, formulaAtoms } from '../chem/molecule.ts';
import { canonicalCode } from '../chem/canonical.ts';
import { moleculeOf, together } from '../chem/structure.ts';
import { levels } from '../levels/index.ts';
import { reactions } from '../levels/reactions.ts';
import { cluesFor } from './clues.ts';
import { crossings } from './layout.ts';
import { formOnBoard, judge, judgeReaction, reactionPar, reactionStart, settled } from './rules.ts';
import { useGame } from './store.ts';

const level = (id: string) => levels.find((l) => l.id === id)!;
const code = (id: string, name: string) => level(id).forms.find((form) => form.name === name)!.code;

describe('discovery map', () => {
  it('lets the player reach every form from any other', () => {
    for (const { id, forms, links } of levels) {
      const reached = new Set([0]);
      for (const at of reached) {
        for (const [a, b] of links) {
          if (a === at) reached.add(b);
          if (b === at) reached.add(a);
        }
      }
      expect(reached.size, id).toBe(forms.length);
    }
  });
  it('draws any form with the atoms of the board', () => {
    for (const item of levels) {
      for (const form of item.forms) {
        const molecule = formOnBoard(item, form.code);
        expect(molecule.atoms).toEqual(formulaAtoms(item.hydrogens === 'auto' ? { ...item.formula, H: 0 } : item.formula));
        expect(judge(item, molecule)).toEqual({ kind: 'form', code: form.code });
      }
    }
  });
});

describe('unstable forms', () => {
  it('turn into the form they become, keeping their atoms', () => {
    const vinyl = formOnBoard(level('c2h4o'), code('c2h4o', 'Vinyl alcohol'));
    const next = settled(level('c2h4o'), vinyl)!;
    expect(next.to).toBe(code('c2h4o', 'Acetaldehyde'));
    expect(next.molecule.atoms).toBe(vinyl.atoms);
    expect(canonicalCode(fillHydrogens(next.molecule))).toBe(next.to);
    expect(settled(level('c2h4o'), next.molecule)).toBeNull();
  });
});

describe('clues', () => {
  it('leave exactly the right form, and narrow down each time', () => {
    for (const item of levels) {
      for (const form of item.forms) {
        const clues = cluesFor(item, form.code);
        expect(clues.at(-1)!.fits, `${item.id} ${form.name}`).toEqual([form.code]);
        const sizes = clues.slice(0, -1).map(({ fits }) => fits.length);
        expect(sizes).toEqual([...new Set(sizes)].sort((x, y) => y - x));
        expect(clues.at(-1)!.text.toLowerCase()).not.toContain(form.name.toLowerCase());
      }
    }
  });
});

describe('reactions', () => {
  it('start and end with the same atoms, on a board without crossings', () => {
    for (const reaction of reactions) {
      const start = reactionStart(reaction);
      const goal = together(reaction.goal.map(moleculeOf));
      expect([...start.atoms].sort(), reaction.id).toEqual([...goal.atoms].sort());
      expect(judgeReaction(reaction, start).kind).toBe('other');
      expect(judgeReaction(reaction, goal).kind).toBe('done');
      expect(reactionPar(reaction)).toBeGreaterThan(0);
      useGame.getState().setMode('reactions');
      useGame.getState().openReaction(reaction.id);
      expect(crossings(start, useGame.getState().points)).toBe(0);
    }
  });
});

describe('store', () => {
  beforeEach(() => {
    useGame.setState({ found: {}, reacted: {} });
    useGame.getState().setMode('mystery');
    useGame.getState().setMode('find');
  });

  it('counts an unstable form and the one it becomes', () => {
    const { openLevel, revisit, bond, settle, undo } = useGame.getState();
    openLevel('c2h4o');
    // C, C, O
    bond(0, 1);
    bond(0, 1);
    bond(1, 2);
    expect(useGame.getState().here).toBe(code('c2h4o', 'Vinyl alcohol'));
    settle();
    expect(useGame.getState().feedback?.kind).toBe('changed');
    expect(useGame.getState().found.c2h4o).toHaveLength(2);
    undo();
    expect(useGame.getState().here).toBe(code('c2h4o', 'Vinyl alcohol'));
    revisit(code('c2h4o', 'Acetaldehyde'));
    expect(useGame.getState().found.c2h4o).toHaveLength(2);
  });

  it('keeps mystery guesses out of the collection', () => {
    const { setMode, openLevel, bond } = useGame.getState();
    setMode('mystery');
    openLevel('c3h8o');
    useGame.setState({ mystery: { code: code('c3h8o', '1-Propanol'), shown: 1, solved: false } });
    // C, C, C, O
    bond(0, 1);
    bond(1, 2);
    bond(1, 3);
    expect(useGame.getState().feedback).toMatchObject({ kind: 'guess', code: code('c3h8o', 'Isopropyl alcohol') });
    expect(useGame.getState().mystery.solved).toBe(false);
    expect(useGame.getState().found).toEqual({});
  });

  it('counts cuts, takes them back on undo, and keeps the best result', () => {
    const { setMode, openReaction, tapBond, bond, undo, clear } = useGame.getState();
    setMode('reactions');
    openReaction('hcl');
    // H, H, Cl, Cl
    tapBond(0);
    undo();
    expect(useGame.getState().cuts).toBe(0);
    tapBond(0);
    tapBond(0);
    bond(0, 2);
    bond(1, 3);
    expect(useGame.getState().feedback?.kind).toBe('reacted');
    expect(useGame.getState().reacted.hcl).toBe(2);
    clear();
    tapBond(0);
    bond(0, 1);
    expect(useGame.getState().cuts).toBe(1);
    expect(useGame.getState().reacted.hcl).toBe(2);
  });
});
