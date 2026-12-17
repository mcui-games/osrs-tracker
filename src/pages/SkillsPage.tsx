import { Bar, Empty, Panel } from '../components/ui';
import type { AllData } from '../lib/data';
import { overall, skillsOnly } from '../lib/derived';
import { gp, whole } from '../lib/format';
import { levelForXp, nextLevel, skillAbbr, skillGroup } from '../lib/osrs';

export function SkillsPage({ d }: { d: AllData }) {
  const skills = skillsOnly(d.stats);
  const all = overall(d.stats);
  if (skills.length === 0) {
    return <Panel title="Skills"><Empty>Your levels appear after the first stats refresh from the hiscores.</Empty></Panel>;
  }
  return (
    <Panel title="Skills" action={all && <span>Total {whole(all.level)} · {gp(all.xp)} xp</span>}>
      <ul className="skills">
        {skills.map((s) => {
          const n = nextLevel(s.xp);
          const virtual = levelForXp(s.xp, true);
          return (
            <li key={s.name} className={`skill skill--${skillGroup(s.name)}${s.level >= 99 ? ' skill--max' : ''}`}>
              <span className="skill-badge" aria-hidden="true">{skillAbbr(s.name)}</span>
              <div className="skill-main">
                <div className="skill-top">
                  <span className="skill-name">{s.name}</span>
                  <span className="skill-lvl">{s.level}{virtual > 99 && <span className="skill-virtual" title="Virtual level"> ({virtual})</span>}</span>
                </div>
                <Bar value={n.progress} label={`${s.name} progress`} tone={s.level >= 99 ? 'gold' : 'green'} />
                <span className="skill-xp">
                  {whole(s.xp)} xp · {n.target === 'max' ? `${gp(n.remaining)} to 200M` : `${whole(n.remaining)} to ${n.target}`}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
