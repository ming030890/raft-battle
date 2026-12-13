import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, 'dist');

function tinyRaftSingleFilePlugin(): Plugin {
  return {
    name: 'tiny-raft-battle-singlefile-output',
    closeBundle() {
      const indexHtml = path.join(DIST_DIR, 'index.html');
      const targetHtml = path.join(DIST_DIR, 'tiny-raft-battle.html');
      if (!fs.existsSync(indexHtml)) return;
      let html = fs.readFileSync(indexHtml, 'utf8');
      if (!html.includes('<!-- BUILD_STAMP -->')) {
        html = `${html.trimEnd()}\n<!-- BUILD_STAMP -->\n`;
      }
      fs.writeFileSync(targetHtml, html, 'utf8');
      fs.writeFileSync(indexHtml, html, 'utf8');
      const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
      console.log(`Built standalone dist/index.html & dist/tiny-raft-battle.html (${sizeKb} KB).`);
    }
  };
}

export default defineConfig({
  esbuild: {
    jsx: 'automatic',
    jsxImportSource: 'preact'
  },
  plugins: [viteSingleFile(), tinyRaftSingleFilePlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});
