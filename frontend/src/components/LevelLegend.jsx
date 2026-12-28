import { presentLevels } from "../lib/brief";

// Légende des niveaux d'importance. N'affiche que les niveaux présents dans la
// liste affichée : `counts` = { importance: nombre } calculé sur les articles
// visibles (brief + liste), pas sur la base entière.
export const LevelLegend = ({ counts }) => {
  if (!counts) return null;
  const levels = presentLevels(counts);
  if (levels.length === 0) return null;

  return (
    <p className="text-[13px] text-muted-foreground" data-testid="level-legend">
      Importance :{' '}
      {levels.map((l, i) => (
        <span key={l.key}>
          {i > 0 && ' · '}
          <span className={l.key === 'systemique' || l.key === 'majeur' ? 'font-mono text-xs font-medium uppercase tracking-[0.06em] text-level' : l.key === 'mineur' ? 'text-dim' : ''}>
            {l.label}
          </span>{' '}
          ({l.range})
        </span>
      ))}
    </p>
  );
};
