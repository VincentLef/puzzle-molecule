import type { Words } from './words.ts';

/** In French, zero is singular too. */
const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count < 2 ? one : many}`;

/** A name inside a sentence. */
const inside = (name: string) => name.toLowerCase();

export const fr: Words = {
  title: 'Puzzle Molécule',
  tagline: 'Reliez les atomes. Trouvez toutes les formes.',
  language: 'Langue',
  mute: 'Couper le son',
  unmute: 'Remettre le son',
  modesLabel: 'Modes de jeu',
  modes: {
    find: { name: 'Trouvez tout', about: 'Construisez toutes les formes d’une formule.' },
    reactions: { name: 'Réactions', about: 'Coupez et créez des liaisons pour changer les molécules.' },
    synthesis: {
      name: 'Synthèse',
      about: 'Fabriquez un composé connu à partir de molécules simples, étape par étape.',
    },
  },
  progress: {
    find: (count, all) => `${plural(count, 'forme')} sur ${all}`,
    reactions: (count, all) => `${plural(count, 'réussie')} sur ${all}`,
    synthesis: (count, all) => `${plural(count, 'composé fabriqué', 'composés fabriqués')} sur ${all}`,
  },

  menu: 'Menu',
  startHere: 'Pour commencer',
  tutorial: 'Tutoriel',
  tutorialLabel: (done) => `Tutoriel, ${done ? 'terminé' : 'pas encore fait'}`,
  groups: { one: 'Une forme', few: 'Deux ou trois', many: 'Cinq ou plus' },
  found: (count, all) => `${plural(count, 'trouvée')} sur ${all}`,
  notDone: 'Pas encore faite',
  doneWith: (energy) => `Réussie avec ${energy} d’énergie`,
  star: 'Étoile',
  made: 'Fabriqué',
  stepsDone: (count, all) => `${plural(count, 'étape finie', 'étapes finies')} sur ${all}`,

  build: 'Construisez',
  make: (name) => `Synthèse : ${inside(name)}`,
  goal: 'Objectif',
  turnInto: 'Transformez tout en :',
  setAside: 'mis de côté',
  steps: 'Étapes',
  previousStep: 'Étape précédente',
  followingStep: 'Étape d’après',
  startWith: 'Au départ :',
  step: (number) => `Étape ${number}`,
  stepWith: ', avec ',
  stepGoal: '. À obtenir :',
  formsFound: 'Formes trouvées',
  energyLeft: (left, all) => `Énergie : il reste ${left} sur ${all}`,
  explain: 'Quelle est cette molécule ?',
  explainFormula: (formula) => `${formula} : qu’est-ce que c’est ?`,
  manyForms: (count) => `Ces atomes peuvent se relier de ${count} façons, et chacune donne une molécule différente.`,
  formsLeft: (count) => `Encore ${count} à trouver. Une molécule est expliquée ici dès que vous l’avez construite.`,
  close: 'Fermer',
  undo: 'Annuler',
  startAgain: 'Recommencer',
  clear: 'Tout effacer',
  backToBoard: 'Retour au plateau',
  tryAgain: 'Réessayer',
  continue: 'Continuer',
  nextLevel: 'Niveau suivant',
  nextStep: 'Étape suivante',
  nextCompound: 'Composé suivant',
  nextReaction: 'Réaction suivante',

  map: (fresh) => (fresh > 0 ? `Carte (${plural(fresh, 'nouvelle')})` : 'Carte'),
  mapLabel: 'Carte des formes',
  mapEmpty: 'Trouvez une première forme pour commencer la carte.',
  mapPick: 'Touchez une forme pour repartir de là.',
  mapNear: (count) =>
    count > 0
      ? `Déplacez une liaison pour trouver ${plural(count, 'nouvelle forme', 'nouvelles formes')}.`
      : 'Rien de nouveau à côté de cette forme.',
  mapUnknown: 'Une forme pas encore trouvée',

  board: 'Plateau',
  elements: {
    H: 'Hydrogène', C: 'Carbone', N: 'Azote', O: 'Oxygène', F: 'Fluor', Cl: 'Chlore', Br: 'Brome',
  },
  atomLabel: (atom, open) => `${atom}, ${plural(open, 'liaison libre', 'liaisons libres')}`,
  bondLabel: (order, from, to) => `Liaison ${['', 'simple', 'double', 'triple'][order]}, ${from} à ${to}`,

  hint: {
    start: 'Faites glisser un atome près d’un autre pour les lier.',
    room: (room, needed) =>
      room > needed
        ? `Il y a de la place pour ${plural(room, 'hydrogène')}, mais vous en avez ${needed}. Ajoutez des liaisons.`
        : `Il n’y a de place que pour ${plural(room, 'hydrogène')}, et vous en avez ${needed}. Retirez une liaison.`,
    pieces: 'Tout doit former une seule molécule. Touchez une liaison pour la changer.',
    toGo: (bonds) => `Encore ${plural(bonds, 'liaison')}.`,
    toMake: (bonds) => `${plural(bonds, 'liaison')} à créer.`,
    otherMolecules: 'Toutes les liaisons sont faites, mais ce ne sont pas les bonnes molécules.',
    cut: 'Touchez une liaison pour la couper. Puis rapprochez des atomes pour les lier autrement.',
    cutWithEnergy:
      'Touchez une liaison pour la couper : cela coûte de l’énergie. Puis rapprochez des atomes pour les lier autrement.',
  },
  says: {
    refused: 'Plus de liaison libre ici. Chaque point est une liaison que l’atome peut encore faire.',
    repeat: (name) => `Forme déjà trouvée : ${inside(name)}. Reliez les atomes autrement.`,
    changed: (from, to) => `${from} : trop instable ! La molécule s’est transformée en ${inside(to)} !`,
    found: (name) => `${name} ! Changez les liaisons pour trouver une autre forme.`,
    foundLast: (name) => `${name} ! Vous avez toutes les formes.`,
    best: (energy) => `★ Réussi avec ${energy} d’énergie, le minimum possible !`,
    reacted: (energy, least) => `Réussi avec ${energy} d’énergie. Faites-le avec ${least} pour gagner une étoile.`,
    tired: 'Plus d’énergie pour couper. Vous pouvez encore créer des liaisons.',
    failed: 'Plus d’énergie ! Sans autre coupure, ces atomes ne peuvent pas atteindre l’objectif.',
    stepDone: (name) => `${name} ! À garder pour l’étape suivante.`,
    finished: (name) => `${name} : synthèse réussie !`,
  },

  lesson: {
    refused: 'Cet atome n’a plus de point, il ne peut donc plus faire de liaison.',
    finished: (name) => `${name} ! Plus aucun point et tous les atomes sont reliés : la molécule est finie.`,
    dragFirst: 'Faites glisser un oxygène (O) près du carbone (C), puis lâchez.',
    dragCloser: 'Rapprochez-les, et lâchez quand un trait en pointillé les relie.',
    dragSecond: 'Liés ! Chaque point est une liaison que l’atome doit encore faire. Liez l’autre oxygène au carbone.',
    wrongBond: 'Le carbone a besoin des deux oxygènes. Touchez le trait entre eux pour l’effacer, ou Annuler.',
    double: 'Il reste des points, ce n’est donc pas fini. Touchez un trait pour en faire une double liaison.',
    doubleAgain: 'Une double liaison utilise un point de plus de chaque côté. Faites de même avec l’autre trait.',
    allFound: (name) => `${name} ! Toutes les formes sont là : c’est le but du jeu.`,
    tooFewDots: 'Il reste trop peu de points pour les 7 hydrogènes. Touchez le trait sous la main pour l’effacer.',
    lastAtom: 'Liez maintenant le dernier atome à l’un de ces deux-là.',
    hydrogens:
      'Ici, les hydrogènes (H) s’ajoutent seuls à la fin. Liez les autres atomes : faites glisser, ou touchez l’un puis l’autre.',
    again: (name) => `Encore la même forme (${inside(name)}), dessinée autrement. Touchez le trait sous la main pour l’effacer.`,
    oneMore: (name) => `${name} ! Ces atomes peuvent former une autre molécule. Touchez le trait sous la main pour l’effacer.`,
    keepTapping: 'Continuez à toucher le trait jusqu’à ce qu’il disparaisse.',
    newPlace: 'Liez maintenant l’atome seul à un autre endroit. Annuler revient en arrière.',
  },
};
