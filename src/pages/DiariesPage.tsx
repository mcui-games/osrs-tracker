import { Bar, Empty, Panel } from '../components/ui';
import type { AllData } from '../lib/data';
import { diaryTotals } from '../lib/derived';
import { day } from '../lib/format';

export function DiariesPage({ d }: { d: AllData }) {
  const { tiers, areas } = d.diaries;
  const rec = d.progress.diariesRecorded;
  const t = diaryTotals(d);
  return (
    <>
      <section className="banner-card">
        <div className="stats">
          <div className="stat"><span className="stat-label">Tiers complete</span><span className="stat-value">{rec ? `${t.tiers} / ${t.maxTiers}` : '—'}</span></div>
          <div className="stat"><span className="stat-label">Tasks</span><span className="stat-value">{t.total ? `${t.tasks} / ${t.total}` : '—'}</span></div>
          <div className="stat"><span className="stat-label">Areas fully done</span><span className="stat-value">{rec ? `${t.fullAreas} / ${areas.length}` : '—'}</span></div>
        </div>
        {rec && <p className="asof">Recorded {day(d.progress.asOf)}</p>}
      </section>

      <Panel title="By area" tone="scroll">
        {!rec && <Empty>Not recorded yet.</Empty>}
        <div className="table-wrap">
          <table className="diaries">
            <thead><tr><th>Area</th>{tiers.map((x) => <th key={x}>{x}</th>)}<th className="tasks-col">Tasks</th></tr></thead>
            <tbody>
              {areas.map((a) => {
                const area = d.progress.diaries[a];
                const done = area?.tiers ?? 0;
                return (
                  <tr key={a}>
                    <th scope="row">{a}</th>
                    {tiers.map((x, i) => {
                      const state = !rec ? 'unknown' : i < done ? 'done' : 'todo';
                      return <td key={x} className={`tier tier--${state}`}>{state === 'done' ? '✓' : state === 'todo' ? '✗' : '·'}<span className="sr-only">{` ${a} ${x}: ${state}`}</span></td>;
                    })}
                    <td className="tasks-col">
                      {area?.tasks != null && area.total ? (
                        <div className="diary-tasks">
                          <span>{area.tasks}/{area.total}</span>
                          <Bar value={area.tasks / area.total} label={`${a} tasks`} tone="green" />
                        </div>
                      ) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
