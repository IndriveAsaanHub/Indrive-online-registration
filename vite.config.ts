import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'root-static-fallback-handler',
        transformIndexHtml: {
          order: 'pre',
          handler(html, ctx) {
            let nextHtml = html
              .replace(
                /<!-- IAH_STATIC_IMPORTMAP_START -->[\s\S]*?<!-- IAH_STATIC_IMPORTMAP_END -->/g,
                ''
              )
              .replace(
                /<!-- IAH_STATIC_ROOT_FALLBACK_START -->[\s\S]*?<!-- IAH_STATIC_ROOT_FALLBACK_END -->/g,
                ''
              )
              .replace(
                '<!-- IAH_VITE_ENTRY -->',
                '<script type="module" src="/src/main.tsx"></script>'
              );
            if (ctx.server) {
              nextHtml = nextHtml.replace(
                '<head>',
                '<head>\n    <script>window.__IAH_VITE_DEV__ = true;</script>'
              );
            }
            return nextHtml;
          },
        },
      },
      {
        name: 'copy-unbundled-src-assets-and-sync-docs',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          const docsDir = path.resolve(__dirname, 'docs');

          if (!fs.existsSync(distDir)) {
            return;
          }

          if (fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          const distIndex = path.resolve(distDir, 'index.html');
          const dist404 = path.resolve(distDir, '404.html');
          if (fs.existsSync(distIndex)) {
            fs.copyFileSync(distIndex, dist404);
          }

          fs.rmSync(docsDir, {recursive: true, force: true});
          fs.cpSync(distDir, docsDir, {recursive: true, force: true});
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      sourcemap: false,
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
