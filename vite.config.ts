import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so the build works from any folder of a static host.
  base: './',
  plugins: [react()],
  test: { include: ['src/**/*.test.ts'] },
});
