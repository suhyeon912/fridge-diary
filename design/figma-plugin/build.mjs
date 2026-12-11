// 플러그인 묶기: tokens.json + 아이콘(Lucide) + 스티커 + 냉장고 렌더 → code.js
// 실행: node design/figma-plugin/build.mjs   (fridge-diary 폴더에서)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const tokens = JSON.parse(fs.readFileSync(path.join(root, 'design/tokens/tokens.json'), 'utf8'));
const refName = (v) => v.replace(/^\{primitives\.color\.|\}$/g, '').replace('.', '/');

const prims = [];
for (const [fam, steps] of Object.entries(tokens.primitives.color)) for (const [k, t] of Object.entries(steps)) prims.push([`${fam}/${k}`, t.$value]);
const sem = Object.entries(tokens.semantic.light).map(([k, t]) => [k, refName(t.$value), refName(tokens.semantic.dark[k].$value)]);
const dims = [];
for (const [g, vals] of Object.entries(tokens.dimensions)) for (const [k, t] of Object.entries(vals)) dims.push([`${g}/${k}`, t.$value, t.$extensions['figma.scopes']]);
const fridge = Object.entries(tokens.fridge).map(([k, t]) => [k, refName(t.$value)]);
const type = Object.entries(tokens.typography).map(([k, t]) => [k, t.$value.fontSize, t.$value.lineHeight, t.$value.fontWeight]);
const effects = Object.entries(tokens.effects).map(([k, t]) => [k, { color: t.$value.color, alpha: t.$value.alpha, x: t.$value.offsetX, y: t.$value.offsetY, blur: t.$value.blur, spread: t.$value.spread }]);

// Lucide 아이콘 (앱에서 쓰는 것)
const ICONS = ['triangle-alert', 'book-heart', 'calendar-days', 'camera', 'check', 'chef-hat', 'chevron-down', 'chevron-left', 'chevron-right', 'chevron-up', 'clock', 'cloud', 'cloud-off', 'eye', 'heart', 'list', 'log-out', 'mail', 'minus', 'moon', 'move', 'plus', 'refrigerator', 'search', 'shopping-basket', 'sticker', 'trash-2', 'x', 'image', 'sparkles', 'pencil', 'rotate-ccw', 'layers', 'palette', 'soup', 'scroll-text'];
const lucideDir = path.join(root, 'node_modules/lucide-react-native/dist/esm/icons');
const attrs = (o) => Object.entries(o).filter(([k]) => k !== 'key').map(([k, v]) => `${k}="${v}"`).join(' ');
const icons = [];
for (const name of ICONS) {
  let f = path.join(lucideDir, name + '.mjs');
  if (!fs.existsSync(f)) { console.warn('아이콘 없음:', name); continue; }
  let src = fs.readFileSync(f, 'utf8');
  const alias = src.match(/export \{ default \} from '\.\/(.+?)'/);
  if (alias) src = fs.readFileSync(path.join(lucideDir, alias[1]), 'utf8');
  const m = src.match(/const __iconData = (\{[\s\S]*?\n\});/);
  if (!m) { console.warn('아이콘 형식 다름:', name); continue; }
  const node = Function('return ' + m[1])().node;
  const inner = node.map(([tag, a]) => `<${tag} ${attrs(a)}/>`).join('');
  icons.push([name, `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#34352E" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`]);
}

// 스티커 · 렌더
const b64 = (f) => fs.readFileSync(f).toString('base64');
const stDir = path.join(root, 'assets/stickers');
const stickers = fs.readdirSync(stDir).filter((f) => f.endsWith('.png')).sort().map((f) => [f.replace('.png', ''), b64(path.join(stDir, f))]);
const pngSize = (f) => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
// 냉장고 렌더 12장: 각도(left · front · right) × 상태(closed · freezer-open · fridge-open · all-open)
const rDir = path.join(here, 'assets/renders');
const ORDER = ['left', 'front', 'right'].flatMap((a) => ['closed', 'freezer-open', 'fridge-open', 'all-open'].map((s) => `fridge-${a}-${s}`));
const renders = ORDER.map((n) => { const f = path.join(rDir, n + '.png'); const [w, h] = pngSize(f); return [n.replace('fridge-', ''), b64(f), Math.round(w / 2), Math.round(h / 2)]; });

// 밧드 이미지 (위에서 · 비스듬히)
const vats = [['Top', 'vat-top'], ['Angle', 'vat-angle']].map(([n, f]) => { const p = path.join(here, 'assets/vat', f + '.png'); const [w, h] = pngSize(p); return [n, b64(p), w, h]; });

const DATA = { prims, sem, dims, fridge, type, effects, icons, stickers, renders, vats };
const src = fs.readFileSync(path.join(here, 'src/plugin.js'), 'utf8');
fs.writeFileSync(path.join(here, 'code.js'), `// 자동 생성 파일 — 고치지 말고 src/plugin.js · tokens를 고친 뒤 build.mjs를 다시 실행하세요\nconst DATA = ${JSON.stringify(DATA)};\n${src}`);
console.log(`code.js: 색 ${prims.length} · 역할 ${sem.length} · 치수 ${dims.length} · 글자 ${type.length} · 아이콘 ${icons.length} · 스티커 ${stickers.length} · ${(fs.statSync(path.join(here, 'code.js')).size / 1024).toFixed(0)}KB`);
