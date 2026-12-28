import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Molecule } from '../chem/molecule.ts';
import { levels, type Level } from '../levels/index.ts';
import { reactions, type Reaction } from '../levels/reactions.ts';
import { lessons } from '../levels/tutorial.ts';
import { cluesFor } from './clues.ts';
import { relax, spread, tidy, type Point, type Size } from './layout.ts';
import {
  connect,
  cutBond,
  cycleBond,
  formOnBoard,
  judge,
  judgeReaction,
  reactionStart,
  settled,
  startingMolecule,
} from './rules.ts';

export type Mode = 'find' | 'mystery' | 'reactions';

interface Board {
  molecule: Molecule;
  points: Point[];
  /** Bonds cut so far. Only reactions count them. */
  cuts: number;
}

export interface Mystery {
  /** The form to work out. */
  code: string;
  /** How many clues the player can see. */
  shown: number;
  solved: boolean;
}

/** What just happened, for the message line. `at` changes each time, to replay animations. */
export type Feedback =
  | { kind: 'refused'; atom: number; at: number }
  | { kind: 'found' | 'repeat' | 'reread' | 'guess' | 'solved'; code: string; at: number }
  /** An unstable form has turned into another one by itself. */
  | { kind: 'changed'; from: string; code: string; at: number }
  | { kind: 'reacted'; at: number };

interface GameState extends Board {
  size: Size;
  mode: Mode;
  level: Level;
  mystery: Mystery;
  reaction: Reaction;
  /** Codes of the forms found so far, by level id. Saved. */
  found: Record<string, string[]>;
  /** Fewest cuts used to finish each reaction, by its id. Saved. */
  reacted: Record<string, number>;
  /** Whether the player has finished or skipped the tutorial. Saved. */
  taught: boolean;
  /** The last form completed on this board: where the player is on the map. */
  here: string | null;
  past: Board[];
  feedback: Feedback | null;

  /** Starts a level, or a reaction, with a fresh board. */
  open: (mode: Mode, id: string) => void;
  /** Starts the tutorial from its first board. */
  openTutorial: () => void;
  nextLesson: () => void;
  endTutorial: () => void;
  newMystery: () => void;
  moreClues: () => void;
  resize: (size: Size) => void;
  /** Bonds a to b. b stays in place. `from` is where a drag left the atoms. */
  bond: (a: number, b: number, from?: Point[]) => void;
  tapBond: (index: number) => void;
  /** Ends a drag without a bond: the atom stays where it was dropped. */
  drop: (atom: number, from: Point[]) => void;
  /** Shows the explanation of a form found earlier. */
  reread: (code: string) => void;
  /** Draws a form found earlier, to go on from there. */
  revisit: (code: string) => void;
  /** Turns an unstable form on the board into the one it becomes. */
  settle: () => void;
  undo: () => void;
  clear: () => void;
}

const freshBoard = (level: Level, size: Size): Board => {
  const molecule = startingMolecule(level);
  return { molecule, points: spread(molecule, size), cuts: 0 };
};

const reactionBoard = (reaction: Reaction, size: Size): Board => {
  const molecule = reactionStart(reaction);
  return { molecule, points: tidy(molecule, spread(molecule, size), size), cuts: 0 };
};

/** A mystery needs a few forms to choose between. */
export const mysteryLevels = levels.filter(({ forms }) => forms.length > 2);

/** What can be started in a mode. */
export function itemsOf(mode: 'find' | 'mystery'): Level[];
export function itemsOf(mode: 'reactions'): Reaction[];
export function itemsOf(mode: Mode): (Level | Reaction)[];
export function itemsOf(mode: Mode): (Level | Reaction)[] {
  return { find: levels, mystery: mysteryLevels, reactions }[mode];
}

const pickMystery = ({ forms }: Level, last?: string): Mystery => {
  const others = forms.filter(({ code }) => code !== last);
  return { code: others[Math.floor(Math.random() * others.length)]!.code, shown: 1, solved: false };
};

let ticks = 0;

