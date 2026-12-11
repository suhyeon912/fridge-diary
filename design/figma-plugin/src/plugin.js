// 냉장고 다이어리 디자인 시스템 생성 플러그인
// 처음 실행: 페이지 · Variables · Text/Effect Styles · 컴포넌트 · 예시 화면을 만들어요.
// 다시 실행: 이미 만든 파일이면 Variables 값과 스타일만 tokens.json 기준으로 갱신해요 (직접 고친 컴포넌트·화면은 건드리지 않아요).
/* global figma, DATA */

const LOGICAL = [
  ['cover', '00. Cover'],
  ['foundations', '01. Foundations'],
  ['components', '02. Components'],
  ['assets', '03. Graphic Assets'],
  ['wireframes', '04. Wireframes'],
  ['screens', '05. Screens'],
  ['prototype', '06. Prototype'],
  ['archive', '99. Archive'],
];
// 페이지 수 제한이 있는 요금제에서 쓰는 3페이지 구성
const COMPACT = { cover: '00. Cover', foundations: '01. Design System', components: '01. Design System', assets: '01. Design System', wireframes: '02. Screens', screens: '02. Screens', prototype: '02. Screens', archive: '02. Screens' };

const VERSION = 'v12.08-e';
const log = [];
const vars = {}; // 이름 → Variable
let FONT = 'Pretendard';
const W = { 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold' };
const textStyles = {};
const effectStyles = {};

/* ───────── 공통 도우미 ───────── */
function hex(h, a = 1) {
  const n = h.replace('#', '');
  return { r: parseInt(n.slice(0, 2), 16) / 255, g: parseInt(n.slice(2, 4), 16) / 255, b: parseInt(n.slice(4, 6), 16) / 255, a };
}
function V(name) {
  const v = vars[name];
  if (!v) throw new Error('변수 없음: ' + name);
  return v;
}
function paint(varName) {
  return figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }, 'color', V(varName));
}
function fill(node, varName) { node.fills = varName ? [paint(varName)] : []; return node; }
function stroke(node, varName, weightVar = 'stroke/default') {
  node.strokes = [paint(varName)];
  node.strokeAlign = 'INSIDE';
  node.setBoundVariable('strokeWeight', V(weightVar));
  return node;
}
function bind(node, field, varName) { node.setBoundVariable(field, V(varName)); return node; }
function radius(node, varName) {
  for (const f of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) node.setBoundVariable(f, V(varName));
  return node;
}
function pad(node, t, r = t, b = t, l = r) {
  const m = { paddingTop: t, paddingRight: r, paddingBottom: b, paddingLeft: l };
  for (const [k, v] of Object.entries(m)) if (v) bind(node, k, v);
  return node;
}
/** Auto Layout 프레임 */
function AL(name, o = {}) {
  const f = figma.createFrame();
  f.name = name;
  f.layoutMode = o.dir === 'H' ? 'HORIZONTAL' : 'VERTICAL';
  f.primaryAxisSizingMode = 'AUTO';
  f.counterAxisSizingMode = 'AUTO';
  f.primaryAxisAlignItems = o.main || 'MIN';
  f.counterAxisAlignItems = o.cross || (o.dir === 'H' ? 'CENTER' : 'MIN');
  f.fills = [];
  f.clipsContent = false;
  if (o.gap) bind(f, 'itemSpacing', o.gap);
  if (o.pad) pad(f, ...o.pad);
  if (o.fill) fill(f, o.fill);
  if (o.radius) radius(f, o.radius);
  if (o.stroke) stroke(f, o.stroke, o.strokeW);
  if (o.w) { f.resize(o.w, f.height || 10); if (o.dir === 'H') f.primaryAxisSizingMode = 'FIXED'; else f.counterAxisSizingMode = 'FIXED'; }
  if (o.wVar) bind(f, 'width', o.wVar);
  if (o.hVar) bind(f, 'height', o.hVar);
  return f;
}
function add(parent, child, o = {}) {
  parent.appendChild(child);
  if (o.fillW) child.layoutSizingHorizontal = 'FILL';
  if (o.fillH) child.layoutSizingVertical = 'FILL';
  if (o.grow) child.layoutGrow = 1;
  return child;
}
async function T(chars, style, color = 'color/text/primary', o = {}) {
  const t = figma.createText();
  await t.setTextStyleIdAsync(textStyles[style].id);
  t.characters = chars;
  fill(t, color);
  t.name = o.name || chars.slice(0, 24);
  if (o.center) t.textAlignHorizontal = 'CENTER';
  return t;
}
function rect(name, w, h, color) {
  const r = figma.createRectangle();
  r.name = name;
  r.resize(w, h);
  if (color) fill(r, color);
  return r;
}
function setProps(inst, props) {
  const out = {};
  const keys = Object.keys(inst.componentProperties);
  for (const [k, v] of Object.entries(props)) {
    const key = keys.find((x) => x === k || x.split('#')[0] === k);
    if (key) out[key] = v;
  }
  inst.setProperties(out);
  return inst;
}
function variant(set, props) {
  const c = set.children.find((n) => Object.entries(props).every(([k, v]) => n.variantProperties && n.variantProperties[k] === v));
  if (!c) throw new Error(set.name + ' variant 없음: ' + JSON.stringify(props));
  return c;
}
function inst(setOrComp, props, over) {
  const comp = setOrComp.type === 'COMPONENT_SET' ? variant(setOrComp, props || {}) : setOrComp;
  const i = comp.createInstance();
  if (over) setProps(i, over);
  return i;
}
/** 아이콘 인스턴스의 선 색 바꾸기 */
function iconColor(node, varName) {
  const p = paint(varName);
  for (const v of node.findAll((n) => n.type === 'VECTOR' || n.type === 'ELLIPSE' || n.type === 'RECTANGLE' || n.type === 'LINE' || n.type === 'POLYGON' || n.type === 'BOOLEAN_OPERATION')) {
    if (v.strokes && v.strokes.length) v.strokes = [p];
  }
  return node;
}
function sized(node, s) { node.resize(s, s); return node; }

