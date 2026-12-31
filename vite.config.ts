import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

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
