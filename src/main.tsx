import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/caveat-brush/400.css';
import '@fontsource/patrick-hand/400.css';
import { App } from './ui/App.tsx';
import './ui/style.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
