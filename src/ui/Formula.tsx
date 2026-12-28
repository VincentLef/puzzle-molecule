import { formulaParts, type Formula as FormulaValue } from '../chem/molecule.ts';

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
