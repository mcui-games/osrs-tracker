import type { ReactNode } from 'react';
import { href, type Page } from '../lib/router';
import { Mark } from './ui';

const NAV: [Page, string][] = [['home', 'Overview'], ['skills', 'Skills'], ['bank', 'Bank'], ['quests', 'Quests'], ['diaries', 'Diaries']];

export function Shell({ page, player, children }: { page: Page; player: string; children: ReactNode }) {
  return (
    <div className="page">
      <div className="wrap">
        <header className="header">
          <a className="brand" href={href('home')}>
            <Mark size={38} />
            <span>
              <span className="brand-name">{player}</span>
              <span className="brand-sub">Old School progress log</span>
            </span>
          </a>
          <nav className="tabs" aria-label="Pages">
            {NAV.map(([p, label]) => (
              <a key={p} className="tab" href={href(p)} aria-current={p === page ? 'page' : undefined}>{label}</a>
            ))}
          </nav>
        </header>
        <main className="main">{children}</main>
        <footer className="footer">
          <p>
            Quest data and GE prices from the <a href="https://oldschool.runescape.wiki/" rel="noopener noreferrer" target="_blank">Old School RuneScape Wiki</a> (CC BY-NC-SA 3.0).
            Stats from the official hiscores. A personal, non-commercial tracker; not affiliated with Jagex. RuneScape is a trademark of Jagex Ltd.
          </p>
        </footer>
      </div>
    </div>
  );
}
