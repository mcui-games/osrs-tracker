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

export interface ValuedItem { id: number; name: string; qty: number; each: number | null; total: number | null }

export function valueBank(bank: Bank, prices: Prices) {
  const items: ValuedItem[] = bank.items.map((i) => {
    const each = unitPrice(i.id, prices);
    return { ...i, each, total: each === null ? null : each * i.qty };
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
