// tokens.json 원본 정의 (이 파일을 고치고 `node design/tokens/build-src.mjs` → tokens.json · tokens.css 재생성)
import fs from 'node:fs';
const dir = new URL('.', import.meta.url);

// ── 01. Primitives (실제 값) ─ 문서 제안값 + 앱 실측값(★)
const primitives = {
  cream:   { 100: '#FFFCF7', 200: '#FDF7E9', 250: '#F4EFE3', 300: '#F5EDD8', 400: '#E7DCC3', 500: '#D9CBB2', 600: '#A9A492', 900: '#9D8D73' },
  matcha:  { 100: '#F0F5E7', 200: '#E4ECD3', 300: '#C7D8AB', 400: '#9CC47A', 500: '#91AE73', 700: '#43702A', 900: '#4A6338', 950: '#2A3322' },
  butter:  { 100: '#FFF9E5', 200: '#FCEBB8', 300: '#F6D687', 500: '#DFB451', 900: '#8A651D' },
  cherry:  { 100: '#FFF0EF', 150: '#F9E3E1', 200: '#F8D7D8', 300: '#E99B9E', 400: '#FF7A7A', 500: '#CC7178', 700: '#C8323F', 900: '#A33B45', 950: '#3A1F1F' },
  soda:    { 100: '#EDF6FA', 200: '#D9EAF3', 300: '#BDD8E8', 500: '#85B3D0', 900: '#3E6984' },
  sage:    { 300: '#9DB7A5' },
  neutral: { 0: '#FFFFFF', 100: '#F3EEDF', 200: '#F4F2EE', 300: '#D7D3CB', 500: '#706B60', 600: '#6B6758', 800: '#34352E', 850: '#36342C', 900: '#292720', 930: '#26251F', 950: '#1C1B17' },
};
// ★ 앱 실측값: cream/300(카드) cream/400(구분선) matcha/200(선택 바탕) matcha/700(주요 버튼) cherry/150 cherry/700(위험) neutral/600(보조 글자) neutral/800(본문 글자)
//   다크 모드용: cream/600 matcha/400 matcha/950 cherry/400 cherry/950 neutral/100 neutral/850 neutral/930 neutral/950

// ── 02. Semantic (역할 → Primitive Alias). [light, dark]
const semantic = {
  'color/bg/default':          ['cream/200', 'neutral/950'],
  'color/bg/surface':          ['cream/300', 'neutral/930'],
  'color/bg/canvas':           ['cream/100', 'neutral/950'],
  'color/bg/inverse':          ['neutral/800', 'neutral/100'],
  'color/action/primary':      ['matcha/700', 'matcha/400'],
  'color/action/primary-pressed': ['matcha/900', 'matcha/300'],
  'color/action/on-primary':   ['neutral/0', 'neutral/950'],
  'color/action/secondary':    ['butter/300', 'butter/300'],
  'color/action/on-secondary': ['neutral/800', 'neutral/800'],
  'color/action/ghost':        ['cream/300', 'neutral/930'],
  'color/text/primary':        ['neutral/800', 'neutral/100'],
  'color/text/secondary':      ['neutral/600', 'cream/600'],
  'color/text/accent':         ['matcha/700', 'matcha/400'],
  'color/text/inverse':        ['cream/200', 'neutral/950'],
  'color/text/inverse-accent': ['matcha/300', 'matcha/700'],
  'color/text/danger':         ['cherry/700', 'cherry/400'],
  'color/border/default':      ['cream/400', 'neutral/850'],
  'color/border/strong':       ['neutral/600', 'cream/600'],
  'color/status/success':      ['matcha/700', 'matcha/400'],
  'color/status/success-bg':   ['matcha/200', 'matcha/950'],
  'color/status/warning':      ['butter/900', 'butter/300'],
  'color/status/warning-bg':   ['butter/100', 'neutral/850'],
  'color/status/danger':       ['cherry/700', 'cherry/400'],
  'color/status/danger-bg':    ['cherry/100', 'cherry/950'],
  'color/storage/fridge':      ['matcha/300', 'matcha/950'],
  'color/storage/freezer':     ['soda/200', 'soda/900'],
  'color/selection/border':    ['matcha/700', 'matcha/400'],
  'color/selection/bg':        ['matcha/200', 'matcha/950'],
};

// ── 03. Dimensions (숫자, px 없이)
const dimensions = {
  space: { 0: 0, 2: 2, 4: 4, 6: 6, 8: 8, 12: 12, 16: 16, 20: 20, 24: 24, 32: 32, 40: 40, 48: 48, 64: 64 },
  radius: { xs: 4, sm: 8, md: 12, control: 14, lg: 16, xl: 24, '2xl': 32, full: 999 },
  size: { 'icon/xs': 12, 'icon/sm': 16, 'icon/md': 24, 'icon/lg': 32, 'button/sm': 40, 'button/md': 48, 'button/lg': 56, 'touch-target': 48, 'chip': 38, 'field': 50, 'row': 50, 'pill': 22, 'tabbar': 64, 'topbar': 52, 'fab': 56, 'sticker/list': 42, 'sticker/card': 76 },
  stroke: { default: 1, emphasis: 2, sticker: 3 },
};
const dimScopes = { space: ['GAP', 'WIDTH_HEIGHT'], radius: ['CORNER_RADIUS'], size: ['WIDTH_HEIGHT'], stroke: ['STROKE_FLOAT'] };

