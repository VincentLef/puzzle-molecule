import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useWords } from '../i18n/useWords.ts';
import { CodeFormula } from './Formula.tsx';
import { Thumb } from './Thumb.tsx';

/** A small drawing of a molecule that opens a large one. `children` is what to press. */
export function Zoom({ code, name, children }: { code: string; name?: string; children: ReactNode }) {
  const { t } = useWords();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) dialog.current!.showModal();
  }, [open]);

  return (
    <>
      <button className="enlarge" title={t.enlarge} onClick={() => setOpen(true)}>
        {children}
        <svg className="glass" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M13 8a5 5 0 1 1-10 0a5 5 0 1 1 10 0M12 12l5.5 5.5M8 5.8v4.4M5.8 8h4.4" />
        </svg>
      </button>
      {open && (
        // A press anywhere closes it, on the drawing or around it. So does Escape.
        <dialog
          ref={dialog}
          className="zoom"
          aria-label={t.enlarged}
          onClick={() => dialog.current!.close()}
          onClose={() => setOpen(false)}
        >
          <Thumb code={code} />
          <p>
            {name && <>{name}, </>}
            <CodeFormula code={code} />
          </p>
          <button>{t.backToBoard}</button>
        </dialog>
      )}
    </>
  );
}
