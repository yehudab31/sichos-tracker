import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Publishes src/sw.js as /sw.js with the list of built files it should keep offline
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const source = readFileSync('src/sw.js', 'utf8');
      const assets = Object.keys(bundle)
        .filter((file) => file.startsWith('assets/'))
        .map((file) => `/${file}`)
        .sort();
      const version = createHash('sha256').update(source + assets.join()).digest('hex').slice(0, 10);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: source.replace('__ASSETS__', JSON.stringify(assets)).replace('__VERSION__', version),
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), serviceWorker()],
  build: {
    rollupOptions: {
      input: ['index.html', 'how-it-works/index.html'],
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
