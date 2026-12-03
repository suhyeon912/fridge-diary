// primary(accent) 색 하나로 theme.ts 에 넣을 accent 토큰 8개를 만들어요.
// 사용법:  node scripts/palette.mjs "#4F46E5"     (new-app.mjs 도 이 파일을 써요)

const BG_LIGHT = '#FFFFFF';
const BG_DARK = '#111418';
const INK_LIGHT = '#191F28'; // 밝은 테마의 토스트 바탕
const INK_DARK = '#F2F4F7'; // 어두운 테마의 토스트 바탕
const ON_DARK_TEXT = '#0B1220';

const hex = (h) => h.replace('#', '').padEnd(6, '0');
const toRgb = (h) => [0, 2, 4].map((i) => parseInt(hex(h).slice(i, i + 2), 16) / 255);
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
const mix = (a, b, t) => toHex(toRgb(a).map((v, i) => v * t + toRgb(b)[i] * (1 - t))); // a를 t만큼

function toHsl([r, g, b]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function fromHsl([h, s, l]) {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return toHex([f(0), f(8), f(4)]);
}
const lum = (h) => {
  const [r, g, b] = toRgb(h).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

export function makePalette(input) {
  const accent = toHex(toRgb('#' + hex(input)));
  const [h, s] = toHsl(toRgb(accent));
  // 어두운 테마 accent: 같은 색상(h)으로 밝게, 어두운 바탕에서 4.5:1 이상
  let l = 0.5;
  let darkAccent = fromHsl([h, Math.min(s, 0.7), l]);
  while (contrast(darkAccent, BG_DARK) < 4.5 && l < 0.85) darkAccent = fromHsl([h, Math.min(s, 0.7), (l += 0.02)]);
  let onInk = mix(darkAccent, '#FFFFFF', 0.75);
  while (contrast(onInk, INK_LIGHT) < 4.5) onInk = mix(onInk, '#FFFFFF', 0.9);
  const palette = {
    light: { accent, accentSoft: mix(accent, BG_LIGHT, 0.11), onAccent: contrast(accent, '#FFFFFF') >= 4.5 ? '#FFFFFF' : ON_DARK_TEXT, accentOnInk: onInk },
    dark: { accent: darkAccent, accentSoft: mix(darkAccent, BG_DARK, 0.16), onAccent: ON_DARK_TEXT, accentOnInk: accent },
  };
  const warnings = [];
  if (contrast(accent, BG_LIGHT) < 4.5) warnings.push(`밝은 테마 accent 대비 ${contrast(accent, BG_LIGHT).toFixed(2)} (4.5 미만) → 더 진한 색을 써 주세요`);
  if (contrast(accent, INK_DARK) < 4.5) warnings.push('어두운 테마 토스트의 되돌리기 글자 대비가 낮아요');
  return { palette, warnings };
}

export const isHex = (v) => /^#?[0-9a-fA-F]{6}$/.test(v ?? '');

// 직접 실행했을 때
if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('palette.mjs')) {
  const input = process.argv[2];
  if (!isHex(input)) {
    console.log('사용법: node scripts/palette.mjs "#0F766E"   (밝은 테마에서 쓸 진한 primary)');
    process.exit(1);
  }
  const { palette, warnings } = makePalette(input);
  console.log(JSON.stringify(palette, null, 2));
  console.log(warnings.length ? '\n주의:\n- ' + warnings.join('\n- ') : '\n대비 확인: 모두 4.5:1 이상');
}
