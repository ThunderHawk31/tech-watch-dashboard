import { Link } from "react-router-dom";
import { sanitizeText } from "../utils/sanitizer";
import { rankBrief, briefReason, isMarked } from "../lib/brief";
import { formatDayHeading, formatTime } from "../lib/dates";
import { sectorTintClass } from "../lib/config";
import { useLang } from "../contexts/LangContext";
import { articleTitle, levelLabel } from "./ArticleRow";
import { Skeleton } from "./ui/skeleton";

// « Aujourd'hui en bref » : les 3 à 5 articles les plus importants du jour, une
// ligne chacun, avec la raison en une ligne quand il y en a une lisible.
export const BriefSection = ({ dayKey, articles, loading, onOpenModal }) => {
  const { lang } = useLang();

  if (loading) {
    return (
      <section aria-busy="true" aria-label="Aujourd'hui en bref" className="pt-4">
        <div className="border-b border-border pb-3 text-[13px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          Aujourd'hui en bref
        </div>
        {[0, 1, 2].map(i => (
          <div key={i} className="py-[18px] border-b border-border">
            <Skeleton className="h-5 w-3/4 motion-reduce:animate-none" />
            <Skeleton className="h-4 w-1/2 mt-2 motion-reduce:animate-none" />
          </div>
        ))}
      </section>
    );
  }

  if (!articles || articles.length === 0) return null;

  const brief = rankBrief(articles);
  const heading = `${formatDayHeading(dayKey)} en bref`;

  return (
    <section aria-labelledby="brief-title" className="pt-4">
      <div className="flex items-baseline justify-between gap-4 border-b border-border pb-1">
        <h2 id="brief-title" className="text-[13px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          {heading}
        </h2>
        <Link to="/digest" className="inline-flex items-center min-h-[44px] text-sm text-muted-foreground hover:text-foreground underline-offset-4 hover:underline">
          Digest complet →
        </Link>
      </div>

      <ol>
        {brief.map((a, i) => {
          const reason = briefReason(a);
          return (
            <li
              key={a.id}
              data-testid="brief-item"
              className="grid grid-cols-[20px_minmax(0,1fr)] sm:grid-cols-[32px_minmax(0,1fr)_auto] gap-x-3 sm:gap-x-4 py-[18px] border-b border-border items-baseline"
            >
              <span className="font-mono tabular text-[15px] text-muted-foreground">{i + 1}</span>
              <div className="min-w-0">
                <a
                  href={`/app?article=${a.id}`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                    e.preventDefault();
                    onOpenModal(a);
                  }}
                  className="block text-lg sm:text-xl font-semibold leading-[1.3] text-foreground hover:underline underline-offset-4"
                >
                  {sanitizeText(articleTitle(a, lang))}
                </a>
                {reason && (
                  <p className="mt-1.5 text-[15px] leading-[1.45] text-muted-foreground line-clamp-2">{sanitizeText(reason)}</p>
                )}
                <p className="mt-1 text-[13px] text-muted-foreground sm:hidden">
                  {isMarked(a.importance) && <span className="font-mono text-xs font-medium uppercase tracking-[0.06em] text-level">{levelLabel(a.importance)} · </span>}
                  <span className={sectorTintClass(a.secteur)}>{a.secteur}</span> · {formatTime(a.date)}
                </p>
              </div>
              <p className="hidden sm:block text-[13px] text-muted-foreground whitespace-nowrap text-right">
                {isMarked(a.importance) && <span className="font-mono text-xs font-medium uppercase tracking-[0.06em] text-level">{levelLabel(a.importance)} · </span>}
                <span className={sectorTintClass(a.secteur)}>{a.secteur}</span> · <span className="font-mono tabular">{formatTime(a.date)}</span>
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
};
