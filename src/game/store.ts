import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Molecule } from '../chem/molecule.ts';
import { levels, type Level } from '../levels/index.ts';
import { relax, spread, tidy, type Point, type Size } from './layout.ts';
import { connect, cycleBond, judge, startingMolecule } from './rules.ts';

interface Board {
  molecule: Molecule;
  points: Point[];
}

/** What just happened, for the message line. `at` changes each time, to replay animations. */
export type Feedback =
  | { kind: 'refused'; atom: number; at: number }
  | { kind: 'found' | 'repeat' | 'reread'; code: string; at: number };

interface GameState extends Board {
  size: Size;
  level: Level;
  /** Codes of the forms found so far, by level id. The only part that is saved. */
  found: Record<string, string[]>;
  past: Board[];
  feedback: Feedback | null;

  openLevel: (id: string) => void;
  resize: (size: Size) => void;
  /** Bonds a to b. b stays in place. `from` is where a drag left the atoms. */
  bond: (a: number, b: number, from?: Point[]) => void;
  tapBond: (index: number) => void;
  /** Ends a drag without a bond: the atom stays where it was dropped. */
  drop: (atom: number, from: Point[]) => void;
  /** Shows the explanation of a form found earlier. */
  reread: (code: string) => void;
  undo: () => void;
  clear: () => void;
}

const freshBoard = (level: Level, size: Size): Board => {
  const molecule = startingMolecule(level);
  return { molecule, points: spread(molecule, size) };
};

let ticks = 0;

export const useGame = create<GameState>()(
  persist(
    (set, get) => {
      /** Applies a new set of bonds, tidies the drawing and checks for a finished form. */
      const apply = (molecule: Molecule, from?: Point[], anchor?: number) => {
        const { level, found, past, points, size, molecule: before } = get();
        const verdict = judge(level, molecule);
        const known = found[level.id] ?? [];
        let feedback: Feedback | null = null;
        if (verdict.kind === 'form') {
          const repeat = known.includes(verdict.code);
          feedback = { kind: repeat ? 'repeat' : 'found', code: verdict.code, at: ++ticks };
          if (!repeat) set({ found: { ...found, [level.id]: [...known, verdict.code] } });
        }
        set({
          molecule,
          points: tidy(molecule, from ?? points, size, anchor),
          past: [...past, { molecule: before, points }],
          feedback,
        });
      };

      const size = { width: 800, height: 560 };
      const first = levels[0]!;
      return {
        size,
        level: first,
        found: {},
        past: [],
        feedback: null,
        ...freshBoard(first, size),

        openLevel: (id) => {
          const level = levels.find((candidate) => candidate.id === id) ?? first;
          set({ level, past: [], feedback: null, ...freshBoard(level, get().size) });
        },
        resize: (next) => {
          const { size: now, points, molecule } = get();
          if (next.width === now.width && next.height === now.height) return;
          const fit = (list: Point[]) =>
            list.map(({ x, y }) => ({ x: (x * next.width) / now.width, y: (y * next.height) / now.height }));
          set({
            size: next,
            points: molecule.bonds.length ? tidy(molecule, fit(points), next) : spread(molecule, next),
            past: get().past.map((board) => ({ ...board, points: fit(board.points) })),
          });
        },
        bond: (a, b, from) => {
          if (a === b) return;
          const next = connect(get().molecule, a, b);
          if (next) apply(next, from, b);
          else set({ feedback: { kind: 'refused', atom: b, at: ++ticks } });
        },
        tapBond: (index) => apply(cycleBond(get().molecule, index)),
        drop: (atom, from) => {
          const { points, size: area, molecule, past } = get();
          set({
            points: relax(molecule, from, area, atom),
            past: [...past, { molecule, points }],
          });
        },
        reread: (code) => set({ feedback: { kind: 'reread', code, at: ++ticks } }),
        undo: () => {
          const { past } = get();
          const last = past.at(-1);
          if (last) set({ ...last, past: past.slice(0, -1), feedback: null });
        },
        clear: () => {
          const { level, size: area, molecule, points, past } = get();
          set({
            ...freshBoard(level, area),
            past: [...past, { molecule, points }],
            feedback: null,
          });
        },
      };
    },
    { name: 'puzzle-molecule', version: 1, partialize: ({ found }) => ({ found }) },
  ),
);
