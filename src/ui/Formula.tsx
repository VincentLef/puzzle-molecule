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
