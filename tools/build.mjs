// Збирання карти: src/map.html + src/shared/*.js → index.html, src/town.js → town.js
// Terser прибирає лише мертвий код і коментарі, імен не змінює.
import {minify} from 'terser';
import fs from 'node:fs';
import path from 'node:path';
const R = path.resolve(import.meta.dirname, '..'),
  S = path.join(R, 'src');
export const assemble = f =>
  fs.readFileSync(path.join(S, f), 'utf8').replace(/^\/\/@include (\S+)$\n?/gm, (_, p) => fs.readFileSync(path.join(S, p), 'utf8'));
const opt = m => ({
  module: m,
  mangle: false,
  compress: {
    defaults: false,
    dead_code: true,
    unused: true,
    conditionals: true,
    evaluate: true,
    booleans: false,
    toplevel: false,
    side_effects: false
  },
  format: {comments: false}
});
if (process.argv[2] == '--map3d') {
  fs.mkdirSync(path.join(R, '.cache'), {recursive: true});
  fs.writeFileSync(path.join(R, '.cache/map3d.html'), assemble('map3d.html'));
  process.exit();
}
const h = assemble('map.html'),
  re = /<script(?![^>]*src)([^>]*)>([\s\S]*?)<\/script>/g;
let out = '',
  last = 0,
  m;
while ((m = re.exec(h))) {
  out += h.slice(last, m.index);
  last = re.lastIndex;
  if (m[1].includes('importmap') || m[2].length < 2000) {
    out += m[0];
    continue;
  }
  const c = (await minify(m[2], opt(false))).code;
  if (c.includes('</script')) throw Error('</script у коді');
  out += `<script${m[1]}>${c}</script>`;
}
fs.writeFileSync(path.join(R, 'index.html'), out + h.slice(last));
fs.writeFileSync(path.join(R, 'town.js'), (await minify(fs.readFileSync(path.join(S, 'town.js'), 'utf8'), opt(true))).code);
console.log('index.html і town.js зібрано');
