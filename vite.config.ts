import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

function extractDistBootAssets(html: string): {
  stylesheets: string[];
  modulepreloads: string[];
  entryModules: string[];
} {
  const stylesheets: string[] = [];
  const modulepreloads: string[] = [];
  const entryModules: string[] = [];

  const linkRegex = /<link\b[^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = linkRegex.exec(html)) !== null) {
    const tag = match[0];
    const relMatch = tag.match(/\brel=["']([^"']+)["']/i);
    const hrefMatch = tag.match(/\bhref=["']([^"']+)["']/i);
    if (!relMatch || !hrefMatch) continue;
    const rel = relMatch[1].toLowerCase();
    const href = hrefMatch[1];
    if (!href.includes('./assets/')) continue;
    if (rel === 'stylesheet') {
      stylesheets.push(href);
    } else if (rel === 'modulepreload') {
      modulepreloads.push(href);
    }
  }

  const scriptRegex = /<script\b[^>]*type=["']module["'][^>]*>/gi;
  while ((match = scriptRegex.exec(html)) !== null) {
    const tag = match[0];
    const srcMatch = tag.match(/\bsrc=["']([^"']+)["']/i);
    if (srcMatch && srcMatch[1].includes('./assets/')) {
      entryModules.push(srcMatch[1]);
    }
  }

  return {stylesheets, modulepreloads, entryModules};
}

function generateGhPagesBootScript(assets: {
  stylesheets: string[];
  modulepreloads: string[];
  entryModules: string[];
}): string {
  return `(function () {
  if (window.__IAH_VITE_DEV__ || window.__IAH_APP_MOUNTED__) return;
  var head = document.head || document.getElementsByTagName('head')[0];
  var stylesheets = ${JSON.stringify(assets.stylesheets)};
  var modulepreloads = ${JSON.stringify(assets.modulepreloads)};
  var entryModules = ${JSON.stringify(assets.entryModules)};

  for (var i = 0; i < stylesheets.length; i++) {
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.crossOrigin = 'anonymous';
    link.href = stylesheets[i];
    head.appendChild(link);
  }

  for (var j = 0; j < modulepreloads.length; j++) {
    var preload = document.createElement('link');
    preload.rel = 'modulepreload';
    preload.crossOrigin = 'anonymous';
    preload.href = modulepreloads[j];
    head.appendChild(preload);
  }

  for (var k = 0; k < entryModules.length; k++) {
    var mod = document.createElement('script');
    mod.type = 'module';
    mod.crossOrigin = 'anonymous';
    mod.src = entryModules[k];
    head.appendChild(mod);
  }
})();
`;
}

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
        name: 'sync-gh-pages-root-and-docs',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          const docsDir = path.resolve(__dirname, 'docs');
          const rootAssetsDir = path.resolve(__dirname, 'assets');
          const publicFavicon = path.resolve(__dirname, 'public/favicon.svg');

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

          // Keep /docs cleanly synced
          fs.rmSync(docsDir, {recursive: true, force: true});
          fs.cpSync(distDir, docsDir, {recursive: true, force: true});

          // Sync repo root for GitHub Pages "main -> / (root)" deployment
          fs.writeFileSync(path.resolve(__dirname, '.nojekyll'), '\n', 'utf8');

          const distFavicon = path.resolve(distDir, 'favicon.svg');
          if (fs.existsSync(distFavicon)) {
            fs.copyFileSync(distFavicon, path.resolve(__dirname, 'favicon.svg'));
          } else if (fs.existsSync(publicFavicon)) {
            fs.copyFileSync(publicFavicon, path.resolve(__dirname, 'favicon.svg'));
          }

          const distBuiltAssets = path.resolve(distDir, 'assets');
          if (fs.existsSync(distBuiltAssets)) {
            fs.rmSync(rootAssetsDir, {recursive: true, force: true});
            fs.cpSync(distBuiltAssets, rootAssetsDir, {recursive: true, force: true});
          }

          if (fs.existsSync(distIndex)) {
            fs.copyFileSync(distIndex, path.resolve(__dirname, '404.html'));
            const builtHtml = fs.readFileSync(distIndex, 'utf8');
            const bootAssets = extractDistBootAssets(builtHtml);
            fs.writeFileSync(
              path.resolve(__dirname, 'gh-pages-boot.js'),
              generateGhPagesBootScript(bootAssets),
              'utf8'
            );
          }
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
