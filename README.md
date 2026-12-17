<h1 align="center">🛡️ MSway · OSRS Tracker</h1>

<p align="center">
  Stats, bank, quests and diaries for my Old School RuneScape account.<br>
  <a href="https://mcui-games.github.io/osrs-tracker/"><b>Open the site →</b></a>
</p>

- **Overview**: total level, combat level, 99s, bank value, quest points, diaries and top kill counts
- **Skills**: every skill with XP, progress to the next level (or to 200M) and virtual levels
- **Bank**: GE value, most valuable items, a searchable item list, untradeables, and value over time
- **Quests**: all 192 quests, Recipe for Disaster's parts and 19 miniquests, in the game's red / yellow / green
- **Diaries**: 12 areas × 4 tiers

## Updating

Nothing runs on a schedule.

- **Stats and prices:** Actions → *Build and deploy* → *Run workflow* (leave "refresh" ticked). It pulls the hiscores for MSway and the OSRS Wiki's GE prices for the items in the bank, saves a bank-value point for the chart, and redeploys.
- **Bank:** in RuneLite's Bank Memory panel, right-click the item list → *Copy item data to clipboard*, save it as a `.tsv` in `data-src/`, then `npm run import-bank -- data-src/<file>.tsv YYYY-MM-DD`.
- **Quests and diaries:** `public/data/progress.json`.

<sub>Quest list and GE prices from the <a href="https://oldschool.runescape.wiki/">Old School RuneScape Wiki</a>, licensed CC BY-NC-SA 3.0; `public/data/quests.json` and `public/data/diaries.json` are shared under the same licence. Stats from the official hiscores. A personal, non-commercial tracker, not affiliated with Jagex. All artwork is original.</sub>
