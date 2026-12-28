import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Molecule } from '../chem/molecule.ts';
import { levels, type Level } from '../levels/index.ts';
import { reactions, type Reaction } from '../levels/reactions.ts';
import { stepReaction, syntheses, type Synthesis } from '../levels/syntheses.ts';
import { lessons } from '../levels/tutorial.ts';
import { arrange, fitBoard, relax, spread, tidy, type Point, type Size } from './layout.ts';
import {
  connect,
  cutBond,
  cycleBond,
  formOnBoard,
  judge,
  judgeReaction,
  reactionEnergy,
  reactionStart,
  settled,
  startingMolecule,
  withoutCuts,
} from './rules.ts';

export type Mode = 'find' | 'reactions' | 'synthesis';

/** Modes where a tap cuts a bond, instead of cycling it. */
export const cutting = (mode: Mode): boolean => mode !== 'find';

interface Board {
  molecule: Molecule;
  points: Point[];
  /** Bonds cut so far. In a reaction each cut uses one energy. */
  cuts: number;
}

/** What just happened, for the message line. `at` changes each time, to replay animations. */
export type Feedback =
  | { kind: 'refused'; atom: number; at: number }
  | { kind: 'found' | 'repeat' | 'reread'; code: string; at: number }
  /** An unstable form has turned into another one by itself. */
  | { kind: 'changed'; from: string; code: string; at: number }
  | { kind: 'reacted'; at: number }
  /** A cut was asked for with no energy left. */
  | { kind: 'tired'; at: number }
  /** The energy is gone and the goal needs another cut. */
  | { kind: 'failed'; at: number };

interface GameState extends Board {
  /** The frame of the board, in pixels. */
  frame: Size;
  /** The board, in board units. */
  size: Size;
  /** How many times smaller than usual the board is drawn, because it is busy. */
  zoom: number;
  mode: Mode;
  level: Level;
  /** The reaction on the board: a reaction of its own, or the current step of a synthesis. */
  reaction: Reaction;
  synthesis: Synthesis;
  /** Which step of the synthesis is on the board, from 0. */
  step: number;
  /** Codes of the forms found so far, by level id. Saved. */
  found: Record<string, string[]>;
  /** Fewest cuts used to finish each reaction, by its id. Saved. */
  reacted: Record<string, number>;
  /** Steps finished of each synthesis, by its id. Saved. */
  made: Record<string, number>;
  /** Whether the player has finished the tutorial. Saved. */
  taught: boolean;
  /** The last form completed on this board: where the player is on the map. */
  here: string | null;
  past: Board[];
  feedback: Feedback | null;

