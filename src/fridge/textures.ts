// 스티커 텍스처 캐시. 기본 스티커(앱 에셋 번호)와 사진 스티커(data URL)를 같은 방식으로 불러요.
import { Asset } from 'expo-asset';
import { Platform } from 'react-native';
import * as THREE from 'three';

import { STICKER_IMAGES } from '@/lib/catalog';
import type { Sticker } from '@/lib/types';

const cache = new Map<string, THREE.Texture>();
const loader = new THREE.TextureLoader();

/** 화면(Image)에서 쓸 주소 */
export function stickerSource(id: string, custom?: Sticker[]): number | { uri: string } | undefined {
  if (STICKER_IMAGES[id]) return STICKER_IMAGES[id];
  const s = custom?.find((x) => x.id === id);
  return s?.uri ? { uri: s.uri } : undefined;
}

export function stickerTexture(id: string, custom?: Sticker[]): THREE.Texture | null {
  const hit = cache.get(id);
  if (hit) return hit;
  const mod = STICKER_IMAGES[id];
  const uri = custom?.find((x) => x.id === id)?.uri;
  if (mod === undefined && !uri) return null;
  // 웹은 주소 문자열, 앱은 에셋 번호를 그대로 (R3F native 가 expo-asset 으로 풀어요)
  const src: string = mod !== undefined ? (Platform.OS === 'web' ? Asset.fromModule(mod).uri : (mod as unknown as string)) : uri!;
  const tex = loader.load(src);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(id, tex);
  return tex;
}
