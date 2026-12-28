import { useWords } from '../i18n/useWords.ts';
import { useMusic } from '../music/music.ts';

/** Turns the sound off and on, from the corner of every screen. */
export function MuteButton() {
  const { on, toggle } = useMusic();
  const { t } = useWords();
  const label = on ? t.mute : t.unmute;
  return (
    <button className="mute" aria-label={label} title={label} onClick={toggle}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d="M3 9.5h3.5L11.5 5v14l-5-4.5H3z" />
        <path d={on ? 'M15 9.2a4 4 0 0 1 0 5.6M17.7 6.3a8 8 0 0 1 0 11.4' : 'M15.5 9.5l5.5 5.5M21 9.5L15.5 15'} />
      </svg>
    </button>
  );
}
