// 디자인 시스템(가계부 기준) 토큰. 냉장고 다이어리는 예외로 바탕·글자색까지 크림 계열을 써요 (사용자 결정).
// 구조와 토큰 이름은 템플릿과 같아요. → docs/DESIGN_TOKENS.md
import '@/global.css';

export const palette = {
  light: {
    bg: '#FFE3EA', // 딸기우유 (주방 벽 · 앱 바탕)
    surface: '#FFFCF7', // 크림 종이 (카드 · 입력칸)
    line: '#F2C2CF',
    ink: '#2B2340', // 잉크
    muted: '#5E556B',
    accent: '#C21F30', // 체리 (분홍 바탕 대비 4.9:1)
    accentSoft: '#E4DAFB', // 라벤더 (선택 바탕)
    onAccent: '#FFFFFF',
    /** 어두운 바탕(토스트 등) 위에 쓰는 accent */
    accentOnInk: '#FF9AA6',
    danger: '#C21F30',
    dangerSoft: '#FFD0D7',
  },
  dark: {
    bg: '#1F1A26',
    surface: '#2A2433',
    line: '#3B3346',
    ink: '#FBEFF3',
    muted: '#B9AFC4',
    accent: '#FF8A97',
    accentSoft: '#3A2F4D',
    onAccent: '#1F1A26',
    accentOnInk: '#C21F30',
    danger: '#FF8A97',
    dangerSoft: '#47222B',
  },
};

/** 딸기우유 키치 팔레트: 주방 · 냉장고 3D · 스티커 · 장식 */
export const kitsch = {
  wall: '#FFE3EA',
  floor: '#FFC4D2',
  lavender: '#E4DAFB',
  butter: '#FFF1B8',
  cherry: '#E8343F',
  ink: '#2B2340',
  paper: '#FFFCF7',
  wood: '#C8925A',
  woodDark: '#8A5A2E',
  cream: '#FFFCF7',
  matcha: '#C7D8AB',
  soda: '#BDD8E8',
  charcoal: '#2B2340',
  /** 냉장고 몸체 색 고르기 (기본 = 하양) */
  fridgeColors: ['#FFFFFF', '#E4DAFB', '#FFD6E0', '#FFF1B8', '#CFF3E4', '#E8343F'],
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