export const useGame = create<GameState>()(
  persist(
    (set, get) => {
      /** What a new drawing means in the current mode. */
      const outcome = (molecule: Molecule, cuts: number): Partial<GameState> => {
        const { mode, level, found, mystery, reaction, reacted } = get();
        const at = ++ticks;
        if (mode === 'reactions') {
          if (judgeReaction(reaction, molecule).kind !== 'done') return { feedback: null };
          const best = Math.min(cuts, reacted[reaction.id] ?? Infinity);
          return { feedback: { kind: 'reacted', at }, reacted: { ...reacted, [reaction.id]: best } };
        }
        const verdict = judge(level, molecule);
        if (verdict.kind !== 'form') return { feedback: null };
        const { code } = verdict;
        if (mode === 'mystery') {
          const solved = code === mystery.code;
          return {
            feedback: { kind: solved ? 'solved' : 'guess', code, at },
            mystery: { ...mystery, solved: solved || mystery.solved },
          };
        }
        const known = found[level.id] ?? [];
        if (known.includes(code)) return { feedback: { kind: 'repeat', code, at }, here: code };
        return {
          feedback: { kind: 'found', code, at },
          here: code,
          found: { ...found, [level.id]: [...known, code] },
        };
      };

      const snapshot = (): Board => {
        const { molecule, points, cuts } = get();
        return { molecule, points, cuts };
      };

      /** Applies a new set of bonds, tidies the drawing and checks what it means. */
      const apply = (molecule: Molecule, from?: Point[], anchor?: number, cuts = get().cuts) => {
        const { past, points, size } = get();
        set({
          ...outcome(molecule, cuts),
          molecule,
          cuts,
          points: tidy(molecule, from ?? points, size, anchor),
          past: [...past, snapshot()],
        });
      };

      const start = (): Board => {
        const { mode, level, reaction, size } = get();
        return mode === 'reactions' ? reactionBoard(reaction, size) : freshBoard(level, size);
      };
      const reset = () => set({ ...start(), past: [], feedback: null, here: null });

      const size = { width: 800, height: 560 };
      const first = levels[0]!;
      return {
        size,
        mode: 'find',
        level: first,
        mystery: pickMystery(mysteryLevels[0]!),
        reaction: reactions[0]!,
        found: {},
        reacted: {},
        taught: false,
        here: null,
        past: [],
        feedback: null,
        ...freshBoard(first, size),

        open: (mode, id) => {
          if (mode === 'reactions') {
            set({ mode, reaction: reactions.find((candidate) => candidate.id === id) ?? reactions[0]! });
          } else {
            const level = itemsOf(mode).find((candidate) => candidate.id === id) ?? itemsOf(mode)[0]!;
            set(mode === 'mystery' ? { mode, level, mystery: pickMystery(level) } : { mode, level });
          }
          reset();
        },
        openTutorial: () => {
          // Lessons start with nothing found, however often they are played.
          const found = Object.fromEntries(
            Object.entries(get().found).filter(([id]) => !lessons.some((lesson) => lesson.id === id)),
          );
          set({ mode: 'find', level: lessons[0]!, found });
          reset();
        },
        nextLesson: () => {
          set({ level: lessons[lessons.indexOf(get().level) + 1] ?? lessons[0]! });
          reset();
        },
        endTutorial: () => set({ taught: true }),
        newMystery: () => {
          const { level, mystery } = get();
          set({ mystery: pickMystery(level, mystery.code) });
          reset();
        },
        moreClues: () => {
          const { level, mystery } = get();
          const shown = Math.min(mystery.shown + 1, cluesFor(level, mystery.code).length);
          set({ mystery: { ...mystery, shown }, feedback: null });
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
        tapBond: (index) => {
          const { mode, molecule, cuts } = get();
          if (mode === 'reactions') apply(cutBond(molecule, index), undefined, undefined, cuts + 1);
          else apply(cycleBond(molecule, index));
        },
        drop: (atom, from) => {
          const { size: area, molecule, past } = get();
          set({ points: relax(molecule, from, area, atom), past: [...past, snapshot()] });
        },
        reread: (code) => set({ feedback: { kind: 'reread', code, at: ++ticks } }),
        revisit: (code) => {
          const { level, points, size: area, past } = get();
          const molecule = formOnBoard(level, code);
          set({
            molecule,
            points: tidy(molecule, points, area),
            past: [...past, snapshot()],
            here: code,
            feedback: { kind: 'reread', code, at: ++ticks },
          });
        },
        settle: () => {
          const { level, molecule } = get();
          const next = settled(level, molecule);
          if (!next) return;
          apply(next.molecule);
          set({ feedback: { kind: 'changed', from: next.from, code: next.to, at: ++ticks } });
        },
        undo: () => {
          const { past, mode, level, here } = get();
          const last = past.at(-1);
          if (!last) return;
          const verdict = mode === 'find' && judge(level, last.molecule);
          set({
            ...last,
            past: past.slice(0, -1),
            feedback: null,
            here: verdict && verdict.kind === 'form' ? verdict.code : here,
          });
        },
        clear: () => {
          const { past } = get();
          set({ ...start(), past: [...past, snapshot()], feedback: null, here: null });
        },
      };
    },
    {
      name: 'puzzle-molecule',
      version: 1,
      partialize: ({ found, reacted, taught }) => ({ found, reacted, taught }),
    },
  ),
);
