// 기본 식재료 스티커(다이컷) PNG를 만들어요. Claude 작업 환경에서 실행: node tools/stickers.mjs
// 각 그림은 viewBox 0 0 200 200 안에 그리고, 흰 외곽선 + 살짝 그림자를 공통으로 입혀요.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const C = { ink: '#34352E', cream: '#FDF7E9', matcha: '#C7D8AB', butter: '#F6D687', cherry: '#E99B9E', soda: '#BDD8E8' };
const line = `stroke="${C.ink}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;

const ART = {
  tofu: `<path d="M40 82 L100 60 L160 82 L160 140 L100 162 L40 140 Z" fill="#FFFDF6" ${line}/><path d="M40 82 L100 104 L160 82" fill="none" ${line}/><path d="M100 104 V162" ${line}/><path d="M100 104 L160 82 L160 140 L100 162 Z" fill="#EFE9D8"/><path d="M40 82 L100 104 V162 L40 140 Z" fill="#F8F4E8"/><path d="M40 82 L100 60 L160 82 L100 104 Z" fill="#FFFFFF" ${line}/><path d="M40 82 L100 104 L160 82 L160 140 L100 162 L40 140 Z" fill="none" ${line}/><circle cx="72" cy="122" r="3" fill="${C.ink}"/><circle cx="84" cy="126" r="3" fill="${C.ink}"/><path d="M74 134 q4 4 8 0" fill="none" ${line} stroke-width="3"/>`,
  egg: `<ellipse cx="100" cy="112" rx="50" ry="62" fill="#FFF6E3" ${line}/><ellipse cx="82" cy="88" rx="12" ry="18" fill="#FFFFFF" opacity=".9"/><ellipse cx="140" cy="150" rx="26" ry="32" fill="#F3D9B1" ${line}/>`,
  kimchi: `<rect x="52" y="50" width="96" height="22" rx="8" fill="${C.cherry}" ${line}/><path d="M48 76 h104 v74 a20 20 0 0 1 -20 20 h-64 a20 20 0 0 1 -20 -20 Z" fill="#F2F8FB" ${line}/><path d="M56 104 q22 -14 44 0 t44 0 v40 a16 16 0 0 1 -16 16 h-56 a16 16 0 0 1 -16 -16 Z" fill="#E4573D"/><path d="M70 120 l14 -8 M104 132 l16 -10 M80 146 l12 -6" ${line} stroke="#FFE3C4"/><rect x="70" y="84" width="60" height="16" rx="5" fill="${C.butter}" ${line} stroke-width="3"/>`,
  milk: `<path d="M64 62 L100 36 L136 62 V168 H64 Z" fill="#FFFFFF" ${line}/><path d="M64 62 H136" ${line}/><path d="M86 49 L100 36 L114 49" fill="none" ${line}/><rect x="64" y="96" width="72" height="46" fill="${C.soda}" ${line} stroke-width="3"/><path d="M76 120 q12 -16 24 0 t24 0" fill="none" ${line} stroke="#FFFFFF" stroke-width="5"/>`,
  carrot: `<path d="M64 74 Q70 66 82 70 L150 150 Q154 158 146 156 L60 98 Q54 84 64 74 Z" fill="#F28C38" ${line}/><path d="M86 96 l10 -4 M104 116 l10 -4 M122 136 l8 -4" ${line} stroke-width="3"/><path d="M66 74 Q50 50 60 34 Q66 52 74 66 Q78 42 96 36 Q88 56 82 70" fill="#7DB85A" ${line}/>`,
  chicken: `<rect x="40" y="58" width="120" height="96" rx="16" fill="${C.soda}" ${line}/><path d="M60 78 q30 -10 56 4 q22 12 30 36 q-34 18 -68 6 q-24 -10 -18 -46 Z" fill="#F6C6B0" ${line}/><path d="M76 96 q20 6 40 2" fill="none" ${line} stroke-width="3"/><path d="M50 70 l14 10 M150 140 l-12 -8" ${line} stroke="#FFFFFF" stroke-width="5"/><circle cx="140" cy="76" r="8" fill="#FFFFFF" ${line} stroke-width="3"/>`,
  apple: `<path d="M100 70 C70 52 40 70 44 108 C48 146 74 170 100 160 C126 170 152 146 156 108 C160 70 130 52 100 70 Z" fill="#E4574F" ${line}/><path d="M100 70 Q102 50 112 40" fill="none" ${line}/><path d="M106 54 Q126 38 140 48 Q124 64 106 54 Z" fill="#7DB85A" ${line}/><ellipse cx="72" cy="96" rx="9" ry="16" fill="#FFFFFF" opacity=".55"/>`,
  greenonion: `<path d="M86 166 V96 M100 166 V80 M114 166 V100" ${line}/><path d="M80 120 h40 v40 a10 10 0 0 1 -10 10 h-20 a10 10 0 0 1 -10 -10 Z" fill="#FFFDF2" ${line}/><path d="M80 120 Q76 70 70 34 Q88 70 92 120 Z M96 120 Q100 64 104 26 Q112 70 106 120 Z M110 120 Q120 74 136 40 Q130 82 120 120 Z" fill="#6FAE4E" ${line}/>`,
  cheese: `<path d="M40 140 L150 140 L150 92 L40 116 Z" fill="${C.butter}" ${line}/><path d="M40 116 L110 56 L150 92" fill="#FBE5A6" ${line}/><circle cx="76" cy="126" r="8" fill="#E9B94F"/><circle cx="118" cy="114" r="6" fill="#E9B94F"/><circle cx="132" cy="128" r="4" fill="#E9B94F"/>`,
  icecream: `<rect x="50" y="60" width="100" height="100" rx="14" fill="#FFFFFF" ${line}/><rect x="50" y="60" width="100" height="26" rx="10" fill="${C.cherry}" ${line}/><path d="M64 120 q10 -22 36 -22 q26 0 36 22 Z" fill="#F7C9D6" ${line}/><circle cx="90" cy="112" r="3" fill="#7A4A3A"/><circle cx="108" cy="108" r="3" fill="#7A4A3A"/>`,
  dumpling: `<rect x="34" y="52" width="132" height="110" rx="18" fill="${C.matcha}" ${line}/><path d="M56 128 q44 -60 88 0 Z" fill="#FFF8EA" ${line}/><path d="M70 116 l6 10 M88 104 l4 12 M106 102 l0 12 M124 108 l-4 12" ${line} stroke-width="3"/><rect x="58" y="66" width="84" height="18" rx="6" fill="${C.cherry}" ${line} stroke-width="3"/>`,
  yogurt: `<path d="M60 70 H140 L130 160 H70 Z" fill="#FFFFFF" ${line}/><rect x="54" y="56" width="92" height="18" rx="6" fill="${C.soda}" ${line}/><circle cx="100" cy="112" r="18" fill="${C.cherry}" ${line} stroke-width="3"/><path d="M94 102 q6 -8 12 0" fill="none" ${line} stroke-width="3" stroke="#7DB85A"/>`,
  broccoli: `<path d="M88 168 L92 118 H108 L112 168 Z" fill="#9CC47A" ${line}/><circle cx="72" cy="96" r="26" fill="#4E9A3A" ${line}/><circle cx="128" cy="96" r="26" fill="#4E9A3A" ${line}/><circle cx="100" cy="74" r="30" fill="#5AAA45" ${line}/><circle cx="90" cy="66" r="5" fill="#8CCB6A"/><circle cx="122" cy="90" r="4" fill="#8CCB6A"/>`,
  lemon: `<path d="M40 104 Q42 62 100 56 Q158 62 160 104 Q158 148 100 154 Q42 148 40 104 Z" fill="#F6D24A" ${line}/><path d="M40 104 l-12 -4 M160 104 l12 -4" ${line}/><ellipse cx="78" cy="88" rx="16" ry="8" fill="#FFFFFF" opacity=".6"/>`,
  butter: `<path d="M36 112 L92 86 L164 104 L108 132 Z" fill="#FFF1B8" ${line}/><path d="M36 112 V134 L108 156 V132 Z" fill="${C.butter}" ${line}/><path d="M108 132 L164 104 V126 L108 156 Z" fill="#E9C65E" ${line}/>`,
  sausage: `<path d="M44 120 Q60 70 110 66 Q150 64 160 86 Q164 100 146 104 Q112 104 84 130 Q62 150 48 140 Q38 132 44 120 Z" fill="#D9705A" ${line}/><path d="M76 112 l10 -10 M100 94 l10 -8 M124 84 l8 -6" ${line} stroke="#FFFFFF" stroke-width="4"/>`,
};

const html = (art) => `<!doctype html><html><body style="margin:0;background:transparent">
<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="-10 -10 220 220">
  <defs>
    <filter id="die" x="-20%" y="-20%" width="140%" height="140%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="9" result="fat"/>
      <feGaussianBlur in="fat" stdDeviation="1" result="fatb"/>
      <feComponentTransfer in="fatb" result="edge"><feFuncA type="linear" slope="6" intercept="-1.5"/></feComponentTransfer>
      <feOffset in="edge" dx="0" dy="5" result="off"/><feGaussianBlur in="off" stdDeviation="4" result="sh"/>
      <feFlood flood-color="#34352E" flood-opacity=".22"/><feComposite in2="sh" operator="in" result="shadow"/>
      <feFlood flood-color="#FFFFFF"/><feComposite in2="edge" operator="in" result="white"/>
      <feMerge><feMergeNode in="shadow"/><feMergeNode in="white"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <g filter="url(#die)">${art}</g>
</svg></body></html>`;

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 256, height: 256 }, deviceScaleFactor: 1 });
fs.mkdirSync('assets/stickers', { recursive: true });
for (const [k, art] of Object.entries(ART)) {
  await p.setContent(html(art));
  await p.locator('svg').screenshot({ path: `assets/stickers/${k}.png`, omitBackground: true });
}
await b.close();
console.log(Object.keys(ART).length, 'stickers');
