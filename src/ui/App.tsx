import { useEffect } from 'react';
import { LevelList } from './LevelList.tsx';
import { Menu } from './Menu.tsx';
import { Play } from './Play.tsx';
import { Tutorial } from './Tutorial.tsx';
import { useRoute } from './route.ts';

export function App() {
  const route = useRoute();
  useEffect(() => {
    scrollTo(0, 0);
  }, [route]);
  switch (route.screen) {
    case 'menu':
      return <Menu />;
    case 'tutorial':
      return <Tutorial />;
    case 'levels':
      return <LevelList mode={route.mode} />;
    case 'play':
      return <Play mode={route.mode} id={route.id} />;
  }
}
