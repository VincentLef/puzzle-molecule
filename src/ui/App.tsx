import type { Molecule } from '../chem/molecule.ts';
import { judge } from '../game/rules.ts';
import { useGame, type Feedback } from '../game/store.ts';
import { levels, type Level } from '../levels/index.ts';
import { Board } from './Board.tsx';
import { Formula } from './Formula.tsx';

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

function message(level: Level, molecule: Molecule, feedback: Feedback | null, done: boolean): string {
  if (feedback?.kind === 'refused') return 'No open bond left there. Each dot is one bond an atom can still make.';
  if (feedback) {
    const name = level.forms.find((form) => form.code === feedback.code)?.name;
    if (feedback.kind === 'reread') return `${name}`;
    if (feedback.kind === 'repeat') return `You already found ${name}. Connect the atoms another way.`;
    return done ? `${name}! That is every form.` : `${name}! Now change the bonds to find another form.`;
  }
  const verdict = judge(level, molecule);
  if (molecule.bonds.length === 0) return 'Drag an atom next to another to bond them.';
  switch (verdict.kind) {
    case 'hydrogens':
      return verdict.room > verdict.needed
        ? `There is room for ${verdict.room} hydrogens, but you have ${verdict.needed}. Add bonds.`
        : `There is only room for ${verdict.room} hydrogens, and you have ${verdict.needed}. Remove a bond.`;
    case 'pieces':
      return 'Everything must be one molecule. Tap a bond to change it.';
    case 'open':
      return `${plural(verdict.bondsLeft, 'bond')} to go.`;
    case 'form':
      return '';
  }
}

export function App() {
  const { level, molecule, feedback, found, past, openLevel, reread, undo, clear } = useGame();
  const codes = found[level.id] ?? [];
  const known = level.forms.filter((form) => codes.includes(form.code));
  const done = known.length === level.forms.length;
  const about =
    (feedback?.kind === 'found' || feedback?.kind === 'reread') &&
    level.forms.find((form) => form.code === feedback.code)?.about;
  const next = levels[levels.indexOf(level) + 1];

  return (
    <main>
      <nav aria-label="Levels">
        {levels.map((item) => {
          const count = found[item.id]?.length ?? 0;
          return (
            <button
              key={item.id}
              aria-current={item === level ? 'page' : undefined}
              onClick={() => openLevel(item.id)}
            >
              <Formula value={item.formula} /> {count}/{item.forms.length}
            </button>
          );
        })}
      </nav>

      <header>
        <h1>
          Build <Formula value={level.formula} />
        </h1>
        <p className="count">
          {known.length} of {level.forms.length} found
        </p>
      </header>

      <Board />

      <p className="message" role="status">
        {message(level, molecule, feedback, done)}
        {about && <span className="about">{about}</span>}
      </p>

      <ul className="collection" aria-label="Forms found">
        {level.forms.map((slot, i) => {
          const form = known[i];
          return (
            <li key={slot.code}>
              {form ? <button onClick={() => reread(form.code)}>{form.name}</button> : <span>?</span>}
            </li>
          );
        })}
      </ul>

      <footer>
        <button onClick={undo} disabled={past.length === 0}>
          Undo
        </button>
        <button onClick={clear} disabled={molecule.bonds.length === 0}>
          Clear board
        </button>
        {done && next && (
          <button className="primary" onClick={() => openLevel(next.id)}>
            Next level
          </button>
        )}
      </footer>
    </main>
  );
}
