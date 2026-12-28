import { create } from 'zustand';
import type { Level } from '../levels/index.ts';

/** One molecule, or the formula of a level, which can stand for several. */
export type Subject = { code: string } | { level: Level };

/** What the dialog of MoleculeDialog.tsx is about. It is closed when this is null. */
export const useExplained = create<{ subject: Subject | null }>()(() => ({ subject: null }));

export const explain = (subject: Subject | null) => useExplained.setState({ subject });
