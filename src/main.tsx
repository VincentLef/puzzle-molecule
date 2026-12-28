import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/caveat-brush/400.css';
import '@fontsource/patrick-hand/400.css';
import { startMusic } from './music/music.ts';
import { App } from './ui/App.tsx';
import { MuteButton } from './ui/MuteButton.tsx';
import './ui/style.css';

startMusic();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MuteButton />
    <App />
  </StrictMode>,
);
