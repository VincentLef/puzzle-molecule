import type { Level } from '../levels/index.ts';
import { Thumb } from './Thumb.tsx';

/**
 * The forms of a level as places. A line joins two forms that are one moved bond
 * apart. A form the player has not found shows up once a found one is next to it.
 */
export function mapOf({ forms, links }: Level, found: string[], here: string | null) {
  const known = forms.map(({ code }) => found.includes(code));
  const at = forms.findIndex(({ code }) => code === here);
  const lines = links
    .filter(([a, b]) => known[a] || known[b])
    .map(([a, b]) => ({ a, b, near: a === at || b === at }));
  return {
    known,
    at,
    lines,
    visible: forms.map((_, i) => known[i] || lines.some(({ a, b }) => a === i || b === i)),
    /** New forms one moved bond away from the one on the board. */
    next: lines.filter(({ a, b, near }) => near && !(known[a] && known[b])).length,
  };
}

interface Props {
  level: Level;
  found: string[];
  here: string | null;
  onPick: (code: string) => void;
}

export function DiscoveryMap({ level, found, here, onPick }: Props) {
  const { known, at, lines, visible, next } = mapOf(level, found, here);
  if (!known.includes(true)) return <p className="note">Find a first form to start the map.</p>;
  // Many forms need smaller cards to stay clear of each other.
  const crowded = level.forms.length > 5;
  const place = (i: number) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / level.forms.length;
    return { x: 50 + (crowded ? 35 : 33) * Math.cos(angle), y: 50 + 39 * Math.sin(angle) };
  };
  return (
    <>
      <p className="note">
        {at === -1
          ? 'Tap a form to go on from there.'
          : next > 0
            ? `${next === 1 ? '1 new form is' : `${next} new forms are`} one moved bond away.`
            : 'Nothing new next to this form.'}
      </p>
      <div className={crowded ? 'map crowded' : 'map'}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {lines.map(({ a, b, near }) => {
            const [p, q] = [place(a), place(b)];
            return <line key={`${a}-${b}`} className={near ? 'near' : ''} x1={p.x} y1={p.y} x2={q.x} y2={q.y} />;
          })}
        </svg>
        {level.forms.map(({ code, name }, i) => {
          if (!visible[i]) return null;
          const { x, y } = place(i);
          const style = { left: `${x}%`, top: `${y}%` };
          return known[i] ? (
            <button key={code} style={style} aria-current={i === at || undefined} onClick={() => onPick(code)}>
              <Thumb code={code} />
              {name}
            </button>
          ) : (
            <span key={code} style={style} role="img" aria-label="A form you have not found">
              ?
            </span>
          );
        })}
      </div>
    </>
  );
}
