const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

export const won = (n: number) => Math.round(n).toLocaleString('ko-KR');
export const wonText = (n: number) => `${won(n)}원`;
/** 달력 칸처럼 좁은 곳: 100만 원 이상은 '320만' */
export const compact = (n: number) => (n >= 1_000_000 ? `${Math.round(n / 10_000)}만` : won(n));

export const pad = (n: number) => String(n).padStart(2, '0');
export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayKey = () => toKey(new Date());
export const monthOf = (dateKey: string) => dateKey.slice(0, 7);
export const parseKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d || 1);
};
export const shiftMonth = (ym: string, by: number) => {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
export const daysIn = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};
export const monthLabel = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return `${y}년 ${m}월`;
};
export const dayLabel = (k: string) => {
  const d = parseKey(k);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEK[d.getDay()]})`;
};
export const dayShort = (k: string) => {
  const d = parseKey(k);
  return `${d.getDate()}일 ${WEEK[d.getDay()]}요일`;
};
export const weekday = (k: string) => WEEK[parseKey(k).getDay()];

/** 숫자만 남겨 금액으로 (최대 12자리) */
export const digits = (s: string) => {
  const v = s.replace(/\D/g, '').slice(0, 12);
  return v ? Number(v) : 0;
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const addDays = (k: string, n: number) => {
  const d = parseKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
};
export const diffDays = (a: string, b: string) => Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 86400000);
