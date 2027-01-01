// The shaders travel as text inside the scripts, with their indentation and comment lines. The GPU reads neither, so the build leaves them out
// (about 15 KB off every walk's first view, 2027-01-01). Only in chunks that hold shader text, and after minifying, where a line break inside the
// code can only be inside a string. Line breaks stay (the #define lines need them); a search string and the shader it is looked for in lose the same.
import { transformSync } from 'esbuild';
const SHADER = /gl_Position|gl_FragColor|#include </;
export const slimShaderText = (code) => code
  .replace(/(\\n|\n)(?:[ \t]|\\t)+/g, '$1')
  .replace(/(\\n|\n)\/\/(?!#)[^\n\\`$]*(?=\\n|\n)/g, '$1')
  .replace(/([;{),]) *\/\/ [^\n\\`$"']*(?=\\n|\n)/g, '$1')
  .replace(/(\\n|\n){2,}/g, '$1');
// The same for the pages: the indentation, and the long inline scripts unminified (the short ones have fixed hashes in the CSP) (a line break or a space is all a browser sees between two tags,
// and no page has a <pre>). The comments go too, but for the shell's own markers.
export function slimPage(html) {
  return html.replace(/<script>([\s\S]*?)<\/script>/g, (all, js) => (js.length < 2000 ? all : `<script>${transformSync(js, { minify: true, charset: 'utf8' }).code.trim()}</script>`))
    .replace(/<!--(?! *\/?shell:)[\s\S]*?-->/g, '').replace(/\n[ \t]+/g, '\n').replace(/\n{2,}/g, '\n');
}
export function shaderSlim() {
  return {
    name: 'shader-slim',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: { order: 'post', handler: slimPage },
    renderChunk: { order: 'post', handler(code) { return SHADER.test(code) ? { code: slimShaderText(code), map: null } : null; } },
  };
}
