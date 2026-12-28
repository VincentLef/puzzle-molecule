import type { ReactNode } from 'react';
import { formulaParts, type Formula as FormulaValue } from '../chem/molecule.ts';
import { moleculeOf } from '../chem/structure.ts';
import { useWords } from '../i18n/useWords.ts';
import type { Level } from '../levels/index.ts';
import { explain } from './explained.ts';

export function Formula({ value }: { value: FormulaValue }) {
  return (
    <span>
      {formulaParts(value).map(([element, count]) => (
        <span key={element}>
          {element}
          {count > 1 && <sub>{count}</sub>}
        </span>
      ))}
    </span>
  );
}

/** The formula of a structure code. */
export function CodeFormula({ code }: { code: string }) {
  const value: FormulaValue = {};
  for (const element of moleculeOf(code).atoms) value[element] = (value[element] ?? 0) + 1;
  return <Formula value={value} />;
}

/** The formula of a level. A press explains it. */
export function LevelFormula({ level }: { level: Level }) {
  const { t } = useWords();
  return (
    <button className="formula" title={t.explain} onClick={() => explain({ level })}>
      <Formula value={level.formula} />
    </button>
  );
}

/** Several molecules side by side, as "2 H2 + O2". A press on one explains it. */
export function CodeList({ codes }: { codes: string[] }): ReactNode {
  const { t } = useWords();
  return [...new Set(codes)].map((code, i) => {
    const times = codes.filter((other) => other === code).length;
    return (
      <span key={code}>
        {i > 0 && ' + '}
        {times > 1 && `${times} `}
        <button className="formula" title={t.explain} onClick={() => explain({ code })}>
          <CodeFormula code={code} />
        </button>
      </span>
    );
  });
}
