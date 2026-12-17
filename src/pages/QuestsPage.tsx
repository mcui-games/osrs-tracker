import { useState } from 'react';
import { Panel } from '../components/ui';
import type { AllData, Quest } from '../lib/data';
import { miniquestState, questPoints, questState, type QuestState } from '../lib/derived';

type Filter = 'all' | 'todo' | 'done';
const STATE_LABEL: Record<QuestState, string> = { done: 'Completed', started: 'In progress', todo: 'Not started', unknown: 'Not recorded' };

function QuestRow({ d, q, subs }: { d: AllData; q: Quest; subs: Quest[] }) {
  const state = questState(d, q.name);
  return (
    <li className={`quest quest--${state}`}>
      <div className="quest-line">
        <span className="quest-name" title={STATE_LABEL[state]}>{q.name}</span>
        <span className="quest-meta">{q.difficulty} · {q.length}</span>
        <span className="quest-qp">{q.qp} QP</span>
      </div>
      {subs.length > 0 && (
        <ul className="subquests">
          {subs.map((s) => <li key={s.n} className={`quest--${questState(d, s.name)}`}>{s.name}</li>)}
        </ul>
      )}
    </li>
  );
}

export function QuestsPage({ d }: { d: AllData }) {
  const [filter, setFilter] = useState<Filter>('all');
  const qp = questPoints(d);
  const subsOf = (name: string) => d.quests.quests.filter((q) => q.parent === name);
  const keep = (name: string) => {
    if (filter === 'all' || !d.progress.questsRecorded) return true;
    const done = d.progress.questsDone.has(name);
    return filter === 'done' ? done : !done;
  };
  const groups: [string, Quest[]][] = [
    ['Free-to-play', d.quests.quests.filter((q) => !q.members && !q.parent)],
    ['Members', d.quests.quests.filter((q) => q.members && !q.parent)],
  ];

  return (
    <>
      <section className="banner-card">
        <div className="stats">
          <div className="stat"><span className="stat-label">Quest points</span><span className="stat-value">{d.progress.questsRecorded ? `${qp.earned} / ${qp.total}` : `— / ${qp.total}`}</span></div>
          <div className="stat"><span className="stat-label">Quests</span><span className="stat-value">{d.progress.questsRecorded ? `${qp.doneCount} / ${qp.count}` : `${qp.count}`}</span></div>
          <div className="stat"><span className="stat-label">Miniquests</span><span className="stat-value">{d.progress.questsRecorded ? `${d.progress.miniquestsDone.size} / ${d.quests.miniquests.length}` : d.quests.miniquests.length}</span></div>
        </div>
        {!d.progress.questsRecorded
          ? <p className="asof">Your completions aren't recorded yet, so quests show in plain ink for now instead of red, yellow or green.</p>
          : (
            <div className="filters" role="group" aria-label="Show">
              {(['all', 'todo', 'done'] as Filter[]).map((f) => (
                <button key={f} type="button" className="filter" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {f === 'all' ? 'All' : f === 'todo' ? 'Not done' : 'Done'}
                </button>
              ))}
            </div>
          )}
      </section>

      {groups.map(([title, list]) => (
        <Panel key={title} title={title} tone="scroll" action={<span>{list.length} quests</span>}>
          <ul className="quests">
            {list.filter((q) => keep(q.name)).map((q) => <QuestRow key={q.n} d={d} q={q} subs={subsOf(q.name)} />)}
          </ul>
        </Panel>
      ))}

      <Panel title="Miniquests" tone="scroll">
        <ul className="quests">
          {d.quests.miniquests.filter((m) => filter === 'all' || !d.progress.questsRecorded || (filter === 'done') === d.progress.miniquestsDone.has(m.name)).map((m) => {
            const state: QuestState = miniquestState(d, m.name);
            return (
              <li key={m.name} className={`quest quest--${state}`}>
                <div className="quest-line"><span className="quest-name" title={STATE_LABEL[state]}>{m.name}{state === 'started' && <span className="quest-tag"> · in progress</span>}</span><span className="quest-meta">{m.difficulty} · {m.length}</span></div>
              </li>
            );
          })}
        </ul>
      </Panel>
    </>
  );
}
