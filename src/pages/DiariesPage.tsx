import { Empty, Panel } from '../components/ui';
import type { AllData } from '../lib/data';

export function DiariesPage({ d }: { d: AllData }) {
  const { tiers, areas } = d.diaries;
  const rec = d.progress.diariesRecorded;
  return (
    <Panel title="Achievement Diaries" tone="scroll">
      {!rec && <Empty>Not recorded yet. Tiers show a dot until your diary screenshots are in.</Empty>}
      <div className="table-wrap">
        <table className="diaries">
          <thead><tr><th>Area</th>{tiers.map((t) => <th key={t}>{t}</th>)}</tr></thead>
          <tbody>
            {areas.map((a) => {
              const done = d.progress.diaries[a] ?? 0;
              return (
                <tr key={a}>
                  <th scope="row">{a}</th>
                  {tiers.map((t, i) => {
                    const state = !rec ? 'unknown' : i < done ? 'done' : 'todo';
                    return <td key={t} className={`tier tier--${state}`}>{state === 'done' ? '✓' : state === 'todo' ? '✗' : '·'}<span className="sr-only">{` ${a} ${t}: ${state}`}</span></td>;
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
