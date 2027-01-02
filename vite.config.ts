import { defineConfig, type Plugin } from 'vite';
import { resolve, join } from 'node:path';
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { LITE, SURFACE, galleryInput, gallerySurface, isExcluded } from './scripts/lib/vite-gallery-surface.mjs';
import { shaderSlim } from './scripts/lib/shader-slim.mjs';
import { writeWebCsp } from './scripts/lib/web-csp.mjs';
import { TARGET, OUT_DIR, isShellExcluded, isWebExcluded, shellTarget } from './scripts/lib/vite-shell-target.mjs';

// Only an explicit `npm run build -- --mode screenshots` includes the input-blocking
// capture module. Strip the two pre-module URL checks in generated pages too.
function captureBuild(): Plugin {
  let screenshots = false;
  return {
    name: 'capture-build',
    enforce: 'post',
    configResolved(config) { screenshots = config.mode === 'screenshots'; },
    load(id) {
      if (!screenshots && /\/src\/walk\/capture\.ts$/.test(id)) {
        return 'export const CAPTURE = false; export function installCapture() {} export const incensePhase = elapsed => elapsed;';
      }
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        if (screenshots) return html;
        const page = html.replace(/new URLSearchParams\(location\.search\)\.get\(['"]capture['"]\)\s*===\s*['"]1['"]/g, 'false');
        if (/\.get\(['"]capture['"]\)/.test(page)) throw Error('Unexpected capture gate in production HTML');
        return page;
      },
    },
  };
}

function recorder(): Plugin {
  return {
    name: 'recorder',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__capture', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return; }
        const name = decodeURIComponent((req.url ?? '').replace(/^\//, '')).trim();
        if (!/^[A-Za-z0-9_-]+\.(webm|mp4|png|jpg|jpeg)$/.test(name)) {
          res.statusCode = 400; res.end('bad name'); return;
        }
        const chunks: Buffer[] = [];
        req.on('data', (c: Buffer) => chunks.push(c));
        req.on('end', () => {
          const body = Buffer.concat(chunks);
          mkdirSync(resolve(__dirname, 'recordings'), { recursive: true });
          writeFileSync(resolve(__dirname, 'recordings', name), body);
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify({ ok: true, name, bytes: body.length }));
        });
      });
    },
  };
}

/** An entry whose file is not in this checkout is dropped with a warning instead of failing the whole build
 *  (a fresh worktree has none of the untracked pages that live in the main checkout). */
function existing(input: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, file] of Object.entries(input)) {
    if (existsSync(file)) out[name] = file;
    else console.warn(`[vite.config] skipped missing entry ${name}: ${file}`);
  }
  return out;
}

/** Copies public/ (excluding external symlinks and unshipped raw test GLBs)
 *  and merges t7-web-stage/ into dist/ so builds are 100% self-contained. */
function stagePublicPlugin(): Plugin {
  const skipRel = new Set([
    'models/tripo-test',
    'models/vox2',
    'models/ark/tripo/lamb-source.glb',
    'models/ark/tripo/prompts.json',
    LITE,                    // the gallery's smaller copies: published below at the originals' paths, never as a folder
  ]);

  function copyTree(srcDir: string, destDir: string, relBase = '') {
    if (!existsSync(srcDir)) return;
    mkdirSync(destDir, { recursive: true });
    for (const entry of readdirSync(srcDir)) {
      if (entry === '.DS_Store') continue;
      const rel = relBase ? `${relBase}/${entry}` : entry;
      if (skipRel.has(rel)) continue;
      // The gallery surface publishes none of the globe, walk, figure or lab assets (scripts/lib/vite-gallery-surface.mjs).
      if (SURFACE === 'gallery' && isExcluded(rel)) continue;
      // ...and the native shells (VITE_TARGET=shell) leave the full-size pictures to the site and the offline pack (scripts/lib/vite-shell-target.mjs)
      if (isShellExcluded(rel)) continue;
      // ...and whatever WEB_EXCLUDE names (scripts/lib/vite-shell-target.mjs; nothing since 2026-12-26)
      if (SURFACE === 'gallery' && isWebExcluded(rel)) continue;
      // ...and the full surface does not publish the gallery's pictures (252 MB; it still reads the old picture host)
      if (SURFACE !== 'gallery' && (rel === 'pictures' || rel === 'data/gallery')) continue;
      const srcPath = join(srcDir, entry);
      const destPath = join(destDir, entry);
      const st = lstatSync(srcPath);
      if (st.isSymbolicLink()) continue;
      if (st.isDirectory()) {
        copyTree(srcPath, destPath, rel);
      } else if (st.isFile()) {
        cpSync(srcPath, destPath);
      }
    }
  }

  return {
    name: 'stage-public',
    apply: 'build',
    closeBundle() {
      const distDir = resolve(__dirname, OUT_DIR);
      copyTree(resolve(__dirname, 'public'), distDir);
      if (SURFACE !== 'gallery') copyTree(resolve(__dirname, 't7-web-stage'), distDir);
      // the gallery's smaller copies (the ark's figures, the tabernacle's film) over the originals, at the paths the walks load
      // (scripts/lib/vite-gallery-surface.mjs, LITE). Only files whose original was published are replaced.
      const lite = resolve(__dirname, 'public', LITE);
      if (SURFACE === 'gallery' && existsSync(lite)) {
        const swap = (dir: string, rel: string) => {
          for (const e of readdirSync(dir)) {
            const p = join(dir, e), r = rel ? `${rel}/${e}` : e;
            if (lstatSync(p).isDirectory()) swap(p, r);
            else if (existsSync(join(distDir, r))) cpSync(p, join(distDir, r));
          }
        };
        swap(lite, '');
      }
    },
  };
}

/** Adds <link rel="preload"> for the packed world map to index.html. Its file
 *  name carries a content hash that only exists once the bundle is built, so
 *  the tag cannot be written by hand like the other two (see index.html). */
function geoPreload(): Plugin {
  return {
    name: 'geo-preload',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const file = Object.keys(ctx.bundle ?? {}).find((k) => /^assets\/world\.bin-.*\.gz$/.test(k));
        if (!file || ctx.path !== '/index.html') return;
        return [{ tag: 'link', attrs: { rel: 'preload', as: 'fetch', crossorigin: '', href: `/${file}` }, injectTo: 'head' }];
      },
    },
  };
}