/* ───────── 1. 글꼴 ───────── */
async function loadFonts() {
  const tries = [['Pretendard', W], ['Noto Sans KR', W], ['Inter', { 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold' }]];
  for (const [fam, map] of tries) {
    try {
      for (const st of Object.values(map)) await figma.loadFontAsync({ family: fam, style: st });
      FONT = fam;
      Object.assign(W, map);
      if (fam !== 'Pretendard') log.push(`Pretendard 글꼴이 없어 ${fam}로 만들었어요. Pretendard 설치 후 Text Styles의 글꼴만 바꾸면 전체가 바뀌어요.`);
      return;
    } catch (e) { /* 다음 후보 */ }
  }
  throw new Error('쓸 수 있는 글꼴이 없어요');
}

/* ───────── 2. 페이지 ───────── */
const pageOf = {};
async function loadPages() { for (const p of figma.root.children) await p.loadAsync(); }
async function setupPages() {
  await loadPages();
  const existing = () => Object.fromEntries(figma.root.children.map((p) => [p.name, p]));
  let have = existing();
  const wanted = LOGICAL.map(([, n]) => n);
  // 새 파일이면 첫 페이지 이름을 바꿔 써요
  if (!wanted.some((n) => have[n]) && figma.root.children.length === 1 && figma.root.children[0].children.length === 0) {
    figma.root.children[0].name = wanted[0];
    have = existing();
  }
  let compact = false;
  if (!wanted.every((n) => have[n]) && !Object.values(COMPACT).every((n) => have[n])) {
    for (const n of wanted) {
      if (have[n]) continue;
      try { const p = figma.createPage(); p.name = n; have[n] = p; await p.loadAsync(); } catch (e) { compact = true; break; }
    }
  } else if (!wanted.every((n) => have[n])) compact = true;
  if (compact) {
    await loadPages();
    // 페이지 수 제한: 만든 페이지를 3개 구성으로 정리
    const names = [...new Set(Object.values(COMPACT))];
    const spare = figma.root.children.filter((p) => !names.includes(p.name) && p.children.length === 0);
    for (const n of names) if (!have[n]) { const p = spare.shift() || figma.createPage(); p.name = n; have = existing(); }
    names.forEach((n, i) => figma.root.insertChild(i, have[n]));
    log.push('페이지 수 제한으로 3페이지(Cover · Design System · Screens)에 Section으로 나눠 만들었어요.');
  }
  for (const [key, n] of LOGICAL) pageOf[key] = have[compact ? COMPACT[key] : n];
  await loadPages();
  // 캔버스는 어둡게(#1E1E1E), Section은 하양
  for (const p of figma.root.children) p.backgrounds = [{ type: 'SOLID', color: { r: 30 / 255, g: 30 / 255, b: 30 / 255 }, visible: true, opacity: 1, blendMode: 'NORMAL' }];
  return compact;
}
/** 논리 페이지마다 Section 하나 */
const sections = {};
function section(key) {
  if (sections[key]) return sections[key];
  const page = pageOf[key];
  const s = figma.createSection();
  s.name = LOGICAL.find(([k]) => k === key)[1];
  const others = page.children.filter((n) => n !== s);
  const y = others.length ? Math.max(...others.map((n) => n.y + n.height)) + 400 : 0;
  page.appendChild(s);
  s.x = 0; s.y = y;
  sections[key] = { node: s, cursor: 120, maxW: 0 };
  return sections[key];
}
async function place(key, title, node, gapAfter = 160) {
  const s = section(key);
  if (title) {
    const h = await T(title, 'heading/lg');
    s.node.appendChild(h);
    h.x = 120; h.y = s.cursor;
    s.cursor += h.height + 32;
  }
  s.node.appendChild(node);
  node.x = 120; node.y = s.cursor;
  s.cursor += node.height + gapAfter;
  s.maxW = Math.max(s.maxW, node.width);
  s.node.resizeWithoutConstraints(Math.max(1200, s.maxW + 240), s.cursor + 40);
  return node;
}

/* ───────── 3. Variables ───────── */
async function setupVariables() {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const all = await figma.variables.getLocalVariablesAsync();
  const col = (name) => cols.find((c) => c.name === name) || figma.variables.createVariableCollection(name);
  const getVar = (c, name, type) => {
    const v = all.find((x) => x.variableCollectionId === c.id && x.name === name) || figma.variables.createVariable(name, c, type);
    vars[name] = v;
    return v;
  };
  const css = (name) => `var(--${name.replace(/\//g, '-')})`;

  // 01. Primitives — 직접 고르지 않게 숨김(scopes 비움). 역할 변수(Semantic)를 거쳐 써요.
  const P = col('01. Primitives');
  P.renameMode(P.modes[0].modeId, 'Default');
  for (const [name, h] of DATA.prims) {
    const v = getVar(P, name, 'COLOR');
    v.setValueForMode(P.modes[0].modeId, hex(h));
    v.scopes = [];
    v.setVariableCodeSyntax('WEB', css(name));
  }
  // 02. Semantic — Light (+ 가능하면 Dark)
  const S = col('02. Semantic');
  S.renameMode(S.modes[0].modeId, 'Light');
  let dark = S.modes.find((m) => m.name === 'Dark');
  if (!dark) {
    try { const id = S.addMode('Dark'); dark = S.modes.find((m) => m.modeId === id); } catch (e) {
      log.push('이 요금제는 모드를 1개만 쓸 수 있어 Dark 모드는 만들지 않았어요 (값은 tokens.json에 있어요).');
    }
  }
  for (const [name, l, d] of DATA.sem) {
    const v = getVar(S, name, 'COLOR');
    v.setValueForMode(S.modes[0].modeId, figma.variables.createVariableAlias(V(l)));
    if (dark) v.setValueForMode(dark.modeId, figma.variables.createVariableAlias(V(d)));
    v.scopes = semScopes(name);
    v.setVariableCodeSyntax('WEB', css(name));
  }
  // 03. Dimensions
  const D = col('03. Dimensions');
  D.renameMode(D.modes[0].modeId, 'Default');
  for (const [name, val, scopes] of DATA.dims) {
    const v = getVar(D, name, 'FLOAT');
    v.setValueForMode(D.modes[0].modeId, val);
    v.scopes = scopes;
    v.setVariableCodeSyntax('WEB', css(name));
  }
  // 04. Fridge Appearance — 냉장고 외관 (앱 테마와 분리)
  const F = col('04. Fridge Appearance');
  F.renameMode(F.modes[0].modeId, 'Default');
  for (const [name, prim] of DATA.fridge) {
    const v = getVar(F, name, 'COLOR');
    v.setValueForMode(F.modes[0].modeId, figma.variables.createVariableAlias(V(prim)));
    v.scopes = ['FRAME_FILL', 'SHAPE_FILL'];
    v.setVariableCodeSyntax('WEB', css(name));
  }
}
function semScopes(n) {
  if (n.startsWith('color/text/') || /\/on-/.test(n) || /status\/(success|warning|danger)$/.test(n)) return ['TEXT_FILL', 'STROKE_COLOR', 'SHAPE_FILL'];
  if (n.startsWith('color/border/') || n === 'color/selection/border') return ['STROKE_COLOR'];
  return ['FRAME_FILL', 'SHAPE_FILL'];
}

/* ───────── 4. Styles ───────── */
async function setupStyles() {
  const ts = await figma.getLocalTextStylesAsync();
  for (const [name, size, lh, w] of DATA.type) {
    const s = ts.find((x) => x.name === name) || figma.createTextStyle();
    s.name = name;
    s.fontName = { family: FONT, style: W[w] };
    s.fontSize = size;
    s.lineHeight = { value: lh, unit: 'PIXELS' };
    s.letterSpacing = { value: 0, unit: 'PIXELS' };
    textStyles[name] = s;
  }
  const es = await figma.getLocalEffectStylesAsync();
  for (const [name, e] of DATA.effects) {
    const s = es.find((x) => x.name === name) || figma.createEffectStyle();
    s.name = name;
    s.effects = [{ type: 'DROP_SHADOW', color: hex(e.color, e.alpha), offset: { x: e.x, y: e.y }, radius: e.blur, spread: e.spread, visible: true, blendMode: 'NORMAL' }];
    effectStyles[name] = s;
  }
}


/* ───────── 가이드 보드 (카테고리 머리띠 + 왼쪽 이름 칸 + 오른쪽 예시) ───────── */
const BOARD_W = 1600;
const BODY = new Map(); // 보드 id → Body 프레임 (Figma 노드에는 속성을 붙일 수 없어요)
const bodyOf = (b) => BODY.get(b.id);
async function board(title) {
  const b = AL('Guide/' + title, { fill: 'neutral/0', w: BOARD_W });
  const band = add(b, AL('Header', { dir: 'H', pad: ['space/32', 'space/48'], fill: 'color/action/primary' }), { fillW: true });
  add(band, await T(title, 'display/lg', 'color/action/on-primary', { name: 'Title' }));
  const body = add(b, AL('Body', { gap: 'space/48', pad: ['space/48', 'space/48', 'space/64', 'space/48'] }), { fillW: true });
  BODY.set(b.id, body);
  return b;
}
async function subtitle(b, text) {
  const t = add(bodyOf(b), await T(text, 'heading/lg', 'color/text/primary', { name: 'Subtitle' }));
  return t;
}
/** 한 줄: 왼쪽 이름(200) + 오른쪽 내용 */
async function row(b, label, content, note) {
  const r = add(bodyOf(b), AL('Row/' + label, { dir: 'H', gap: 'space/48', cross: 'MIN' }), { fillW: true });
  const l = add(r, AL('Label', { gap: 'space/4' }));
  l.resize(200, 10); l.counterAxisSizingMode = 'FIXED';
  const lt = add(l, await T(label, 'label/md', 'color/text/primary', { name: 'Name' }), { fillW: true }); lt.textAutoResize = 'HEIGHT';
  if (note) { const n = add(l, await T(note, 'caption/sm', 'color/text/secondary', { name: 'Note' }), { fillW: true }); n.textAutoResize = 'HEIGHT'; }
  add(r, content);
  return r;
}
async function wrapRow(b, label, nodes, gap = 'space/16', note) {
  const c = AL('Items', { dir: 'H', gap, w: BOARD_W - 96 - 200 - 48 });
  c.layoutWrap = 'WRAP';
  bind(c, 'counterAxisSpacing', gap);
  for (const n of nodes) add(c, n);
  return row(b, label, c, note);
}

/* ───────── 5. Foundations ───────── */
async function buildCover() {
  const f = AL('Cover', { gap: 'space/24', pad: ['space/64'], fill: 'color/bg/default', radius: 'radius/xl', w: 1200 });
  add(f, await T('냉장고 다이어리', 'display/lg'));
  add(f, await T('fridge-diary · Design System v1.0', 'heading/sm', 'color/text/secondary'));
  add(f, await T('Tokens → Styles → Components → Patterns → Screens → Prototype', 'body/lg', 'color/text/accent'));
  const row = add(f, AL('stickers', { dir: 'H', gap: 'space/16' }));
  for (const k of ['tofu', 'egg', 'kimchi', 'milk', 'carrot', 'apple', 'cheese']) if (assets.stickers[k]) add(row, sized(assets.stickers[k].createInstance(), 72));
  await place('cover', null, f);
}
async function swatch(name, sub, varName, w = 168) {
  const c = AL(name, { gap: 'space/8', w });
  const r = add(c, rect('swatch', w, 72, null));
  r.fills = [paint(varName)];
  r.cornerRadius = 12;
  stroke(r, 'color/border/default');
  add(c, await T(name, 'label/sm'), { fillW: true });
  if (sub) add(c, await T(sub, 'caption/sm', 'color/text/secondary'), { fillW: true });
  return c;
}
async function buildFoundations() {
  // Color System
  const cs = await board('Color System');
  await subtitle(cs, 'Primitive');
  const fams = [...new Set(DATA.prims.map(([n]) => n.split('/')[0]))];
  for (const fam of fams) {
    const items = [];
    for (const [n, h] of DATA.prims.filter(([n]) => n.startsWith(fam + '/'))) items.push(await swatch(n, h, n, 112));
    await wrapRow(cs, fam[0].toUpperCase() + fam.slice(1), items, 'space/12', fam === 'neutral' || fam === 'cream' ? '★ 앱 실측값 포함' : null);
  }
  await subtitle(cs, 'Semantic');
  const groups = [['Background', 'color/bg/'], ['Action', 'color/action/'], ['Text', 'color/text/'], ['Border', 'color/border/'], ['Status', 'color/status/'], ['Storage', 'color/storage/'], ['Selection', 'color/selection/']];
  for (const [g, pre] of groups) {
    const items = [];
    for (const [n, l] of DATA.sem.filter(([n]) => n.startsWith(pre))) items.push(await swatch(n.replace(pre, ''), '→ ' + l, n, 160));
    await wrapRow(cs, g, items, 'space/16', pre.slice(0, -1));
  }
  await subtitle(cs, 'Fridge Appearance');
  const fr = [];
  for (const [n, p] of DATA.fridge) fr.push(await swatch(n.replace('fridge/', ''), '→ ' + p, n, 112));
  await wrapRow(cs, 'Fridge', fr, 'space/12', '냉장고 외관 전용');
  await place('foundations', null, cs);

  // Typography
  const ty = await board('Typography');
  await subtitle(ty, 'Typeface');
  const faces = [];
  for (const w of [400, 500, 600, 700]) {
    const c = AL('face', { gap: 'space/8', pad: ['space/24'], fill: 'color/bg/surface', radius: 'radius/md' });
    c.resize(200, 10); c.counterAxisSizingMode = 'FIXED';
    add(c, await T(FONT, w === 700 ? 'heading/md' : w === 600 ? 'heading/sm' : 'body/lg'));
    add(c, await T(String(w), 'caption/sm', 'color/text/secondary'));
    faces.push(c);
  }
  await wrapRow(ty, '한글 · 숫자', faces, 'space/16', 'Pretendard');
  await subtitle(ty, 'Type Scale');
  for (const [n, sz, lh, w] of DATA.type) {
    const c = AL('sample', { dir: 'H', gap: 'space/24' });
    add(c, await T('신선한 두부 1모 · 소비기한 D-2', n));
    await row(ty, n, c, `${sz} / ${lh} · ${w}`);
  }
  await place('foundations', null, ty);

  // Layout
  const ly = await board('Layout');
  await subtitle(ly, 'Spacing');
  const sp = AL('Spacing', { gap: 'space/12' });
  for (const [n] of DATA.dims.filter(([n]) => n.startsWith('space/') && n !== 'space/0')) {
    const r = add(sp, AL(n, { dir: 'H', gap: 'space/16' }));
    const l = add(r, await T(n, 'caption/sm', 'color/text/secondary')); l.resize(90, l.height); l.textAutoResize = 'HEIGHT';
    const b = add(r, rect('bar', 10, 16, 'color/action/primary')); bind(b, 'width', n);
  }
  await row(ly, 'Space', sp, '화면 좌우 20 · 카드 안 16 · 섹션 사이 24');
  const rd = [];
  for (const [n] of DATA.dims.filter(([n]) => n.startsWith('radius/'))) {
    const c = AL(n, { gap: 'space/8', cross: 'CENTER' });
    const b = add(c, rect('shape', 72, 72, 'color/selection/bg')); radius(b, n); stroke(b, 'color/selection/border');
    add(c, await T(n.replace('radius/', ''), 'caption/sm', 'color/text/secondary'));
    rd.push(c);
  }
  await subtitle(ly, 'Radius · Effect');
  await wrapRow(ly, 'Radius', rd, 'space/24');
  const fx = [];
  for (const [n] of DATA.effects) {
    const c = AL(n, { gap: 'space/12', cross: 'CENTER' });
    const b = add(c, rect('box', 120, 80, 'color/bg/surface')); b.cornerRadius = 16; await b.setEffectStyleIdAsync(effectStyles[n].id);
    add(c, await T(n, 'caption/sm', 'color/text/secondary'));
    fx.push(c);
  }
  await wrapRow(ly, 'Effect', fx, 'space/40');
  await subtitle(ly, 'Mobile Frame');
  const fm = AL('frame', { gap: 'space/8' });
  add(fm, await T('402 × 874 (iPhone 17 Pro) · mini 375 확인', 'body/lg'));
  add(fm, await T('상태 표시줄 54 · TopBar 52 · 하단 탭 64(+홈 인디케이터 24) · BottomBar 버튼 56', 'body/md', 'color/text/secondary'));
  await row(ly, 'Frame', fm);
  await place('foundations', null, ly);
}

/* ───────── 6. 그래픽 에셋 (아이콘 · 스티커 · 냉장고 렌더) ───────── */
const assets = { icons: {}, stickers: {}, renders: {}, vats: {} };
function imageFill(node, b64, mode = 'FIT') {
  const img = figma.createImage(figma.base64Decode(b64));
  node.fills = [{ type: 'IMAGE', imageHash: img.hash, scaleMode: mode }];
  return node;
}
async function buildAssets() {
  // 아이콘: Lucide (선 굵기 1.75) → 컴포넌트
  const ib = AL('Icons', { dir: 'H', gap: 'space/24', w: 1256 });
  ib.layoutWrap = 'WRAP';
  bind(ib, 'counterAxisSpacing', 'space/24');
  for (const [name, svg] of DATA.icons) {
    const fr = figma.createNodeFromSvg(svg);
    const c = figma.createComponent();
    c.name = 'Icon/' + name;
    c.resize(24, 24);
    c.fills = [];
    for (const ch of fr.children.slice()) { c.appendChild(ch); ch.constraints = { horizontal: 'SCALE', vertical: 'SCALE' }; }
    fr.remove();
    iconColor(c, 'color/text/primary');
    c.description = 'Lucide · strokeWidth 1.75 · 24px';
    add(ib, c);
    assets.icons[name] = c;
  }
  // 스티커: 투명 PNG → 컴포넌트 (Ingredient/Sticker의 Asset으로 교체 가능)
  const sb = AL('Stickers', { dir: 'H', gap: 'space/24', w: 1256 });
  sb.layoutWrap = 'WRAP';
  bind(sb, 'counterAxisSpacing', 'space/24');
  for (const [name, b64] of DATA.stickers) {
    const c = figma.createComponent();
    c.name = 'Sticker/' + name;
    c.resize(96, 96);
    imageFill(c, b64);
    c.description = '기본 스티커 · 투명 PNG';
    add(sb, c);
    assets.stickers[name] = c;
  }
  // 냉장고 3D 렌더 (Figma는 3D 엔진이 아니라서 상태별 렌더 이미지로 표현)
  const rb = AL('Fridge Renders', { dir: 'H', gap: 'space/24', w: 1256 });
  rb.layoutWrap = 'WRAP';
  bind(rb, 'counterAxisSpacing', 'space/24');
  for (const [name, b64, w, h] of DATA.renders) {
    const c = figma.createComponent();
    c.name = 'Render/' + name;
    c.resize(280, Math.round((280 * h) / w));
    imageFill(c, b64, 'FILL');
    c.description = '3D 렌더 · 투명 PNG · 12장 모두 같은 틀이라 바꿔 끼우면 위치가 맞아요 (실제 3D는 React Three Fiber)';
    add(rb, c);
    assets.renders[name] = c;
  }
  // 밧드 (요리할 재료를 올려 두는 스테인리스 쟁반)
  const vb = AL('Vat', { dir: 'H', gap: 'space/24', cross: 'MAX' });
  for (const [name, b64, w, h] of DATA.vats) {
    const c = figma.createComponent();
    c.name = 'Vat/' + name;
    const W = name === 'Top' ? 362 : 300;
    c.resize(W, Math.round((W * h) / w));
    imageFill(c, b64, 'FILL');
    c.description = name === 'Top' ? '밧드 · 위에서 · 바닥 = 가로 10~89% · 세로 25~75% (스티커를 이 안에)' : '밧드 · 비스듬히 (참고용)';
    add(vb, c);
    assets.vats[name] = c;
  }
  const g = await board('Graphic Assets');
  await row(g, 'Icon', ib, 'Lucide · 선 1.75 · 24');
  await row(g, 'Sticker', sb, `기본 ${DATA.stickers.length}종 · 투명 PNG`);
  await row(g, 'Vat', vb, '위에서 · 비스듬히 · 투명 PNG');
  await row(g, 'Fridge Render', rb, '왼쪽 · 정면 · 오른쪽 × 닫힘 · 냉동 열림 · 냉장 열림 · 모두 열림');
  await place('assets', null, g);
}
function icon(name, size = 24, color = 'color/text/primary') {
  const i = assets.icons[name].createInstance();
  i.resize(size, size);
  iconColor(i, color);
  return i;
}

/* ───────── 7. 컴포넌트 ───────── */
const C = {};
function combine(comps, name, o = {}) {
  const page = figma.currentPage;
  const set = figma.combineAsVariants(comps, page);
  set.name = name;
  set.layoutMode = o.dir === 'V' ? 'VERTICAL' : 'HORIZONTAL';
  set.layoutWrap = o.dir === 'V' ? 'NO_WRAP' : 'WRAP';
  set.itemSpacing = 24;
  if (o.dir !== 'V') set.counterAxisSpacing = 24;
  set.paddingTop = set.paddingBottom = set.paddingLeft = set.paddingRight = 32;
  if (o.dir === 'V') { set.counterAxisSizingMode = 'FIXED'; set.resize(o.w || 1200, set.height); set.primaryAxisSizingMode = 'AUTO'; }
  else { set.primaryAxisSizingMode = 'FIXED'; set.resize(o.w || 1200, set.height); set.counterAxisSizingMode = 'AUTO'; }
  set.fills = [paint('color/bg/default')];
  set.strokes = [{ type: 'SOLID', color: hex('#9747FF') }];
  set.dashPattern = [6, 4];
  set.cornerRadius = 16;
  if (o.desc) set.description = o.desc;
  return set;
}
function comp(name, frame) {
  const c = figma.createComponentFromNode(frame);
  c.name = name;
  return c;
}
/** 변형 안의 자기 레이어만 (다른 컴포넌트 인스턴스 속은 제외) */
function own(v, pred) {
  return v.findAll(pred).filter((n) => { for (let p = n.parent; p && p !== v; p = p.parent) if (p.type === 'INSTANCE') return false; return true; });
}
/** 속성 연결: Text · Boolean · Instance swap */
function propText(set, label, def, match) {
  const key = set.addComponentProperty(label, 'TEXT', def);
  for (const v of set.children) for (const n of own(v, (x) => x.type === 'TEXT' && x.name === match)) n.componentPropertyReferences = Object.assign({}, n.componentPropertyReferences, { characters: key });
  return key;
}
function propBool(set, label, def, match) {
  const key = set.addComponentProperty(label, 'BOOLEAN', def);
  for (const v of set.children) for (const n of own(v, (x) => x.name === match)) n.componentPropertyReferences = Object.assign({}, n.componentPropertyReferences, { visible: key });
  return key;
}
function propSwap(set, label, defComp, match, preferred) {
  const key = set.addComponentProperty(label, 'INSTANCE_SWAP', defComp.id, preferred ? { preferredValues: preferred.map((c) => ({ type: 'COMPONENT', key: c.key })) } : undefined);
  for (const v of set.children) for (const n of own(v, (x) => x.type === 'INSTANCE' && x.name === match)) n.componentPropertyReferences = Object.assign({}, n.componentPropertyReferences, { mainComponent: key });
  return key;
}
const iconList = () => Object.values(assets.icons);

async function buildButton() {
  const comps = [];
  const types = { Primary: ['color/action/primary', 'color/action/on-primary'], Secondary: ['color/action/secondary', 'color/action/on-secondary'], Ghost: ['color/action/ghost', 'color/text/primary'], Danger: ['color/action/ghost', 'color/text/danger'] };
  const sizes = { SM: ['size/button/sm', 'label/md', 16, 'radius/md'], MD: ['size/button/md', 'label/md', 20, 'radius/control'], LG: ['size/button/lg', 'title/md', 20, 'radius/control'] };
  for (const [ty, [bg, fg]] of Object.entries(types)) for (const [sz, [h, ts, is, rv]] of Object.entries(sizes)) for (const st of ['Default', 'Pressed', 'Disabled']) {
    const f = AL('b', { dir: 'H', gap: 'space/8', pad: [null, sz === 'SM' ? 'space/12' : 'space/20'], fill: ty === 'Primary' && st === 'Pressed' ? 'color/action/primary-pressed' : bg, radius: rv, hVar: h, main: 'CENTER' });
    f.counterAxisSizingMode = 'FIXED';
    const ic = add(f, icon('plus', is, fg)); ic.name = 'Icon';
    add(f, await T('버튼', ts, fg, { name: 'Label' }));
    if (st === 'Disabled') f.opacity = 0.4;
    if (st === 'Pressed' && ty !== 'Primary') f.opacity = 0.85;
    comps.push(comp(`Type=${ty}, Size=${sz}, State=${st}`, f));
  }
  const set = combine(comps, 'Button', { desc: '주요 버튼. 화면에서는 가로 Fill container로 써요. Disabled = 투명도 40%, Pressed = primary-pressed 또는 85%.' });
  propText(set, 'Label', '버튼', 'Label');
  propBool(set, 'Show icon', false, 'Icon');
  propSwap(set, 'Icon', assets.icons['plus'], 'Icon', iconList());
  C.Button = set;
  return set;
}
async function buildTextField() {
  const comps = [];
  for (const st of ['Default', 'Focused', 'Error', 'Disabled']) {
    const f = AL('f', { gap: 'space/6', w: 320 });
    add(f, await T('이름', 'label/sm', 'color/text/secondary', { name: 'Label' }));
    const box = add(f, AL('Box', { dir: 'H', gap: 'space/8', pad: [null, 'space/16'], fill: 'color/bg/default', radius: 'radius/md', hVar: 'size/field', stroke: st === 'Default' || st === 'Disabled' ? 'color/border/default' : st === 'Focused' ? 'color/selection/border' : 'color/status/danger', strokeW: st === 'Default' || st === 'Disabled' ? 'stroke/default' : 'stroke/emphasis' }), { fillW: true });
    box.counterAxisSizingMode = 'FIXED';
    const v = add(box, await T('두부', 'body/lg', 'color/text/primary', { name: 'Value' }), { grow: true });
    v.textAutoResize = 'HEIGHT';
    const err = add(f, await T('이름을 입력해 주세요', 'caption/sm', 'color/text/danger', { name: 'Error' }));
    err.visible = st === 'Error';
    if (st === 'Disabled') f.opacity = 0.4;
    comps.push(comp(`State=${st}`, f));
  }
  const set = combine(comps, 'TextField', { desc: 'Label + 입력 상자. 화면에서는 Fill container. Error 문구는 Error 상태에서만 보여요.' });
  propText(set, 'Label', '이름', 'Label');
  propText(set, 'Value', '두부', 'Value');
  propText(set, 'Error text', '이름을 입력해 주세요', 'Error');
  C.TextField = set;
}
async function buildChip() {
  const comps = [];
  for (const st of ['Default', 'Selected']) {
    const on = st === 'Selected';
    const f = AL('c', { dir: 'H', gap: 'space/6', pad: [null, 'space/12'], fill: on ? 'color/selection/bg' : 'color/bg/default', radius: 'radius/full', hVar: 'size/chip', stroke: on ? 'color/selection/border' : 'color/border/default' });
    f.counterAxisSizingMode = 'FIXED';
    const d = add(f, figma.createEllipse()); d.name = 'Dot'; d.resize(9, 9); fill(d, 'color/action/primary');
    add(f, await T('냉장실 1칸', on ? 'label/md' : 'label/base', on ? 'color/text/accent' : 'color/text/primary', { name: 'Label' }));
    const x = add(f, icon('x', 16, on ? 'color/text/accent' : 'color/text/secondary')); x.name = 'Remove';
    comps.push(comp(`State=${st}`, f));
  }
  const set = combine(comps, 'Chip', { desc: '선택 상태 = 연한 accent 바탕 + accent 테두리·글자. Remove를 켜면 지울 수 있는 칩.' });
  propText(set, 'Label', '냉장실 1칸', 'Label');
  propBool(set, 'Dot', false, 'Dot');
  propBool(set, 'Remove', false, 'Remove');
  C.Chip = set;
}
async function buildSegmented() {
  const comps = [];
  for (const on of [false, true]) {
    const f = AL('s', { dir: 'H', main: 'CENTER', pad: [null, 'space/12'], fill: on ? 'color/selection/bg' : null, radius: 'radius/full' });
    f.resize(110, 36); f.counterAxisSizingMode = 'FIXED';
    add(f, await T('전체 보유', on ? 'label/md' : 'body/md', on ? 'color/text/accent' : 'color/text/secondary', { name: 'Label' }));
    comps.push(comp(`Selected=${on}`, f));
  }
  const item = combine(comps, 'Segmented/Item', { w: 400 });
  propText(item, 'Label', '전체 보유', 'Label');
  C.SegItem = item;
  const comps2 = [];
  for (const i of [0, 1, 2]) {
    const f = AL('seg', { dir: 'H', pad: ['space/2'], fill: 'color/bg/surface', radius: 'radius/full', w: 362 });
    f.paddingTop = f.paddingBottom = f.paddingLeft = f.paddingRight = 3;
    ['고른 재료', '전체 보유', '임박 재료'].forEach((l, k) => { const it = add(f, inst(item, { Selected: String(k === i) }, { Label: l }), { grow: true }); it.name = 'Item ' + (k + 1); });
    comps2.push(comp(`Selected=${i + 1}`, f));
  }
  C.Segmented = combine(comps2, 'Segmented', { dir: 'V', w: 440, desc: '3개 선택지. 화면에서는 Fill container.' });
}
async function buildStatus() {
  const comps = [];
  const kinds = { Normal: ['color/bg/surface', 'color/text/secondary', 'D-12', false], Soon: ['color/status/danger-bg', 'color/status/danger', 'D-2', true], Expired: ['color/status/danger-bg', 'color/status/danger', '3일 지남', true], Unknown: [null, 'color/text/secondary', '기한 없음', false] };
  for (const [k, [bg, fg, label, warn]] of Object.entries(kinds)) {
    const f = AL('e', { dir: 'H', gap: 'space/2', pad: [null, bg ? 'space/8' : null], fill: bg, radius: 'radius/full', hVar: 'size/pill' });
    f.counterAxisSizingMode = 'FIXED';
    if (warn) { const i = add(f, icon('triangle-alert', 12, fg)); i.name = 'Icon'; }
    add(f, await T(label, warn ? 'caption/strong' : 'caption/sm', fg, { name: 'Label' }));
    comps.push(comp(`State=${k}`, f));
  }
  const set = combine(comps, 'Status/Expiration', { desc: '색만으로 구분하지 않게 아이콘 + 글자. 임박(Soon)·지남(Expired)은 경고 아이콘.' });
  propText(set, 'Label', 'D-2', 'Label');
  C.Expiry = set;

  const comps2 = [];
  const needs = { Have: ['color/status/success-bg', 'color/status/success', '있음'], Short: ['color/status/danger-bg', 'color/status/danger', '수량 부족'], Check: ['color/status/warning-bg', 'color/status/warning', '단위 확인'], Missing: ['color/status/danger-bg', 'color/status/danger', '없음'], Seasoning: ['color/status/success-bg', 'color/status/success', '양념'] };
  for (const [k, [bg, fg, label]] of Object.entries(needs)) {
    const f = AL('n', { dir: 'H', pad: [null, 'space/8'], fill: bg, radius: 'radius/full', hVar: 'size/pill' });
    f.counterAxisSizingMode = 'FIXED';
    add(f, await T(label, 'caption/strong', fg, { name: 'Label' }));
    comps2.push(comp(`Need=${k}`, f));
  }
  C.Need = combine(comps2, 'Status/Need', { desc: '레시피 재료 상태' });
}
async function buildToggle() {
  const comps = [];
  for (const on of [true, false]) {
    const f = AL('t', { dir: 'H', pad: ['space/2'], fill: on ? 'color/action/primary' : 'color/border/default', radius: 'radius/full', main: on ? 'MAX' : 'MIN' });
    f.resize(51, 31); f.primaryAxisSizingMode = 'FIXED'; f.counterAxisSizingMode = 'FIXED';
    const k = add(f, figma.createEllipse()); k.name = 'Knob'; k.resize(27, 27); fill(k, 'color/action/on-primary');
    await k.setEffectStyleIdAsync(effectStyles['shadow/sticker'].id);
    comps.push(comp(`On=${on}`, f));
  }
  C.Toggle = combine(comps, 'Toggle', { w: 300 });
}
async function buildRow() {
  const comps = [];
  for (const ty of ['Default', 'Value', 'Toggle', 'Danger']) {
    const f = AL('r', { dir: 'H', gap: 'space/12', pad: [null, 'space/16'], fill: 'color/bg/surface', hVar: 'size/row', w: 362 });
    f.counterAxisSizingMode = 'FIXED';
    const ic = add(f, icon('list', 20, ty === 'Danger' ? 'color/text/danger' : 'color/text/secondary')); ic.name = 'Icon';
    const l = add(f, await T('전체 재고 목록', 'body/base', ty === 'Danger' ? 'color/text/danger' : 'color/text/primary', { name: 'Label' }), { grow: true }); l.textAutoResize = 'HEIGHT';
    if (ty === 'Value') add(f, await T('14개', 'body/md', 'color/text/secondary', { name: 'Value' }));
    if (ty === 'Toggle') { const t = add(f, inst(C.Toggle, { On: 'true' })); t.name = 'Toggle'; }
    else { const ch = add(f, icon('chevron-right', 16, 'color/text/secondary')); ch.name = 'Chevron'; }
    const dv = add(f, rect('Divider', 362, 1, 'color/border/default'));
    dv.layoutPositioning = 'ABSOLUTE'; dv.x = 0; dv.y = 49; dv.constraints = { horizontal: 'STRETCH', vertical: 'MAX' };
    comps.push(comp(`Type=${ty}`, f));
  }
  const set = combine(comps, 'List/Row', { dir: 'V', w: 440, desc: '설정·목록 한 줄. 묶음 안에서 마지막 줄은 Divider를 꺼요.' });
  propText(set, 'Label', '전체 재고 목록', 'Label');
  propText(set, 'Value', '14개', 'Value');
  propBool(set, 'Show icon', true, 'Icon');
  propBool(set, 'Divider', true, 'Divider');
  propSwap(set, 'Icon', assets.icons['list'], 'Icon', iconList());
  C.Row = set;
}
async function buildTopBar() {
  const comps = [];
  for (const ty of ['Back', 'Title']) {
    const f = AL('top', { dir: 'H', pad: [null, 'space/8'], fill: 'color/bg/default', hVar: 'size/topbar', w: 402 });
    f.counterAxisSizingMode = 'FIXED';
    const L = add(f, AL('Left', { dir: 'H' })); L.resize(88, 44); L.primaryAxisSizingMode = 'FIXED';
    if (ty === 'Back') { const b = add(L, AL('Back', { dir: 'H', main: 'CENTER' })); b.resize(44, 44); b.primaryAxisSizingMode = b.counterAxisSizingMode = 'FIXED'; add(b, icon('chevron-left', 24)); }
    const mid = add(f, AL('Center', { dir: 'H', main: 'CENTER' }), { grow: true });
    add(mid, await T('재료 넣기', 'title/md', 'color/text/primary', { name: 'Title' }));
    const R = add(f, AL('Right', { dir: 'H', main: 'MAX' })); R.resize(88, 44); R.primaryAxisSizingMode = 'FIXED';
    const rb = add(R, AL('Action', { dir: 'H', pad: [null, 'space/8'], main: 'CENTER' })); rb.resize(60, 44); rb.counterAxisSizingMode = 'FIXED';
    add(rb, await T('저장', 'body/lg', 'color/text/accent', { name: 'Action label' }));
    comps.push(comp(`Type=${ty}`, f));
  }
  const set = combine(comps, 'TopBar', { dir: 'V', w: 480, desc: '상단바 52. 안전 영역(상태 표시줄)은 화면 프레임 padding으로 처리해요.' });
  propText(set, 'Title', '재료 넣기', 'Title');
  propText(set, 'Action', '저장', 'Action label');
  propBool(set, 'Show action', true, 'Action');
  C.TopBar = set;
}
const TABS = [['Fridge', 'refrigerator', '냉장고'], ['Recipes', 'chef-hat', '레시피'], ['Shopping', 'shopping-basket', '장보기'], ['Library', 'book-heart', '보관함']];
async function buildNav() {
  const comps = [];
  for (const on of [true, false]) {
    const f = AL('tab', { gap: 'space/2', cross: 'CENTER', pad: ['space/6', null] });
    f.resize(72, 52); f.counterAxisSizingMode = 'FIXED';
    const i = add(f, icon('refrigerator', 24, on ? 'color/text/accent' : 'color/text/secondary')); i.name = 'Icon';
    add(f, await T('냉장고', on ? 'caption/strong' : 'caption/xs', on ? 'color/text/accent' : 'color/text/secondary', { name: 'Label' }));
    comps.push(comp(`Active=${on}`, f));
  }
  const item = combine(comps, 'Navigation/TabItem', { w: 300 });
  propText(item, 'Label', '냉장고', 'Label');
  propSwap(item, 'Icon', assets.icons['refrigerator'], 'Icon', TABS.map(([, ic]) => assets.icons[ic]));
  C.TabItem = item;
  const comps2 = [];
  for (const [act] of TABS) {
    const f = AL('nav', { dir: 'H', main: 'SPACE_BETWEEN', pad: ['space/4', 'space/16', 'space/24', 'space/16'], fill: 'color/bg/default', w: 402 });
    for (const [k, ic, label] of TABS) {
      const t = add(f, inst(item, { Active: String(k === act) }, { Label: label }));
      t.name = k;
      const sw = Object.keys(t.componentProperties).find((x) => x.startsWith('Icon#'));
      t.setProperties({ [sw]: assets.icons[ic].id });
      iconColor(t, k === act ? 'color/text/accent' : 'color/text/secondary');
    }
    const top = add(f, rect('Border', 402, 1, 'color/border/default'));
    top.layoutPositioning = 'ABSOLUTE'; top.x = 0; top.y = 0; top.constraints = { horizontal: 'STRETCH', vertical: 'MIN' };
    comps2.push(comp(`Active=${act}`, f));
  }
  C.Nav = combine(comps2, 'Navigation/Bottom', { dir: 'V', w: 480, desc: '하단 탭 4개. 홈 인디케이터만큼 아래 padding 24.' });
}
async function buildFabToast() {
  const f = AL('fab', { dir: 'H', main: 'CENTER', fill: 'color/action/primary', radius: 'radius/full', wVar: 'size/fab', hVar: 'size/fab' });
  f.primaryAxisSizingMode = f.counterAxisSizingMode = 'FIXED';
  add(f, icon('plus', 26, 'color/action/on-primary'));
  const c = comp('FAB', f);
  await c.setEffectStyleIdAsync(effectStyles['shadow/overlay'].id);
  c.description = '오른쪽 아래 + 버튼 (재료 넣기). 화면에서 Absolute position, 오른쪽·아래 16.';
  figma.currentPage.appendChild(c);
  C.Fab = c;

  const comps = [];
  for (const undo of [true, false]) {
    const t = AL('toast', { dir: 'H', gap: 'space/12', pad: [null, undo ? 'space/6' : 'space/16', null, 'space/16'], fill: 'color/bg/inverse', radius: 'radius/md' });
    t.resize(200, 44); t.counterAxisSizingMode = 'FIXED';
    add(t, await T('재고에서 뺐어요', 'body/md', 'color/text/inverse', { name: 'Message' }));
    if (undo) { const b = add(t, AL('Undo', { dir: 'H', pad: [null, 'space/8'] })); b.resize(80, 44); b.counterAxisSizingMode = 'FIXED'; add(b, await T('되돌리기', 'label/md', 'color/text/inverse-accent')); }
    comps.push(comp(`Undo=${undo}`, t));
  }
  const set = combine(comps, 'Toast', { w: 520, desc: '되돌리기 알림. 하단 탭 위 96에 가운데 정렬.' });
  propText(set, 'Message', '재고에서 뺐어요', 'Message');
  C.Toast = set;
}
const STICKERS = () => Object.values(assets.stickers);
async function buildSticker() {
  const comps = [];
  for (const st of ['Default', 'Selected', 'Dragging']) {
    const f = AL('st', { dir: 'H', main: 'CENTER' });
    f.resize(72, 72); f.primaryAxisSizingMode = f.counterAxisSizingMode = 'FIXED';
    const a = add(f, sized(assets.stickers['tofu'].createInstance(), st === 'Dragging' ? 72 : 64)); a.name = 'Asset';
    if (st === 'Dragging') { await a.setEffectStyleIdAsync(effectStyles['shadow/overlay'].id); a.rotation = -6; }
    if (st === 'Selected') {
      const ring = add(f, figma.createEllipse()); ring.name = 'Ring'; ring.resize(72, 72); ring.fills = []; stroke(ring, 'color/selection/border', 'stroke/emphasis'); ring.dashPattern = [4, 4];
      ring.layoutPositioning = 'ABSOLUTE'; ring.x = 0; ring.y = 0;
      const b = add(f, AL('Check', { dir: 'H', main: 'CENTER', fill: 'color/action/primary', radius: 'radius/full' })); b.resize(20, 20); b.primaryAxisSizingMode = b.counterAxisSizingMode = 'FIXED';
      add(b, icon('check', 12, 'color/action/on-primary'));
      b.layoutPositioning = 'ABSOLUTE'; b.x = 52; b.y = 0;
    }
    const e = add(f, figma.createEllipse()); e.name = 'Expiry dot'; e.resize(12, 12); fill(e, 'color/status/danger'); stroke(e, 'color/bg/default', 'stroke/emphasis');
    e.layoutPositioning = 'ABSOLUTE'; e.x = 2; e.y = 2;
    comps.push(comp(`State=${st}`, f));
  }
  const set = combine(comps, 'Ingredient/Sticker', { w: 400, desc: '3D 공간에 놓이는 2D 스티커. Asset을 바꿔 재료를 정해요. Selected = 고르기 모드에서 바구니에 담긴 상태.' });
  propSwap(set, 'Asset', assets.stickers['tofu'], 'Asset', STICKERS());
  propBool(set, 'Expiry dot', false, 'Expiry dot');
  C.Sticker = set;
}
async function buildLotRow() {
  const comps = [];
  for (const st of ['Default', 'Selected']) for (const picked of [false, true]) {
    const on = st === 'Selected';
    const f = AL('lot', { dir: 'H', gap: 'space/12', pad: [null, 'space/12'], fill: on ? 'color/selection/bg' : null, radius: 'radius/md', w: 362 });
    f.resize(362, 60); f.counterAxisSizingMode = 'FIXED';
    const pic = add(f, AL('Sticker', { dir: 'H' })); pic.resize(42, 42); pic.primaryAxisSizingMode = pic.counterAxisSizingMode = 'FIXED';
    const a = add(pic, sized(assets.stickers['tofu'].createInstance(), 42)); a.name = 'Asset';
    if (picked) {
      const b = add(pic, AL('Picked', { dir: 'H', main: 'CENTER', fill: 'color/action/primary', radius: 'radius/full' })); b.resize(18, 18); b.primaryAxisSizingMode = b.counterAxisSizingMode = 'FIXED';
      add(b, icon('check', 12, 'color/action/on-primary'));
      b.layoutPositioning = 'ABSOLUTE'; b.x = 28; b.y = -4;
    }
    const mid = add(f, AL('Text', { gap: 'space/2' }), { grow: true });
    add(mid, await T('두부', 'label/md', on ? 'color/text/accent' : 'color/text/primary', { name: 'Name' }));
    add(mid, await T('1모 · 냉장실 · 가운데 선반', 'caption/sm', 'color/text/secondary', { name: 'Meta' }));
    const ex = add(f, inst(C.Expiry, { State: 'Soon' })); ex.name = 'Expiration';
    if (!on) { const dv = add(f, rect('Divider', 362, 1, 'color/border/default')); dv.layoutPositioning = 'ABSOLUTE'; dv.x = 0; dv.y = 59; dv.constraints = { horizontal: 'STRETCH', vertical: 'MAX' }; }
    comps.push(comp(`State=${st}, Picked=${picked}`, f));
  }
  const set = combine(comps, 'Ingredient/Card', { w: 900, desc: '재고 한 줄 (목록 · 칸 패널 공용). 이름 · 수량 · 위치 · 소비기한.' });
  propText(set, 'Name', '두부', 'Name');
  propText(set, 'Meta', '1모 · 냉장실 · 가운데 선반', 'Meta');
  propSwap(set, 'Asset', assets.stickers['tofu'], 'Asset', STICKERS());
  C.Lot = set;
}
async function buildRecipeCard() {
  const comps = [];
  for (const m of ['Ready', 'Missing']) {
    const f = AL('rc', { dir: 'H', gap: 'space/12', pad: ['space/12'], fill: 'color/bg/surface', radius: 'radius/lg', w: 362 });
    const th = add(f, AL('Image', { dir: 'H', main: 'CENTER', fill: m === 'Ready' ? 'fridge/body/butter' : 'fridge/body/cherry', radius: 'radius/control', wVar: 'size/sticker/card', hVar: 'size/sticker/card' }));
    th.primaryAxisSizingMode = th.counterAxisSizingMode = 'FIXED';
    const a = add(th, sized(assets.stickers[m === 'Ready' ? 'egg' : 'kimchi'].createInstance(), 52)); a.name = 'Image asset';
    const t = add(f, AL('Text', { gap: 'space/2' }), { grow: true });
    add(t, await T(m === 'Ready' ? '달걀말이' : '김치찌개', 'heading/sm', 'color/text/primary', { name: 'Title' }));
    const meta = add(t, AL('Meta', { dir: 'H', gap: 'space/4' }));
    add(meta, icon('clock', 13, 'color/text/secondary'));
    add(meta, await T(m === 'Ready' ? '15분 · 쉬움 · 2인분' : '30분 · 쉬움 · 2인분', 'caption/sm', 'color/text/secondary', { name: 'Time' }));
    const match = add(t, AL('Match', { dir: 'H', gap: 'space/4' }));
    add(match, await T('고른 재료 1/1', 'caption/strong', 'color/text/accent', { name: 'Selected match' }));
    add(match, await T(m === 'Ready' ? '· 필수 재료 3/3 있음' : '· 필수 재료 1/5 있음', 'caption/sm', 'color/text/primary', { name: 'Required' }));
    add(t, await T(m === 'Ready' ? '지금 바로 만들 수 있어요' : '김치(확인) · 돼지고기 · 양파 · 마늘', m === 'Ready' ? 'caption/strong' : 'caption/sm', m === 'Ready' ? 'color/text/accent' : 'color/text/danger', { name: 'Missing' }));
    comps.push(comp(`Match=${m}`, f));
  }
  const set = combine(comps, 'Recipe/Card', { w: 820, desc: '레시피 결과 카드. 사진 대신 재료 스티커 + 색 바탕.' });
  propText(set, 'Title', '달걀말이', 'Title');
  propText(set, 'Time', '15분 · 쉬움 · 2인분', 'Time');
  propText(set, 'Missing', '지금 바로 만들 수 있어요', 'Missing');
  propBool(set, 'Selected match', true, 'Selected match');
  propSwap(set, 'Image', assets.stickers['egg'], 'Image asset', STICKERS());
  C.RecipeCard = set;
}
/** 밧드 위에 스티커 놓기 (앱 vat.tsx와 같은 바닥 영역) */
function vatFrame(names, W = 362, name = 'Vat') {
  const H = Math.round((W * 422) / 900);
  const f = figma.createFrame(); f.name = name; f.resize(W, H); f.fills = []; f.clipsContent = false;
  const v = assets.vats.Top.createInstance(); f.appendChild(v); v.name = 'Vat image'; v.resize(W, H); v.x = 0; v.y = 0;
  const fx = W * 0.1, fy = H * 0.25, fw = W * 0.79, fh = H * 0.5;
  const n = names.length;
  if (!n) return f;
  const rows = n > 6 ? 2 : 1, per = Math.ceil(n / rows);
  const size = Math.round(Math.max(26, Math.min(fh * (rows > 1 ? 0.46 : 0.8), (fw - 8) / per - 6)));
  names.forEach((nm, i) => {
    const r = Math.floor(i / per), c = i % per, inRow = Math.min(per, n - r * per);
    const a = sized(assets.stickers[nm].createInstance(), size); f.appendChild(a); a.name = 'Sticker';
    const rowW = inRow * size + (inRow - 1) * 4;
    a.x = Math.round(fx + (fw - rowW) / 2 + c * (size + 4));
    a.y = Math.round(fy + (fh - rows * size - (rows - 1) * 4) / 2 + r * (size + 4));
    a.rotation = ((i * 37) % 17) - 8;
  });
  return f;
}
async function buildVat() {
  const comps = [];
  for (const st of ['Empty', 'Filled']) {
    const f = AL('vat', { gap: 'space/12', w: 362 });
    add(f, await T(st === 'Filled' ? '밧드 · 5' : '밧드', 'label/sm', 'color/text/secondary', { name: 'Count' }));
    add(f, vatFrame(st === 'Filled' ? ['tofu', 'greenonion', 'kimchi', 'pork', 'onion'] : []));
    const btns = add(f, AL('Actions', { dir: 'H', gap: 'space/8' }), { fillW: true });
    for (const [l, ic] of [['냉장고에서 고르기', 'refrigerator'], ['목록에서 고르기', 'list']]) {
      const b = add(btns, inst(C.Button, { Type: 'Ghost', Size: 'SM', State: 'Default' }, { Label: l, 'Show icon': true }), { grow: true });
      b.name = l;
      const sw = Object.keys(b.componentProperties).find((x) => x.startsWith('Icon#'));
      b.setProperties({ [sw]: assets.icons[ic].id });
    }
    comps.push(comp(`State=${st}`, f));
  }
  C.Vat = combine(comps, 'Recipe/Vat', { w: 820, desc: '밧드: 고른 재료 스티커가 바닥 위에 놓여요 (누르면 빠짐). 많으면 두 줄 · +N.' });
}
/** 레시피 종이의 재료 한 칸: 스티커를 개수만큼 겹쳐 놓기. 없는 재료는 흐리게 */
async function buildSheetItem() {
  const comps = [];
  for (const need of ['Have', 'Missing']) for (const n of [1, 2, 3]) {
    const f = AL('item', { gap: 'space/6', pad: ['space/4', null] , w: 159 });
    const pics = add(f, figma.createFrame(), { fillW: true }); pics.name = 'Stickers'; pics.resize(159, 52); pics.fills = []; pics.clipsContent = false;
    const size = n === 1 ? 52 : n === 2 ? 44 : 36;
    for (let i = 0; i < n; i++) {
      const a = sized(assets.stickers['tofu'].createInstance(), size); pics.appendChild(a); a.name = 'Asset';
      a.x = i * size * 0.75; a.y = 52 - size; a.rotation = ((i * 31) % 13) - 6;
      if (need === 'Missing') a.opacity = 0.3;
    }
    const lb = add(f, AL('Label', { gap: 'space/2' }));
    add(lb, await T('두부 0.5모', 'caption/strong', 'color/text/primary', { name: 'Name' }));
    if (need === 'Missing') add(lb, await T('없음', 'caption/strong', 'color/text/danger', { name: 'Tag' }));
    comps.push(comp(`Need=${need}, Count=${n}`, f));
  }
  const set = combine(comps, 'Recipe/SheetItem', { w: 820, desc: '레시피 종이의 재료 칸. 개수만큼 스티커(최대 4 + ×N). 냉장고에 없으면 흐리게 + 없음.' });
  propText(set, 'Name', '두부 0.5모', 'Name');
  propText(set, 'Tag', '없음', 'Tag');
  propSwap(set, 'Asset', assets.stickers['tofu'], 'Asset', STICKERS());
  C.SheetItem = set;
}
async function buildSheetSeasoning() {
  const f = AL('season', { dir: 'H', gap: 'space/6', w: 104 });
  const a = add(f, sized(assets.stickers['soysauce'].createInstance(), 32)); a.name = 'Asset';
  const t = add(f, AL('Text', { gap: 0 }), { grow: true });
  add(t, await T('간장', 'caption/strong', 'color/text/primary', { name: 'Name' }));
  add(t, await T('1큰술', 'caption/sm', 'color/text/secondary', { name: 'Amount' }));
  const c = comp('Recipe/SheetSeasoning', f);
  figma.currentPage.appendChild(c);
  c.description = '레시피 종이 맨 아래 양념 칸 (3칸씩).';
  for (const [k, d, m] of [['Name', '간장', 'Name'], ['Amount', '1큰술', 'Amount']]) {
    const key = c.addComponentProperty(k, 'TEXT', d);
    c.findOne((x) => x.type === 'TEXT' && x.name === m).componentPropertyReferences = { characters: key };
  }
  const key = c.addComponentProperty('Asset', 'INSTANCE_SWAP', assets.stickers['soysauce'].id);
  a.componentPropertyReferences = { mainComponent: key };
  C.SheetSeasoning = c;
}
async function buildBottomBar() {
  const f = AL('bb', { gap: 'space/6', pad: ['space/12', 'space/20', 'space/24', 'space/20'], fill: 'color/bg/default', w: 402 });
  add(f, inst(C.Button, { Type: 'Primary', Size: 'LG', State: 'Default' }, { Label: '저장' }), { fillW: true });
  const c = comp('BottomBar', f);
  c.description = '하단 고정 버튼 자리. 키보드가 올라와도 따라 올라가지 않아요.';
  figma.currentPage.appendChild(c);
  C.BottomBar = c;
}
async function buildViewport() {
  const comps = [];
  for (const st of ['Closed', 'Open', 'Loading', 'Error']) {
    const f = AL('vp', { gap: 'space/12', main: 'CENTER', cross: 'CENTER', fill: 'color/bg/canvas', w: 402 });
    f.resize(402, 540); f.primaryAxisSizingMode = 'FIXED';
    if (st === 'Closed' || st === 'Open') {
      const r = add(f, assets.renders[st === 'Closed' ? 'right-closed' : 'front-all-open'].createInstance()); r.name = 'Render';
      const s = 500 / r.height; r.resize(r.width * s, 500);
    } else if (st === 'Loading') {
      const sp = add(f, figma.createEllipse()); sp.name = 'Spinner'; sp.resize(32, 32); sp.fills = []; stroke(sp, 'color/action/primary', 'stroke/sticker'); sp.arcData = { startingAngle: 0, endingAngle: 4.5, innerRadius: 1 };
    } else {
      add(f, icon('triangle-alert', 32, 'color/text/danger'));
      add(f, await T('냉장고를 불러오지 못했어요', 'label/md'));
      add(f, inst(C.Button, { Type: 'Ghost', Size: 'SM', State: 'Default' }, { Label: '다시 시도' }));
    }
    comps.push(comp(`State=${st}`, f));
  }
  C.Viewport = combine(comps, 'Fridge/Viewport', { w: 1000, desc: '3D 영역 자리. 실제 3D(React Three Fiber)는 개발에서 구현하고, Figma는 상태별 렌더 이미지로 표현해요.' });
}
async function buildZonePanel() {
  const f = AL('panel', { gap: 'space/8', pad: ['space/12', 'space/20'], fill: 'color/bg/default', w: 402 });
  const head = add(f, AL('Head', { dir: 'H', gap: 'space/8' }), { fillW: true });
  add(head, await T('위 선반', 'heading/sm', 'color/text/primary', { name: 'Zone' }));
  const n = add(head, await T('1개', 'caption/sm', 'color/text/secondary', { name: 'Count' }), { grow: true }); n.textAutoResize = 'HEIGHT';
  add(head, icon('chevron-down', 20, 'color/text/secondary'));
  add(f, inst(C.Lot, { State: 'Default', Picked: 'false' }, { Name: '소시지', Meta: '6개 · 가운데' }), { fillW: true });
  const c = comp('Fridge/ZonePanel', f);
  c.description = '바텀시트 대신 쓰는 하단 고정 칸 패널 (선반 확대 화면). 접기/펼치기는 화살표.';
  figma.currentPage.appendChild(c);
  C.ZonePanel = c;
}
async function buildEmpty() {
  const f = AL('empty', { gap: 'space/12', cross: 'CENTER', pad: ['space/40', 'space/20'], w: 362 });
  const i = add(f, icon('search', 32, 'color/text/secondary')); i.name = 'Icon';
  add(f, await T('맞는 레시피가 없어요', 'heading/sm', 'color/text/primary', { name: 'Title', center: true }));
  const d = add(f, await T('조건을 조금 풀어 볼까요', 'body/md', 'color/text/secondary', { name: 'Description', center: true })); d.visible = false;
  add(f, inst(C.Button, { Type: 'Ghost', Size: 'SM', State: 'Default' }, { Label: '없는 재료도 포함' }), { fillW: false });
  const c = comp('Type=Default', f);
  const set = combine([c], 'EmptyState', { w: 500 });
  propText(set, 'Title', '맞는 레시피가 없어요', 'Title');
  propText(set, 'Description', '조건을 조금 풀어 볼까요', 'Description');
  propBool(set, 'Show description', false, 'Description');
  propSwap(set, 'Icon', assets.icons['search'], 'Icon', iconList());
  set.description = '빈 상태 · 오류. 화면 규칙상 설명 문장은 기본으로 꺼 둬요.';
  C.Empty = set;
}
async function buildQty() {
  const f = AL('qty', { dir: 'H', gap: 'space/12', w: 362 });
  const btn = async (ic) => { const b = AL(ic, { dir: 'H', main: 'CENTER', fill: 'color/bg/surface', radius: 'radius/full', wVar: 'size/button/md', hVar: 'size/button/md' }); b.primaryAxisSizingMode = b.counterAxisSizingMode = 'FIXED'; add(b, icon(ic, 20)); return b; };
  add(f, await btn('minus'));
  const mid = add(f, AL('Value', { dir: 'H', gap: 'space/8', main: 'CENTER', pad: ['space/8', null] }), { grow: true });
  add(mid, await T('1', 'display/lg', 'color/text/primary', { name: 'Qty' }));
  add(mid, await T('모', 'body/lg', 'color/text/secondary', { name: 'Unit' }));
  add(f, await btn('plus'));
  const ln = add(mid, rect('Underline', 200, 2, 'color/selection/border')); ln.layoutPositioning = 'ABSOLUTE';
  ln.x = 0; ln.y = mid.height - 2; ln.resize(mid.width, 2); ln.constraints = { horizontal: 'STRETCH', vertical: 'MAX' };
  const c = comp('QtyStepper', f);
  figma.currentPage.appendChild(c);
  c.description = '수량 입력: − 값 + (g·ml는 50씩, 나머지는 1씩)';
  C.Qty = c;
}

async function buildComponents() {
  await figma.setCurrentPageAsync(pageOf.components);
  const cats = [
    ['Button', [buildButton]],
    ['Data Input', [buildTextField, buildChip, buildSegmented, buildToggle, buildQty]],
    ['Label', [buildStatus]],
    ['Navigation', [buildTopBar, buildNav, buildRow, buildFabToast, buildBottomBar]],
    ['Ingredient', [buildSticker, buildLotRow]],
    ['Recipe', [buildRecipeCard, buildVat, buildSheetItem, buildSheetSeasoning, buildEmpty]],
    ['Fridge', [buildViewport, buildZonePanel]],
  ];
  const NOTE = {
    Button: 'Type × Size × State', TextField: 'Default · Focused · Error · Disabled', Chip: '선택 = accent 바탕·테두리·글자', 'Segmented/Item': '', Segmented: '3개 선택지',
    Toggle: '', QtyStepper: 'g·ml 50씩, 나머지 1씩', 'Status/Expiration': '아이콘 + 글자', 'Status/Need': '레시피 재료 상태', TopBar: '52', 'Navigation/TabItem': '', 'Navigation/Bottom': '하단 탭 4개',
    'List/Row': '설정·목록 한 줄', FAB: '재료 넣기', Toast: '되돌리기 알림', BottomBar: '하단 고정 버튼', 'Ingredient/Sticker': '3D 안의 2D 스티커', 'Ingredient/Card': '재고 한 줄',
    'Recipe/Card': '결과 카드', 'Recipe/Vat': '밧드 (고른 재료)', 'Recipe/SheetItem': '레시피 종이 재료 칸', 'Recipe/SheetSeasoning': '레시피 종이 양념 칸', EmptyState: '빈 상태 · 오류', 'Fridge/Viewport': '3D 영역 (렌더로 표현)', 'Fridge/ZonePanel': '바텀시트 대신 하단 패널',
  };
  for (const [title, fns] of cats) {
    const b = await board(title);
    for (const fn of fns) {
      const before = new Set(figma.currentPage.children.map((n) => n.id));
      try { await fn(); } catch (e) { console.error(fn.name, e); log.push(`⚠ ${fn.name.replace('build', '')} 건너뜀: ${e.message}`); }
      const made = figma.currentPage.children.filter((n) => !before.has(n.id) && n.type !== 'SECTION' && n !== b);
      for (const n of made) await row(b, n.name, n, NOTE[n.name] || null);
    }
    await place('components', null, b);
  }
}

/* ───────── 8. 예시 화면 (402 × 874) ───────── */
function screen(name) {
  const f = AL(name, { fill: 'color/bg/default', w: 402 });
  f.resize(402, 874); f.primaryAxisSizingMode = 'FIXED'; f.clipsContent = true;
  f.paddingTop = 54; // 상태 표시줄 (Safe area)
  return f;
}
function scroller(parent, gap = 'space/16') {
  const s = add(parent, AL('Content', { gap, pad: ['space/8', 'space/20', 'space/24', 'space/20'] }), { fillW: true, fillH: true });
  s.clipsContent = true;
  s.overflowDirection = 'VERTICAL';
  return s;
}
async function header(parent, title, sub, icons) {
  const h = add(parent, AL('Header', { dir: 'H', gap: 'space/8', pad: ['space/8', 'space/12', 'space/8', 'space/20'] }), { fillW: true });
  const t = add(h, AL('Title', { gap: 'space/2' }), { grow: true });
  add(t, await T(title, 'heading/lg'));
  if (sub) add(t, await T(sub, 'caption/strong', 'color/text/secondary'));
  for (const ic of icons || []) { const b = add(h, AL(ic, { dir: 'H', main: 'CENTER' })); b.resize(44, 44); b.primaryAxisSizingMode = b.counterAxisSizingMode = 'FIXED'; add(b, icon(ic, 24)); }
  return h;
}
async function buildScreens() {
  await figma.setCurrentPageAsync(pageOf.screens);
  const row = { list: [], appendChild(n) { this.list.push(n); } };

  // Fridge/Closed
  const s1 = screen('Fridge/Closed');
  await header(s1, '우리집 냉장고', '재료 14개 · 임박 3', ['list', 'plus']);
  const vp = add(s1, inst(C.Viewport, { State: 'Closed' }), { fillW: true, fillH: true });
  const acts = add(s1, AL('Actions', { dir: 'H', gap: 'space/8', main: 'CENTER', pad: ['space/12', 'space/20'] }), { fillW: true });
  for (const l of ['냉동실 열기', '냉장실 열기', '모두 열기']) add(acts, inst(C.Chip, { State: 'Default' }, { Label: l }));
  add(s1, inst(C.Nav, { Active: 'Fridge' }), { fillW: true });
  const fab = add(s1, C.Fab.createInstance()); fab.layoutPositioning = 'ABSOLUTE'; fab.x = 402 - 16 - 56; fab.y = 874 - 88 - 16 - 56; fab.constraints = { horizontal: 'MAX', vertical: 'MAX' };
  add(row, s1);
  void vp;

  // Recipe/Results
  const s2 = screen('Recipe/Results');
  await header(s2, '레시피', null, []);
  const c2 = scroller(s2);
  add(c2, inst(C.Segmented, { Selected: '1' }), { fillW: true });
  add(c2, inst(C.Vat, { State: 'Filled' }), { fillW: true });
  add(c2, inst(C.Row, { Type: 'Value' }, { Label: '검색 조건', Value: '없는 재료도', 'Show icon': false, Divider: false }), { fillW: true });
  const cnt = add(c2, AL('Count', { dir: 'H' }), { fillW: true });
  const ct = add(cnt, await T('12개', 'label/md'), { grow: true }); ct.textAutoResize = 'HEIGHT';
  add(cnt, await T('출처 · 기본 레시피', 'caption/sm', 'color/text/secondary'));
  const cards = [];
  for (const [m, t, tm, miss, img] of [['Ready', '두부김치', '20분 · 쉬움 · 2인분', '지금 바로 만들 수 있어요', 'tofu'], ['Missing', '김치찌개', '30분 · 쉬움 · 2인분', '돼지고기 · 양파', 'kimchi'], ['Missing', '달걀말이', '15분 · 쉬움 · 2인분', '달걀(부족)', 'egg'], ['Missing', '두부조림', '25분 · 보통 · 2인분', '간장', 'tofu']]) {
    const c = add(c2, inst(C.RecipeCard, { Match: m }, { Title: t, Time: tm, Missing: miss }), { fillW: true });
    const sw = Object.keys(c.componentProperties).find((x) => x.startsWith('Image#'));
    c.setProperties({ [sw]: assets.stickers[img].id });
    cards.push(c);
  }
  add(s2, inst(C.Nav, { Active: 'Recipes' }), { fillW: true });
  add(row, s2);

  // Recipe/Detail — 레시피 종이
  const s3 = screen('Recipe/Detail');
  const tb = add(s3, AL('TopBar', { dir: 'H', gap: 'space/4', pad: [null, 'space/8'] }), { fillW: true });
  tb.resize(402, 52); tb.counterAxisSizingMode = 'FIXED';
  const ib = (ic) => { const b = AL(ic, { dir: 'H', main: 'CENTER' }); b.resize(44, 44); b.primaryAxisSizingMode = b.counterAxisSizingMode = 'FIXED'; add(b, icon(ic, 24)); return b; };
  const back = add(tb, ib('chevron-left')); back.name = 'Back';
  const tt = add(tb, await T('김치찌개', 'heading/sm'), { grow: true }); tt.textAutoResize = 'HEIGHT';
  add(tb, ib('list')); add(tb, ib('heart'));
  const c3 = scroller(s3);
  const sv = add(c3, AL('Servings', { dir: 'H', gap: 'space/8' }), { fillW: true });
  const svt = add(sv, await T('인분', 'label/md'), { grow: true }); svt.textAutoResize = 'HEIGHT';
  add(sv, inst(C.Qty));
  const paper = add(c3, AL('Recipe sheet', { gap: 'space/16', pad: ['space/16'], fill: 'color/bg/canvas', radius: 'radius/sm' }), { fillW: true });
  try { await paper.setEffectStyleIdAsync(effectStyles['shadow/card'] ? effectStyles['shadow/card'].id : Object.values(effectStyles)[0].id); } catch (e) { /* */ }
  const ph = add(paper, AL('Head', { gap: 'space/2', pad: [null, null, 'space/8', null] }), { fillW: true });
  stroke(ph, 'color/text/primary'); ph.strokeTopWeight = ph.strokeLeftWeight = ph.strokeRightWeight = 0; ph.strokeBottomWeight = 1;
  add(ph, await T('RECIPE', 'caption/strong', 'color/text/secondary'));
  add(ph, await T('김치찌개', 'heading/lg'));
  add(ph, await T('2인분 · 30분 · 쉬움', 'caption/sm', 'color/text/secondary'));
  // 주재료: 개수만큼
  const hero = add(paper, AL('Hero', { gap: 'space/8', cross: 'CENTER' }), { fillW: true });
  const grid = add(hero, AL('Grid', { dir: 'H', gap: 'space/8', main: 'CENTER' }));
  grid.layoutWrap = 'WRAP'; bind(grid, 'counterAxisSpacing', 'space/8'); grid.resize(3 * 78 + 16, 10); grid.primaryAxisSizingMode = 'FIXED';
  for (let i = 0; i < 6; i++) { const a = add(grid, sized(assets.stickers['tofu'].createInstance(), 70)); a.name = 'Tofu ' + (i + 1); a.rotation = ((i * 23) % 11) - 5; }
  const hl = add(hero, AL('Label', { dir: 'H', gap: 'space/8' }), { fillW: true });
  const ln = () => { const r = rect('Rule', 10, 1, 'color/border/default'); return r; };
  add(hl, ln(), { grow: true });
  add(hl, await T('두부 6조각', 'caption/strong'));
  add(hl, ln(), { grow: true });
  // 나머지 재료
  const tiles = add(paper, AL('Ingredients', { dir: 'H', gap: 'space/12' }), { fillW: true });
  tiles.layoutWrap = 'WRAP'; bind(tiles, 'counterAxisSpacing', 'space/12');
  for (const [need, n, nm, st, tag] of [['Have', 1, '김치 300g', 'kimchi'], ['Missing', 1, '돼지고기 200g', 'pork'], ['Have', 2, '대파 2대', 'greenonion'], ['Missing', 1, '양파 0.5개', 'onion']]) {
    const t = add(tiles, inst(C.SheetItem, { Need: need, Count: String(n) }, { Name: nm }));
    setProps(t, { Asset: assets.stickers[st].id });
  }
  const se = add(paper, AL('Seasoning', { gap: 'space/8', pad: ['space/12', null, null, null] }), { fillW: true });
  stroke(se, 'color/border/default'); se.strokeBottomWeight = se.strokeLeftWeight = se.strokeRightWeight = 0; se.strokeTopWeight = 1; se.dashPattern = [4, 3];
  add(se, await T('SEASONING', 'caption/strong', 'color/text/secondary'));
  const sg = add(se, AL('Tiles', { dir: 'H', gap: 'space/8' }), { fillW: true });
  sg.layoutWrap = 'WRAP'; bind(sg, 'counterAxisSpacing', 'space/8');
  for (const [nm, am, st] of [['고춧가루', '1큰술', 'chilipowder'], ['다진마늘', '1큰술', 'mincedgarlic'], ['국간장', '1작은술', 'soupsoy']]) {
    const t = add(sg, inst(C.SheetSeasoning, null, { Name: nm, Amount: am }));
    setProps(t, { Asset: assets.stickers[st].id });
  }
  const vatBtn = add(c3, inst(C.Button, { Type: 'Ghost', Size: 'MD', State: 'Default' }, { Label: '있는 재료 밧드에 담기', 'Show icon': true }), { fillW: true });
  setProps(vatBtn, { Icon: assets.icons['soup'].id });
  const shopBtn = add(c3, inst(C.Button, { Type: 'Ghost', Size: 'MD', State: 'Default' }, { Label: '부족한 재료 2개 장보기에 담기', 'Show icon': true }), { fillW: true });
  setProps(shopBtn, { Icon: assets.icons['shopping-basket'].id });
  const bb = add(s3, C.BottomBar.createInstance(), { fillW: true });
  const bbBtn = bb.findOne((n) => n.type === 'INSTANCE');
  setProps(bbBtn, { Label: '요리 완료 · 재료 차감' });
  add(row, s3);

  // Pick/Vat — 밧드에 담기
  const s4 = screen('Pick/Vat');
  const tb4 = add(s4, AL('TopBar', { dir: 'H', gap: 'space/4', pad: [null, 'space/8'] }), { fillW: true });
  tb4.resize(402, 52); tb4.counterAxisSizingMode = 'FIXED';
  const cl = add(tb4, ib('x')); cl.name = 'Close';
  const t4 = add(tb4, await T('밧드에 담기', 'heading/sm'), { grow: true }); t4.textAutoResize = 'HEIGHT';
  add(tb4, await T('비우기', 'label/base', 'color/text/secondary'));
  add(tb4, AL('sp', { w: 12 }));
  const c4 = scroller(s4, 'space/4');
  add(c4, inst(C.TextField, { State: 'Default' }), { fillW: true });
  const picked = ['tofu', 'greenonion', 'kimchi', 'pork', 'onion'];
  for (const [nm, st, meta] of [['두부', 'tofu', '1모 · 냉장실'], ['대파', 'greenonion', '1단 · 냉장실'], ['김치', 'kimchi', '1통 · 냉장실'], ['달걀', 'egg', '6개 · 냉장실'], ['돼지고기', 'pork', '300g · 냉동실'], ['양파', 'onion', '2개 · 채소칸'], ['우유', 'milk', '1팩 · 냉장실'], ['애호박', 'zucchini', '1개 · 채소칸']]) {
    const on = picked.includes(st);
    const r = add(c4, inst(C.Lot, { State: on ? 'Selected' : 'Default', Picked: on ? 'true' : 'false' }, { Name: nm, Meta: meta }), { fillW: true });
    setProps(r, { Asset: assets.stickers[st].id });
  }
  const bb4 = add(s4, AL('BottomBar', { gap: 'space/8', cross: 'CENTER', pad: ['space/12', 'space/20', 'space/24', 'space/20'], fill: 'color/bg/default' }), { fillW: true });
  add(bb4, vatFrame(picked, 260, 'Vat'));
  add(bb4, inst(C.Button, { Type: 'Primary', Size: 'LG', State: 'Default' }, { Label: '5개 고름' }), { fillW: true });
  add(row, s4);

  const head = await board('Screens');
  const hn = add(bodyOf(head), await T('예시 화면 · 402 × 874 · 냉장고 → 레시피 흐름 (▶ 로 미리보기)', 'body/lg', 'color/text/secondary'));
  void hn;
  await place('screens', null, head, 80);
  // 화면은 프로토타입 연결을 위해 Section 바로 아래(최상위 프레임)에 둬요
  const sec = section('screens');
  let x = 120;
  for (const f of row.list) { sec.node.appendChild(f); f.x = x; f.y = sec.cursor; x += f.width + 80; }
  sec.cursor += 874 + 160;
  sec.node.resizeWithoutConstraints(Math.max(sec.node.width, x + 40), sec.cursor + 40);

  // 프로토타입 연결: 레시피 카드 → 상세, 상세 뒤로 → 결과
  const go = (dest) => [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'NODE', destinationId: dest.id, navigation: 'NAVIGATE', transition: { type: 'SMART_ANIMATE', easing: { type: 'EASE_OUT' }, duration: 0.3 }, preserveScrollPosition: false, resetVideoPosition: false }] }];
  const link = async (node, dest) => { if (!node) return; try { await node.setReactionsAsync(go(dest)); } catch (e) { log.push('프로토타입 연결 하나를 건너뛰었어요(' + node.name + ').'); } };
  await link(cards[1], s3);
  await link(back, s2); // 뒤로
  await link(s2.findOne((n) => n.name === '목록에서 고르기'), s4);
  await link(cl, s2);
  await link(s1.findOne((n) => n.name === 'Recipes'), s2);
  await link(s2.findOne((n) => n.name === 'Fridge'), s1);
  try { pageOf.screens.flowStartingPoints = [{ nodeId: s1.id, name: '냉장고 → 레시피' }]; } catch (e) { /* */ }
}
async function buildPlaceholders() {
  for (const [key, text] of [['wireframes', '저충실도 화면 · 사용자 흐름을 여기에 그려요 (회색 박스 + 글자만)'], ['prototype', '05. Screens의 화면을 복제해 와서 상호작용을 연결해요'], ['archive', '이전 시안 · 실험']]) {
    const f = AL(key, { pad: ['space/40'], fill: 'color/bg/surface', radius: 'radius/xl', w: 800 });
    add(f, await T(text, 'body/lg', 'color/text/secondary'));
    await place(key, null, f);
  }
}

