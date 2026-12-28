import { presentLevels } from "../lib/brief";

// Légende des niveaux d'importance. N'affiche que les niveaux qui ont au moins
// un article (aujourd'hui aucun article n'est « systémique »).
export const LevelLegend = ({ parImportance }) => {
  if (!parImportance) return null;
  const levels = presentLevels(parImportance);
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
