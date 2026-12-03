// 여러 기기에서 고친 내용을 합쳐요.
// 항목마다 마지막으로 고친 시각(u)을 붙이고, 지운 항목은 '지운 시각'을 남겨서
// 폰에서 쓴 것과 PC에서 쓴 것이 서로 덮어쓰지 않게 해요.
import { COLLECTIONS } from './defaults';
import type { Data } from './types';

type Item = { id: string; u?: number; updatedAt?: number };
// 합칠 배열 이름들은 defaults.ts 의 COLLECTIONS 에서 정해요
const COLLS = COLLECTIONS;
type Coll = (typeof COLLS)[number];
const KEEP_DELETED = 60 * 86400000; // 지운 기록은 60일 동안 기억

const ver = (x: Item) => x.u ?? x.updatedAt ?? 0;

/** 바뀐 항목에 시각을 찍고, 사라진 항목은 지운 시각을 남겨요. */
export function track(prev: Data, next: Data, now = Date.now()): Data {
  const deleted = { ...(next.deleted ?? {}) };
  const out = { ...next } as Data;
  for (const key of COLLS) {
    const before = new Map((prev[key] as Item[]).map((x) => [x.id, x]));
    const after = next[key] as Item[];
    if (before.size === after.length && after.every((x) => before.get(x.id) === x)) continue;
    const ids = new Set(after.map((x) => x.id));
    for (const id of before.keys()) if (!ids.has(id)) deleted[id] = now;
    (out[key] as Item[]) = after.map((x) => {
      if (before.get(x.id) === x) return x;
      delete deleted[x.id];
      return { ...x, u: now };
    });
  }
  out.deleted = deleted;
  if (prev.settings !== next.settings) out.settingsU = now;
  return out;
}

/** 두 기기의 데이터를 항목 단위로 합쳐요 (같은 항목은 더 나중에 고친 쪽). */
export function merge(local: Data, remote: Data): Data {
  const now = Date.now();
  const deleted: Record<string, number> = {};
  for (const src of [remote.deleted ?? {}, local.deleted ?? {}])
    for (const [id, t] of Object.entries(src)) if (now - t < KEEP_DELETED) deleted[id] = Math.max(deleted[id] ?? 0, t);

  const out = { ...local } as Data;
  for (const key of COLLS) {
    const map = new Map<string, Item>();
    for (const x of (remote[key] ?? []) as Item[]) map.set(x.id, x);
    for (const x of (local[key] ?? []) as Item[]) {
      const r = map.get(x.id);
      if (!r || ver(x) >= ver(r)) map.set(x.id, x);
    }
    // 로컬 순서를 먼저, 새로 들어온 건 뒤에
    const order = [...((local[key] ?? []) as Item[]).map((x) => x.id), ...((remote[key] ?? []) as Item[]).map((x) => x.id)];
    const seen = new Set<string>();
    const list: Item[] = [];
    for (const id of order) {
      if (seen.has(id)) continue;
      seen.add(id);
      const x = map.get(id)!;
      const del = deleted[id];
      if (del && del >= ver(x)) continue;
      if (del) delete deleted[id];
      list.push(x);
    }
    (out[key as Coll] as Item[]) = list;
  }
  const remoteSettingsNewer = (remote.settingsU ?? 0) >= (local.settingsU ?? 0);
  out.settings = remoteSettingsNewer ? { ...local.settings, ...remote.settings } : { ...remote.settings, ...local.settings };
  out.settingsU = Math.max(local.settingsU ?? 0, remote.settingsU ?? 0);
  out.deleted = deleted;
  return out;
}

/** 내용이 같은지 (저장 시각 등은 빼고) */
export const sameData = (a: Data, b: Data) => JSON.stringify(a) === JSON.stringify(b);
