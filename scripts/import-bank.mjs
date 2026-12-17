// Turns a Bank Memory export ("Copy item data to clipboard": Item id, Item name, Item quantity)
// into public/data/bank.json. Usage: node scripts/import-bank.mjs <file.tsv> <YYYY-MM-DD>
import { readFileSync, writeFileSync } from 'node:fs';

const [file, date] = process.argv.slice(2);
if (!file || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) {
  console.error('Usage: node scripts/import-bank.mjs <file.tsv> <YYYY-MM-DD>');
  process.exit(1);
}
const items = [];
for (const line of readFileSync(file, 'utf8').split(/\r?\n/).slice(1)) {
  if (!line.trim()) continue;
  const [id, name, qty] = line.split('\t');
  const i = Number(id), q = Number(qty);
  if (!Number.isInteger(i) || i < 0 || !Number.isInteger(q) || q <= 0 || !name) {
    console.error(`Skipping line: ${line}`);
    continue;
  }
  items.push({ id: i, name: name.trim().slice(0, 80), qty: q });
}
writeFileSync('public/data/bank.json', JSON.stringify({ asOf: date, items }, null, 1) + '\n');
console.log(`${items.length} items written.`);
