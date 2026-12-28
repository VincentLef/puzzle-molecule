import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useWords } from '../i18n/useWords.ts';
import { useWide } from './useWide.ts';

/**
 * The steps of a synthesis. Beside the board they are a column. Below it, on a narrow
 * screen, they show one at a time: swipe, or use the arrows. `at` is the item to show
 * first, and again each time it changes.
 */
export function Steps({ at, children }: { at: number; children: ReactNode }) {
  const { t } = useWords();
  const wide = useWide();
  const list = useRef<HTMLOListElement>(null);
  const [shown, setShown] = useState(at);
  const [count, setCount] = useState(0);

  const show = (index: number, behavior: ScrollBehavior = 'smooth') => {
    const ol = list.current!;
    ol.scrollTo({ left: index * ol.clientWidth, behavior });
  };

  useEffect(() => {
    const ol = list.current!;
    setCount(ol.children.length);
    if (wide) ol.children[at]?.scrollIntoView({ block: 'center' });
    else {
      show(at, 'instant');
      setShown(at);
    }
  }, [at, wide]);

  return (
    <div className="steps">
      {!wide && (
        <button aria-label={t.previousStep} disabled={shown === 0} onClick={() => show(shown - 1)}>‹</button>
      )}
      <ol
        ref={list}
        className="route"
        aria-label={t.steps}
        onScroll={({ currentTarget: ol }) => {
          if (!wide) setShown(Math.round(ol.scrollLeft / ol.clientWidth));
        }}
      >
        {children}
      </ol>
      {!wide && (
        <button aria-label={t.followingStep} disabled={shown >= count - 1} onClick={() => show(shown + 1)}>›</button>
      )}
    </div>
  );
}
