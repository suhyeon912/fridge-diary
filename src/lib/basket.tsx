// 요리 바구니: 냉장고 여러 칸·목록에서 고른 재고 묶음(lot id). 칸을 옮겨도 유지돼요 (앱을 닫으면 비워져요).
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

type Basket = { ids: Set<string>; toggle: (id: string) => void; remove: (id: string) => void; clear: () => void; set: (ids: string[]) => void };

const Ctx = createContext<Basket | null>(null);

export function BasketProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<Set<string>>(new Set());
  const toggle = useCallback((id: string) => setIds((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  }), []);
  const remove = useCallback((id: string) => setIds((s) => {
    const n = new Set(s);
    n.delete(id);
    return n;
  }), []);
  const clear = useCallback(() => setIds(new Set()), []);
  const set = useCallback((list: string[]) => setIds(new Set(list)), []);
  const value = useMemo(() => ({ ids, toggle, remove, clear, set }), [ids, toggle, remove, clear, set]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBasket() {
  const b = useContext(Ctx);
  if (!b) throw new Error('BasketProvider 밖에서 useBasket을 썼어요');
  return b;
}
