import type { AllData, Bank, Prices, Quest, Skill, Stats } from './data';
import { combatLevel } from './osrs';

export const skillsOnly = (s: Stats): Skill[] => s.skills.filter((k) => k.name !== 'Overall');
export const overall = (s: Stats): Skill | undefined => s.skills.find((k) => k.name === 'Overall');
const lvl = (s: Stats, name: string) => s.skills.find((k) => k.name === name)?.level ?? 1;

export function combat(s: Stats): number | null {
  if (skillsOnly(s).length === 0) return null;
  return combatLevel({
    attack: lvl(s, 'Attack'), strength: lvl(s, 'Strength'), defence: lvl(s, 'Defence'),
    hitpoints: Math.max(10, lvl(s, 'Hitpoints')), ranged: lvl(s, 'Ranged'), prayer: lvl(s, 'Prayer'), magic: lvl(s, 'Magic'),
  });
}

/** GE value per item: midpoint of the latest buy and sell price. Coins are 1 gp; untradeables are null. */
export function unitPrice(id: number, prices: Prices): number | null {
  if (id === 995) return 1;
  const p = prices.items[id];
  if (!p) return null;
  if (p.high && p.low) return Math.round((p.high + p.low) / 2);
  return p.high ?? p.low ?? null;
}

export interface ValuedItem { id: number; name: string; qty: number; each: number | null; total: number | null; via?: string }

export function valueBank(bank: Bank, prices: Prices) {
  const items: ValuedItem[] = bank.items.map((i) => {
    const each = unitPrice(i.id, prices);
    const via = prices.items[i.id]?.via;
    return { ...i, each, total: each === null ? null : each * i.qty, ...(via ? { via } : {}) };
  });
  const priced = items.filter((i) => i.total !== null);
  const total = priced.reduce((s, i) => s + (i.total ?? 0), 0);
  const coins = bank.items.find((i) => i.id === 995)?.qty ?? 0;
  const untradeable = items.filter((i) => i.total === null);
  return { items, total, coins, untradeable, pricesLoaded: Object.keys(prices.items).length > 0 };
}

/** Top-level quests only (Recipe for Disaster's parts are listed under it). */
export const mainQuests = (d: AllData): Quest[] => d.quests.quests.filter((q) => !q.parent);

export function questPoints(d: AllData) {
  const list = mainQuests(d);
  const total = list.reduce((s, q) => s + q.qp, 0);
  const done = list.filter((q) => d.progress.questsDone.has(q.name));
  return { total, earned: done.reduce((s, q) => s + q.qp, 0), doneCount: done.length, count: list.length };
}

export type QuestState = 'done' | 'started' | 'todo' | 'unknown';
export function questState(d: AllData, name: string): QuestState {
  if (!d.progress.questsRecorded) return 'unknown';
  if (d.progress.questsDone.has(name)) return 'done';
  if (d.progress.questsStarted.has(name)) return 'started';
  return 'todo';
}

/** Combat level with the decimal the game now shows (e.g. 123.6). */
export function combatExact(s: Stats): number | null {
  if (skillsOnly(s).length === 0) return null;
  const base = 0.25 * (lvl(s, 'Defence') + Math.max(10, lvl(s, 'Hitpoints')) + Math.floor(lvl(s, 'Prayer') / 2));
  const best = Math.max(0.325 * (lvl(s, 'Attack') + lvl(s, 'Strength')), 0.325 * Math.floor(1.5 * lvl(s, 'Ranged')), 0.325 * Math.floor(1.5 * lvl(s, 'Magic')));
  return Math.floor((base + best) * 10 + 1e-9) / 10;
}

export function diaryTotals(d: AllData) {
  const areas = Object.values(d.progress.diaries);
  const tiers = areas.reduce((s, a) => s + a.tiers, 0);
  const withTasks = areas.filter((a) => a.tasks !== null && a.total !== null);
  return {
    tiers,
    maxTiers: d.diaries.areas.length * 4,
    fullAreas: areas.filter((a) => a.tiers >= 4).length,
    tasks: withTasks.reduce((s, a) => s + (a.tasks ?? 0), 0),
    total: withTasks.length === d.diaries.areas.length ? withTasks.reduce((s, a) => s + (a.total ?? 0), 0) : 0,
  };
}

export function miniquestState(d: AllData, name: string): QuestState {
  if (!d.progress.questsRecorded) return 'unknown';
  if (d.progress.miniquestsDone.has(name)) return 'done';
  if (d.progress.miniquestsStarted.has(name)) return 'started';
  return 'todo';
}

/** Quests still open, in list order. */
export const questsLeft = (d: AllData): Quest[] =>
  d.progress.questsRecorded ? mainQuests(d).filter((q) => !d.progress.questsDone.has(q.name)) : [];
