import { useEffect, useRef } from 'react';
import { useGame } from '../game/store.ts';
import { useWords } from '../i18n/useWords.ts';
import type { Level } from '../levels/index.ts';
import { moleculeText } from '../levels/molecules.ts';
import { explain, useExplained, type Subject } from './explained.ts';
import { CodeFormula, Formula } from './Formula.tsx';
import { Thumb } from './Thumb.tsx';

const TITLE = 'molecule-title';

/** `drawn` is false while the drawing would give away the answer of a level. */
function OneMolecule({ code, drawn = true }: { code: string; drawn?: boolean }) {
  const { language } = useWords();
  const { name, about } = moleculeText(code);
  return (
    <>
      {drawn && <Thumb code={code} />}
      <h2 id={TITLE}>{name[language]}, <CodeFormula code={code} /></h2>
      <p>{about[language]}</p>
    </>
  );
}

/** A formula with several forms. Only the forms the player has found are named. */
function ManyForms({ level, found }: { level: Level; found: string[] }) {
  const { language, t } = useWords();
  const known = level.forms.filter(({ code }) => found.includes(code));
  const left = level.forms.length - known.length;
  return (
    <>
      <h2 id={TITLE}><Formula value={level.formula} /></h2>
      <p>{t.manyForms(level.forms.length)}</p>
      {known.length > 0 && (
        <ul>
          {known.map(({ code, name, about }) => (
            <li key={code}>
              <Thumb code={code} />
              <div>
                <strong>{name[language]}</strong>
                <p>{about[language]}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {left > 0 && <p className="note">{t.formsLeft(left)}</p>}
    </>
  );
}

function Explanation({ subject }: { subject: Subject }) {
  const found = useGame((game) => game.found);
  if ('code' in subject) return <OneMolecule code={subject.code} />;
  const { level } = subject;
  const codes = found[level.id] ?? [];
  if (level.forms.length > 1) return <ManyForms level={level} found={codes} />;
  const { code } = level.forms[0]!;
  return <OneMolecule code={code} drawn={codes.includes(code)} />;
}

/** Explains the molecule whose formula was pressed: what it is, and what it is used for. */
export function MoleculeDialog() {
  const subject = useExplained((state) => state.subject);
  const { t } = useWords();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (subject) dialog.current!.showModal();
  }, [subject]);
  if (!subject) return null;
  return (
    // The text fills the dialog, so a press on the dialog itself is a press beside it.
    <dialog
      ref={dialog}
      className="explained"
      aria-labelledby={TITLE}
      onClick={({ target }) => {
        if (target === dialog.current) dialog.current.close();
      }}
      onClose={() => explain(null)}
    >
      <div>
        <Explanation subject={subject} />
        <button onClick={() => dialog.current!.close()}>{t.close}</button>
      </div>
    </dialog>
  );
}
