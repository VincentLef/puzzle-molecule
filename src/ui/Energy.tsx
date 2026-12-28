import { useWords } from '../i18n/useWords.ts';

/** The energy a reaction has left. Each cut uses up one bolt. */
export function Energy({ left, of }: { left: number; of: number }) {
  const { t } = useWords();
  return (
    <span className="energy" role="img" aria-label={t.energyLeft(left, of)}>
      {Array.from({ length: of }, (_, i) => (
        <svg key={i} className={i < left ? '' : 'used'} viewBox="0 0 16 26" aria-hidden="true">
          <path d="M10 1.5 2.5 14.5H8L6 24.5 13.5 11H8.5Z" />
        </svg>
      ))}
    </span>
  );
}
