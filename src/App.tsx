import { useEffect, useState } from 'react';
import { Shell } from './components/Shell';
import { loadAll, type AllData } from './lib/data';
import { usePage } from './lib/router';
import { BankPage } from './pages/BankPage';
import { DiariesPage } from './pages/DiariesPage';
import { HomePage } from './pages/HomePage';
import { QuestsPage } from './pages/QuestsPage';
import { SkillsPage } from './pages/SkillsPage';

export function App() {
  const page = usePage();
  const [data, setData] = useState<AllData | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    loadAll().then(setData).catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  let body;
  if (error) body = <div className="alert" role="alert"><strong>Couldn't load the data.</strong> {error}</div>;
  else if (!data) body = <p className="loading" role="status">Loading…</p>;
  else {
    switch (page) {
      case 'skills': body = <SkillsPage d={data} />; break;
      case 'bank': body = <BankPage d={data} />; break;
      case 'quests': body = <QuestsPage d={data} />; break;
      case 'diaries': body = <DiariesPage d={data} />; break;
      default: body = <HomePage d={data} />;
    }
  }
  return <Shell page={page} player="MSway">{body}</Shell>;
}
