import { buildLevel } from './build.ts';

/** The two boards of the tutorial. src/game/tutorial.ts holds what it says about them. */
export const lessons = [
  // Dragging, the dots, and tapping a bond.
  buildLevel({
    id: 'tutorial-co2',
    formula: { C: 1, O: 2 },
    hydrogens: 'manual',
    forms: {
      'C.O.O|0=1,0=2': {
        name: { en: 'Carbon dioxide', fr: 'Dioxyde de carbone' },
        about: {
          en: 'The bubbles in fizzy drinks. You also breathe it out.',
          fr: 'Les bulles des boissons gazeuses. Vous en rejetez aussi en respirant.',
        },
      },
    },
  }),
  // Hydrogens that join by themselves, and finding every form.
  buildLevel({
    id: 'tutorial-c2h7n',
    formula: { C: 2, H: 7, N: 1 },
    hydrogens: 'auto',
    forms: {
      'CH2.CH3.NH2|0-1,0-2': {
        name: { en: 'Ethylamine', fr: 'Éthylamine' },
        about: {
          en: 'Smells like ammonia. Used to make weed killers.',
          fr: 'Elle sent l’ammoniac. Elle sert à faire des désherbants.',
        },
      },
      'CH3.CH3.NH|0-2,1-2': {
        name: { en: 'Dimethylamine', fr: 'Diméthylamine' },
        about: {
          en: 'Smells of fish. Used to make soaps and medicines.',
          fr: 'Elle sent le poisson. Elle sert à faire des savons et des médicaments.',
        },
      },
    },
  }),
];
