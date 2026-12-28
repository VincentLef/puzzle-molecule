import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Language } from './language.ts';
import { words, type Words } from './words.ts';

interface LanguageState {
  language: Language;
  speak: (language: Language) => void;
}

/** The language of the game. It follows the browser until the player picks one, which is saved. */
export const useLanguage = create<LanguageState>()(
  persist(
    (set) => ({
      language: navigator.language.toLowerCase().startsWith('fr') ? 'fr' : 'en',
      speak: (language) => set({ language }),
    }),
    { name: 'puzzle-molecule-language', version: 1 },
  ),
);

/** The language, and the words of the interface in it. */
export function useWords(): { language: Language; t: Words } {
  const language = useLanguage((state) => state.language);
  return { language, t: words[language] };
}
