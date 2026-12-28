import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { toast } from "sonner";
import { Info, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { fetchArticles as fetchArticlesAPI, fetchArticleById, fetchStats, fetchLatestArticleDate, fetchDayArticles, fetchRankedBrief } from "../api";
import { selectBrief, levelCounts, groupByDay, daySummary } from "../lib/brief";
import { formatDayLong, formatDayHeading, formatTime, nextCollection } from "../lib/dates";
import { sectorConfig, sectorTintClass } from "../lib/config";
import { useAdmin } from "../contexts/AdminContext";
import { supabase } from "../lib/supabaseClient";
import { Button } from "../components/ui/button";
import ArticleRow from "../components/ArticleRow";
import { BriefSection } from "../components/BriefSection";
import { LevelLegend } from "../components/LevelLegend";
import ArticleListSkeleton from "../components/ArticleListSkeleton";
import ArticleModal from "../components/ArticleModal";
import FiltersBar from "../components/FiltersBar";
import { SITE_URL } from "../lib/siteUrl";
// Extrait le premier paragraphe du champ analyse pour og:description
function excerptFromAnalyse(analyse = '', maxLen = 150) {
  let text = analyse;
  if (text.trimStart().startsWith('{')) {
    try { text = JSON.parse(text).resume || text; } catch { /* ignore */ }
  }
  text = text.replace(/#{1,3}\s*.+/g, '').replace(/[*_`#>]/g, '').trim();
  return text.length > maxLen ? text.slice(0, maxLen) + '…' : text;
}

// Fusionne les notes perso admin dans une liste d'articles déjà chargée.
// Best-effort : si l'appel échoue (pas admin, pas connecté), les articles
// restent affichés sans note perso, pas d'erreur bloquante.
async function attachNotes(articleList) {
  const ids = articleList.map(a => a.id).filter(Boolean);
  if (ids.length === 0) return articleList;
  try {
    const { data, error } = await supabase.rpc('get_my_notes', { p_article_ids: ids });
    if (error || !data) return articleList;
    const notesById = new Map(data.map(row => [row.article_id, row]));
    return articleList.map(a => {
      const note = notesById.get(a.id);
      return note
        ? { ...a, notePerso: note.note_perso, notePersoAt: note.note_perso_at, noteCorrigee: note.note_corrigee }
        : a;
    });
  } catch {
    return articleList;
  }
}

const HomePage = () => {
  const { isAdmin } = useAdmin();
  const [articles, setArticles] = useState([]);
  const [stats, setStats] = useState(null);
  const [latestDate, setLatestDate] = useState(null);
  const [dayData, setDayData] = useState({ dayKey: null, articles: [] });
  const [ranked, setRanked] = useState({ dayKey: null, articles: [] });
  const [dayLoading, setDayLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  // Horloge à la minute : « prochaine collecte » reste juste si la page reste ouverte.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  const getInitialSectors = () => {
    const cats = searchParams.get("categories");
    if (!cats) return [];
    const validSectors = Object.keys(sectorConfig);
    return cats.split(",").map(s => s.trim()).filter(s => validSectors.includes(s));
  };

  const [filters, setFilters] = useState({
    search: "",
    sectors: getInitialSectors(),
    sentiment: "Tous",
    minImportance: "0",
    sort: "recent",
    ticker: ""
  });

  const resetFilters = () => {
    setFilters({ search: "", sectors: [], sentiment: "Tous", minImportance: "0", sort: "recent", ticker: "" });
    setPage(1);
  };

  const handleTickerClick = (ticker) => {
    setFilters(f => ({ ...f, ticker: f.ticker === ticker ? "" : ticker }));
    setPage(1);
  };

  // row = { article_id, note_perso, note_perso_at, note_corrigee } renvoyé par set_note_perso.
  const handleNoteChange = (articleId, row) => {
    const patch = a => a.id === articleId
      ? { ...a, notePerso: row.note_perso, notePersoAt: row.note_perso_at, noteCorrigee: row.note_corrigee }
      : a;
    setArticles(prev => prev.map(patch));
    setSelectedArticle(prev => (prev && prev.id === articleId) ? patch(prev) : prev);
  };

  // SEO dynamique : si un article est ouvert via /?article=UUID, injecter ses OG tags
  const seoTitle = selectedArticle
    ? selectedArticle.titre || 'Article — Tech Watch'
    : 'Veille Technologique IA & Tech';
  const seoDesc = selectedArticle
    ? excerptFromAnalyse(selectedArticle.analyse)
    : 'Analyses automatiques par IA — IA, Tech, Finance, Crypto. Mis à jour 2×/jour.';
  const seoUrl = selectedArticle
    ? `${SITE_URL}/app?article=${selectedArticle.id}`
    : SITE_URL;

  const handleOpenModal = (article) => {
    setSelectedArticle(article);
    if (article?.id) setSearchParams({ article: article.id });
  };

  const handleCloseModal = () => {
    setSelectedArticle(null);
    const sectors = filters.sectors || [];
    if (sectors.length > 0) {
      setSearchParams({ categories: sectors.join(',') });
    } else {
      setSearchParams({});
    }
  };

  useEffect(() => {
    const sectors = filters.sectors || [];
    if (sectors.length > 0) {
      setSearchParams(prev => { prev.set('categories', sectors.join(',')); return prev; });
    } else {
      setSearchParams(prev => { prev.delete('categories'); return prev; });
    }
  }, [filters.sectors]); // eslint-disable-line

  useEffect(() => {
    const articleId = searchParams.get('article');
    if (!articleId) return;
    fetchArticleById(articleId).then(a => {
      if (a) setSelectedArticle(a);
    });
  }, []); // eslint-disable-line

  // Les stats globales (répartition par niveau) et la date du dernier article ingéré
  // sont indépendantes des filtres/page affichés : chargées une fois à
  // part, pas à chaque fetchArticles.
  useEffect(() => {
    fetchStats().then(setStats).catch(() => setStats(null));
    fetchLatestArticleDate()
      .then(latest => {
        setLatestDate(latest);
        return Promise.all([fetchDayArticles(latest), fetchRankedBrief()]);
      })
      .then(([day, rank]) => { setDayData(day); setRanked(rank); })
      .catch(() => { setLatestDate(null); setDayData({ dayKey: null, articles: [] }); setRanked({ dayKey: null, articles: [] }); })
      .finally(() => setDayLoading(false));
  }, []);

  const fetchArticles = async (targetPage = page) => {
    setLoading(true);
    setLoadError(false);
    try {
      const data = await fetchArticlesAPI(filters, targetPage);
      setArticles(data.articles);
      setTotalCount(data.total);
      setLoading(false);
      if (isAdmin) {
        attachNotes(data.articles).then(setArticles);
      }
    } catch (error) {
      console.error('Erreur chargement:', error);
      toast.error("Erreur lors du chargement des articles");
      setLoadError(true);
      setLoading(false);
    }
  };

  // Un seul effet pour filtres + page : évite le double fetch au montage
  // et lors d'un changement de filtre quand page > 1.
  const filtersKey = JSON.stringify([filters.sectors, filters.sentiment, filters.minImportance, filters.sort, filters.search, filters.ticker]);
  const prevFiltersKeyRef = useRef(filtersKey);

  useEffect(() => {
    const filtersChanged = prevFiltersKeyRef.current !== filtersKey;
    prevFiltersKeyRef.current = filtersKey;
    if (filtersChanged && page !== 1) {
      // Le reset de page relance cet effet, qui fera le fetch avec page = 1
      setPage(1);
      return;
    }
    fetchArticles();
  }, [filtersKey, page]); // eslint-disable-line

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      const [data, freshStats, freshLatestDate] = await Promise.all([
        fetchArticlesAPI(filters, page),
        fetchStats(),
        fetchLatestArticleDate()
      ]);
      const [freshDay, freshRanked] = await Promise.all([fetchDayArticles(freshLatestDate), fetchRankedBrief()]);
      setArticles(data.articles);
      setTotalCount(data.total);
      setStats(freshStats);
      setLatestDate(freshLatestDate);
      setDayData(freshDay);
      setRanked(freshRanked);
      toast.success("Articles actualisés");
      if (isAdmin) {
        attachNotes(data.articles).then(setArticles);
      }
    } catch (error) {
      console.error('Erreur refresh:', error);
      toast.error("Erreur lors de l'actualisation");
    } finally {
      setRefreshing(false);
    }
  };

  const totalPages = Math.ceil(totalCount / 15);

  const filtersActive =
    (filters.sectors || []).length > 0 ||
    filters.sentiment !== 'Tous' ||
    String(filters.minImportance) !== '0' ||
    !!filters.search ||
    !!filters.ticker;

  // Le brief ne s'affiche que sans filtre : dès qu'on cherche, la liste est la réponse.
  const showBrief = !filtersActive;
  // Brief : classement du jour de n8n (rang_date = aujourd'hui) s'il existe, sinon
  // importance puis date sur le dernier jour d'articles.
  const brief = selectBrief(ranked.articles, dayData.articles);
  const briefDayKey = brief.editorial ? ranked.dayKey : dayData.dayKey;
  const briefIds = new Set(showBrief && filters.sort === 'recent' ? brief.items.map(a => a.id) : []);
  const listArticles = articles.filter(a => !briefIds.has(a.id));
  const groups = filters.sort === 'recent'
    ? groupByDay(listArticles)
    : [{ key: null, items: listArticles }];

  // Légende : seulement les niveaux présents dans ce qui est affiché (brief + liste).
  const visibleLevels = levelCounts([...(showBrief ? brief.items : []), ...listArticles]);

  // Chiffres du jour (un secteur hors des 8 est compté dans « Autre »).
  const summary = daySummary(dayData.articles, name => (sectorConfig[name] ? name : 'Autre'));
  const dayCounts = summary.counts;
  const dayWhen = (() => {
    if (!dayData.dayKey) return "aujourd'hui";
    const h = formatDayHeading(dayData.dayKey).toLowerCase();
    return h === "aujourd'hui" || h === 'hier' ? h : `le ${h}`;
  })();

  const nextRun = nextCollection(now);

  const updatedLabel = (() => {
    if (!latestDate) return null;
    const diff = Math.max(0, Math.floor((now.getTime() - new Date(latestDate).getTime()) / 60000));
    return diff < 60 ? `il y a ${diff} min` : diff < 1440 ? `il y a ${Math.floor(diff / 60)} h` : `il y a ${Math.floor(diff / 1440)} j`;
  })();

  return (
    <div className="mx-auto max-w-[1120px] px-4 pb-24 sm:pb-16">
      <Helmet>
        <title>{seoTitle} — Tech Watch</title>
        <meta name="description" content={seoDesc} />
        <meta property="og:title" content={`${seoTitle} — Tech Watch`} />
        <meta property="og:description" content={seoDesc} />
        <meta property="og:url" content={seoUrl} />
        <meta property="og:type" content={selectedArticle ? 'article' : 'website'} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${seoTitle} — Tech Watch`} />
        <meta name="twitter:description" content={seoDesc} />
        <link rel="canonical" href={seoUrl} />
      </Helmet>

      <div className="flex flex-wrap items-baseline justify-between gap-x-6 pt-7">
        <h1 className="text-[28px] font-semibold leading-tight">
          {dayData.dayKey ? `Veille du ${formatDayLong(dayData.dayKey)}` : 'Veille technologique'}
        </h1>
        <p className="ml-auto flex items-center text-[13px] text-muted-foreground">
          <span data-testid="next-collection">
            Prochaine collecte {nextRun.tomorrow ? 'demain ' : ''}à <span className="font-mono tabular">{nextRun.time}</span>
          </span>
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={refreshing}
            aria-label="Actualiser les articles"
            className="inline-flex items-center justify-center h-11 w-11 -mr-3 hover:text-foreground"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin motion-reduce:animate-none' : ''}`} />
          </button>
        </p>
      </div>
      {summary.count > 0 && (
        <p className="text-[13px] text-muted-foreground tabular" data-testid="day-summary">
          <span className="font-mono">{summary.count}</span> article{summary.count > 1 ? 's' : ''} {dayWhen}
          {summary.topSector && <> · <span className={sectorTintClass(summary.topSector)}>{summary.topSector}</span> le plus actif (<span className="font-mono">{summary.topCount}</span>)</>}
          {latestDate && <> · dernière collecte à <span className="font-mono">{formatTime(latestDate)}</span>{updatedLabel ? ` (${updatedLabel})` : ''}</>}
        </p>
      )}

      {showBrief && (
        <BriefSection
          dayKey={briefDayKey}
          articles={brief.items}
          loading={dayLoading}
          onOpenModal={handleOpenModal}
        />
      )}

      <FiltersBar
        filters={filters}
        setFilters={setFilters}
        dayCounts={dayCounts}
        parImportance={stats?.parImportance || null}
        dayLabel={dayData.dayKey ? formatDayHeading(dayData.dayKey).toLowerCase() : "aujourd'hui"}
      />

      <h2 className="sr-only">Liste des articles</h2>
      <div className="pt-4 pb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <LevelLegend counts={visibleLevels} />
        {filtersActive && !loading && !loadError && (
          <p className="text-[13px] text-muted-foreground" data-testid="result-count">
            <span className="font-mono tabular">{totalCount}</span> article{totalCount > 1 ? 's' : ''}, tous les jours
            {' · '}
            <button type="button" onClick={resetFilters} className="underline underline-offset-4 hover:text-foreground py-3">
              Effacer les filtres
            </button>
          </p>
        )}
      </div>

      {loading ? (
        <ArticleListSkeleton />
      ) : loadError ? (
        <div className="py-16" role="alert" data-testid="load-error">
          <h3 className="text-lg font-medium mb-2">Impossible de charger les articles</h3>
          <p className="text-muted-foreground mb-4">Le service est peut-être indisponible. Vos filtres n'y sont pour rien : réessayez dans un instant.</p>
          <Button onClick={() => fetchArticles()} variant="outline" className="gap-2 h-11">
            <RefreshCw className="w-4 h-4" />
            Réessayer
          </Button>
        </div>
      ) : listArticles.length === 0 ? (
        <div className="py-16" data-testid="no-articles">
          <Info className="w-6 h-6 mb-3 text-muted-foreground" aria-hidden="true" />
          <h3 className="text-lg font-medium mb-2">Aucun article trouvé</h3>
          <p className="text-muted-foreground mb-4">
            {filtersActive ? "Aucun article ne correspond à ces filtres." : "Aucun article à afficher pour le moment."}
          </p>
          {filtersActive ? (
            <Button onClick={resetFilters} variant="outline" className="h-11">
              Effacer les filtres
            </Button>
          ) : (
            <Button onClick={() => fetchArticles()} variant="outline" className="gap-2 h-11">
              <RefreshCw className="w-4 h-4" />
              Recharger
            </Button>
          )}
        </div>
      ) : (
        <>
          {groups.map(group => (
            <section key={group.key || 'all'} aria-label={group.key ? formatDayHeading(group.key) : 'Articles'}>
              {group.key && (
                <h3 className="pt-6 pb-2 border-b border-border text-[13px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                  {formatDayHeading(group.key)}
                  <span className="font-mono tabular normal-case tracking-normal"> · {group.items.length}</span>
                </h3>
              )}
              {group.items.map(article => (
                <ArticleRow
                  key={article.id}
                  article={article}
                  showDate={!group.key}
                  onOpenModal={handleOpenModal}
                  onTickerClick={handleTickerClick}
                  activeTicker={filters.ticker}
                  onNoteChange={handleNoteChange}
                />
              ))}
            </section>
          ))}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <Button variant="outline" size="icon" className="h-11 w-11" disabled={page === 1} onClick={() => setPage(p => p - 1)} aria-label="Page précédente">
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-sm text-muted-foreground px-4" aria-live="polite">Page {page} sur {totalPages}</span>
              <Button variant="outline" size="icon" className="h-11 w-11" disabled={page === totalPages} onClick={() => setPage(p => p + 1)} aria-label="Page suivante">
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </>
      )}

      <ArticleModal article={selectedArticle} open={!!selectedArticle} onClose={handleCloseModal} onNoteChange={handleNoteChange} />
    </div>
  );
};

export default HomePage;
