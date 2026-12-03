// 디자인 시스템(가계부 기준) 토큰. 냉장고 다이어리는 예외로 바탕·글자색까지 크림 계열을 써요 (사용자 결정).
// 구조와 토큰 이름은 템플릿과 같아요. → docs/DESIGN_TOKENS.md
import '@/global.css';

export const palette = {
  light: {
    bg: '#FDF7E9', // Cream
    surface: '#F5EDD8',
    line: '#E7DCC3',
    ink: '#34352E', // 짙은 차콜
    muted: '#6B6758',
    accent: '#43702A', // 진한 말차 그린 (크림 바탕 대비 5.5:1)
    accentSoft: '#E4ECD3',
    onAccent: '#FFFFFF',
    /** 어두운 바탕(토스트 등) 위에 쓰는 accent */
    accentOnInk: '#C7D8AB',
    danger: '#C8323F',
    dangerSoft: '#F9E3E1',
  },
  dark: {
    bg: '#1C1B17',
    surface: '#26251F',
    line: '#36342C',
    ink: '#F3EEDF',
    muted: '#A9A492',
    accent: '#9CC47A',
    accentSoft: '#2A3322',
    onAccent: '#1C1B17',
    accentOnInk: '#43702A',
    danger: '#FF7A7A',
    dangerSoft: '#3A1F1F',
  },
};

/** 키치 팔레트: 냉장고 3D 씬 · 스티커 · 장식에만 써요 (일반 UI는 위 palette) */
export const kitsch = {
  cream: '#FDF7E9',
  matcha: '#C7D8AB',
  butter: '#F6D687',
  cherry: '#E99B9E',
  soda: '#BDD8E8',
  charcoal: '#34352E',
  /** 냉장고 몸체 색 고르기 */
  fridgeColors: ['#C7D8AB', '#F6D687', '#E99B9E', '#BDD8E8', '#F4EFE3', '#9DB7A5'],
};
export type Colors = typeof palette.light;

/** 카테고리 색 고르기에 보이는 12색 (cat-* 8색 + swatch-* 4색) */
export const swatches = [
  '#F26B5B', '#FF8A3D', '#F5A524', '#65A30D', '#0EA5E9', '#1E3A8A',
  '#4C6EF5', '#8B7CF6', '#EC5FA8', '#B45309', '#64748B', '#98A2B3',
];

export const font = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semibold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
};

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 6: 24 } as const;
export const radius = { sm: 8, md: 14, pill: 999 } as const;

/** 이 폭 이상이면 PC 레이아웃(왼쪽 메뉴)으로 바뀌어요. */
export const WIDE = 900;
