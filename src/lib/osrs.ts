/** Game rules used by the site: the XP curve, combat level and skill groups. */

/** XP needed for each level, 1..126 (index = level). */
export const XP_TABLE: number[] = (() => {
  const t = [0, 0];
  let points = 0;
  for (let lvl = 1; lvl < 126; lvl++) {
    points += Math.floor(lvl + 300 * 2 ** (lvl / 7));
    t.push(Math.floor(points / 4));
  }
  return t;
})();

export const MAX_XP = 200_000_000;

/** Level for an XP amount, capped at 99 unless `virtual` (up to 126). */
export function levelForXp(xp: number, virtual = false): number {
  const cap = virtual ? 126 : 99;
  let lvl = 1;
  while (lvl < cap && xp >= XP_TABLE[lvl + 1]) lvl++;
  return lvl;
}

/** Progress toward the next level as 0..1, plus the XP still needed. At 99 it tracks 200M. */
export function nextLevel(xp: number): { progress: number; remaining: number; target: number | 'max' } {
  if (xp >= MAX_XP) return { progress: 1, remaining: 0, target: 'max' };
  const lvl = levelForXp(xp);
  if (lvl >= 99) return { progress: xp / MAX_XP, remaining: MAX_XP - xp, target: 'max' };
  const lo = XP_TABLE[lvl], hi = XP_TABLE[lvl + 1];
  return { progress: (xp - lo) / (hi - lo), remaining: hi - xp, target: lvl + 1 };
}

export interface CombatStats { attack: number; strength: number; defence: number; hitpoints: number; ranged: number; prayer: number; magic: number }

export function combatLevel(s: CombatStats): number {
  const base = 0.25 * (s.defence + s.hitpoints + Math.floor(s.prayer / 2));
  const melee = 0.325 * (s.attack + s.strength);
  const range = 0.325 * Math.floor(1.5 * s.ranged);
  const mage = 0.325 * Math.floor(1.5 * s.magic);
  return Math.floor(base + Math.max(melee, range, mage));
}

export type SkillGroup = 'combat' | 'gathering' | 'artisan' | 'support';
const GROUPS: Record<string, SkillGroup> = {
  Attack: 'combat', Strength: 'combat', Defence: 'combat', Hitpoints: 'combat', Ranged: 'combat', Prayer: 'combat', Magic: 'combat',
  Mining: 'gathering', Fishing: 'gathering', Woodcutting: 'gathering', Farming: 'gathering', Hunter: 'gathering',
  Cooking: 'artisan', Fletching: 'artisan', Firemaking: 'artisan', Crafting: 'artisan', Smithing: 'artisan', Herblore: 'artisan', Runecraft: 'artisan', Construction: 'artisan',
};
export const skillGroup = (name: string): SkillGroup => GROUPS[name] ?? 'support';

/** Short label shown in each skill's badge. */
export const skillAbbr = (name: string) => {
  const special: Record<string, string> = { Hitpoints: 'HP', Runecraft: 'RC', Woodcutting: 'WC', Firemaking: 'FM', Construction: 'Con' };
  return special[name] ?? name.slice(0, 3);
};
