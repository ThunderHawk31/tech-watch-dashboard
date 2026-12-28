import { memo } from "react";
import { Star } from "lucide-react";
import { sanitizeText } from "../utils/sanitizer";
import { parseAnalysis } from "../lib/appUtils";
import { levelOf, isMarked, LEVELS } from "../lib/brief";
import { sectorTintClass, sentimentDotClass } from "../lib/config";
import { formatTime, formatShortDate } from "../lib/dates";
import { useLang } from "../contexts/LangContext";
import { useAdmin } from "../contexts/AdminContext";
import { useFavorites } from "../contexts/FavoritesContext";
import { ShareButton } from "./ShareButton";
import NotePersoBadge from "./NotePersoBadge";

export const articleTitle = (article, lang) => {
  if (lang === 'en' && article.titre_en && article.titre_en.length > 5) return article.titre_en;
  if (article.titre && article.titre !== 'undefined' && article.titre.length > 5) {
    return article.titre.replace(/^\(/, '').replace(/\)$/, '').trim();
  }
  return "Article de veille technologique";
};

export const levelLabel = (importance) => {
  const key = levelOf(importance);
  return LEVELS.find(l => l.key === key).label;
};

// Une ligne d'article, en trois intensités (DESIGN.md) : « majeur » (4-5) en
// grand avec son résumé, « notable » (3) = la normale, sans aucune marque,
// « mineur » (1-2) atténué. Le titre est un vrai lien vers ?article=ID.
const ArticleRow = memo(({ article, onOpenModal, onTickerClick, activeTicker, onNoteChange, showDate = false }) => {
  const { lang } = useLang();
  const { isAdmin } = useAdmin();
  const { isFavorite, toggleFavorite } = useFavorites();

  const level = levelOf(article.importance);
  const marked = isMarked(article.importance);
  const title = sanitizeText(articleTitle(article, lang));
  const summary = marked ? sanitizeText(parseAnalysis(article.analyse).resume || '') : '';
  const fav = isFavorite(article.url);

  const rowPadding = marked ? 'py-[22px]' : level === 'notable' ? 'py-4' : 'py-3';
  const titleClass = marked
    ? 'text-xl sm:text-2xl font-semibold leading-tight text-foreground'
    : level === 'notable'
      ? 'text-[17px] font-medium leading-snug text-foreground'
      : 'text-[15px] font-normal leading-snug text-muted-foreground hover:text-foreground';
  const metaClass = level === 'mineur' ? 'text-dim' : 'text-muted-foreground';
  // Un favori ancien peut n'avoir ni date valide ni secteur : on n'affiche que ce qui existe.
  const validDate = !!article.date && !Number.isNaN(new Date(article.date).getTime());
  const stamp = !validDate ? '' : showDate ? `${formatShortDate(article.date)} ${formatTime(article.date)}` : formatTime(article.date);
  const sector = article.secteur || 'Autre';

  const open = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    onOpenModal(article);
  };

  return (
    <article
      data-testid="article-row"
      data-level={level}
      className={`grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-b ${marked ? 'border-border' : 'border-muted'} ${rowPadding}`}
    >
      <div className="min-w-0">
        <a
          href={article.id ? `/app?article=${article.id}` : (article.url || '#')}
          onClick={open}
          className={`block hover:underline underline-offset-4 ${titleClass}`}
        >
          {title}
        </a>

        {summary && (
          <p className="mt-2 text-base leading-[1.45] text-muted-foreground max-w-[760px] line-clamp-2">{summary}</p>
        )}

        <p className={`mt-1.5 flex flex-wrap items-center gap-x-1.5 text-[13px] ${metaClass}`}>
          {marked && (
            <>
              <span className="font-mono text-xs font-medium uppercase tracking-[0.06em] text-level">{levelLabel(article.importance)}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          {stamp && (
            <>
              <span className="font-mono tabular text-xs">{stamp}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span className={sectorTintClass(sector)}>{sector}</span>
          {(article.actions || []).map(action => (
            <span key={action} className="inline-flex items-center gap-x-1.5">
              <span aria-hidden="true">·</span>
              {onTickerClick ? (
                <button
                  type="button"
                  onClick={() => onTickerClick(action)}
                  aria-pressed={activeTicker === action}
                  aria-label={`Filtrer sur ${action}`}
                  className={`font-mono text-xs px-1.5 sm:px-0 py-[14px] sm:py-0.5 hover:text-foreground hover:underline underline-offset-4 ${activeTicker === action ? 'text-foreground underline' : ''}`}
                >
                  {action}
                </button>
              ) : (
                <span className="font-mono text-xs">{action}</span>
              )}
            </span>
          ))}
          {article.sentiment && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className={`inline-block w-1.5 h-1.5 rounded-full ${sentimentDotClass(article.sentiment)}`} />
                {article.sentiment.toLowerCase()}
              </span>
            </>
          )}
        </p>

        {isAdmin && (
          <div className="mt-2">
            <NotePersoBadge
              articleId={article.id}
              notePerso={article.notePerso}
              noteCorrigee={article.noteCorrigee}
              onChange={onNoteChange}
            />
          </div>
        )}
      </div>

      <div className="flex items-start -mr-2 -mt-2 text-muted-foreground">
        <button
          type="button"
          onClick={() => toggleFavorite(article)}
          aria-pressed={fav}
          aria-label={`${fav ? "Retirer des favoris" : "Ajouter aux favoris"} : ${title}`}
          className="inline-flex items-center justify-center h-11 w-11 hover:text-foreground"
        >
          <Star className={`w-4 h-4 ${fav ? 'fill-current text-foreground' : ''}`} />
        </button>
        <ShareButton article={article} variant="ghost" size="sm" showText={false} />
      </div>
    </article>
  );
});

export default ArticleRow;
