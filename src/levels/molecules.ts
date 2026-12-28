import type { Text } from '../i18n/language.ts';
import { levels } from './index.ts';
import { lessons } from './tutorial.ts';

export interface MoleculeText {
  name: Text;
  /** What the molecule is and what it is used for, in two or three short sentences. */
  about: Text;
}

/**
 * The molecules of reactions and syntheses that are not a form of a "Find them all"
 * level, by structure code. The forms have their text in definitions.ts.
 */
const others: Record<string, MoleculeText> = {
  // Simple molecules
  'H.H|0-1': {
    name: { en: 'Hydrogen', fr: 'Hydrogène' },
    about: {
      en: 'The lightest gas there is. Most of it goes into making ammonia for fertiliser and into refining oil. As a cold liquid, it also fuels rockets.',
      fr: 'Le gaz le plus léger. Il sert surtout à produire l’ammoniac des engrais et à raffiner le pétrole. Très froid et liquide, il propulse aussi des fusées.',
    },
  },
  'O.O|0=1': {
    name: { en: 'Oxygen', fr: 'Dioxygène' },
    about: {
      en: 'About a fifth of the air, and the part we need to breathe. Fires need it too. Steelworks are its biggest users.',
      fr: 'Environ un cinquième de l’air, et la part dont nous avons besoin pour respirer. Le feu en a besoin aussi. Les aciéries en sont les plus grandes consommatrices.',
    },
  },
  'N.N|0#1': {
    name: { en: 'Nitrogen', fr: 'Diazote' },
    about: {
      en: 'It makes up 78% of the air. Food packs are filled with it to keep food fresh, and as a very cold liquid it freezes food fast.',
      fr: 'Il forme 78 % de l’air. On en remplit des emballages pour garder les aliments frais et, liquide et très froid, il les congèle vite.',
    },
  },
  'Cl.Cl|0-1': {
    name: { en: 'Chlorine', fr: 'Dichlore' },
    about: {
      en: 'A pale green, poisonous gas. It helps make plastics such as PVC, and small amounts of it make tap water and swimming pools safe.',
      fr: 'Un gaz vert pâle et toxique. Il sert à faire des plastiques comme le PVC et, à petite dose, à désinfecter l’eau du robinet et des piscines.',
    },
  },
  'ClH|': {
    name: { en: 'Hydrogen chloride', fr: 'Chlorure d’hydrogène' },
    about: {
      en: 'A gas with a sharp smell. In water it becomes hydrochloric acid, the acid in your stomach. Factories use it to clean steel and to make PVC.',
      fr: 'Un gaz à l’odeur piquante. Dans l’eau, il devient l’acide chlorhydrique, celui de votre estomac. Les usines s’en servent pour nettoyer l’acier et faire du PVC.',
    },
  },
  'OH.OH|0-1': {
    name: { en: 'Hydrogen peroxide', fr: 'Peroxyde d’hydrogène' },
    about: {
      en: 'It bleaches paper and hair, and it kills germs. It slowly breaks down into water and oxygen, which is why it fizzes.',
      fr: 'C’est l’eau oxygénée. Il blanchit le papier, décolore les cheveux et tue les microbes. Il se change peu à peu en eau et en dioxygène, d’où ses bulles.',
    },
  },
  'NH3|': {
    name: { en: 'Ammonia', fr: 'Ammoniac' },
    about: {
      en: 'A gas with a very strong smell. Most of it becomes fertiliser for food crops. It is also in some household cleaners.',
      fr: 'Un gaz à l’odeur très forte. La plus grande part devient de l’engrais pour les cultures. On en trouve aussi dans des produits ménagers.',
    },
  },
  // Fuels and what is made from oil and gas
  'CH4|': {
    name: { en: 'Methane', fr: 'Méthane' },
    about: {
      en: 'The main part of natural gas, burned to cook, heat homes and make electricity. Cows burp it out, and in the air it warms the climate.',
      fr: 'L’essentiel du gaz naturel, qu’on brûle pour cuisiner, se chauffer et produire de l’électricité. Les vaches en rejettent en rotant et, dans l’air, il réchauffe le climat.',
    },
  },
  'CH3.CH3|0-1': {
    name: { en: 'Ethane', fr: 'Éthane' },
    about: {
      en: 'The second gas in natural gas, after methane. Factories turn most of it into ethene, to make plastics. Titan, a moon of Saturn, has lakes with ethane in them.',
      fr: 'Le deuxième gaz du gaz naturel, après le méthane. Les usines le changent surtout en éthène, pour les plastiques. Titan, une lune de Saturne, a des lacs qui en contiennent.',
    },
  },
  'CH2.CH2|0=1': {
    name: { en: 'Ethene', fr: 'Éthène' },
    about: {
      en: 'Also called ethylene. More than half of it becomes polyethylene, the plastic of bags and bottles. Plants make it too, and it ripens fruit.',
      fr: 'Aussi appelé éthylène. Plus de la moitié devient du polyéthylène, le plastique des sacs et des flacons. Les plantes en font aussi, et il fait mûrir les fruits.',
    },
  },
  'C.CH.CH.CH.CH.CH.OH|0-1,0=2,0-6,1=3,2-4,3-5,4=5': {
    name: { en: 'Phenol', fr: 'Phénol' },
    about: {
      en: 'One of the first antiseptics, used in surgery from 1867. It burns the skin, so safer ones replaced it. Today it mostly goes into plastics.',
      fr: 'L’un des premiers antiseptiques, utilisé en chirurgie dès 1867. Il brûle la peau, et d’autres plus sûrs l’ont remplacé. Il sert surtout à faire des plastiques.',
    },
  },
  'C.CH3.CH3.O|0-1,0-2,0=3': {
    name: { en: 'Acetone', fr: 'Acétone' },
    about: {
      en: 'The liquid in many nail polish removers. It dissolves paint, glue and some plastics, and it is used to make other plastics. Your body makes a little too.',
      fr: 'Le liquide de nombreux dissolvants pour ongles. Elle dissout la peinture, la colle et certains plastiques, et sert à en fabriquer d’autres. Votre corps en fait un peu aussi.',
    },
  },
  // In food, drinks and the body
  'C.O.OH.OH|0=1,0-2,0-3': {
    name: { en: 'Carbonic acid', fr: 'Acide carbonique' },
    about: {
      en: 'It forms when carbon dioxide mixes with water, as in fizzy drinks and the sea. It has no use by itself, because it soon falls apart into the two again.',
      fr: 'Il se forme quand le dioxyde de carbone se mélange à l’eau, comme dans les sodas et la mer. Seul, il ne sert à rien, car il se défait vite et redonne les deux.',
    },
  },
  'C.CH3.O.OH|0-1,0=2,0-3': {
    name: { en: 'Acetic acid', fr: 'Acide acétique' },
    about: {
      en: 'It gives vinegar its sour taste and its smell. Factories also use it to make plastics, dyes and food additives.',
      fr: 'Il donne au vinaigre son goût aigre et son odeur. Les usines en font aussi des plastiques, des colorants et des additifs alimentaires.',
    },
  },
  'C.CH2.CH3.CH3.O.O|0-2,0-4,0=5,1-3,1-4': {
    name: { en: 'Ethyl acetate', fr: 'Acétate d’éthyle' },
    about: {
      en: 'A liquid with a sweet, fruity smell. It is used in glues and nail polish removers, and to take the caffeine out of coffee and tea.',
      fr: 'Un liquide à l’odeur douce et fruitée. Il sert dans des colles et des dissolvants pour ongles, et à retirer la caféine du café et du thé.',
    },
  },
  'C.NH2.NH2.O|0-1,0-2,0=3': {
    name: { en: 'Urea', fr: 'Urée' },
    about: {
      en: 'Your liver makes it to carry waste nitrogen out in urine. Factories make it too, nearly all for fertiliser. It is also in creams for dry skin.',
      fr: 'Votre foie en fait pour évacuer l’azote dans l’urine. Les usines en produisent aussi, presque toujours pour les engrais. On en met dans des crèmes pour peau sèche.',
    },
  },
  // Medicines and what they are made from
  'C.C.C.CH.CH.CH.CH.O.OH.OH|0-1,0=2,0-3,1=7,1-8,2-4,2-9,3=5,4=6,5-6': {
    name: { en: 'Salicylic acid', fr: 'Acide salicylique' },
    about: {
      en: 'It treats acne and warts by peeling off the top layer of skin. It is also what aspirin is made from. Its name comes from the willow tree.',
      fr: 'Il soigne l’acné et les verrues en faisant peler la surface de la peau. On en fait aussi l’aspirine. Son nom vient de celui du saule en latin.',
    },
  },
  'C.C.C.C.CH.CH.CH.CH.CH3.O.O.O.OH|0-1,0=2,0-4,1=10,1-12,2-5,2-9,3-8,3-9,3=11,4=6,5=7,6-7': {
    name: { en: 'Aspirin', fr: 'Aspirine' },
    about: {
      en: 'A medicine for pain, fever and inflammation. It also makes blood clot less, so some people at high risk of a heart attack or stroke take it.',
      fr: 'Un médicament contre la douleur, la fièvre et l’inflammation. Elle empêche aussi le sang de former des caillots, ce qui protège certaines personnes à risque d’infarctus ou d’AVC.',
    },
  },
  'C.C.CH.CH.CH.CH.NH2.OH|0-2,0=4,0-6,1-3,1=5,1-7,2=3,4-5': {
    name: { en: '4-Aminophenol', fr: '4-Aminophénol' },
    about: {
      en: 'The solid that paracetamol is made from. It is also used to develop black-and-white photos.',
      fr: 'Le solide dont on fait le paracétamol. Il sert aussi à développer des photos en noir et blanc.',
    },
  },
  'C.C.C.CH.CH.CH.CH.CH3.NH.O.OH|0-3,0=5,0-8,1-4,1=6,1-10,2-7,2-8,2=9,3=4,5-6': {
    name: { en: 'Paracetamol', fr: 'Paracétamol' },
    about: {
      en: 'A medicine for pain and fever, sold as Tylenol and Panadol. Too much of it can badly damage the liver.',
      fr: 'Un médicament contre la douleur et la fièvre, vendu entre autres sous le nom de Doliprane. À trop forte dose, il peut gravement abîmer le foie.',
    },
  },
};

const texts = new Map<string, MoleculeText>([
  ...Object.entries(others),
  ...[...levels, ...lessons].flatMap(({ forms }) => forms.map((form) => [form.code, form] as const)),
]);

/** What a molecule is, by its structure code. Every molecule named in a level has a text, which `npm test` checks. */
export function moleculeText(code: string): MoleculeText {
  const text = texts.get(code);
  if (!text) throw new Error(`no text for ${code} in src/levels/molecules.ts`);
  return text;
}
