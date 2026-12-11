// 주방 2.5D 그림: 잉크 외곽선 + 아래 그림자로 살짝 입체감. 크기는 디자인 단위(402 × 726 화면 기준) × s
import Svg, { Defs, Ellipse, G, Line, Path, Pattern, Rect } from 'react-native-svg';

import { kitsch } from '@/lib/theme';

const INK = kitsch.ink;
const SHADOW = 'rgba(43,35,64,0.16)';

/** 체크무늬 바닥 */
export function Floor({ width, height, cell }: { width: number; height: number; cell: number }) {
  return (
    <Svg width={width} height={height}>
      <Defs>
        <Pattern id="checker" width={cell * 2} height={cell * 2} patternUnits="userSpaceOnUse">
          <Rect width={cell * 2} height={cell * 2} fill="#FFFFFF" />
          <Rect width={cell} height={cell} fill={kitsch.floor} />
          <Rect x={cell} y={cell} width={cell} height={cell} fill={kitsch.floor} />
        </Pattern>
      </Defs>
      <Rect width={width} height={height} fill="url(#checker)" />
      <Line x1={0} y1={1} x2={width} y2={1} stroke={INK} strokeWidth={2} />
    </Svg>
  );
}

/** 바닥에 닿는 그림자 */
export function Shadow({ width, height }: { width: number; height: number }) {
  return (
    <Svg width={width} height={height}>
      <Ellipse cx={width / 2} cy={height / 2} rx={width / 2} ry={height / 2} fill={SHADOW} />
    </Svg>
  );
}

/** 벽 선반 한 칸: 윗면 + 앞면 + 받침 두 개 (viewBox 164 × 22) */
export function ShelfBoard({ width }: { width: number }) {
  const h = (width * 22) / 164;
  return (
    <Svg width={width} height={h} viewBox="0 0 164 22">
      <Path d="M18 10 L26 22 M146 10 L138 22" stroke={kitsch.woodDark} strokeWidth={3} strokeLinecap="round" />
      <Rect x={1} y={1} width={162} height={4} rx={1.5} fill="#E2B07C" stroke={INK} strokeWidth={1.5} />
      <Rect x={1} y={5} width={162} height={6} rx={1.5} fill={kitsch.wood} stroke={INK} strokeWidth={1.5} />
    </Svg>
  );
}

/** 조리대: 윗면(체리 선) + 앞면(버터) */
export function Counter({ width, height }: { width: number; height: number }) {
  return (
    <Svg width={width} height={height}>
      <Rect x={0} y={0} width={width} height={8} fill={kitsch.cherry} />
      <Rect x={0} y={8} width={width} height={height - 8} fill={kitsch.butter} />
      <Line x1={0} y1={8} x2={width} y2={8} stroke={INK} strokeWidth={1.5} />
      <Line x1={0} y1={1} x2={width} y2={1} stroke={INK} strokeWidth={2} />
      <Line x1={1} y1={0} x2={1} y2={height} stroke={INK} strokeWidth={2} />
    </Svg>
  );
}

/** 밥솥 (viewBox 80 × 84). 들어 있는 음식 스티커는 바깥에서 얹어요 */
export function RiceCooker({ width }: { width: number }) {
  const h = (width * 84) / 80;
  return (
    <Svg width={width} height={h} viewBox="0 0 80 84">
      <Ellipse cx={40} cy={80} rx={36} ry={4} fill={SHADOW} />
      <G stroke={INK} strokeWidth={2} strokeLinejoin="round">
        {/* 몸통 */}
        <Path d="M8 36 Q8 30 14 30 L66 30 Q72 30 72 36 L70 72 Q70 78 64 78 L16 78 Q10 78 10 72 Z" fill="#FFFFFF" />
        {/* 뚜껑 */}
        <Path d="M6 32 Q8 12 40 10 Q72 12 74 32 Z" fill={kitsch.lavender} />
        <Rect x={32} y={5} width={16} height={6} rx={3} fill="#FFFFFF" />
        {/* 조작판 */}
        <Rect x={22} y={46} width={36} height={18} rx={5} fill={kitsch.paper} />
      </G>
      <Ellipse cx={32} cy={55} rx={4} ry={4} fill={kitsch.cherry} stroke={INK} strokeWidth={1.5} />
      <Rect x={40} y={52} width={12} height={6} rx={2} fill={kitsch.butter} stroke={INK} strokeWidth={1.5} />
    </Svg>
  );
}