  /** Starts a level, a reaction, or a synthesis at its first unfinished step, with a fresh board. */
  open: (mode: Mode, id: string) => void;
  /** Puts the next step of the synthesis on the board, keeping what this one made. */
  nextStep: () => void;
  /** Starts the tutorial from its first board. */
  openTutorial: () => void;
  nextLesson: () => void;
  endTutorial: () => void;
  /** Fits the board to its frame, in pixels. */
  resize: (frame: Size) => void;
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

type Fitted = Board & ReturnType<typeof fitBoard>;

const freshBoard = (level: Level, frame: Size): Fitted => {
  const molecule = startingMolecule(level);
  const fit = fitBoard(frame, molecule.atoms.length);
  return { ...fit, molecule, points: spread(molecule, fit.size), cuts: 0 };
};

const reactionBoard = (reaction: Reaction, frame: Size): Fitted => {
  const molecule = reactionStart(reaction);
  const fit = fitBoard(frame, molecule.atoms.length);
  return { ...fit, molecule, points: arrange(molecule, fit.size), cuts: 0 };
};

/** What can be started in a mode. */
export function itemsOf(mode: 'find'): Level[];
export function itemsOf(mode: 'reactions'): Reaction[];
export function itemsOf(mode: 'synthesis'): Synthesis[];
export function itemsOf(mode: Mode): (Level | Reaction | Synthesis)[];
export function itemsOf(mode: Mode): (Level | Reaction | Synthesis)[] {
  return { find: levels, reactions, synthesis: syntheses }[mode];
}

let ticks = 0;

export const useGame = create<GameState>()(
  persist(
    (set, get) => {
      /** What a new drawing means in the current mode. */
      const outcome = (molecule: Molecule, cuts: number): Partial<GameState> => {
        const { mode, level, found, reaction, reacted, synthesis, step, made } = get();
        const at = ++ticks;
        if (cutting(mode)) {
          if (judgeReaction(reaction, molecule).kind !== 'done') {
            const failed = mode === 'reactions' && cuts >= reactionEnergy(reaction) && !withoutCuts(reaction, molecule);
            return { feedback: failed ? { kind: 'failed', at } : null };
          }
          if (mode === 'synthesis') {
            const done = Math.max(step + 1, made[synthesis.id] ?? 0);
            return { feedback: { kind: 'reacted', at }, made: { ...made, [synthesis.id]: done } };
          }
          const best = Math.min(cuts, reacted[reaction.id] ?? Infinity);
          return { feedback: { kind: 'reacted', at }, reacted: { ...reacted, [reaction.id]: best } };
        }
        const verdict = judge(level, molecule);
        if (verdict.kind !== 'form') return { feedback: null };
        const { code } = verdict;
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

      const start = (): Fitted => {
        const { mode, level, reaction, frame } = get();
        return cutting(mode) ? reactionBoard(reaction, frame) : freshBoard(level, frame);
      };
      /** A finished or failed reaction takes no more moves. */
      const over = () => ['reacted', 'failed'].includes(get().feedback?.kind ?? '');
      const reset = () => set({ ...start(), past: [], feedback: null, here: null });

      const frame = { width: 800, height: 560 };
      const first = levels[0]!;
      return {
        frame,
        mode: 'find',
        level: first,
        reaction: reactions[0]!,
        synthesis: syntheses[0]!,
        step: 0,
        found: {},
        reacted: {},
        made: {},
        taught: false,
        here: null,
        past: [],
        feedback: null,
        ...freshBoard(first, frame),

        open: (mode, id) => {
          if (mode === 'reactions') {
            set({ mode, reaction: reactions.find((candidate) => candidate.id === id) ?? reactions[0]! });
          } else if (mode === 'synthesis') {
            const synthesis = syntheses.find((candidate) => candidate.id === id) ?? syntheses[0]!;
            // Goes on after the last step finished. A finished synthesis starts over.
            const done = get().made[synthesis.id] ?? 0;
            const step = done < synthesis.steps.length ? done : 0;
            set({ mode, synthesis, step, reaction: stepReaction(synthesis, step) });
          } else {
            set({ mode, level: levels.find((candidate) => candidate.id === id) ?? first });
          }
          reset();
        },
        nextStep: () => {
          const { synthesis, step } = get();
          if (step + 1 >= synthesis.steps.length) return;
          set({ step: step + 1, reaction: stepReaction(synthesis, step + 1) });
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
        resize: (frame) => {
          const { size: now, points, molecule, mode, past } = get();
          const { size: next, zoom } = fitBoard(frame, molecule.atoms.length);
          set({ frame, zoom });
          if (next.width === now.width && next.height === now.height) return;
          // Nothing has moved yet, so lay the board out for its real size.
          if (cutting(mode) && past.length === 0) {
            set({ size: next, points: arrange(molecule, next) });
            return;
          }
          const fit = (list: Point[]) =>
            list.map(({ x, y }) => ({ x: (x * next.width) / now.width, y: (y * next.height) / now.height }));
          set({
            size: next,
            points: molecule.bonds.length ? tidy(molecule, fit(points), next) : spread(molecule, next),
            past: get().past.map((board) => ({ ...board, points: fit(board.points) })),
          });
        },
        bond: (a, b, from) => {
          if (a === b || over()) return;
          const next = connect(get().molecule, a, b);
          if (next) apply(next, from, b);
          else set({ feedback: { kind: 'refused', atom: b, at: ++ticks } });
        },
        tapBond: (index) => {
          if (over()) return;
          const { mode, molecule, cuts, reaction } = get();
          if (mode === 'reactions' && cuts >= reactionEnergy(reaction)) set({ feedback: { kind: 'tired', at: ++ticks } });
          else if (cutting(mode)) apply(cutBond(molecule, index), undefined, undefined, cuts + 1);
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
          const { past, mode, level, reaction, here } = get();
          const last = past.at(-1);
          if (!last) return;
          const board = { ...last, past: past.slice(0, -1) };
          // Going back to a finished board, after only moving an atom for example, leaves it finished.
          if (cutting(mode)) {
            const done = judgeReaction(reaction, last.molecule).kind === 'done';
            set({ ...board, feedback: done ? { kind: 'reacted', at: ++ticks } : null });
            return;
          }
          const verdict = judge(level, last.molecule);
          if (verdict.kind === 'form') {
            set({ ...board, feedback: { kind: 'reread', code: verdict.code, at: ++ticks }, here: verdict.code });
          } else set({ ...board, feedback: null, here });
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
      partialize: ({ found, reacted, made, taught }) => ({ found, reacted, made, taught }),
    },
  ),
);
