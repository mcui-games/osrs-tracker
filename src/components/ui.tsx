import type { ReactNode } from 'react';
import { href, type Page } from '../lib/router';

/** A carved stone panel with a title strip, like the game's side interfaces. */
export function Panel({ title, action, children, tone }: { title: ReactNode; action?: ReactNode; children: ReactNode; tone?: 'scroll' }) {
  return (
    <section className={`panel${tone ? ` panel--${tone}` : ''}`}>
      <header className="panel-head">
        <h2 className="panel-title">{title}</h2>
        {action && <span className="panel-action">{action}</span>}
      </header>
      <div className="panel-body">{children}</div>
    </section>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  );
}

export function Bar({ value, label, tone }: { value: number; label: string; tone?: string }) {
  const pct = Math.max(0, Math.min(100, value * 100));
  return (
    <div className={`bar${tone ? ` bar--${tone}` : ''}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <span className="bar-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="empty">{children}</p>;

export const Link = ({ to, children }: { to: Page; children: ReactNode }) => <a href={href(to)}>{children}</a>;

/** Original mark: a kite shield with a crossed pickaxe and sword, drawn for this site. */
export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <path d="M16 2l11 4v9c0 7-5 12-11 15C10 27 5 22 5 15V6z" fill="#7A3B2B" stroke="#1A140E" strokeWidth="2" />
      <path d="M16 5l8 3v7c0 5.4-3.6 9.3-8 11.8C11.6 24.3 8 20.4 8 15V8z" fill="#9C4C36" />
      <path d="M10 22L22 10M20.5 9l3 3M11.5 9.5L22 20" stroke="#E8C66B" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M9.5 12.5c1-2.4 3-4 5.5-4.5" stroke="#E8C66B" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
