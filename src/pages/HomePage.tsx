import { Bar, Empty, Link, Panel, Stat } from '../components/ui';
import type { AllData, Counter } from '../lib/data';
import { combatExact, diaryTotals, overall, questPoints, questsLeft, skillsOnly, valueBank } from '../lib/derived';
import { day, gp, whole } from '../lib/format';
import { nextLevel, skillAbbr, skillGroup, XP_TABLE } from '../lib/osrs';

function Progress({ title, done, total, sub, to }: { title: string; done: number; total: number; sub?: string; to?: 'quests' | 'diaries' }) {
  return (
    <div className="progress-card">
      <div className="progress-top">
        <span className="progress-title">{to ? <Link to={to}>{title}</Link> : title}</span>
        <span className="progress-pct">{Math.floor((done / total) * 100)}%</span>
      </div>
      <p className="progress-num"><span className="gold">{whole(done)}</span> <span className="of">/ {whole(total)}</span></p>
      <Bar value={done / total} label={title} tone="green" />
      {sub && <p className="muted small">{sub}</p>}
    </div>
  );
}

const counter = (c: Counter | null, title: string, sub?: string) =>
  c ? <Progress title={title} done={c.done} total={c.total} sub={sub} /> : null;

export function HomePage({ d }: { d: AllData }) {
  const all = overall(d.stats);
  const skills = skillsOnly(d.stats);
  const maxed = skills.filter((s) => s.level >= 99).length;
  const bank = valueBank(d.bank, d.prices);
  const qp = questPoints(d);
  const diaries = diaryTotals(d);
  const left = questsLeft(d);
  const minisLeft = d.quests.miniquests.filter((m) => d.progress.questsRecorded && !d.progress.miniquestsDone.has(m.name));
  const topItems = bank.items.filter((i) => i.total !== null && i.id !== 995).sort((a, b) => (b.total ?? 0) - (a.total ?? 0)).slice(0, 5);
  const nextUp = skills.filter((s) => s.level < 99).map((s) => ({ s, n: nextLevel(s.xp) }))
    .sort((a, b) => b.n.progress - a.n.progress).slice(0, 4);
  const closest99 = skills.filter((s) => s.level < 99).sort((a, b) => b.xp - a.xp).slice(0, 3);
  const kc = [...d.stats.activities].filter((a) => !/^(League|Deadman|Bounty|LMS|PvP|Colosseum Glory|Collections)/i.test(a.name))
    .sort((a, b) => b.score - a.score).slice(0, 9);

  return (
    <>
      <section className="banner-card">
        <div className="stats">
          <Stat label="Total level" value={whole(all?.level)} sub={all ? `${gp(all.xp)} total xp` : 'Waiting for the first refresh'} />
          <Stat label="Combat" value={combatExact(d.stats)?.toFixed(1) ?? '—'} />
          <Stat label="99s" value={skills.length ? `${maxed}` : '—'} sub={skills.length ? `of ${skills.length} skills` : undefined} />
          <Stat label="Bank value" value={bank.pricesLoaded ? gp(bank.total) : '—'} sub={bank.pricesLoaded ? `incl. ${gp(bank.coins)} coins` : undefined} />
        </div>
        <p className="asof">Stats {day(d.stats.asOf)} · Progress {day(d.progress.asOf)} · Bank {day(d.bank.asOf)} · Prices {day(d.prices.asOf)}</p>
      </section>

      <div className="progress-grid">
        {d.progress.questsRecorded
          ? <Progress title="Quests" done={qp.doneCount} total={qp.count} sub={`${qp.earned} / ${qp.total} quest points`} to="quests" />
          : <Progress title="Quests" done={0} total={qp.count} sub="Not recorded yet" to="quests" />}
        {d.progress.diariesRecorded && diaries.total
          ? <Progress title="Diary tasks" done={diaries.tasks} total={diaries.total} sub={`${diaries.tiers} / ${diaries.maxTiers} tiers complete`} to="diaries" />
          : <Progress title="Diary tasks" done={0} total={1} sub="Not recorded yet" to="diaries" />}
        {counter(d.progress.combatTasks, 'Combat tasks')}
        {counter(d.progress.collectionLog, 'Collection log')}
      </div>

      <div className="grid-2">
        <Panel title="Skills" action={<Link to="skills">All skills →</Link>}>
          {skills.length === 0 ? <Empty>Levels arrive with the first refresh.</Empty> : (
            <ul className="mini-skills">
              {skills.map((s) => (
                <li key={s.name} className={`mini-skill skill--${skillGroup(s.name)}${s.level >= 99 ? ' skill--max' : ''}`} title={`${s.name}: ${whole(s.xp)} xp`}>
                  <span className="skill-badge small-badge" aria-hidden="true">{skillAbbr(s.name)}</span>
                  <span className="sr-only">{s.name}</span>
                  <span className="mini-lvl">{s.level}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Next milestones">
          {skills.length === 0 ? <Empty>Arrives with the first refresh.</Empty> : (
            <>
              <h3 className="sub-head">Closest level-ups</h3>
              <ul className="rows">
                {nextUp.map(({ s, n }) => (
                  <li key={s.name}>
                    <span>{s.name} {s.level} → {n.target}</span>
                    <span className="muted small">{whole(n.remaining)} xp</span>
                    <Bar value={n.progress} label={`${s.name} to ${n.target}`} tone="green" />
                  </li>
                ))}
              </ul>
              <h3 className="sub-head">Closest to 99</h3>
              <ul className="rows">
                {closest99.map((s) => (
                  <li key={s.name}>
                    <span>{s.name} {s.level}</span>
                    <span className="muted small">{gp(XP_TABLE[99] - s.xp)} xp to go</span>
                    <Bar value={s.xp / XP_TABLE[99]} label={`${s.name} to 99`} tone="gold" />
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
      </div>

      <div className="grid-2">
        <Panel title="Bank highlights" action={<Link to="bank">Bank →</Link>}>
          {!bank.pricesLoaded ? <Empty>Prices arrive with the first refresh.</Empty> : (
            <ul className="rows rows--value">
              {topItems.map((i) => <li key={i.id}><span>{i.name}</span><span className="gold">{gp(i.total)}</span></li>)}
              <li><span>Coins</span><span className="gold">{gp(bank.coins)}</span></li>
            </ul>
          )}
        </Panel>

        <Panel title="Still to do" action={<Link to="quests">Quest list →</Link>}>
          {!d.progress.questsRecorded ? <Empty>Quests aren't recorded yet.</Empty> : left.length === 0 && minisLeft.length === 0
            ? <p className="gold">Every quest done. Quest cape time.</p>
            : (
              <ul className="todo">
                {left.map((q) => <li key={q.n} className="todo--quest"><span>{q.name}</span><span className="muted small">{q.qp} QP</span></li>)}
                {minisLeft.map((m) => (
                  <li key={m.name} className={d.progress.miniquestsStarted.has(m.name) ? 'todo--started' : 'todo--quest'}>
                    <span>{m.name}</span><span className="muted small">{d.progress.miniquestsStarted.has(m.name) ? 'miniquest · in progress' : 'miniquest'}</span>
                  </li>
                ))}
              </ul>
            )}
        </Panel>
      </div>

      <Panel title="Kill counts & clues">
        {kc.length === 0 ? <Empty>These come in with the stats refresh.</Empty> : (
          <ul className="kc">
            {kc.map((a) => <li key={a.name}><span>{a.name}</span><span className="gold">{whole(a.score)}</span></li>)}
          </ul>
        )}
      </Panel>
    </>
  );
}
