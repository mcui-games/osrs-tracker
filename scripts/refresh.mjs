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
  const byId = new Map(mapping.map((m) => [m.id, m]));
  const byName = new Map(mapping.map((m) => [String(m.name).toLowerCase(), m]));
  const priced = (m) => {
    const p = latest.data?.[m.id];
    return p && (p.high || p.low) ? p : null;
  };
  // Charged, imbued, degraded or upgraded items often have no GE price of their own. Fall back to
  // the version that does trade: the same name, then "(uncharged)"/"(empty)", then the name with
  // its suffixes removed. Every substitution is logged so it can be checked.
  const fallbacks = (name) => {
    const bare = name.replace(/\s*\([^()]*\)/g, '').trim();
    const noNum = name.replace(/\s+\d+$/, '').trim();
    return [...new Set([name, `${name} (uncharged)`, `${name} (empty)`, bare, `${bare} (uncharged)`, `${bare} (empty)`, noNum])];
  };
  // Untradeable items that give tradeable parts back when reverted (per the OSRS Wiki):
  // valued at what reverting returns.
  const PARTS = {
    'Avernic treads (pr)(et)': ['Avernic treads', 'Primordial boots', 'Eternal boots'],
    'Emberlight': ['Tormented synapse'],
    'Scorching bow': ['Tormented synapse'],
  };
  const items = {};
  const unpriced = [];
  for (const b of bank.items) {
    if (b.id === 995) continue;
    let m = byId.get(b.id), via;
    const parts = PARTS[b.name]?.map((n) => byName.get(n.toLowerCase())).map((x) => (x && priced(x) ? x : null));
    if ((!m || !priced(m)) && parts && parts.every(Boolean)) {
      const sum = (k) => parts.reduce((t, x) => t + (int(priced(x)[k]) ?? int(priced(x).high ?? priced(x).low) ?? 0), 0);
      via = parts.map((x) => x.name).join(' + ');
      console.log(`  ${b.name} -> valued as parts: ${via}`);
      items[b.id] = { name: b.name.slice(0, 80), high: sum('high'), low: sum('low'), highalch: null, via: via.slice(0, 80) };
      continue;
    }
    if (!m || !priced(m)) {
      const alt = fallbacks(b.name).map((n) => byName.get(n.toLowerCase())).find((x) => x && priced(x));
      if (alt) { m = alt; via = alt.name; console.log(`  ${b.name} -> priced as "${alt.name}" (${alt.id})`); }
    }
    const p = m ? priced(m) : null;
    if (!m || !p) { unpriced.push(b.name); continue; }
    items[b.id] = { name: b.name.slice(0, 80), high: int(p.high), low: int(p.low), highalch: int(m.highalch), ...(via ? { via: String(via).slice(0, 80) } : {}) };
  }
  console.log(`  No GE price: ${unpriced.join(', ')}`);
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
