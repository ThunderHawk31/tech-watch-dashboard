import { useState, useEffect, useRef } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { toast } from "sonner";
import { Info, RefreshCw, ChevronLeft, ChevronRight, Newspaper } from "lucide-react";
import { fetchArticles as fetchArticlesAPI, fetchArticleById, fetchStats, fetchLatestArticleDate } from "../api";
import { sectorConfig } from "../lib/config";
import { useAdmin } from "../contexts/AdminContext";
import { supabase } from "../lib/supabaseClient";
import { Button } from "../components/ui/button";
import ArticleCard from "../components/ArticleCard";
import ArticleModal from "../components/ArticleModal";
import FiltersBar from "../components/FiltersBar";
import FiltersBarSkeleton from "../components/FiltersBarSkeleton";
import StatsOverview from "../components/StatsOverview";
import ArticlesSkeleton from "../components/ArticlesSkeleton";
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
  const [loading, setLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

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

  const [displayTotal, setDisplayTotal] = useState(112);

  useEffect(() => {
    if (totalCount > 0) setDisplayTotal(totalCount);
  }, [totalCount]);

  useEffect(() => {
    const articleId = searchParams.get('article');
    if (!articleId) return;
    fetchArticleById(articleId).then(a => {
      if (a) setSelectedArticle(a);
    });
  }, []); // eslint-disable-line

  // Les stats globales (StatsOverview) et la date du dernier article ingéré
  // sont indépendantes des filtres/page affichés : chargées une fois à
  // part, pas à chaque fetchArticles.
  useEffect(() => {
    fetchStats().then(setStats).catch(() => setStats(null));
    fetchLatestArticleDate().then(setLatestDate).catch(() => setLatestDate(null));
  }, []);

  const fetchArticles = async (targetPage = page) => {
    setLoading(true);
    setLoadError(false);
    try {
      const data = await fetchArticlesAPI(filters, targetPage);
      setArticles(data.articles);
      setTotalCount(data.total);
      setIsInitialLoad(false);
      setLoading(false);
      if (isAdmin) {
        attachNotes(data.articles).then(setArticles);
      }
    } catch (error) {
      console.error('Erreur chargement:', error);
      toast.error("Erreur lors du chargement des articles");
      setLoadError(true);
      setIsInitialLoad(false);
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
      setArticles(data.articles);
      setTotalCount(data.total);
      setStats(freshStats);
      setLatestDate(freshLatestDate);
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

  return (
    <div className="container mx-auto px-4 py-8">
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
      <div className="text-center mb-12">
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4">
          Veille Technologique
          <span className="block text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
            IA, Cyber & Tech
          </span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Analyses automatiques par IA — Mis à jour 2×/jour
        </p>
        {latestDate && (() => {
          const last = new Date(latestDate);
          const diff = Math.floor((Date.now() - last.getTime()) / 60000);
          const label = diff < 60
            ? `mise à jour il y a ${diff} min`
            : diff < 1440
            ? `mise à jour il y a ${Math.floor(diff / 60)}h`
            : `mise à jour il y a ${Math.floor(diff / 1440)}j`;
          return (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '12px' }}>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                fontSize: '13px', fontWeight: 500, letterSpacing: '0.05em',
                color: '#4ade80', background: 'rgba(74,222,128,0.1)',
                border: '0.5px solid rgba(74,222,128,0.3)',
                borderRadius: '99px', padding: '3px 13px'
              }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80', animation: 'pulse 2s infinite' }} />
                EN DIRECT · {label}
                <button
                  onClick={handleManualRefresh}
                  disabled={refreshing}
                  aria-label="Actualiser les articles"
                  style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    background: 'none', border: 'none', padding: '8px', margin: '-8px',
                    color: 'inherit', cursor: refreshing ? 'default' : 'pointer'
                  }}
                >
                  <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                </button>
              </span>
            </div>
          );
        })()}
      </div>

      <StatsOverview stats={stats} />
      <div className="flex justify-end mb-4">
        <Link
          to="/digest"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <Newspaper className="w-4 h-4" />
          Digest du jour
        </Link>
      </div>
      {isInitialLoad ? <FiltersBarSkeleton /> : <FiltersBar filters={filters} setFilters={setFilters} />}
      <h2 className="sr-only">Liste des articles</h2>

      {loading ? (
        <ArticlesSkeleton totalArticles={displayTotal} />
      ) : loadError ? (
        <div className="text-center py-16" role="alert" data-testid="load-error">
          <Info className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">Impossible de charger les articles</h3>
          <p className="text-muted-foreground mb-4">Le service est peut-être indisponible. Vos filtres n'y sont pour rien : réessayez dans un instant.</p>
          <Button onClick={() => fetchArticles()} variant="outline" className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Réessayer
          </Button>
        </div>
      ) : articles.length === 0 ? (
        <div className="text-center py-16" data-testid="no-articles">
          <Info className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-medium mb-2">Aucun article trouvé</h3>
          <p className="text-muted-foreground mb-4">Essayez de modifier vos filtres de recherche</p>
          <Button onClick={fetchArticles} variant="outline" className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Recharger
          </Button>
        </div>
      ) : (
        <>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((article, index) => (
              <div
                key={article.id}
                className="animate-fadeInUp"
                style={{ animationDelay: `${index * 0.05}s`, animationFillMode: 'both' }}
              >
                <ArticleCard
                  article={article}
                  onOpenModal={handleOpenModal}
                  onTickerClick={handleTickerClick}
                  activeTicker={filters.ticker}
                  onNoteChange={handleNoteChange}
                />
              </div>
            ))}
          </div>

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