/** The pages of the full surface. The lab pages (crowd-test, voxel, lowpoly, ark-blender, rig-test, elephant-3d,
 *  the fable-* and *-compare pages, props-sheet, terrain-lab, tripo-test) are not here on purpose: they build
 *  nowhere, and `npm run dev` still serves every html file in the repo root. */
const fullInput = (): Record<string, string> => existing({
  main: resolve(__dirname, 'index.html'),
  gameArk:resolve(__dirname,'game-ark.html'),
  gameTabernacle:resolve(__dirname,'game-tabernacle.html'),
  gameTemple:resolve(__dirname,'game-temple.html'),
  gameJoseph:resolve(__dirname,'game-joseph.html'),
  gameRuth:resolve(__dirname,'game-ruth.html'),
  gameDavid:resolve(__dirname,'game-david.html'),
  gameJonah:resolve(__dirname,'game-jonah.html'),
  gameNehemiah:resolve(__dirname,'game-nehemiah.html'),
  gameDaniel:resolve(__dirname,'game-daniel.html'),
  gameElijah:resolve(__dirname,'game-elijah.html'),
  gameManna:resolve(__dirname,'game-manna.html'),
  gameEsther:resolve(__dirname,'game-esther.html'),
  gameVoyage:resolve(__dirname,'game-voyage.html'),
  gameSower:resolve(__dirname,'game-sower.html'),
  gameSamaritan:resolve(__dirname,'game-samaritan.html'),
  gameGideon:resolve(__dirname,'game-gideon.html'),
  gameLost:resolve(__dirname,'game-lost.html'),
  gameRebekah:resolve(__dirname,'game-rebekah.html'),
  gameLoaves:resolve(__dirname,'game-loaves.html'),
  gamePassover:resolve(__dirname,'game-passover.html'),
  gameBuilder:resolve(__dirname,'game-builder.html'),
  bible: resolve(__dirname, 'bible.html'),
  scenes: resolve(__dirname, 'scenes.html'),
  tabernacle: resolve(__dirname, 'tabernacle.html'),
  temple: resolve(__dirname, 'temple.html'),
  palace: resolve(__dirname, 'palace.html'),
  ezekiel: resolve(__dirname, 'ezekiel.html'),
  nehemiah: resolve(__dirname, 'nehemiah.html'),
  jericho: resolve(__dirname, 'jericho.html'),
  sinai: resolve(__dirname, 'sinai.html'),
  crossing: resolve(__dirname, 'crossing.html'),
  babylon: resolve(__dirname, 'babylon.html'),
  capernaum: resolve(__dirname, 'capernaum.html'),
  bethlehem: resolve(__dirname, 'bethlehem.html'),
  egypt: resolve(__dirname, 'egypt.html'),
  voyage: resolve(__dirname, 'voyage.html'),
  herod: resolve(__dirname, 'herod.html'),
  newJerusalem: resolve(__dirname, 'new-jerusalem.html'),
  ark: resolve(__dirname, 'ark.html'),
  figures: resolve(__dirname, 'figures.html'),
  plan: resolve(__dirname, 'plan.html'),
  springs: resolve(__dirname, 'figures-springs.html'),
});