/** Section 바탕도 하양 (다크 테마에서 만들면 회색이 돼요) */
function whiteSections() {
  for (const p of figma.root.children) {
    const secs = p.children.filter((n) => n.type === 'SECTION');
    for (const n of secs) n.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
    // Section 밖에 떨어진 컴포넌트는 Components Section 맨 아래로
    const home = secs.find((n) => n.name === '02. Components');
    if (!home) continue;
    for (const n of p.children.filter((x) => x.type === 'COMPONENT_SET' || x.type === 'COMPONENT')) {
      const y = Math.max(0, ...home.children.map((c) => c.y + c.height)) + 80;
      home.appendChild(n);
      n.x = 120; n.y = y;
      home.resizeWithoutConstraints(Math.max(home.width, n.width + 240), y + n.height + 120);
    }
  }
}

/* ───────── 실행 ───────── */
async function main() {
  figma.notify(`[${VERSION}] 디자인 시스템을 만드는 중… (1분쯤 걸려요)`, { timeout: 60000 });
  await loadFonts();
  const compact = await setupPages();
  await setupVariables();
  await setupStyles();
  whiteSections();
  const already = figma.root.children.some((p) => p.children.some((n) => n.type === 'SECTION' && n.name === '02. Components'));
  if (already) {
    figma.closePlugin(`[${VERSION}] ` + '토큰 값과 스타일을 갱신했어요. 컴포넌트·화면은 그대로 뒀어요.' + (log.length ? ' ' + log.join(' ') : ''));
    return;
  }
  await figma.setCurrentPageAsync(pageOf.assets);
  await buildAssets();
  await figma.setCurrentPageAsync(pageOf.cover);
  await buildCover();
  await figma.setCurrentPageAsync(pageOf.foundations);
  await buildFoundations();
  await buildComponents();
  try { await buildScreens(); } catch (e) { console.error('screens', e); log.push('⚠ 예시 화면 일부 건너뜀: ' + e.message); }
  await buildPlaceholders();
  // 페이지마다 Section을 정해진 순서로 위에서 아래로 쌓기
  const ORDER = ['cover', 'foundations', 'components', 'assets', 'screens', 'wireframes', 'prototype', 'archive'];
  for (const p of figma.root.children) {
    let y = 0;
    for (const k of ORDER) { const sec = sections[k]; if (!sec || pageOf[k] !== p) continue; sec.node.x = 0; sec.node.y = y; y += sec.node.height + 400; }
  }
  whiteSections();
  await figma.setCurrentPageAsync(pageOf.cover);
  void compact;
  const warn = log.filter((l) => l.startsWith('⚠'));
  figma.closePlugin(`[${VERSION}] ` + (warn.length ? '거의 완료 — 이 문구를 Claude에게 알려 주세요. ' : '완료! ') + (log.length ? log.join(' ') : '모든 페이지를 만들었어요.'), );
}
main().catch((e) => {
  console.error(e);
  figma.closePlugin(`[${VERSION}] ` + '오류: ' + (e && e.message ? e.message : e) + ' — 이 문구를 Claude에게 알려 주세요.');
});
