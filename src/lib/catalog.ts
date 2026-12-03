// 기본 식재료 종류와 기본 스티커 (앱에 들어 있는 그림). 사용자 데이터와 분리돼 있어요.
import type { Ingredient } from './types';

/** 기본 스티커 그림 (assets/stickers, tools/stickers.mjs 로 만듦) */
export const STICKER_IMAGES: Record<string, number> = {
  'st-tofu': require('../../assets/stickers/tofu.png'),
  'st-egg': require('../../assets/stickers/egg.png'),
  'st-kimchi': require('../../assets/stickers/kimchi.png'),
  'st-milk': require('../../assets/stickers/milk.png'),
  'st-carrot': require('../../assets/stickers/carrot.png'),
  'st-chicken': require('../../assets/stickers/chicken.png'),
  'st-apple': require('../../assets/stickers/apple.png'),
  'st-greenonion': require('../../assets/stickers/greenonion.png'),
  'st-cheese': require('../../assets/stickers/cheese.png'),
  'st-icecream': require('../../assets/stickers/icecream.png'),
  'st-dumpling': require('../../assets/stickers/dumpling.png'),
  'st-yogurt': require('../../assets/stickers/yogurt.png'),
  'st-broccoli': require('../../assets/stickers/broccoli.png'),
  'st-lemon': require('../../assets/stickers/lemon.png'),
  'st-butter': require('../../assets/stickers/butter.png'),
  'st-sausage': require('../../assets/stickers/sausage.png'),
};

export const CATALOG: Ingredient[] = [
  { id: 'in-tofu', name: '두부', category: '가공식품', defaultUnit: '모', stickerId: 'st-tofu', size: 0.1 },
  { id: 'in-egg', name: '달걀', category: '유제품·달걀', defaultUnit: '개', stickerId: 'st-egg', size: 0.08 },
  { id: 'in-kimchi', name: '김치', category: '반찬', defaultUnit: '통', stickerId: 'st-kimchi', size: 0.14 },
  { id: 'in-milk', name: '우유', category: '유제품·달걀', defaultUnit: 'ml', stickerId: 'st-milk', size: 0.17 },
  { id: 'in-carrot', name: '당근', category: '채소', defaultUnit: '개', stickerId: 'st-carrot', size: 0.12 },
  { id: 'in-chicken', name: '닭안심', category: '육류', defaultUnit: 'g', stickerId: 'st-chicken', size: 0.12 },
  { id: 'in-apple', name: '사과', category: '과일', defaultUnit: '개', stickerId: 'st-apple', size: 0.09 },
  { id: 'in-greenonion', name: '대파', category: '채소', defaultUnit: '단', stickerId: 'st-greenonion', size: 0.15 },
  { id: 'in-cheese', name: '치즈', category: '유제품·달걀', defaultUnit: '장', stickerId: 'st-cheese', size: 0.08 },
  { id: 'in-icecream', name: '아이스크림', category: '간식', defaultUnit: '통', stickerId: 'st-icecream', size: 0.1 },
  { id: 'in-dumpling', name: '만두', category: '냉동식품', defaultUnit: '봉', stickerId: 'st-dumpling', size: 0.13 },
  { id: 'in-yogurt', name: '요거트', category: '유제품·달걀', defaultUnit: '개', stickerId: 'st-yogurt', size: 0.08 },
  { id: 'in-broccoli', name: '브로콜리', category: '채소', defaultUnit: '송이', stickerId: 'st-broccoli', size: 0.11 },
  { id: 'in-lemon', name: '레몬', category: '과일', defaultUnit: '개', stickerId: 'st-lemon', size: 0.08 },
  { id: 'in-butter', name: '버터', category: '유제품·달걀', defaultUnit: 'g', stickerId: 'st-butter', size: 0.08 },
  { id: 'in-sausage', name: '소시지', category: '육류', defaultUnit: '개', stickerId: 'st-sausage', size: 0.1 },
];

export const UNITS = ['개', 'g', 'kg', 'ml', 'L', '봉', '팩', '통', '모', '단', '송이', '장'];
