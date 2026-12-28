import type { Formula } from '../chem/molecule.ts';
import type { Text } from '../i18n/language.ts';

export interface FormText {
  name: Text;
  /**
   * Shown when the player finds the form: what it does or is used for, in one
   * or two short sentences. If it is unstable or has no real use, say that.
   */
  about: Text;
  /**
   * For a form that does not last: the code of the form it turns into on the
   * board, a moment after it is found. It must be one moved bond away.
   */
  becomes?: string;
}

/**
 * What a person writes for a level. `npm run levels` works out every form and
 * writes levels.json. It stops if a form lacks a name or explanation in any language, and prints its code.
 */
export interface LevelDefinition {
  id: string;
  formula: Formula;
  /**
   * manual: hydrogens lie loose on the board and the player bonds them.
   * auto: only the other atoms are on the board, and hydrogens fill in once
   * exactly the right number of bonds is left open.
   */
  hydrogens: 'manual' | 'auto';
  /** Every form, by structure code. */
  forms: Record<string, FormText>;
}

export const definitions: LevelDefinition[] = [
  {
    id: 'h2o',
    formula: { H: 2, O: 1 },
    hydrogens: 'manual',
    forms: {
      'OH2|': {
        name: { en: 'Water', fr: 'Eau' },
        about: {
          en: 'Every living thing needs it. We drink it, wash with it and grow food with it.',
          fr: 'Tout être vivant en a besoin. On la boit, elle lave et elle fait pousser nos cultures.',
        },
      },
    },
  },
  {
    id: 'ch4',
    formula: { C: 1, H: 4 },
    hydrogens: 'manual',
    forms: {
      'CH4|': {
        name: { en: 'Methane', fr: 'Méthane' },
        about: {
          en: 'The main gas that cooks food and heats homes. Cows and marshes give off the same gas.',
          fr: 'Le gaz principal qui cuit les repas et chauffe les maisons. Les vaches et les marais en dégagent aussi.',
        },
      },
    },
  },
  {
    id: 'ch4o',
    formula: { C: 1, H: 4, O: 1 },
    hydrogens: 'manual',
    forms: {
      'CH3.OH|0-1': {
        name: { en: 'Methanol', fr: 'Méthanol' },
        about: {
          en: 'Also called wood alcohol. It burns with an almost invisible flame, and drinking even a little can blind.',
          fr: 'Aussi appelé alcool de bois. Il brûle d’une flamme presque invisible, et en boire, même un peu, peut rendre aveugle.',
        },
      },
    },
  },
  {
    id: 'c2h6o',
    formula: { C: 2, H: 6, O: 1 },
    hydrogens: 'manual',
    forms: {
      'CH2.CH3.OH|0-1,0-2': {
        name: { en: 'Ethanol', fr: 'Éthanol' },
        about: {
          en: 'The alcohol in beer and wine. It is also used in hand sanitiser and as a fuel.',
          fr: 'L’alcool de la bière et du vin. Il sert aussi dans le gel hydroalcoolique et comme carburant.',
        },
      },
      'CH3.CH3.O|0-2,1-2': {
        name: { en: 'Dimethyl ether', fr: 'Diméthyl éther' },
        about: {
          en: 'A gas that pushes the spray out of some aerosol cans. It can also replace diesel fuel.',
          fr: 'Un gaz qui propulse le contenu de certains aérosols. Il peut aussi remplacer le gazole.',
        },
      },
    },
  },
  {
    id: 'c4h10',
    formula: { C: 4, H: 10 },
    hydrogens: 'auto',
    forms: {
      'CH2.CH2.CH3.CH3|0-1,0-2,1-3': {
        name: { en: 'Butane', fr: 'Butane' },
        about: {
          en: 'The fuel in most pocket lighters and many camping stoves.',
          fr: 'Le combustible de la plupart des briquets et de nombreux réchauds de camping.',
        },
      },
      'CH.CH3.CH3.CH3|0-1,0-2,0-3': {
        name: { en: 'Isobutane', fr: 'Isobutane' },
        about: {
          en: 'The cooling gas inside many fridges. It is also used in camping stoves and spray cans.',
          fr: 'Le gaz qui refroidit beaucoup de frigos. Il sert aussi dans les réchauds et les sprays.',
        },
      },
    },
  },
  {
    id: 'c3h6',
    formula: { C: 3, H: 6 },
    hydrogens: 'auto',
    forms: {
      'CH.CH2.CH3|0=1,0-2': {
        name: { en: 'Propene', fr: 'Propène' },
        about: {
          en: 'The building block of polypropylene, the plastic in food tubs, bottle caps and ropes.',
          fr: 'La brique de base du polypropylène, le plastique des barquettes, des bouchons et des cordes.',
        },
      },
      'CH2.CH2.CH2|0-1,0-2,1-2': {
        name: { en: 'Cyclopropane', fr: 'Cyclopropane' },
        about: {
          en: 'Once used to put patients to sleep for surgery. It was dropped because it can explode.',
          fr: 'Il servait à endormir les patients pour les opérer. On l’a abandonné, car il peut exploser.',
        },
      },
    },
  },
  {
    id: 'ch2o2',
    formula: { C: 1, H: 2, O: 2 },
    hydrogens: 'auto',
    forms: {
      'CH.O.OH|0=1,0-2': {
        name: { en: 'Formic acid', fr: 'Acide formique' },
        about: {
          en: 'Ants squirt it at attackers, and it is named after them. A nettle sting carries some too.',
          fr: 'Les fourmis en projettent sur leurs agresseurs, et elle leur doit son nom. La piqûre d’ortie en contient aussi.',
        },
      },
      'CH2.O.O|0-1,0-2,1-2': {
        name: { en: 'Dioxirane', fr: 'Dioxirane' },
        about: {
          en: 'A tiny ring with two oxygens side by side. It falls apart quickly and has no everyday use.',
          fr: 'Un petit anneau avec deux oxygènes côte à côte. Il se défait vite et ne sert à rien au quotidien.',
        },
      },
    },
  },
  {
    id: 'c2h4o',
    formula: { C: 2, H: 4, O: 1 },
    hydrogens: 'auto',
    forms: {
      'CH.CH3.O|0-1,0=2': {
        name: { en: 'Acetaldehyde', fr: 'Acétaldéhyde' },
        about: {
          en: 'Your body makes it from alcohol, and it is one cause of hangovers. Ripe fruit and coffee contain a little.',
          fr: 'Votre corps en fait avec l’alcool, et la gueule de bois en vient en partie. Le café en contient un peu.',
        },
      },
      'CH.CH2.OH|0=1,0-2': {
        name: { en: 'Vinyl alcohol', fr: 'Alcool vinylique' },
        about: {
          en: 'It does not last on Earth. It has been found drifting in space.',
          fr: 'Il ne dure pas sur Terre. On en a trouvé qui flotte dans l’espace.',
        },
        becomes: 'CH.CH3.O|0-1,0=2',
      },
      'CH2.CH2.O|0-1,0-2,1-2': {
        name: { en: 'Ethylene oxide', fr: 'Oxyde d’éthylène' },
        about: {
          en: 'A gas that sterilises medical equipment. Factories also turn it into antifreeze.',
          fr: 'Un gaz qui stérilise le matériel médical. Les usines en font aussi de l’antigel.',
        },
      },
    },
  },
  {
    id: 'c3h8o',
    formula: { C: 3, H: 8, O: 1 },
    hydrogens: 'auto',
    forms: {
      'CH2.CH2.CH3.OH|0-1,0-2,1-3': {
        name: { en: '1-Propanol', fr: 'Propan-1-ol' },
        about: {
          en: 'A solvent in printing inks. It is also used in some hand sanitisers.',
          fr: 'Un solvant des encres d’imprimerie. Il sert aussi dans certains gels hydroalcooliques.',
        },
      },
      'CH.CH3.CH3.OH|0-1,0-2,0-3': {
        name: { en: 'Isopropyl alcohol', fr: 'Alcool isopropylique' },
        about: {
          en: 'Also called rubbing alcohol. It cleans skin, screens and electronics.',
          fr: 'Aussi appelé isopropanol. Il nettoie la peau, les écrans et l’électronique.',
        },
      },
      'CH2.CH3.CH3.O|0-1,0-3,2-3': {
        name: { en: 'Methoxyethane', fr: 'Méthoxyéthane' },
        about: {
          en: 'A gas that catches fire easily. It has little everyday use.',
          fr: 'Un gaz qui prend feu facilement. Il sert peu au quotidien.',
        },
      },
    },
  },
  {
    id: 'c5h12',
    formula: { C: 5, H: 12 },
    hydrogens: 'auto',
    forms: {
      'CH2.CH2.CH2.CH3.CH3|0-1,0-2,1-3,2-4': {
        name: { en: 'Pentane', fr: 'Pentane' },
        about: {
          en: 'Blown into melted plastic to make polystyrene foam. Laboratories also use it as a solvent.',
          fr: 'On l’injecte dans le plastique fondu pour faire la mousse de polystyrène. Les laboratoires s’en servent comme solvant.',
        },
      },
      'CH.CH2.CH3.CH3.CH3|0-1,0-2,0-3,1-4': {
        name: { en: 'Isopentane', fr: 'Isopentane' },
        about: {
          en: 'Mixed into petrol to raise its octane rating. It also helps blow plastic foams.',
          fr: 'On le mélange à l’essence pour élever son indice d’octane. Il aide aussi à faire mousser les plastiques.',
        },
      },
      'C.CH3.CH3.CH3.CH3|0-1,0-2,0-3,0-4': {
        name: { en: 'Neopentane', fr: 'Néopentane' },
        about: {
          en: 'The most branched of the three. It is a gas at room temperature, while the other two are liquids.',
          fr: 'Le plus ramifié des trois. C’est un gaz à température ambiante, alors que les deux autres sont liquides.',
        },
      },
    },
  },
  {
    id: 'c3h9n',
    formula: { C: 3, H: 9, N: 1 },
    hydrogens: 'auto',
    forms: {
      'CH2.CH2.CH3.NH2|0-1,0-2,1-3': {
        name: { en: 'Propylamine', fr: 'Propylamine' },
        about: {
          en: 'Smells of ammonia and fish. Factories turn it into weed killers and medicines.',
          fr: 'Elle sent l’ammoniac et le poisson. Les usines en font des désherbants et des médicaments.',
        },
      },
      'CH.CH3.CH3.NH2|0-1,0-2,0-3': {
        name: { en: 'Isopropylamine', fr: 'Isopropylamine' },
        about: {
          en: 'Used to make weed killers and other farm chemicals.',
          fr: 'Elle sert à fabriquer des désherbants et d’autres produits agricoles.',
        },
      },
      'CH2.CH3.CH3.NH|0-1,0-3,2-3': {
        name: { en: 'Ethylmethylamine', fr: 'Éthylméthylamine' },
        about: {
          en: 'A smelly liquid that chemists use as a building block. It has no everyday use of its own.',
          fr: 'Un liquide malodorant qui sert de brique de base aux chimistes. Elle n’a pas d’usage courant à elle.',
        },
      },
      'CH3.CH3.CH3.N|0-3,1-3,2-3': {
        name: { en: 'Trimethylamine', fr: 'Triméthylamine' },
        about: {
          en: 'The smell of fish going off. A rare illness stops the body breaking it down, so it leaves in sweat and breath.',
          fr: 'L’odeur du poisson qui tourne. Une maladie rare empêche le corps de la dégrader : elle part alors dans la sueur et l’haleine.',
        },
      },
    },
  },
  {
    id: 'c2h6o2',
    formula: { C: 2, H: 6, O: 2 },
    hydrogens: 'auto',
    forms: {
      'CH2.CH2.OH.OH|0-1,0-2,1-3': {
        name: { en: 'Ethylene glycol', fr: 'Éthylène glycol' },
        about: {
          en: 'Used in antifreeze and to make plastic drink bottles. It tastes sweet but is poisonous.',
          fr: 'On en fait de l’antigel et des bouteilles en plastique. Sucré, mais toxique.',
        },
      },
      'CH.CH3.OH.OH|0-1,0-2,0-3': {
        name: { en: 'Acetaldehyde hydrate', fr: 'Hydrate d’acétaldéhyde' },
        about: {
          en: 'It forms when acetaldehyde mixes with water, and falls apart when the water goes.',
          fr: 'Il se forme quand l’acétaldéhyde se mélange à l’eau, et se défait quand l’eau s’en va.',
        },
      },
      'CH2.CH3.O.OH|0-2,0-3,1-2': {
        name: { en: 'Methoxymethanol', fr: 'Méthoxyméthanol' },
        about: {
          en: 'It falls apart easily on Earth, but it has been found in space where stars are forming.',
          fr: 'Il se défait facilement sur Terre, mais on en a trouvé dans l’espace, là où naissent des étoiles.',
        },
      },
      'CH2.CH3.O.OH|0-1,0-2,2-3': {
        name: { en: 'Ethyl hydroperoxide', fr: 'Hydroperoxyde d’éthyle' },
        about: {
          en: 'Unstable, and it can explode. It has no everyday use.',
          fr: 'Instable, il peut exploser. Il ne sert à rien au quotidien.',
        },
      },
      'CH3.CH3.O.O|0-2,1-3,2-3': {
        name: { en: 'Dimethyl peroxide', fr: 'Peroxyde de diméthyle' },
        about: {
          en: 'Very unstable, and it can explode. It has no everyday use.',
          fr: 'Très instable, il peut exploser. Il ne sert à rien au quotidien.',
        },
      },
    },
  },
  {
    id: 'c4h8',
    formula: { C: 4, H: 8 },
    hydrogens: 'auto',
    forms: {
      'C.CH2.CH3.CH3|0=1,0-2,0-3': {
        name: { en: 'Isobutene', fr: 'Isobutène' },
        about: {
          en: 'Joined end to end it becomes butyl rubber, the airtight lining inside tyres.',
          fr: 'Mis bout à bout, il devient le caoutchouc butyle, la couche étanche à l’intérieur des pneus.',
        },
      },
      'CH.CH.CH3.CH3|0=1,0-2,1-3': {
        name: { en: 'But-2-ene', fr: 'But-2-ène' },
        about: {
          en: 'A gas from oil refining. Factories turn it into fuels and synthetic rubber.',
          fr: 'Un gaz issu du raffinage du pétrole. Les usines en font des carburants et du caoutchouc synthétique.',
        },
      },
      'CH.CH2.CH2.CH3|0-1,0=2,1-3': {
        name: { en: 'But-1-ene', fr: 'But-1-ène' },
        about: {
          en: 'Mixed with ethene to make the soft plastic of carrier bags and food wrap.',
          fr: 'Mélangé à l’éthène, il donne le plastique souple des sacs et des films alimentaires.',
        },
      },
      'CH.CH2.CH2.CH3|0-1,0-2,0-3,1-2': {
        name: { en: 'Methylcyclopropane', fr: 'Méthylcyclopropane' },
        about: {
          en: 'A ring of three carbons with a tail. The squeezed corners make it eager to react, and it has no everyday use.',
          fr: 'Un anneau de trois carbones avec une queue. Ses coins comprimés le rendent très réactif, et il ne sert à rien au quotidien.',
        },
      },
      'CH2.CH2.CH2.CH2|0-1,0-2,1-3,2-3': {
        name: { en: 'Cyclobutane', fr: 'Cyclobutane' },
        about: {
          en: 'A square of four carbons. Its strained corners make it rare, and it has no everyday use.',
          fr: 'Un carré de quatre carbones. Ses coins tendus le rendent rare, et il ne sert à rien au quotidien.',
        },
      },
    },
  },
  {
    id: 'c4h10o',
    formula: { C: 4, H: 10, O: 1 },
    hydrogens: 'auto',
    forms: {
      'CH2.CH2.CH2.CH3.OH|0-1,0-2,1-3,2-4': {
        name: { en: '1-Butanol', fr: 'Butan-1-ol' },
        about: {
          en: 'A solvent for paints and varnishes. Some bacteria can make it as a fuel.',
          fr: 'Un solvant pour peintures et vernis. Des bactéries peuvent en faire un carburant.',
        },
      },
      'CH.CH2.CH3.CH3.OH|0-1,0-2,0-4,1-3': {
        name: { en: '2-Butanol', fr: 'Butan-2-ol' },
        about: {
          en: 'Mostly turned into butanone, a solvent for paints and glues.',
          fr: 'On le transforme surtout en butanone, un solvant pour peintures et colles.',
        },
      },
      'CH.CH2.CH3.CH3.OH|0-1,0-2,0-3,1-4': {
        name: { en: 'Isobutanol', fr: 'Isobutanol' },
        about: {
          en: 'A solvent for paints. It can also be mixed into petrol.',
          fr: 'Un solvant pour peintures. On peut aussi le mélanger à l’essence.',
        },
      },
      'C.CH3.CH3.CH3.OH|0-1,0-2,0-3,0-4': {
        name: { en: 'tert-Butanol', fr: 'tert-Butanol' },
        about: {
          en: 'A solvent. It is also used to make additives for petrol.',
          fr: 'Un solvant. Il sert aussi à fabriquer des additifs pour l’essence.',
        },
      },
      'CH2.CH2.CH3.CH3.O|0-2,0-4,1-3,1-4': {
        name: { en: 'Diethyl ether', fr: 'Diéthyl éther' },
        about: {
          en: 'Once used to put patients to sleep for surgery. It catches fire very easily.',
          fr: 'Il servait à endormir les patients pour les opérer. Il prend feu très facilement.',
        },
      },
      'CH2.CH2.CH3.CH3.O|0-1,0-2,1-4,3-4': {
        name: { en: 'Methyl propyl ether', fr: 'Méthyl propyl éther' },
        about: {
          en: 'Once used to put patients to sleep, like its cousin diethyl ether.',
          fr: 'Il servait à endormir les patients, comme son cousin le diéthyl éther.',
        },
      },
      'CH.CH3.CH3.CH3.O|0-1,0-2,0-4,3-4': {
        name: { en: 'Methyl isopropyl ether', fr: 'Méthyl isopropyl éther' },
        about: {
          en: 'A liquid that catches fire easily. It has little everyday use.',
          fr: 'Un liquide qui prend feu facilement. Il sert peu au quotidien.',
        },
      },
    },
  },
  {
    id: 'c3h6o',
    formula: { C: 3, H: 6, O: 1 },
    hydrogens: 'auto',
    forms: {
      'C.CH3.CH3.O|0-1,0-2,0=3': {
        name: { en: 'Acetone', fr: 'Acétone' },
        about: {
          en: 'The usual nail polish remover. It also dissolves glue, paint and grease.',
          fr: 'Le dissolvant à vernis à ongles habituel. Elle dissout aussi la colle, la peinture et la graisse.',
        },
      },
      'CH.CH2.CH3.O|0-1,0=3,1-2': {
        name: { en: 'Propanal', fr: 'Propanal' },
        about: {
          en: 'A sharp, fruity smell. Factories turn it into plastics and perfumes.',
          fr: 'Une odeur piquante et fruitée. Les usines en font des plastiques et des parfums.',
        },
      },
      'CH.CH2.CH3.O|0-1,0-2,0-3,1-3': {
        name: { en: 'Propylene oxide', fr: 'Oxyde de propylène' },
        about: {
          en: 'Most of it becomes the foam in mattresses and in wall insulation. The rest becomes propylene glycol.',
          fr: 'Il devient surtout la mousse des matelas et de l’isolation des murs. Le reste devient du propylène glycol.',
        },
      },
      'CH.CH2.CH2.OH|0-1,0=2,1-3': {
        name: { en: 'Allyl alcohol', fr: 'Alcool allylique' },
        about: {
          en: 'A sharp liquid that stings the eyes. Factories turn it into resins and other chemicals.',
          fr: 'Un liquide piquant qui pique les yeux. Les usines en font des résines et d’autres produits chimiques.',
        },
      },
      'CH.CH2.CH3.O|0=1,0-3,2-3': {
        name: { en: 'Methyl vinyl ether', fr: 'Éther méthylvinylique' },
        about: {
          en: 'A gas that factories join up into glues and coatings.',
          fr: 'Un gaz que les usines assemblent en colles et en revêtements.',
        },
      },
      'CH2.CH2.CH2.O|0-1,0-2,1-3,2-3': {
        name: { en: 'Oxetane', fr: 'Oxétane' },
        about: {
          en: 'A four-cornered ring with one oxygen. Its strain makes it reactive, and it can be joined into a plastic.',
          fr: 'Un anneau à quatre coins avec un oxygène. Sa tension le rend réactif, et on peut l’assembler en plastique.',
        },
      },
      'CH.CH2.CH2.OH|0-1,0-2,0-3,1-2': {
        name: { en: 'Cyclopropanol', fr: 'Cyclopropanol' },
        about: {
          en: 'A ring of three carbons carrying an alcohol. It is fragile and stays in the laboratory.',
          fr: 'Un anneau de trois carbones portant un alcool. Fragile, il reste au laboratoire.',
        },
      },
      'C.CH2.CH3.OH|0=1,0-2,0-3': {
        name: { en: 'Prop-1-en-2-ol', fr: 'Prop-1-èn-2-ol' },
        about: {
          en: 'It lasts barely an instant. The hydrogen slides across and it becomes acetone.',
          fr: 'Il ne dure qu’un instant. L’hydrogène glisse de l’autre côté et il devient de l’acétone.',
        },
        becomes: 'C.CH3.CH3.O|0-1,0-2,0=3',
      },
      'CH.CH.CH3.OH|0=1,0-2,1-3': {
        name: { en: 'Prop-1-en-1-ol', fr: 'Prop-1-èn-1-ol' },
        about: {
          en: 'Another form that does not last. It turns into propanal almost at once.',
          fr: 'Une autre forme qui ne dure pas. Elle se change presque aussitôt en propanal.',
        },
        becomes: 'CH.CH2.CH3.O|0-1,0=3,1-2',
      },
    },
  },
];
