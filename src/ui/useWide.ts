import { useSyncExternalStore } from 'react';

const query = matchMedia('(min-width: 900px)');
const subscribe = (onChange: () => void) => {
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** Whether there is room beside the board. Same width as in style.css. */
export const useWide = () => useSyncExternalStore(subscribe, () => query.matches);