// Give retries the exact hashed URL, without preloading the module. The
// service worker also reads this inventory, including each walk's own locale.
function walkParts(): Plugin {
  return {
    name: 'walk-parts', apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, ctx) {
        const id = /^\/(tabernacle|temple|ark|palace|nehemiah|herod|jericho|sinai|ezekiel|crossing|babylon|capernaum|bethlehem|egypt|voyage|new-jerusalem)\.html$/.exec(ctx.path)?.[1];
        if (!id) return;
        const chunks = Object.values(ctx.bundle ?? {});
        const parts = {
          guide: 'guide', contact: 'render/contact', 'bake-export': 'render/bake-export',
          ru: 'ru', 'ru-common': 'ru-static/common', 'ru-page': `ru-static/${id}`,
        };
        return Object.entries(parts).flatMap(([name, source]) => {
          const file = chunks.find(c => c.type === 'chunk' && c.facadeModuleId?.endsWith(`/src/walk/${source}.ts`));
          if (!file) return [];
          return [{ tag: 'meta', attrs: { name: `walk-${name}`, content: `/${file.fileName}` } }];
        });
      },
    },
  };
}

/** Counts every emitted chunk containing game-owned code, including shared save code used on Home. */
function gameOwnership():Plugin {
  return {name:'game-ownership',generateBundle(_options,bundle){
    const gameChunks=Object.values(bundle).filter(item=>item.type==='chunk'&&item.moduleIds.some(id=>id.includes('/src/games/')));
    const chunks=Object.values(bundle).filter(item=>item.type==='chunk'&&item.moduleIds.some(id=>id.includes('/src/games/')||id.endsWith('/src/gallery/games.ts')));
    const css=[...new Set(gameChunks.flatMap(item=>{const meta=(item as unknown as {viteMetadata?:{importedCss:Set<string>}}).viteMetadata;return meta?[...meta.importedCss]:[];}))];
    const entry=gameChunks.find(item=>item.type==='chunk'&&item.moduleIds.some(id=>id.endsWith('/src/games/main.ts')))?.fileName;
    const report={v:1,entry,css,chunks:chunks.map(item=>({file:item.fileName,bytes:item.type==='chunk'?new TextEncoder().encode(item.code).length:0})),walks:Object.values(bundle).filter(item=>item.type==='chunk'&&/^walk-/.test(item.name)).map(item=>({file:item.fileName,bytes:item.type==='chunk'?new TextEncoder().encode(item.code).length:0}))};
    this.emitFile({type:'asset',fileName:'games-bundle.json',source:JSON.stringify(report)});
  }};
}

export default defineConfig({
  plugins: [recorder(), shaderSlim(), captureBuild(), walkParts(), ...gallerySurface({ root: __dirname }), ...shellTarget(), stagePublicPlugin(), geoPreload(),gameOwnership(), {
    name: 'web-csp', apply: 'build',
    closeBundle: { order: 'post', sequential: true, handler() {
      if (TARGET === 'web' && SURFACE !== 'gallery') writeWebCsp(resolve(__dirname, OUT_DIR), SURFACE);
    } },
  }],
  build: {
    outDir: OUT_DIR,
    copyPublicDir: false,
    rollupOptions: {
      input: SURFACE === 'gallery' ? galleryInput(__dirname) : fullInput(),
      // Gallery: the five walks' code is named walk-* (three.js as walk-three), so a reader of dist/assets can tell the 1.8 MB
      // that only the walks load from the gallery's own code. (The web precache follows imports, not names: scripts/lib/pwa-build.mjs.)
      output: SURFACE === 'gallery' ? {
        // Share core and WebGL once. Add-ons follow their actual consumers:
        // folding all of examples/jsm here pulled the exporter and GTAO into every phone and game.
        manualChunks: (id: string) => (id.includes('/node_modules/three/build/') ? 'walk-three' : undefined),
        chunkFileNames: (c: { name: string; moduleIds: string[] }) =>
          (!c.name.startsWith('walk-') && c.moduleIds.length && c.moduleIds.every((m) => /\/src\/(walk|structures)\/|\/node_modules\/three\//.test(m))
            ? 'assets/walk-[name]-[hash].js' : 'assets/[name]-[hash].js'),
      } : undefined,
    },
  },
});
