import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readBank, readDiaries, readPrices, readProgress, readQuests, readStats, type AllData } from './data';
import { combat, combatExact, diaryTotals, miniquestState, questPoints, questsLeft, questState, valueBank } from './derived';
import { gp } from './format';
import { combatLevel, levelForXp, nextLevel, XP_TABLE } from './osrs';

const file = (f: string) => JSON.parse(readFileSync(`public/data/${f}.json`, 'utf8')) as unknown;

describe('XP curve', () => {
  it('matches known values', () => {
    expect(XP_TABLE[2]).toBe(83);
    expect(XP_TABLE[92]).toBe(6_517_253);
    expect(XP_TABLE[99]).toBe(13_034_431);
    expect(levelForXp(13_034_430)).toBe(98);
    expect(levelForXp(13_034_431)).toBe(99);
    expect(levelForXp(200_000_000)).toBe(99);
    expect(levelForXp(200_000_000, true)).toBe(126);
  });
  it('tracks progress to the next level, then to 200M', () => {
    expect(nextLevel(83)).toMatchObject({ remaining: 174 - 83, target: 3 });
    expect(nextLevel(100_000_000)).toMatchObject({ progress: 0.5, target: 'max' });
  });
});

describe('combat level', () => {
  it('is 126 when maxed and 3 on a new account', () => {
    expect(combatLevel({ attack: 99, strength: 99, defence: 99, hitpoints: 99, ranged: 99, prayer: 99, magic: 99 })).toBe(126);
    expect(combatLevel({ attack: 1, strength: 1, defence: 1, hitpoints: 10, ranged: 1, prayer: 1, magic: 1 })).toBe(3);
  });
});

describe('reading data', () => {
  it('drops malformed stats rows', () => {
    const s = readStats({ asOf: '2026-12-17', skills: [{ name: 'Attack', level: 99, xp: 13034431 }, { name: 'Bad', level: -1, xp: 5 }, 'x'], activities: [{ name: 'Vorkath', score: 120 }, { name: 'Zero', score: 0 }] });
    expect(s.skills).toHaveLength(1);
    expect(s.activities).toHaveLength(1);
    expect(combat(readStats({ skills: [] }))).toBeNull();
  });
  it('values the bank from GE midpoints, counts coins at 1 gp and leaves untradeables out', () => {
    const bank = readBank({ asOf: '2026-12-17', items: [{ id: 995, name: 'Coins', qty: 1000 }, { id: 4151, name: 'Abyssal whip', qty: 2 }, { id: 6570, name: 'Fire cape', qty: 1 }] });
    const prices = readPrices({ items: { 4151: { name: 'Abyssal whip', high: 1_100_000, low: 1_000_000 } } });
    const v = valueBank(bank, prices);
    expect(v.total).toBe(1000 + 2 * 1_050_000);
    expect(v.untradeable.map((i) => i.name)).toEqual(['Fire cape']);
  });
  it('reads the real bank export', () => {
    const bank = readBank(file('bank'));
    expect(bank.items.length).toBe(166);
    expect(bank.items.find((i) => i.id === 995)?.qty).toBe(237_977_859);
  });
});

describe('quests', () => {
  const diaries = readDiaries(file('diaries'));
  const base = (progress: unknown): AllData => ({
    stats: readStats({}), bank: readBank({}), prices: readPrices({}), history: [],
    quests: readQuests(file('quests')), progress: readProgress(progress, diaries.areas), diaries,
  });
  it("matches the wiki's totals: 192 quests for 357 QP and 19 miniquests", () => {
    const d = base({});
    expect(questPoints(d)).toMatchObject({ total: 357, count: 192 });
    expect(d.quests.miniquests).toHaveLength(19);
    expect(diaries.areas).toHaveLength(12);
  });
  it('shows nothing as done until completions are recorded', () => {
    expect(questState(base({ questsDone: ["Cook's Assistant"] }), "Cook's Assistant")).toBe('unknown');
    const d = base({ questsRecorded: true, questsDone: ["Cook's Assistant", 'Dragon Slayer I'] });
    expect(questState(d, "Cook's Assistant")).toBe('done');
    expect(questState(d, 'Demon Slayer')).toBe('todo');
    expect(questPoints(d).earned).toBe(3);
  });
});

describe('your recorded progress', () => {
  const diaries = readDiaries(file('diaries'));
  const d: AllData = {
    stats: readStats(file('stats')), bank: readBank(file('bank')), prices: readPrices(file('prices')), history: [],
    quests: readQuests(file('quests')), progress: readProgress(file('progress'), diaries.areas), diaries,
  };
  it('matches the in-game summary: 182/192 quests and 400/492 diary tasks', () => {
    expect(questPoints(d).doneCount).toBe(182);
    expect(questsLeft(d)).toHaveLength(10);
    expect(diaryTotals(d)).toMatchObject({ tasks: 400, total: 492, tiers: 33 });
    expect(miniquestState(d, 'The Frozen Door')).toBe('started');
    expect(miniquestState(d, 'Into the Tombs')).toBe('todo');
  });
  it('shows combat level with the decimal, like the game (123.6)', () => {
    expect(combatExact(d.stats)).toBe(123.6);
  });
  it('still reads an old-style diary entry (just a tier count)', () => {
    expect(readProgress({ diaries: { Varrock: 2 } }, ['Varrock']).diaries.Varrock).toEqual({ tiers: 2, tasks: null, total: null });
  });
});

describe('formatting', () => {
  it('shortens coins', () => {
    expect(gp(237_977_859)).toBe('238M');
    expect(gp(1_250_000_000)).toBe('1.25B');
  });
});
