import type { ReactNode } from 'react';
import { formulaParts, type Formula as FormulaValue } from '../chem/molecule.ts';
import { moleculeOf } from '../chem/structure.ts';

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

/** Several molecules side by side, as "2 H2 + O2". */
export function CodeList({ codes }: { codes: string[] }): ReactNode {
  return [...new Set(codes)].map((code, i) => {
    const times = codes.filter((other) => other === code).length;
    return (
      <span key={code}>
        {i > 0 && ' + '}
        {times > 1 && `${times} `}
        <CodeFormula code={code} />
      </span>
    );
  });
}