/** 나무 피크닉 바구니 (viewBox 90 × 76): 손잡이 + 짠 몸통 + 체크 천 */
export function Basket({ width }: { width: number }) {
  const h = (width * 76) / 90;
  const stripes = [18, 28, 38, 48, 58, 68];
  return (
    <Svg width={width} height={h} viewBox="0 0 90 76">
      <Ellipse cx={45} cy={72} rx={40} ry={4} fill={SHADOW} />
      {/* 손잡이 */}
      <Path d="M20 34 Q20 4 45 4 Q70 4 70 34" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <Path d="M20 34 Q20 4 45 4 Q70 4 70 34" fill="none" stroke={kitsch.wood} strokeWidth={4} strokeLinecap="round" />
      {/* 몸통 */}
      <Path d="M6 34 L84 34 L77 68 Q76 70 73 70 L17 70 Q14 70 13 68 Z" fill={kitsch.wood} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      {stripes.map((x) => (
        <Line key={x} x1={x} y1={36} x2={x + (x < 45 ? 2 : x > 45 ? -2 : 0)} y2={68} stroke={kitsch.woodDark} strokeWidth={1.5} />
      ))}
      <Line x1={9} y1={50} x2={81} y2={50} stroke={kitsch.woodDark} strokeWidth={1.5} />
      {/* 체크 천 */}
      <Path d="M4 30 L86 30 L86 38 L4 38 Z" fill="#FFFFFF" stroke={INK} strokeWidth={2} />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
        <Rect key={i} x={4 + i * 8} y={30} width={4} height={8} fill={kitsch.cherry} />
      ))}
      <Path d="M4 30 L86 30 L86 38 L4 38 Z" fill="none" stroke={INK} strokeWidth={2} />
    </Svg>
  );
}

/** 주방 냉장고 (정면, viewBox 200 × 556): 위 냉동실 · 아래 냉장실 문. 문 누르기는 바깥에서 */
export const FRIDGE_SPLIT = 0.34; // 냉동실 문이 차지하는 높이 비율
export function Fridge2D({ width, height, color }: { width: number; height: number; color: string }) {
  const W = 200;
  const H = 556;
  const foot = 14;
  const bodyH = H - foot;
  const split = Math.round(bodyH * FRIDGE_SPLIT);
  const door = (y: number, h: number, handleTop: boolean) => (
    <G>
      <Rect x={8} y={y + 6} width={W - 16} height={h - 12} rx={12} fill={color} stroke={INK} strokeWidth={2.5} />
      <Path d={`M22 ${y + 14} L${W - 34} ${y + 14}`} stroke="#FFFFFF" strokeOpacity={0.8} strokeWidth={3} strokeLinecap="round" />
      <Rect x={20} y={handleTop ? y + h - 12 - 26 - Math.min(110, h * 0.42) : y + 26} width={8} height={Math.min(110, h * 0.42)} rx={4} fill="#FFFFFF" stroke={INK} strokeWidth={2} />
    </G>
  );
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${W} ${H}`}>
      <Rect x={2} y={2} width={W - 4} height={bodyH - 2} rx={14} fill={color} stroke={INK} strokeWidth={2.5} />
      {door(2, split, true)}
      {door(2 + split, bodyH - 2 - split, false)}
      <Rect x={16} y={bodyH - 2} width={W - 32} height={8} rx={2} fill={INK} />
      <Rect x={24} y={bodyH + 4} width={14} height={foot - 6} rx={3} fill={INK} />
      <Rect x={W - 38} y={bodyH + 4} width={14} height={foot - 6} rx={3} fill={INK} />
    </Svg>
  );
}
