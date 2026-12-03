// 앱 아이콘 파일 8개를 primary 색 + Lucide 아이콘으로 만들어요.
// Claude 작업 환경(클라우드)에서 실행하는 용도예요: Playwright(Chromium)와 lucide-static 이 필요해요.
//   npm pack lucide-static && tar xzf lucide-static-*.tgz   (→ ./package/icons/*.svg)
//   node scripts/make-icons.mjs "#4F46E5" sparkles ./package/icons [앱폴더]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const [color, iconName, iconDir, appDir = '.'] = process.argv.slice(2);
if (!/^#[0-9a-fA-F]{6}$/.test(color ?? '') || !iconName || !iconDir) {
  console.log('사용법: node scripts/make-icons.mjs "#4F46E5" <lucide 아이콘 이름> <lucide-static icons 폴더> [앱 폴더]');
  process.exit(1);
}
const raw = fs.readFileSync(path.join(iconDir, `${iconName}.svg`), 'utf8');
const inner = raw.slice(raw.indexOf('>', raw.indexOf('<svg')) + 1, raw.lastIndexOf('</svg>'));

// size: 캔버스, glyph: 그림 크기 비율, bg: 바탕(null = 투명), fg: 선 색, radius: 모서리 비율
const glyph = (fg, stroke = 1.75) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${fg}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const page = ({ size, scale, bg, fg, radius = 0 }) => `<!doctype html><html><body style="margin:0;background:transparent">
<div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;background:${bg ?? 'transparent'};border-radius:${radius * size}px">
<div style="width:${size * scale}px;height:${size * scale}px">${glyph(fg).replace('<svg ', '<svg width="100%" height="100%" ')}</div></div></body></html>`;

const FILES = [
  ['assets/images/icon.png', { size: 1024, scale: 0.56, bg: color, fg: '#FFFFFF' }],
  ['assets/images/android-icon-background.png', { size: 1024, scale: 0, bg: color, fg: color }],
  ['assets/images/android-icon-foreground.png', { size: 1024, scale: 0.4, fg: '#FFFFFF' }],
  ['assets/images/android-icon-monochrome.png', { size: 1024, scale: 0.4, fg: '#000000' }],
  ['assets/images/splash-icon.png', { size: 512, scale: 0.7, fg: '#FFFFFF' }],
  ['assets/images/favicon.png', { size: 48, scale: 0.62, bg: color, fg: '#FFFFFF', radius: 0.22 }],
  ['public/apple-touch-icon.png', { size: 180, scale: 0.56, bg: color, fg: '#FFFFFF' }],
  ['public/icon-512.png', { size: 512, scale: 0.56, bg: color, fg: '#FFFFFF' }],
];

const browser = await chromium.launch();
const p = await browser.newPage({ deviceScaleFactor: 1 });
for (const [file, opt] of FILES) {
  await p.setViewportSize({ width: opt.size, height: opt.size });
  await p.setContent(page(opt));
  const out = path.join(appDir, file);
  await p.locator('div').first().screenshot({ path: out, omitBackground: !opt.bg || opt.radius > 0 });
  console.log('✔', out);
}
await browser.close();
