import { defineConfig } from 'vite';

const apiPort = process.env.PORT ?? '3001';

export default defineConfig({
  root: 'src/web',
  build: { outDir: '../../dist/web', emptyOutDir: true },
  server: { proxy: { '/api/': `http://127.0.0.1:${apiPort}` } },
});
