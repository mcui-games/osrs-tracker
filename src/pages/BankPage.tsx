import { useMemo, useState } from 'react';
import { Empty, Panel, Stat } from '../components/ui';
import type { AllData, HistoryPoint } from '../lib/data';
import { valueBank } from '../lib/derived';
import { day, gp, whole } from '../lib/format';

function ValueChart({ points }: { points: HistoryPoint[] }) {
  if (points.length < 2) return <Empty>The value chart fills in as more refreshes are saved.</Empty>;
  const W = 640, H = 170, P = 8;
  const max = Math.max(...points.map((p) => p.value)) || 1;
  const x = (i: number) => P + (i * (W - 2 * P)) / (points.length - 1);
  const y = (v: number) => H - P - (v / max) * (H - 2 * P);
  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ');
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Bank value from ${gp(points[0].value)} to ${gp(points[points.length - 1].value)}`}>
      <polyline points={line} />
      {points.map((p, i) => <circle key={p.date} cx={x(i)} cy={y(p.value)} r={3.5}><title>{`${day(p.date)}: ${gp(p.value)}`}</title></circle>)}
    </svg>
  );
}

export function BankPage({ d }: { d: AllData }) {
  const bank = useMemo(() => valueBank(d.bank, d.prices), [d]);
  const [q, setQ] = useState('');
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return bank.items
      .filter((i) => i.total !== null && (!needle || i.name.toLowerCase().includes(needle)))
      .sort((a, b) => (b.total ?? 0) - (a.total ?? 0));
  }, [bank, q]);
  const top = bank.items.filter((i) => i.total !== null && i.id !== 995).sort((a, b) => (b.total ?? 0) - (a.total ?? 0)).slice(0, 6);

  return (
    <>
      <section className="banner-card">
        <div className="stats">
          <Stat label="Bank value" value={bank.pricesLoaded ? gp(bank.total) : '—'} sub={bank.pricesLoaded ? `${whole(bank.total)} gp` : 'Prices load with the first refresh'} />
          <Stat label="Coins" value={gp(bank.coins)} />
          <Stat label="Items" value={whole(d.bank.items.length)} sub={`${bank.untradeable.length} untradeable`} />
        </div>
        <p className="asof">Bank from {day(d.bank.asOf)} · GE prices from {day(d.prices.asOf)}</p>
      </section>

      {bank.pricesLoaded && (
        <Panel title="Most valuable">
          <ul className="top-items">
            {top.map((i) => <li key={i.id}><span className="item-name">{i.name}</span><span className="gold">{gp(i.total)}</span></li>)}
          </ul>
        </Panel>
      )}

      <Panel title="Value over time"><ValueChart points={d.history} /></Panel>

      <Panel title="Tradeable items" action={
        <label className="search"><span className="sr-only">Search the bank</span>
          <input type="search" placeholder="Search…" value={q} maxLength={40} onChange={(e) => setQ(e.target.value)} />
        </label>
      }>
        {!bank.pricesLoaded ? <Empty>Prices come in with the first refresh.</Empty> : rows.length === 0 ? <Empty>No match.</Empty> : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Item</th><th className="num">Qty</th><th className="num">Each</th><th className="num">Total</th></tr></thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i.id}><td>{i.name}{i.via && <span className="muted small" title={`No GE price of its own; valued as ${i.via}`}> ≈ {i.via}</span>}</td><td className="num">{whole(i.qty)}</td><td className="num">{gp(i.each)}</td><td className="num gold">{gp(i.total)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="Untradeable & unpriced">
        <p className="muted small">Not sold on the Grand Exchange, so not counted in the value above.</p>
        <ul className="chips">
          {(bank.pricesLoaded ? bank.untradeable : bank.items).filter((i) => i.id !== 995).map((i) => (
            <li key={i.id}>{i.name}{i.qty > 1 && <span className="muted"> ×{whole(i.qty)}</span>}</li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
