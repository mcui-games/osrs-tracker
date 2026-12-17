import { Bar, Empty, Link, Panel, Stat } from '../components/ui';
import type { AllData } from '../lib/data';
import { combat, overall, questPoints, skillsOnly, valueBank } from '../lib/derived';
import { day, gp, whole } from '../lib/format';

export function HomePage({ d }: { d: AllData }) {
  const all = overall(d.stats);
  const skills = skillsOnly(d.stats);
  const maxed = skills.filter((s) => s.level >= 99).length;
  const bank = valueBank(d.bank, d.prices);
  const qp = questPoints(d);
  const diaryTiers = Object.values(d.progress.diaries).reduce((s, n) => s + n, 0);
  const kc = [...d.stats.activities].filter((a) => !/^(League|Deadman|Bounty|LMS|PvP|Colosseum Glory|Collections)/i.test(a.name))
    .sort((a, b) => b.score - a.score).slice(0, 10);

  return (
    <>
      <section className="banner-card">
        <div className="stats">
          <Stat label="Total level" value={whole(all?.level)} sub={all ? `${whole(all.xp)} xp` : 'Waiting for the first refresh'} />
          <Stat label="Combat" value={whole(combat(d.stats))} />
          <Stat label="99s" value={skills.length ? `${maxed} / ${skills.length}` : '—'} />
          <Stat label="Bank value" value={bank.pricesLoaded ? gp(bank.total) : '—'} sub={bank.pricesLoaded ? `incl. ${gp(bank.coins)} coins` : undefined} />
        </div>
        <p className="asof">Stats {day(d.stats.asOf)} · Bank {day(d.bank.asOf)} · Prices {day(d.prices.asOf)}</p>
      </section>

      <div className="grid-2">
        <Panel title="Quests" action={<Link to="quests">Quest list →</Link>}>
          {d.progress.questsRecorded ? (
            <>
              <p className="big"><span className="gold">{qp.earned}</span> <span className="of">/ {qp.total} QP</span></p>
              <Bar value={qp.earned / qp.total} label="Quest points" tone="green" />
              <p className="muted small">{qp.doneCount} of {qp.count} quests complete</p>
            </>
          ) : <Empty>{qp.count} quests worth {qp.total} QP. Your completions haven't been recorded yet.</Empty>}
        </Panel>
        <Panel title="Achievement Diaries" action={<Link to="diaries">Diaries →</Link>}>
          {d.progress.diariesRecorded ? (
            <>
              <p className="big"><span className="gold">{diaryTiers}</span> <span className="of">/ {d.diaries.areas.length * 4} tiers</span></p>
              <Bar value={diaryTiers / (d.diaries.areas.length * 4)} label="Diary tiers" tone="green" />
            </>
          ) : <Empty>{d.diaries.areas.length} areas × 4 tiers. Not recorded yet.</Empty>}
        </Panel>
      </div>

      <Panel title="Kill counts & clues">
        {kc.length === 0 ? <Empty>These come in with the first stats refresh.</Empty> : (
          <ul className="kc">
            {kc.map((a) => <li key={a.name}><span>{a.name}</span><span className="gold">{whole(a.score)}</span></li>)}
          </ul>
        )}
      </Panel>
    </>
  );
}