// ── 04. Fridge Appearance (냉장고 몸체 색, 앱 UI 테마와 분리)
const fridge = {
  'fridge/body/matcha': 'matcha/300', 'fridge/body/butter': 'butter/300', 'fridge/body/cherry': 'cherry/300',
  'fridge/body/soda': 'soda/300', 'fridge/body/cream': 'cream/250', 'fridge/body/sage': 'sage/300',
  'fridge/handle': 'neutral/0', 'fridge/inside': 'neutral/0', 'fridge/shelf': 'soda/100',
};

// ── Typography (Text Styles). [size, lineHeight, weight]
const type = {
  'display/lg': [32, 40, 700], 'heading/lg': [24, 32, 700], 'heading/md': [20, 28, 600], 'heading/sm': [18, 26, 600],
  'title/md': [17, 24, 600], 'body/lg': [16, 24, 400], 'body/base': [15, 22, 400], 'body/md': [14, 22, 400],
  'label/md': [14, 20, 600], 'label/base': [14, 20, 500], 'label/sm': [13, 18, 500], 'caption/sm': [12, 18, 400], 'caption/strong': [12, 18, 600], 'caption/xs': [11, 14, 500],
};
// ── Effects (Effect Styles)
const effects = {
  'shadow/card':    { color: '#34352E', alpha: 0.08, x: 0, y: 2, blur: 8, spread: 0 },
  'shadow/overlay': { color: '#000000', alpha: 0.18, x: 0, y: 4, blur: 10, spread: 0 },
  'shadow/sticker': { color: '#34352E', alpha: 0.22, x: 0, y: 1, blur: 2, spread: 0 },
};

// ── 출력: DTCG 형식 JSON
const out = { $description: 'fridge-diary design tokens. Source: design/tokens/build-src.mjs', primitives: { color: {} }, semantic: { light: {}, dark: {} }, dimensions: {}, fridge: {}, typography: {}, effects: {} };
for (const [fam, steps] of Object.entries(primitives)) { out.primitives.color[fam] = {}; for (const [k, v] of Object.entries(steps)) out.primitives.color[fam][k] = { $type: 'color', $value: v }; }
const ref = (p) => `{primitives.color.${p.replace('/', '.')}}`;
for (const [k, [l, d]] of Object.entries(semantic)) { out.semantic.light[k] = { $type: 'color', $value: ref(l) }; out.semantic.dark[k] = { $type: 'color', $value: ref(d) }; }
for (const [g, vals] of Object.entries(dimensions)) { out.dimensions[g] = {}; for (const [k, v] of Object.entries(vals)) out.dimensions[g][k] = { $type: 'number', $value: v, $extensions: { 'figma.scopes': dimScopes[g] } }; }
for (const [k, v] of Object.entries(fridge)) out.fridge[k] = { $type: 'color', $value: ref(v) };
for (const [k, [s, lh, w]] of Object.entries(type)) out.typography[k] = { $type: 'typography', $value: { fontFamily: 'Pretendard', fontSize: s, lineHeight: lh, fontWeight: w } };
for (const [k, e] of Object.entries(effects)) out.effects[k] = { $type: 'shadow', $value: { color: e.color, alpha: e.alpha, offsetX: e.x, offsetY: e.y, blur: e.blur, spread: e.spread } };
fs.writeFileSync(new URL('tokens.json', dir), JSON.stringify(out, null, 2) + '\n');

// ── CSS 변수
const hexOf = (p) => { const [f, s] = p.split('/'); return primitives[f][s]; };
const css = [':root {'];
for (const [fam, steps] of Object.entries(primitives)) for (const [k, v] of Object.entries(steps)) css.push(`  --${fam}-${k}: ${v};`);
for (const [k, [l]] of Object.entries(semantic)) css.push(`  --${k.replace(/\//g, '-')}: var(--${l.replace('/', '-')});`);
for (const [g, vals] of Object.entries(dimensions)) for (const [k, v] of Object.entries(vals)) css.push(`  --${g}-${k.replace(/\//g, '-')}: ${v}px;`);
css.push('}', '', '@media (prefers-color-scheme: dark) {', '  :root {');
for (const [k, [, d]] of Object.entries(semantic)) css.push(`    --${k.replace(/\//g, '-')}: var(--${d.replace('/', '-')});`);
css.push('  }', '}', '');
fs.writeFileSync(new URL('tokens.css', dir), css.join('\n'));
void hexOf;
console.log('tokens.json · tokens.css 생성');
