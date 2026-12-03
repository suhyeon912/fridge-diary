// 앱 데이터 저장소: 기기(AsyncStorage) + 클라우드(Supabase) 동기화.
// 새 앱에서는 아래 "액션" 부분만 앱에 맞게 바꾸고, 저장·동기화 부분은 그대로 둬요.
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';

import { emptyData, newFridge, sampleLots } from './defaults';
import { uid } from './format';
import { merge, sameData, track } from './merge';
import { pullRemote, pushRemote, useSession } from './sync';
import type { Data, Fridge, Lot, Settings } from './types';

const KEY = `${Constants.expoConfig?.slug ?? 'app'}:data:v1`;

type Store = {
  ready: boolean;
  /** 로그인 직후 클라우드와 맞춰보는 중 */
  syncing: boolean;
  data: Data;
  setSettings: (patch: Partial<Settings>) => void;
  /* ---- 냉장고 ---- */
  /** 기본 냉장고 만들기 (+ 예시 재료) */
  setupFridge: (opts: { name?: string; color?: string; samples: boolean }) => void;
  updateFridge: (id: string, patch: Partial<Fridge>) => void;
  /* ---- 재고 ---- */
  saveLot: (lot: Omit<Lot, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Lot;
  /** 위치만 바꾸기 (드래그·칸 이동) */
  placeLot: (id: string, pos: { zoneId?: string; x: number; z: number }) => void;
  /** 수량 차감. 0이 되면 재고에서 빠져요 (스티커는 남아요) */
  consumeLot: (id: string, amount: number) => Lot | undefined;
  deleteLot: (id: string) => Lot | undefined;
  restoreLot: (lot: Lot) => void;
  clearSamples: () => void;
};

const Ctx = createContext<Store | null>(null);

const normalize = (d: Partial<Data>): Data => ({ ...emptyData(), ...d, settings: { ...emptyData().settings, ...d.settings } }) as Data;
const saveLocal = (d: Data) => AsyncStorage.setItem(KEY, JSON.stringify({ ...d, savedAt: Date.now() })).catch(() => {});

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data>(emptyData);
  const [ready, setReady] = useState(false);
  const session = useSession();
  const latest = useRef(data);
  useLayoutEffect(() => {
    latest.current = data;
  });
  const [syncedUser, setSyncedUser] = useState<string | null>(null);
  const syncing = Boolean(session) && syncedUser !== session?.user.id;

  // 기기에 저장된 데이터 불러오기
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) setData(normalize(JSON.parse(raw)));
      } catch {}
      setReady(true);
    })();
  }, []);

  // 클라우드와 합치기: 받아서 → 항목별로 합치고 → 다르면 화면·기기에 반영 → 올리기
  const busy = useRef(false);
  const again = useRef(false);
  const sessionRef = useRef(session);
  useLayoutEffect(() => {
    sessionRef.current = session;
  });
  const syncNow = useCallback(async () => {
    if (!sessionRef.current) return;
    if (busy.current) {
      again.current = true;
      return;
    }
    busy.current = true;
    try {
      do {
        again.current = false;
        const s = sessionRef.current;
        if (!s) break;
        try {
          const remote = await pullRemote(s);
          const remoteData = remote ? normalize(remote.data) : null;
          const base = latest.current;
          const merged = remoteData ? merge(base, remoteData) : base;
          if (!sameData(merged, base)) {
            // 그 사이에 이 기기에서 또 고쳤으면 그것까지 합쳐요
            setData((cur) => (cur === base ? merged : merge(cur, merged)));
            saveLocal(merged);
          }
          if (!remoteData || !sameData(merged, remoteData)) await pushRemote(merged, Date.now());
        } catch {
          // 연결이 안 되면 다음 기회에
        }
      } while (again.current);
    } finally {
      busy.current = false;
    }
  }, []);

  // 로그인하면 바로 합치고
  useEffect(() => {
    if (!ready || !session) return;
    const userId = session.user.id;
    syncNow().finally(() => setSyncedUser(userId));
  }, [ready, session, syncNow]);

  // 다시 화면으로 돌아오거나, 켜져 있는 동안 30초마다 다른 기기에서 쓴 것을 받아와요
  useEffect(() => {
    if (!ready || !session) return;
    const tick = () => syncNow();
    const iv = setInterval(() => {
      if (Platform.OS !== 'web' || document.visibilityState === 'visible') tick();
    }, 30000);
    if (Platform.OS === 'web') {
      const onVis = () => document.visibilityState === 'visible' && tick();
      window.addEventListener('focus', tick);
      document.addEventListener('visibilitychange', onVis);
      return () => {
        clearInterval(iv);
        window.removeEventListener('focus', tick);
        document.removeEventListener('visibilitychange', onVis);
      };
    }
    const sub = AppState.addEventListener('change', (st) => st === 'active' && tick());
    return () => {
      clearInterval(iv);
      sub.remove();
    };
  }, [ready, session, syncNow]);

  // 바뀌면 저장 (기기 + 클라우드), 0.6초 모아서 한 번에
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const update = useCallback((fn: (d: Data) => Data) => {
    setData((prev) => {
      const changed = fn(prev);
      if (changed === prev) return prev;
      const next = track(prev, changed);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        saveLocal(latest.current);
        syncNow();
      }, 600);
      return next;
    });
  }, [syncNow]);

  const store = useMemo<Store>(() => ({
    ready,
    syncing,
    data,
    setSettings: (patch) => update((d) => ({ ...d, settings: { ...d.settings, ...patch } })),
    setupFridge: ({ name, color, samples }) =>
      update((d) => {
        const f = newFridge(name, color);
        return { ...d, fridges: d.fridges.length ? d.fridges : [f], lots: samples ? [...d.lots, ...sampleLots(f.id)] : d.lots, settings: { ...d.settings, onboarded: true } };
      }),
    updateFridge: (id, patch) => update((d) => ({ ...d, fridges: d.fridges.map((f) => (f.id === id ? { ...f, ...patch } : f)) })),
    saveLot: (input) => {
      const now = Date.now();
      let saved!: Lot;
      update((d) => {
        const old = input.id ? d.lots.find((t) => t.id === input.id) : undefined;
        saved = { ...(old ?? { createdAt: now }), ...input, qty: Math.max(0, input.qty), id: input.id ?? uid(), updatedAt: now } as Lot;
        return { ...d, lots: old ? d.lots.map((t) => (t.id === saved.id ? saved : t)) : [...d.lots, saved] };
      });
      return saved;
    },
    placeLot: (id, pos) =>
      update((d) => ({
        ...d,
        lots: d.lots.map((l) => (l.id === id ? { ...l, zoneId: pos.zoneId ?? l.zoneId, x: Math.min(1, Math.max(0, pos.x)), z: Math.min(1, Math.max(0, pos.z)), updatedAt: Date.now() } : l)),
      })),
    consumeLot: (id, amount) => {
      const old = data.lots.find((l) => l.id === id);
      update((d) => {
        const l = d.lots.find((x) => x.id === id);
        if (!l) return d;
        const qty = Math.max(0, +(l.qty - amount).toFixed(3));
        return { ...d, lots: qty === 0 ? d.lots.filter((x) => x.id !== id) : d.lots.map((x) => (x.id === id ? { ...x, qty, updatedAt: Date.now() } : x)) };
      });
      return old;
    },
    deleteLot: (id) => {
      const it = data.lots.find((t) => t.id === id);
      update((d) => ({ ...d, lots: d.lots.filter((t) => t.id !== id) }));
      return it;
    },
    restoreLot: (lot) => update((d) => ({ ...d, lots: d.lots.some((l) => l.id === lot.id) ? d.lots.map((l) => (l.id === lot.id ? lot : l)) : [...d.lots, lot] })),
    clearSamples: () => update((d) => ({ ...d, lots: d.lots.filter((l) => !l.sample) })),
  }), [ready, syncing, data, update]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider 밖에서 useStore를 썼어요');
  return s;
}
