import type { Reaction } from './reactions.ts';
import type { Text } from '../i18n/language.ts';

/**
 * Synthesis: a known compound built from basic molecules in several steps. Each step
 * is a small reaction on the same board. What the step keeps stays for the next one,
 * so the compound grows step by step. Molecules are written as structure codes.
 */
export interface Step {
  /** The molecule this step makes. */
  name: Text;
  /** Molecules put on the board for this step, besides what the step before kept. */
  add: string[];
  /** Everything the step must make, including what it leaves behind. Canonical codes. */
  goal: string[];
  /** What goes on to the next step. The rest is set aside. Defaults to the whole goal. */
  keep?: string[];
  /** Other drawings of the same molecules that also finish the step. */
  same?: string[][];
  /** Shown when the step is solved: what this reaction is or where it happens. */
  about: Text;
}

export interface Synthesis {
  id: string;
  /** The compound at the end of the last step. */
  name: Text;
  /** Shown when the whole synthesis is finished: what the compound is used for. */
  about: Text;
  steps: Step[];
}

const WATER = 'OH2|';
const CARBON_DIOXIDE = 'C.O.O|0=1,0=2';
const PEROXIDE = 'OH.OH|0-1';
const HYDROGEN = 'H.H|0-1';
const ETHENE = 'CH2.CH2|0=1';
const ETHANOL = 'CH2.CH3.OH|0-1,0-2';
const ACETALDEHYDE = 'CH.CH3.O|0-1,0=2';
const UREA = 'C.NH2.NH2.O|0-1,0-2,0=3';
const EPOXIDE = 'CH2.CH2.O|0-1,0-2,1-2';
const GLYCOL = 'CH2.CH2.OH.OH|0-1,0-2,1-3';
const ACETIC = 'C.CH3.O.OH|0-1,0=2,0-3';
const PROPENE = 'CH.CH2.CH3|0=1,0-2';
const ISOPROPANOL = 'CH.CH3.CH3.OH|0-1,0-2,0-3';
const ACETONE = 'C.CH3.CH3.O|0-1,0-2,0=3';
const PHENOL = 'C.CH.CH.CH.CH.CH.OH|0-1,0=2,0-6,1=3,2-4,3-5,4=5';
/**
 * Salicylic acid. A ring can be drawn with its double bonds in two places, and both
 * are the same molecule, so the step that makes it accepts either.
 */
const SALICYLIC = 'C.C.C.CH.CH.CH.CH.O.OH.OH|0-1,0=2,0-3,1=7,1-8,2-4,2-9,3=5,4=6,5-6';
const SALICYLIC_OTHER = 'C.C.C.CH.CH.CH.CH.O.OH.OH|0-1,0-2,0=3,1=4,1-8,2=7,2-9,3-5,4-6,5=6';
const ETHYL_ACETATE = 'C.CH2.CH3.CH3.O.O|0-2,0-4,0=5,1-3,1-4';
const AMMONIA = 'NH3|';
/** 4-Aminophenol: a benzene ring with an alcohol on one side and an amine straight across. */
const AMINOPHENOL = 'C.C.CH.CH.CH.CH.NH2.OH|0-2,0=4,0-6,1-3,1=5,1-7,2=3,4-5';
const PARACETAMOL =
  'C.C.C.CH.CH.CH.CH.CH3.NH.O.OH|0-3,0=5,0-8,1-4,1=6,1-10,2-7,2-8,2=9,3=4,5-6';
const ASPIRIN = 'C.C.C.C.CH.CH.CH.CH.CH3.O.O.O.OH|0-1,0=2,0-4,1=10,1-12,2-5,2-9,3-8,3-9,3=11,4=6,5=7,6-7';

