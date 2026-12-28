import type { Molecule } from './molecule.ts';

/**
 * One standard code per structure, whatever the order or position of its atoms.
 * Two molecules get the same code exactly when the same atoms are connected the
 * same way, so mirror images and cis/trans pairs share a code.
 *
 * Method: colour refinement, and where symmetric atoms stay tied, try each of
 * them first and keep the smallest code.
 */
export function canonicalCode({ atoms, bonds }: Molecule): string {
  // Hydrogens become a count on their neighbour, which keeps the search small.
  const heavy = atoms.flatMap((element, i) => (element === 'H' ? [] : [i]));
  const kept = heavy.length > 0 ? heavy : atoms.map((_, i) => i);
  const position = new Map(kept.map((atom, i) => [atom, i]));
  const hydrogens = kept.map(() => 0);
  const neighbours: { to: number; order: number }[][] = kept.map(() => []);

  for (const { a, b, order } of bonds) {
    const pa = position.get(a);
    const pb = position.get(b);
    if (pa !== undefined && pb !== undefined) {
      neighbours[pa]!.push({ to: pb, order });
      neighbours[pb]!.push({ to: pa, order });
    } else if (pa !== undefined) {
      hydrogens[pa]!++;
    } else if (pb !== undefined) {
      hydrogens[pb]!++;
    }
  }

  const label = kept.map((atom, i) => {
    const h = hydrogens[i]!;
    return atoms[atom]! + (h === 0 ? '' : h === 1 ? 'H' : `H${h}`);
  });

  const rank = (keys: string[]): number[] => {
    const sorted = [...new Set(keys)].sort();
    return keys.map((key) => sorted.indexOf(key));
  };

  const refine = (start: number[]): number[] => {
    let colours = start;
    for (;;) {
      const pad = (n: number) => String(n).padStart(3, '0');
      const next = rank(
        colours.map((colour, i) => {
          const around = neighbours[i]!.map(({ to, order }) => pad(colours[to]!) + order).sort();
          return `${pad(colour)}:${around.join(',')}`;
        }),
      );
      if (new Set(next).size === new Set(colours).size) return next;
      colours = next;
    }
  };

  const write = (order: number[]): string => {
    const names = kept.map(() => '');
    order.forEach((colour, i) => (names[colour] = label[i]!));
    const links: [number, number, number][] = [];
    neighbours.forEach((list, i) => {
      for (const { to, order: bondOrder } of list) {
        if (order[i]! < order[to]!) links.push([order[i]!, order[to]!, bondOrder]);
      }
    });
    links.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    const symbol = ['', '-', '=', '#'];
    return `${names.join('.')}|${links.map(([a, b, o]) => `${a}${symbol[o]}${b}`).join(',')}`;
  };

  const search = (start: number[]): string => {
    const colours = refine(start);
    const tied = colours
      .filter((colour, i) => colours.indexOf(colour) !== i)
      .sort((x, y) => x - y)[0];
    if (tied === undefined) return write(colours);
    let best: string | undefined;
    colours.forEach((colour, i) => {
      if (colour !== tied) return;
      // Put atom i just before the atoms it was tied with.
      const code = search(colours.map((c, j) => 2 * c + (c === tied && j !== i ? 1 : 0)));
      if (best === undefined || code < best) best = code;
    });
    return best!;
  };

  return search(rank(label));
}
