import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import file from './blackboard.mp3';

/** Seconds in one round of the piece. */
const LENGTH = 128;
/** The file repeats this much of the piece at each end, because MP3 adds a little silence there. */
const MARGIN = 0.25;
const VOLUME = 0.6;
/** How gently the music comes and goes, in seconds. */
const FADE = 0.15;

interface MusicState {
  on: boolean;
  toggle: () => void;
}

/** Whether the player wants music. Saved. */
export const useMusic = create<MusicState>()(
  persist((set) => ({ on: true, toggle: () => set(({ on }) => ({ on: !on })) }), {
    name: 'puzzle-molecule-music',
    version: 1,
  }),
);

let output: { context: AudioContext; volume: GainNode } | undefined;
let loading: Promise<void> | undefined;
let pausing: ReturnType<typeof setTimeout> | undefined;

async function load({ context, volume }: NonNullable<typeof output>) {
  const response = await fetch(file);
  if (!response.ok) throw new Error(`The music did not load: ${response.status}`);
  const source = context.createBufferSource();
  source.buffer = await context.decodeAudioData(await response.arrayBuffer());
  source.loop = true;
  source.loopStart = MARGIN;
  source.loopEnd = MARGIN + LENGTH;
  source.connect(volume);
  source.start(0, MARGIN);
}

function play() {
  clearTimeout(pausing);
  if (!output) {
    const context = new AudioContext();
    const volume = context.createGain();
    volume.gain.value = 0;
    volume.connect(context.destination);
    output = { context, volume };
  }
  const { context, volume } = output;
  // The game goes on without music if it cannot play. The next tap tries again.
  if (context.state !== 'running') context.resume().catch(() => {});
  loading ??= load(output).catch(() => {
    loading = undefined;
  });
  volume.gain.setTargetAtTime(VOLUME, context.currentTime, FADE);
}

function pause() {
  if (!output) return;
  const { context, volume } = output;
  volume.gain.setTargetAtTime(0, context.currentTime, FADE);
  clearTimeout(pausing);
  pausing = setTimeout(() => context.suspend().catch(() => {}), FADE * 5000);
}

/** Plays the music from the first tap or key, as browsers allow no sound before it, and while the game is in view. */
export function startMusic() {
  let touched = false;
  const update = () => {
    if (touched && useMusic.getState().on && !document.hidden) play();
    else pause();
  };
  const touch = () => {
    touched = true;
    // Later taps matter too: a phone call, for one, can stop the sound.
    if (output?.context.state !== 'running' || !loading) update();
  };
  for (const event of ['pointerup', 'click', 'keydown']) addEventListener(event, touch, true);
  document.addEventListener('visibilitychange', update);
  useMusic.subscribe(update);
}