export const syntheses: Synthesis[] = [
  {
    id: 'urea',
    name: { en: 'Urea', fr: 'Urée' },
    about: {
      en: 'A common fertiliser. Your body also makes it, to carry waste nitrogen out in urine. In 1828 a chemist made it without any living thing, a famous first step for chemistry.',
      fr: 'Un engrais courant. Votre corps en fait aussi, pour évacuer l’azote dans l’urine. En 1828, un chimiste en a produit sans rien de vivant, une première célèbre.',
    },
    steps: [
      {
        name: { en: 'Ammonia', fr: 'Ammoniac' },
        add: ['N.N|0#1', HYDROGEN, HYDROGEN, HYDROGEN],
        goal: ['NH3|', 'NH3|'],
        about: {
          en: 'Nitrogen from the air and hydrogen become ammonia. Both ammonias stay for the next step.',
          fr: 'L’azote de l’air et l’hydrogène deviennent de l’ammoniac. Les deux molécules restent pour l’étape suivante.',
        },
      },
      {
        name: { en: 'Urea', fr: 'Urée' },
        add: ['C.O.O|0=1,0=2'],
        goal: [UREA, WATER],
        keep: [UREA],
        about: {
          en: 'Carbon dioxide joins the two ammonias and a water leaves. This is how fertiliser factories work.',
          fr: 'Le dioxyde de carbone réunit les deux ammoniacs et une molécule d’eau s’en va. Les usines d’engrais font ainsi.',
        },
      },
    ],
  },
  {
    id: 'vinegar',
    name: { en: 'Vinegar', fr: 'Vinaigre' },
    about: {
      en: 'Acetic acid gives vinegar its sour taste and smell. The bottle in your kitchen is about 5 parts of it in 100, and the rest is mostly water.',
      fr: 'L’acide acétique donne au vinaigre son goût et son odeur aigres. Votre bouteille en contient 5 à 8 %, et le reste est surtout de l’eau.',
    },
    steps: [
      {
        name: { en: 'Ethanol', fr: 'Éthanol' },
        add: [ETHENE, WATER],
        goal: [ETHANOL],
        about: {
          en: 'Water opens the double bond of ethene. Factories use this route for alcohol meant for chemicals, while drinks and fuel alcohol are brewed by yeast.',
          fr: 'L’eau ouvre la double liaison de l’éthène. Les usines font ainsi l’alcool pour la chimie. Celui des boissons vient des levures.',
        },
      },
      {
        name: { en: 'Acetaldehyde', fr: 'Acétaldéhyde' },
        add: [],
        goal: [ACETALDEHYDE, HYDROGEN],
        keep: [ACETALDEHYDE],
        about: {
          en: 'Hot copper pulls two hydrogens off the alcohol. After a drink, your liver makes the same molecule in its own way.',
          fr: 'Le cuivre chaud arrache deux hydrogènes à l’alcool. Après un verre, votre foie fabrique la même molécule à sa façon.',
        },
      },
      {
        name: { en: 'Acetic acid', fr: 'Acide acétique' },
        add: [PEROXIDE],
        goal: [ACETIC, WATER],
        keep: [ACETIC],
        about: {
          en: 'One more oxygen turns the aldehyde into an acid. Air and vinegar bacteria do this to wine or cider.',
          fr: 'Un oxygène de plus change l’aldéhyde en acide. L’air et les bactéries du vinaigre font de même avec le vin ou le cidre.',
        },
      },
    ],
  },
  {
    id: 'antifreeze',
    name: { en: 'Antifreeze', fr: 'Antigel' },
    about: {
      en: 'Ethylene glycol keeps the water in a car radiator liquid well below zero. It also goes into polyester. It tastes sweet but is poisonous, so keep it away from pets.',
      fr: 'L’éthylène glycol garde l’eau du radiateur liquide bien en dessous de zéro. Il sert aussi au polyester. Sucré mais toxique, il est à garder loin des animaux.',
    },
    steps: [
      {
        name: { en: 'Ethylene oxide', fr: 'Oxyde d’éthylène' },
        add: [ETHENE, PEROXIDE],
        goal: [EPOXIDE, WATER],
        keep: [EPOXIDE],
        about: {
          en: 'An oxygen wedges into the double bond, making a tight ring that is eager to open again. Factories use oxygen gas instead of peroxide.',
          fr: 'Un oxygène se glisse dans la double liaison et forme un anneau tendu, prêt à se rouvrir. Les usines utilisent du dioxygène.',
        },
      },
      {
        name: { en: 'Ethylene glycol', fr: 'Éthylène glycol' },
        add: [WATER],
        goal: [GLYCOL],
        about: {
          en: 'Water opens the strained ring and gives the molecule its two alcohol ends.',
          fr: 'L’eau ouvre l’anneau tendu et donne à la molécule ses deux bouts alcool.',
        },
      },
    ],
  },
  {
    id: 'acetone',
    name: { en: 'Acetone', fr: 'Acétone' },
    about: {
      en: 'It takes nail polish off, and dissolves glue, paint and grease. Your body makes a little too, and more when you fast.',
      fr: 'Elle enlève le vernis à ongles et dissout la colle, la peinture et la graisse. Votre corps en fait un peu, et davantage quand vous jeûnez.',
    },
    steps: [
      {
        name: { en: 'Isopropanol', fr: 'Isopropanol' },
        add: [PROPENE, WATER],
        goal: [ISOPROPANOL],
        about: {
          en: 'Water opens the double bond of propene. The result is the rubbing alcohol of a first aid kit.',
          fr: 'L’eau ouvre la double liaison du propène. On obtient un alcool qui sert à désinfecter la peau.',
        },
      },
      {
        name: { en: 'Acetone', fr: 'Acétone' },
        add: [],
        goal: [ACETONE, HYDROGEN],
        keep: [ACETONE],
        about: {
          en: 'Hot copper or zinc pulls two hydrogens out, and the alcohol becomes a ketone.',
          fr: 'Le cuivre ou le zinc chaud arrache deux hydrogènes, et l’alcool devient une cétone.',
        },
      },
    ],
  },
  {
    id: 'ethyl-acetate',
    name: { en: 'Pear drops', fr: 'Bonbon à la poire' },
    about: {
      en: 'Ethyl acetate smells of pear drops. It is the gentler nail polish remover, it is in many glues, and it takes the caffeine out of some coffee beans.',
      fr: 'L’acétate d’éthyle sent le bonbon à la poire. C’est le dissolvant le plus doux, il entre dans beaucoup de colles et il retire la caféine de certains cafés.',
    },
    steps: [
      {
        name: { en: 'Ethanol', fr: 'Éthanol' },
        add: [ETHENE, WATER],
        goal: [ETHANOL],
        about: {
          en: 'Water opens the double bond of ethene and the result is plain alcohol.',
          fr: 'L’eau ouvre la double liaison de l’éthène et l’on obtient de l’alcool ordinaire.',
        },
      },
      {
        name: { en: 'Ethyl acetate', fr: 'Acétate d’éthyle' },
        add: [ACETIC],
        goal: [ETHYL_ACETATE, WATER],
        keep: [ETHYL_ACETATE],
        about: {
          en: 'An acid and an alcohol join, and a water leaves. This is how most fruity smells are built, in a flask and in the fruit itself.',
          fr: 'Un acide et un alcool s’unissent, et une molécule d’eau s’en va. C’est ainsi que naissent la plupart des odeurs fruitées, en ballon comme dans le fruit.',
        },
      },
    ],
  },
  {
    id: 'paracetamol',
    name: { en: 'Paracetamol', fr: 'Paracétamol' },
    about: {
      en: 'The most used medicine for pain and fever, sold as Doliprane, Tylenol and Panadol. It is on the World Health Organization’s list of essential medicines.',
      fr: 'Le médicament le plus utilisé contre la douleur et la fièvre, vendu sous les noms de Doliprane, Dafalgan ou Efferalgan. Il figure sur la liste des médicaments essentiels de l’Organisation mondiale de la santé.',
    },
    steps: [
      {
        name: { en: '4-Aminophenol', fr: '4-Aminophénol' },
        add: [PHENOL, AMMONIA],
        goal: [AMINOPHENOL, HYDROGEN],
        keep: [AMINOPHENOL],
        about: {
          en: 'The nitrogen takes the place straight across the ring from the oxygen, and a hydrogen pair leaves. A factory needs two steps for this.',
          fr: 'L’azote prend la place opposée à l’oxygène sur l’anneau, et deux hydrogènes s’en vont. Une usine, elle, s’y prend en deux étapes.',
        },
      },
      {
        name: { en: 'Paracetamol', fr: 'Paracétamol' },
        add: [ACETIC],
        goal: [PARACETAMOL, WATER],
        keep: [PARACETAMOL],
        about: {
          en: 'Acetic acid caps the nitrogen, and a water leaves. That cap is what makes the molecule a medicine rather than an irritant.',
          fr: 'L’acide acétique coiffe l’azote, et une molécule d’eau s’en va. C’est cette coiffe qui fait du composant un médicament plutôt qu’un irritant.',
        },
      },
    ],
  },
  {
    id: 'aspirin',
    name: { en: 'Aspirin', fr: 'Aspirine' },
    about: {
      en: 'A remake of an old willow bark remedy, first sold around 1899. It eases pain and fever, and it also makes blood less likely to clot.',
      fr: 'Inspirée d’un vieux remède à l’écorce de saule et vendue depuis 1899 environ. Elle calme la douleur et la fièvre, et fluidifie le sang.',
    },
    steps: [
      {
        name: { en: 'Salicylic acid', fr: 'Acide salicylique' },
        add: [PHENOL, CARBON_DIOXIDE],
        goal: [SALICYLIC],
        same: [[SALICYLIC_OTHER]],
        about: {
          en: 'Carbon dioxide is pressed onto phenol next to its oxygen. This acid is a close relative of what is in willow bark. It eases pain, but it is harsh on the stomach.',
          fr: 'Le dioxyde de carbone se fixe au phénol, près de son oxygène. Cet acide, proche de celui du saule, calme la douleur mais agresse l’estomac.',
        },
      },
      {
        name: { en: 'Aspirin', fr: 'Aspirine' },
        add: [ACETIC],
        goal: [ASPIRIN, WATER],
        keep: [ASPIRIN],
        about: {
          en: 'Acetic acid caps the oxygen on the ring, and a water leaves.',
          fr: 'L’acide acétique coiffe l’oxygène de l’anneau, et une molécule d’eau s’en va.',
        },
      },
    ],
  },
];

/** What the step before kept, and so what is already on the board. */
export const carriedInto = ({ steps }: Synthesis, index: number): string[] => {
  const before = steps[index - 1];
  return before ? (before.keep ?? before.goal) : [];
};

/** One step as a reaction, so that the board rules can treat it like any other. */
export function stepReaction(synthesis: Synthesis, index: number): Reaction {
  const step = synthesis.steps[index]!;
  return {
    id: `${synthesis.id}-${index + 1}`,
    name: step.name,
    start: [...carriedInto(synthesis, index), ...step.add],
    goal: step.goal,
    same: step.same,
    about: step.about,
  };
}
