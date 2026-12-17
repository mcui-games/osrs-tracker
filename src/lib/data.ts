/**
 * Reads the JSON files in public/data. Everything is checked on the way in: rows that don't fit
 * are dropped, text is length-capped, and numbers must be finite. The page never renders raw HTML.
 */

export interface Skill { name: string; level: number; xp: number }
export interface Activity { name: string; score: number }
export interface Stats { asOf: string | null; skills: Skill[]; activities: Activity[] }

export interface BankItem { id: number; name: string; qty: number }
export interface Bank { asOf: string | null; items: BankItem[] }

export interface Price { name: string; high: number | null; low: number | null; highalch: number | null; via?: string }
export interface Prices { asOf: string | null; items: Record<number, Price> }

export interface HistoryPoint { date: string; value: number }

export interface Quest {
  n: string; name: string; difficulty: string; length: string; qp: number;
  series: string | null; released: string; members: boolean; parent?: string;
}
export interface Miniquest { name: string; difficulty: string; length: string; series: string | null; released: string }
export interface QuestList { quests: Quest[]; miniquests: Miniquest[] }

export interface DiaryArea { tiers: number; tasks: number | null; total: number | null }
export interface Counter { done: number; total: number }
export interface Progress {
  asOf: string | null;
  questsRecorded: boolean; questsDone: Set<string>; questsStarted: Set<string>;
  miniquestsDone: Set<string>; miniquestsStarted: Set<string>;
  diariesRecorded: boolean; diaries: Record<string, DiaryArea>;
  combatTasks: Counter | null; collectionLog: Counter | null;
}
export interface Diaries { tiers: string[]; areas: string[] }

export interface AllData { stats: Stats; bank: Bank; prices: Prices; history: HistoryPoint[]; quests: QuestList; progress: Progress; diaries: Diaries }

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => !!v && typeof v === 'object' && !Array.isArray(v);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v.slice(0, 5000) : []);
const str = (v: unknown, max = 100) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const nat = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
const date = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const names = (v: unknown) => new Set(arr(v).map((x) => str(x)).filter(Boolean));

export function readStats(raw: unknown): Stats {
  const r = isRec(raw) ? raw : {};
  const skills = arr(r.skills).flatMap((s) => {
    if (!isRec(s)) return [];
    const name = str(s.name, 40), level = nat(s.level), xp = nat(s.xp);
    return name && level !== null && xp !== null ? [{ name, level, xp }] : [];
  });
  const activities = arr(r.activities).flatMap((a) => {
    if (!isRec(a)) return [];
    const name = str(a.name, 60), score = nat(a.score);
    return name && score ? [{ name, score }] : [];
  });
  return { asOf: date(r.asOf), skills, activities };
}

export function readBank(raw: unknown): Bank {
  const r = isRec(raw) ? raw : {};
  const items = arr(r.items).flatMap((i) => {
    if (!isRec(i)) return [];
    const id = nat(i.id), qty = nat(i.qty), name = str(i.name, 80);
    return id !== null && qty && name && Number.isInteger(id) ? [{ id, name, qty }] : [];
  });
  return { asOf: date(r.asOf), items };
}

export function readPrices(raw: unknown): Prices {
  const r = isRec(raw) ? raw : {};
  const items: Record<number, Price> = {};
  if (isRec(r.items)) {
    for (const [k, v] of Object.entries(r.items).slice(0, 5000)) {
      const id = Number(k);
      if (!Number.isInteger(id) || !isRec(v)) continue;
      const via = str(v.via, 80);
      items[id] = { name: str(v.name, 80), high: nat(v.high), low: nat(v.low), highalch: nat(v.highalch), ...(via ? { via } : {}) };
    }
  }
  return { asOf: date(r.asOf), items };
}

export function readHistory(raw: unknown): HistoryPoint[] {
  return arr(raw).flatMap((h) => {
    if (!isRec(h)) return [];
    const d = date(h.date), value = nat(h.value);
    return d && value !== null ? [{ date: d, value }] : [];
  }).sort((a, b) => a.date.localeCompare(b.date));
}

export function readQuests(raw: unknown): QuestList {
  const r = isRec(raw) ? raw : {};
  const quests = arr(r.quests).flatMap((q) => {
    if (!isRec(q)) return [];
    const name = str(q.name), qp = nat(q.qp);
    if (!name || qp === null) return [];
    const out: Quest = {
      n: str(q.n, 10), name, difficulty: str(q.difficulty, 20), length: str(q.length, 20), qp,
      series: str(q.series, 60) || null, released: str(q.released, 30), members: q.members === true,
    };
    const parent = str(q.parent);
    if (parent) out.parent = parent;
    return [out];
  });
  const miniquests = arr(r.miniquests).flatMap((m) => {
    if (!isRec(m)) return [];
    const name = str(m.name);
    return name ? [{ name, difficulty: str(m.difficulty, 20), length: str(m.length, 20), series: str(m.series, 60) || null, released: str(m.released, 30) }] : [];
  });
  return { quests, miniquests };
}

const counter = (v: unknown): Counter | null => {
  if (!isRec(v)) return null;
  const done = nat(v.done), total = nat(v.total);
  return done !== null && total ? { done: Math.min(done, total), total } : null;
};

export function readProgress(raw: unknown, areas: string[]): Progress {
  const r = isRec(raw) ? raw : {};
  const diaries: Record<string, DiaryArea> = {};
  if (isRec(r.diaries)) {
    for (const a of areas) {
      const v = r.diaries[a];
      // Older files stored just the number of tiers done.
      const tiers = nat(isRec(v) ? v.tiers : v);
      if (tiers === null) continue;
      const tasks = isRec(v) ? nat(v.tasks) : null, total = isRec(v) ? nat(v.total) : null;
      diaries[a] = { tiers: Math.min(4, Math.floor(tiers)), tasks, total: total && tasks !== null && tasks <= total ? total : null };
    }
  }
  const account = isRec(r.account) ? r.account : {};
  return {
    asOf: date(r.asOf),
    questsRecorded: r.questsRecorded === true,
    questsDone: names(r.questsDone), questsStarted: names(r.questsStarted),
    miniquestsDone: names(r.miniquestsDone), miniquestsStarted: names(r.miniquestsStarted),
    diariesRecorded: r.diariesRecorded === true, diaries,
    combatTasks: counter(account.combatTasks), collectionLog: counter(account.collectionLog),
  };
}

export function readDiaries(raw: unknown): Diaries {
  const r = isRec(raw) ? raw : {};
  return { tiers: arr(r.tiers).map((t) => str(t, 20)).filter(Boolean), areas: arr(r.areas).map((a) => str(a, 40)).filter(Boolean) };
}

const FILES = ['stats', 'bank', 'prices', 'history', 'quests', 'progress', 'diaries'] as const;

export async function loadAll(): Promise<AllData> {
  const texts = await Promise.all(FILES.map(async (f) => {
    const res = await fetch(`${import.meta.env.BASE_URL}data/${f}.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`Couldn't load ${f}.json (${res.status})`);
    const text = await res.text();
    if (text.length > 5_000_000) throw new Error(`${f}.json is too large`);
    return JSON.parse(text) as unknown;
  }));
  const [stats, bank, prices, history, quests, progress, diaries] = texts;
  const d = readDiaries(diaries);
  return {
    stats: readStats(stats), bank: readBank(bank), prices: readPrices(prices), history: readHistory(history),
    quests: readQuests(quests), progress: readProgress(progress, d.areas), diaries: d,
  };
}
