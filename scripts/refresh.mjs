// Pulls MSway's stats from the official hiscores and today's GE prices for the items in the
// bank from the OSRS Wiki, then writes them into public/data. Run by the "Refresh data" workflow,
// only when started by hand. Each source is optional: if one fails, its old file is kept.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const PLAYER = 'MSway';
// The wiki asks for a User-Agent that says what the tool is and how to reach its owner.
const UA = 'msway-osrs-tracker/1.0 (personal progress site; https://github.com/mcui-games/osrs-tracker)';
const today = new Date().toISOString().slice(0, 10);

async function getJson(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  const text = await res.text();
  if (text.length > 20_000_000) throw new Error(`${url} sent an unexpectedly large reply`);
  return JSON.parse(text);
}

const int = (v) => (Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : null);
const write = (file, data) => writeFileSync(`public/data/${file}`, JSON.stringify(data, null, 1) + '\n');
let failures = 0;

// ---- stats ----
try {
  const h = await getJson(`https://secure.runescape.com/m=hiscore_oldschool/index_lite.json?player=${encodeURIComponent(PLAYER)}`);
  const skills = (h.skills ?? []).map((s) => ({ name: String(s.name).slice(0, 40), level: int(s.level), xp: int(s.xp), rank: int(s.rank) }));
  const activities = (h.activities ?? [])
    .map((a) => ({ name: String(a.name).slice(0, 60), score: int(a.score), rank: int(a.rank) }))
    .filter((a) => a.score !== null && a.score > 0);
  if (skills.length < 20) throw new Error('hiscores reply had too few skills');
  write('stats.json', { player: PLAYER, asOf: today, skills, activities });
  console.log(`Stats: ${skills.length} skills, ${activities.length} activities.`);
} catch (e) {
  failures++;
  console.error(`Stats not updated: ${e.message}`);
}

// ---- prices for what's in the bank ----
try {
  const bank = JSON.parse(readFileSync('public/data/bank.json', 'utf8'));
  const ids = new Set(bank.items.map((i) => i.id));
  // One call each for the item list and all latest prices, as the wiki asks (no per-item loops).
  const [mapping, latest] = await Promise.all([
    getJson('https://prices.runescape.wiki/api/v2/osrs/mapping'),
    getJson('https://prices.runescape.wiki/api/v2/osrs/latest'),
  ]);
  const items = {};
  for (const m of mapping) {
    if (!ids.has(m.id)) continue;
    const p = latest.data?.[m.id] ?? {};
    items[m.id] = { name: String(m.name).slice(0, 80), high: int(p.high), low: int(p.low), highalch: int(m.highalch) };
  }
  write('prices.json', { asOf: today, source: 'OSRS Wiki real-time prices', items });

  // Keep one bank value per day for the chart.
  const price = (id) => {
    if (id === 995) return 1; // coins
    const p = items[id];
    if (!p) return 0;
    if (p.high && p.low) return Math.round((p.high + p.low) / 2);
    return p.high ?? p.low ?? 0;
  };
  const value = bank.items.reduce((s, i) => s + price(i.id) * i.qty, 0);
  const history = existsSync('public/data/history.json') ? JSON.parse(readFileSync('public/data/history.json', 'utf8')) : [];
  const next = history.filter((h) => h.date !== today).concat({ date: today, value, bankAsOf: bank.asOf });
  write('history.json', next.sort((a, b) => a.date.localeCompare(b.date)));
  console.log(`Prices for ${Object.keys(items).length} of ${ids.size} bank items; bank value ${value.toLocaleString('en-US')} gp.`);
} catch (e) {
  failures++;
  console.error(`Prices not updated: ${e.message}`);
}

if (failures === 2) process.exit(1);
