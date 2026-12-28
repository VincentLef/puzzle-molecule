const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

/** The words of the interface. Names and explanations of molecules are with the levels, in src/levels. */
export const en = {
  title: 'Puzzle Molecule',
  tagline: 'Join the atoms. Find every form.',
  language: 'Language',
  mute: 'Mute',
  unmute: 'Unmute',
  modesLabel: 'Game modes',
  modes: {
    find: { name: 'Find them all', about: 'Build every form of a formula.' },
    reactions: { name: 'Reactions', about: 'Cut and join bonds to turn molecules into others.' },
    synthesis: {
      name: 'Synthesis',
      about: 'Build a well-known compound from basic molecules, one step at a time.',
    },
  },
  progress: {
    find: (count: number, all: number) => `${count} of ${all} forms found`,
    reactions: (count: number, all: number) => `${count} of ${all} done`,
    synthesis: (count: number, all: number) => `${count} of ${all} compounds made`,
  },

  // Level lists
  menu: 'Menu',
  startHere: 'Start here',
  tutorial: 'Tutorial',
  tutorialLabel: (done: boolean) => `Tutorial, ${done ? 'done' : 'not done yet'}`,
  groups: { one: 'One form', few: 'Two or three', many: 'Five or more' },
  found: (count: number, all: number) => `${count} of ${all} found`,
  notDone: 'Not done yet',
  doneWith: (energy: number) => `Done with ${energy} energy`,
  star: 'Star',
  made: 'Made',
  stepsDone: (count: number, all: number) => `${count} of ${all} steps done`,

  // Around the board
  build: 'Build',
  make: (name: string) => `Make ${name}`,
  goal: 'Goal',
  turnInto: 'Turn everything on the board into:',
  setAside: 'set aside',
  steps: 'Steps',
  previousStep: 'Previous step',
  followingStep: 'Following step',
  startWith: 'Start with',
  step: (number: number) => `Step ${number}`,
  stepWith: ', with ',
  stepGoal: '. Turn the board into:',
  formsFound: 'Forms found',
  energyLeft: (left: number, all: number) => `Energy: ${left} of ${all} left`,
  explain: 'What is this molecule?',
  explainFormula: (formula: string) => `What is ${formula}?`,
  manyForms: (count: number) => `These atoms can connect in ${count} ways, and each one is a different molecule.`,
  formsLeft: (count: number) => `${count} not found yet. You can read about a molecule here once you have built it.`,
  close: 'Close',
  undo: 'Undo',
  startAgain: 'Start again',
  clear: 'Clear board',
  backToBoard: 'Back to the board',
  tryAgain: 'Try again',
  continue: 'Continue',
  nextLevel: 'Next level',
  nextStep: 'Next step',
  nextCompound: 'Next compound',
  nextReaction: 'Next reaction',

  // The discovery map
  map: (fresh: number) => (fresh > 0 ? `Map (${fresh} new)` : 'Map'),
  mapLabel: 'Map of forms',
  mapEmpty: 'Find a first form to start the map.',
  mapPick: 'Tap a form to go on from there.',
  mapNear: (count: number) =>
    count > 0
      ? `${count === 1 ? '1 new form is' : `${count} new forms are`} one moved bond away.`
      : 'Nothing new next to this form.',
  mapUnknown: 'A form you have not found',

  // The board, for screen readers
  board: 'Board',
  elements: {
    H: 'Hydrogen', C: 'Carbon', N: 'Nitrogen', O: 'Oxygen', F: 'Fluorine', Cl: 'Chlorine', Br: 'Bromine',
  },
  atomLabel: (atom: string, open: number) => `${atom}, ${open} open`,
  bondLabel: (order: number, from: string, to: string) =>
    `${['', 'Single', 'Double', 'Triple'][order]} bond, ${from} to ${to}`,

  // The message line
  hint: {
    start: 'Drag an atom next to another to bond them.',
    room: (room: number, needed: number) =>
      room > needed
        ? `There is room for ${room} hydrogens, but you have ${needed}. Add bonds.`
        : `There is only room for ${room} hydrogens, and you have ${needed}. Remove a bond.`,
    pieces: 'Everything must be one molecule. Tap a bond to change it.',
    toGo: (bonds: number) => `${plural(bonds, 'bond')} to go.`,
    toMake: (bonds: number) => `${plural(bonds, 'bond')} to make.`,
    otherMolecules: 'Every bond is made, but these are not the molecules you need.',
    cut: 'Tap a bond to cut it. Then drag atoms together to bond them another way.',
    cutWithEnergy: 'Tap a bond to cut it, which uses energy. Then drag atoms together to bond them another way.',
  },
  says: {
    refused: 'No open bond left there. Each dot is one bond an atom can still make.',
    repeat: (name: string) => `You already found ${name}. Connect the atoms another way.`,
    changed: (from: string, to: string) => `${from} did not last. It turned into ${to}!`,
    found: (name: string) => `${name}! Now change the bonds to find another form.`,
    foundLast: (name: string) => `${name}! That is every form.`,
    best: (energy: number) => `★ Done with ${energy} energy, the least possible!`,
    reacted: (energy: number, least: number) => `Done with ${energy} energy. Do it with ${least} to earn a star.`,
    tired: 'No energy left to cut. You can still make bonds.',
    failed: 'Out of energy! These atoms cannot become the goal without another cut.',
    stepDone: (name: string) => `${name}! Keep it for the next step.`,
    finished: (name: string) => `${name} is finished!`,
  },

  // The tutorial
  lesson: {
    refused: 'That atom has no dots left, so it cannot make another bond.',
    finished: (name: string) => `${name}! No dots are left and all the atoms are joined, so the molecule is finished.`,
    dragFirst: 'Drag an oxygen (O) next to the carbon (C), then let go.',
    dragCloser: 'Bring them closer, and let go when a dashed line joins them.',
    dragSecond: 'Bonded! Each dot is one more bond an atom has to make. Bond the other oxygen to the carbon.',
    wrongBond: 'The carbon needs both oxygens. Tap the line between them until it is gone, or press Undo.',
    double: 'There are still dots, so it is not finished. Tap a line to make it a double bond.',
    doubleAgain: 'A double bond uses one more dot on each side. Now do the same with the other line.',
    allFound: (name: string) => `${name}! You found every form, and that is the goal of a level.`,
    tooFewDots: 'Too few dots are left for the 7 hydrogens. Tap the line under the hand until it is gone.',
    lastAtom: 'Now bond the last atom to either of these two.',
    hydrogens:
      'Here the hydrogens (H) join by themselves at the end. Bond the other atoms: drag, or tap one and then another.',
    again: (name: string) => `This is ${name} again, only drawn another way. Tap the line under the hand until it is gone.`,
    oneMore: (name: string) => `${name}! The same atoms can make one more molecule. Tap the line under the hand until it is gone.`,
    keepTapping: 'Keep tapping until the line is gone.',
    newPlace: 'Now bond the loose atom in a new place. Undo takes back a step.',
  },
};
