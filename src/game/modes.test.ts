import { beforeEach, describe, expect, it } from 'vitest';
import { fillHydrogens, formulaAtoms } from '../chem/molecule.ts';
import { canonicalCode } from '../chem/canonical.ts';
import { moleculeOf, pieces, together } from '../chem/structure.ts';
import { levels } from '../levels/index.ts';
import { reactions } from '../levels/reactions.ts';
import { carriedInto, stepReaction, syntheses } from '../levels/syntheses.ts';
import { arrange, crossings, enclosed, fitBoard, overlaps } from './layout.ts';
import { formOnBoard, judge, judgeReaction, reactionEnergy, reactionPar, reactionStart, settled } from './rules.ts';
import { useGame } from './store.ts';

const level = (id: string) => levels.find((l) => l.id === id)!;
const code = (id: string, name: string) => level(id).forms.find((form) => form.name.en === name)!.code;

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

describe('syntheses', () => {
  it('start each step on a clear board, on a computer and on a phone', () => {
    for (const synthesis of syntheses) {
      synthesis.steps.forEach((_, index) => {
        const reaction = stepReaction(synthesis, index);
        const molecule = reactionStart(reaction);
        // In pixels: two computers, a phone, and two phones too small for smaller atoms.
        const frames = [[855, 540], [620, 645], [371, 412], [345, 297], [240, 280]] as const;
        for (const [width, height] of frames) {
          const { size } = fitBoard({ width, height }, molecule.atoms.length);
          const points = arrange(molecule, size);
          const where = `${reaction.id} at ${size.width} x ${size.height}`;
          expect(crossings(molecule, points), `${where}, crossings`).toBe(0);
          expect(enclosed(molecule, points), `${where}, atoms inside a ring`).toBe(0);
          expect(overlaps(points), `${where}, atoms over each other`).toBe(0);
        }
      });
    }
  });

  it('build their compound step by step, each step balanced and solvable', () => {
    for (const synthesis of syntheses) {
      // The compound is named as people know it; the last step names the molecule.
      expect(synthesis.steps.at(-1)!.name.en.length, synthesis.id).toBeGreaterThan(0);
      synthesis.steps.forEach((step, index) => {
        const reaction = stepReaction(synthesis, index);
        const start = reactionStart(reaction);
        const goal = together(reaction.goal.map(moleculeOf));
        expect([...start.atoms].sort(), reaction.id).toEqual([...goal.atoms].sort());
        expect(judgeReaction(reaction, start).kind, reaction.id).toBe('other');
        expect(judgeReaction(reaction, goal).kind, reaction.id).toBe('done');
        // What the step keeps is one of the molecules it makes, and is on the next board.
        for (const code of step.keep ?? []) expect(step.goal, reaction.id).toContain(code);
        // Another drawing of the same molecules finishes the step too.
        for (const other of step.same ?? []) {
          expect(judgeReaction(reaction, together(other.map(moleculeOf))).kind, reaction.id).toBe('done');
          expect([...together(other.map(moleculeOf)).atoms].sort(), reaction.id).toEqual([...goal.atoms].sort());
        }
        expect(carriedInto(synthesis, index).length > 0, reaction.id).toBe(index > 0);
        useGame.getState().open('synthesis', synthesis.id);
        for (let before = 0; before < index; before++) useGame.getState().nextStep();
        expect(useGame.getState().reaction.id, reaction.id).toBe(reaction.id);
        expect(crossings(useGame.getState().molecule, useGame.getState().points), reaction.id).toBe(0);
      });
    }
  });

  it('have no energy, so cuts never run out or fail a step', () => {
    const { open, tapBond, bond } = useGame.getState();
    open('synthesis', 'vinegar');
    // Ethene and water, C, C, H, H, H, H, O, H, H: cut a hydrogen off the water and put it back.
    for (let i = 0; i < 12; i++) {
      tapBond(useGame.getState().molecule.bonds.findIndex(({ a, b }) => Math.min(a, b) === 6 && Math.max(a, b) === 7));
      expect(useGame.getState().feedback).toBeNull();
      bond(6, 7);
    }
    expect(useGame.getState().cuts).toBe(12);
  });

  it('carries the molecules of a finished step into the next one', () => {
    useGame.setState({ made: {} });
    const { open, nextStep, tapBond, bond } = useGame.getState();
    open('synthesis', 'urea');
    const cut = (a: number, b: number) => {
      const index = useGame
        .getState()
        .molecule.bonds.findIndex((link) => (link.a === a && link.b === b) || (link.a === b && link.b === a));
      tapBond(index);
    };
    // N, N, H, H, H, H, H, H: free the atoms, then make two ammonias.
    for (let order = 0; order < 3; order++) cut(0, 1);
    for (const [a, b] of [[2, 3], [4, 5], [6, 7]]) cut(a!, b!);
    for (const [a, b] of [[0, 2], [0, 3], [0, 4], [1, 5], [1, 6], [1, 7]]) bond(a!, b!);
    expect(useGame.getState().feedback?.kind).toBe('reacted');
    expect(useGame.getState().made.urea).toBe(1);

    nextStep();
    // The two ammonias are back on the board, with the carbon dioxide beside them.
    const { molecule, step, cuts } = useGame.getState();
    expect(step).toBe(1);
    expect(cuts).toBe(0);
    expect(pieces(molecule).map((piece) => canonicalCode(piece)).sort()).toEqual(['C.O.O|0=1,0=2', 'NH3|', 'NH3|']);
    // N, H, H, H, N, H, H, H, C, O, O: take a hydrogen off each nitrogen and open one C=O.
    cut(0, 3);
    cut(4, 7);
    cut(8, 10);
    cut(8, 10);
    for (const [a, b] of [[8, 0], [8, 4], [10, 3], [10, 7]]) bond(a!, b!);
    expect(useGame.getState().feedback?.kind).toBe('reacted');
    expect(useGame.getState().made.urea).toBe(2);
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
