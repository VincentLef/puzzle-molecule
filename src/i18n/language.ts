export type Language = 'en' | 'fr';

/** Every language of the game, by the name its speakers give it. */
export const LANGUAGES: Record<Language, string> = { en: 'English', fr: 'Français' };

/** A text of a level, in every language. */
export type Text = Record<Language, string>;

export const inEvery = (text: Text | undefined): boolean =>
  text !== undefined && (Object.keys(LANGUAGES) as Language[]).every((language) => text[language]);
