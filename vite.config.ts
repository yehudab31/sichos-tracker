import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { sichaFiles } from './src/lib/sichaHtml';

// Publishes src/sw.js as /sw.js with the list of built files it should keep offline
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    // After writing, since Vite drops some files (such as empty scripts) late in
    // the build, and a single missing file would stop the offline copy from saving
    writeBundle({ dir = 'dist' }) {
      const source = readFileSync('src/sw.js', 'utf8');
      const assets = readdirSync(join(dir, 'assets'))
        .filter((file) => !/^pdf/i.test(file)) // the PDF viewer is large, so it's saved only once used
        .map((file) => `/assets/${file}`).sort();
      const version = createHash('sha256').update(source + assets.join()).digest('hex').slice(0, 10);
      writeFileSync(
        join(dir, 'sw.js'),
        source.replace('__ASSETS__', JSON.stringify(assets)).replace('__VERSION__', version)
      );
    },
  };
}

// Writes a page for every sicha, and the site map listing them all
function sichaPages(): Plugin {
  return {
    name: 'sicha-pages',
    apply: 'build',
    writeBundle({ dir = 'dist' }) {
      for (const { path, html } of sichaFiles(readFileSync(join(dir, 'index.html'), 'utf8'))) {
        const file = join(dir, path);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, html);
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), serviceWorker(), sichaPages()],
  build: {
    rollupOptions: {
      input: ['index.html', 'how-it-works/index.html'],
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
