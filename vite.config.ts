/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Component tests opt into the DOM with a `// @vitest-environment jsdom` first line; the rest run in Node.
  test: { setupFiles: ['src/test/setup-dom.ts'] },
});
