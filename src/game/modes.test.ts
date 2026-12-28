import { beforeEach, describe, expect, it } from 'vitest';
import { fillHydrogens, formulaAtoms } from '../chem/molecule.ts';
import { canonicalCode } from '../chem/canonical.ts';
import { moleculeOf, together } from '../chem/structure.ts';
import { levels } from '../levels/index.ts';
import { reactions } from '../levels/reactions.ts';
import { crossings } from './layout.ts';
import { formOnBoard, judge, judgeReaction, reactionEnergy, reactionPar, reactionStart, settled } from './rules.ts';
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

describe('reactions', () => {
  it('start and end with the same atoms, on a board without crossings', () => {
    for (const reaction of reactions) {
      const start = reactionStart(reaction);
      const goal = together(reaction.goal.map(moleculeOf));
      expect([...start.atoms].sort(), reaction.id).toEqual([...goal.atoms].sort());
      expect(judgeReaction(reaction, start).kind).toBe('other');
      expect(judgeReaction(reaction, goal).kind).toBe('done');
      expect(reactionPar(reaction)).toBeGreaterThan(0);
      useGame.getState().open('reactions', reaction.id);
      expect(crossings(start, useGame.getState().points)).toBe(0);
    }
  });
});

describe('store', () => {
  beforeEach(() => {
    useGame.setState({ found: {}, reacted: {} });
    useGame.getState().open('find', 'h2o');
  });

  it('counts an unstable form and the one it becomes', () => {
    const { open, revisit, bond, settle, undo } = useGame.getState();
    open('find', 'c2h4o');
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

  it('counts cuts, takes them back on undo, and keeps the best result', () => {
    const { open, tapBond, bond, undo, clear } = useGame.getState();
    open('reactions', 'hcl');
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
    // A finished reaction takes no more cuts.
    tapBond(0);
    expect(useGame.getState().cuts).toBe(2);
    clear();
    tapBond(0);
    bond(0, 1);
    expect(useGame.getState().cuts).toBe(1);
    expect(useGame.getState().reacted.hcl).toBe(2);
  });

  it('fails a reaction when the energy is gone and the goal needs another cut', () => {
    const { open, tapBond, bond, undo } = useGame.getState();
    open('reactions', 'hcl');
    expect(reactionEnergy(useGame.getState().reaction)).toBe(4);
    const cutAndJoin = () => {
      tapBond(0);
      const { bonds } = useGame.getState().molecule;
      // The bond that was cut is the one missing from H-H and Cl-Cl.
      if (bonds[0]!.a === 2) bond(0, 1);
      else bond(2, 3);
    };
    for (let i = 0; i < 3; i++) cutAndJoin();
    expect(useGame.getState().feedback).toBeNull();
    tapBond(0);
    expect(useGame.getState().feedback?.kind).toBe('failed');
    bond(0, 1);
    expect(useGame.getState().molecule.bonds).toHaveLength(1);
    expect(useGame.getState().reacted.hcl).toBeUndefined();
    undo();
    expect(useGame.getState().feedback).toBeNull();
    expect(useGame.getState().cuts).toBe(3);
  });

  it('lets a reaction finish on its last energy, but not cut again', () => {
    const { open, tapBond, bond } = useGame.getState();
    open('reactions', 'hcl');
    for (let i = 0; i < 2; i++) {
      tapBond(0);
      if (useGame.getState().molecule.bonds[0]!.a === 2) bond(0, 1);
      else bond(2, 3);
    }
    tapBond(0);
    tapBond(0);
    expect(useGame.getState().feedback).toBeNull();
    bond(0, 2);
    tapBond(0);
    expect(useGame.getState().feedback?.kind).toBe('tired');
    expect(useGame.getState().cuts).toBe(4);
    bond(1, 3);
    expect(useGame.getState().feedback?.kind).toBe('reacted');
    expect(useGame.getState().reacted.hcl).toBe(4);
  });
});
