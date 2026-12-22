import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const page = (p) => resolve(import.meta.dirname, p);

// One HTML file per page. base './' keeps every link relative, so the site
// works under /portfolio/ on GitHub Pages and anywhere else.
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        home: page('index.html'),
        llm: page('work/llm-v0/index.html'),
        scaling: page('work/scaling-study/index.html'),
        moe: page('work/moe-compression/index.html'),
      },
    },
  },
});
