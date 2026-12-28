import { validateFilters, sanitizeSearch } from './validation/filters';
import { sectorConfig } from './lib/config';
import { parisDayKey, parisDayBounds } from './lib/dates';

const SUPABASE_BASE     = process.env.REACT_APP_SUPABASE_BASE_URL;
const SUPABASE_URL      = `${SUPABASE_BASE}/rest/v1/techwatch_articles`;
const SUPABASE_ANON_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY;

const ARTICLE_COLUMNS = 'article_id,slug,title,title_en,published_at,url,analysis,importance,sentiment,tickers,sector,source,score_reason,pourquoi,rang_du_jour,rang_date';
const PAGE_SIZE = 15;

function supabaseHeaders(extra = {}) {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    ...extra
  };
}

// Cache en mémoire pour les sources (valide toute la session)
let _sourcesCache = null;

export async function fetchSources() {
  if (_sourcesCache) return _sourcesCache;
  try {
    const res = await fetch(
      `${SUPABASE_BASE}/rest/v1/flux_sources?select=*&active=eq.true&order=type.asc,name.asc`,
      { headers: supabaseHeaders() }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    _sourcesCache = await res.json();
    return _sourcesCache;
  } catch {
    return [];
  }
}

// Mapper les noms Supabase (anglais) → noms frontend (français)
function mapArticle(row) {
  return {
    id: row.article_id,
    slug: row.slug || '',
    titre: row.title || '',
    titre_en: row.title_en || '',
    date: row.published_at,
    url: row.url || '',
    analyse: row.analysis || '',
    importance: row.importance || 0,
    sentiment: row.sentiment || 'Neutre',
    actions: typeof row.tickers === 'string'
      ? row.tickers.split(',').map(a => a.trim()).filter(Boolean)
      : (Array.isArray(row.tickers) ? row.tickers : []),
    secteur: row.sector || 'Autre',
    tokens: row.tokens || 0,
    source: row.source || '',
    scoreReason: row.score_reason || '',
    // Classement éditorial écrit par le workflow n8n « Classement du jour » (10h45
    // et 18h45) : `pourquoi` = phrase écrite pour le lecteur, `rang_du_jour` = rang,
    // `rang_date` = jour (Paris) auquel ce rang s'applique.
    pourquoi: typeof row.pourquoi === 'string' ? row.pourquoi : '',
    rangDuJour: Number.isFinite(row.rang_du_jour) ? row.rang_du_jour : null,
    rangDate: typeof row.rang_date === 'string' ? row.rang_date : null,
    portfolioNote: row.portfolio_note || ''
  };
}

// Traduit les filtres validés en opérateurs PostgREST (ilike/in/eq/gte),
// partagé entre fetchArticles (paginé) et fetchAllArticles (export complet).
function buildFilterParams(filters) {
  const params = new URLSearchParams();

  if (filters.sectors && filters.sectors.length > 0) {
    params.set('sector', `in.(${filters.sectors.join(',')})`);
  } else if (filters.sector && filters.sector !== 'Tous') {
    params.set('sector', `eq.${filters.sector}`);
  }

  if (filters.sentiment && filters.sentiment !== 'Tous') {
    params.set('sentiment', `eq.${filters.sentiment}`);
  }

  const minImp = Number(filters.minImportance) || 0;
  if (minImp > 0) {
    params.set('importance', `gte.${minImp}`);
  }

  if (filters.ticker) {
    params.set('tickers', `ilike.*${filters.ticker}*`);
  }

  if (filters.search) {
    // Les parenthèses/virgules cassent la syntaxe or=(...) de PostgREST et
    // '*' est le joker ilike — on les retire du terme plutôt que de les
    // échapper, une recherche reste utile sans ces caractères.
    const term = filters.search.replace(/[,()*]/g, ' ').trim();
    if (term) {
      params.set('or', `(title.ilike.*${term}*,analysis.ilike.*${term}*,sector.ilike.*${term}*)`);
    }
  }

  const order = filters.sort === 'importance' ? 'importance.desc'
    : filters.sort === 'az' ? 'title.asc'
    : 'published_at.desc';
  params.set('order', order);

  return params;
}

function parseTotalFromContentRange(contentRange) {
  // Supabase renvoie "0-14/810" (ou "*/0" si vide)
  if (!contentRange) return null;
  const total = contentRange.split('/')[1];
  return total === '*' ? null : parseInt(total, 10);
}

// Pagination côté serveur : Supabase ne renvoie que la page demandée,
// filtrée/triée/comptée par PostgREST — plus de téléchargement du dataset
// entier dans le navigateur.
export async function fetchArticles(filters = {}, page = 1) {
  const validationResult = validateFilters({ ...filters, page });

  if (!validationResult.isValid) {
    console.error('❌ Validation errors:', validationResult.errors);
    const errorMessages = validationResult.errors
      .map(e => `${e.field}: ${e.message}`)
      .join(', ');
    throw new Error(`Filtres invalides: ${errorMessages}`);
  }

  const validFilters = validationResult.value;
  if (validFilters.search) {
    validFilters.search = sanitizeSearch(validFilters.search);
  }

  const params = buildFilterParams(validFilters);
  params.set('select', ARTICLE_COLUMNS);
  params.set('limit', String(PAGE_SIZE));
  params.set('offset', String((validFilters.page - 1) * PAGE_SIZE));

  try {
    const response = await fetch(`${SUPABASE_URL}?${params.toString()}`, {
      headers: supabaseHeaders({ Prefer: 'count=exact' })
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const rows = await response.json();
    const total = parseTotalFromContentRange(response.headers.get('content-range'));

    return { articles: rows.map(mapArticle), total: total ?? rows.length };
  } catch (error) {
    console.error('❌ Erreur API:', error);
    throw error;
  }
}

// Calculer les stats à partir des articles
function computeStats(articles) {
  const total = articles.length;

  // Comptage par secteur
  const parSecteur = {};
  articles.forEach(a => {
    const s = a.secteur || 'Autre';
    parSecteur[s] = (parSecteur[s] || 0) + 1;
  });

  // Répartition par niveau d'importance (sert à n'afficher que les niveaux existants)
  const parImportance = {};
  articles.forEach(a => {
    const i = a.importance || 0;
    parImportance[i] = (parImportance[i] || 0) + 1;
  });

  // Nombre de sentiments positifs
  const sentimentPositif = articles.filter(a => a.sentiment === 'Positif').length;

  // Importance moyenne
  const importanceMoyenne = total > 0
    ? (articles.reduce((sum, a) => sum + (a.importance || 0), 0) / total).toFixed(2)
    : '0';

  return { total, parSecteur, parImportance, sentimentPositif, importanceMoyenne };
}

// Agrégats globaux (toujours sur l'ensemble des articles, indépendamment des
// filtres/pagination affichés) : colonnes minimales, lues par blocs de
// STATS_PAGE_SIZE lignes (max_rows de Supabase = 1000) jusqu'à épuisement, pour
// que le total soit le vrai total et pas le plafond d'une seule requête.
const STATS_PAGE_SIZE = 1000;
const STATS_MAX_PAGES = 50; // garde-fou : 50 000 articles

export async function fetchStats() {
  try {
    const rows = [];
    for (let page = 0; page < STATS_MAX_PAGES; page++) {
      const from = page * STATS_PAGE_SIZE;
      const response = await fetch(
        `${SUPABASE_URL}?select=sector,sentiment,importance&order=article_id.asc`,
        {
          headers: supabaseHeaders({
            'Range-Unit': 'items',
            Range: `${from}-${from + STATS_PAGE_SIZE - 1}`
          })
        }
      );
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const chunk = await response.json();
      rows.push(...chunk);
      if (chunk.length < STATS_PAGE_SIZE) break;
    }
    return computeStats(rows.map(r => ({
      // Un secteur hors des 8 secteurs connus (ex. valeur libre produite par le
      // modèle) est compté dans « Autre » plutôt que d'ajouter un 9e secteur.
      secteur: sectorConfig[r.sector] ? r.sector : 'Autre',
      sentiment: r.sentiment || 'Neutre',
      importance: r.importance || 0
    })));
  } catch (error) {
    console.error('❌ Erreur stats:', error);
    return null;
  }
}

// Date du tout dernier article ingéré, tous secteurs/filtres confondus —
// pour la ligne de chiffres (dernière collecte). Une seule colonne, une seule ligne : ne pas
// réutiliser articles[0].date d'une page paginée/filtrée, qui ne reflète
// que ce qui est affiché à l'écran, pas l'état réel du pipeline.
export async function fetchLatestArticleDate() {
  try {
    const response = await fetch(
      `${SUPABASE_URL}?select=published_at&order=published_at.desc&limit=1`,
      { headers: supabaseHeaders() }
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rows = await response.json();
    return rows[0]?.published_at || null;
  } catch (error) {
    console.error('❌ Erreur dernière date:', error);
    return null;
  }
}

// Articles du dernier jour (heure de Paris) où il y a eu des articles : sert au
// brief « Aujourd'hui en bref » et aux compteurs du jour des puces de secteur.
// Un jour ≈ 7 à 23 articles ; plafonné à 100 par sécurité.
export async function fetchDayArticles(latestDate) {
  try {
    const latest = latestDate || await fetchLatestArticleDate();
    if (!latest) return { dayKey: null, articles: [] };
    const dayKey = parisDayKey(latest);
    const { start, end } = parisDayBounds(dayKey);
    const params = new URLSearchParams();
    params.set('select', ARTICLE_COLUMNS);
    params.append('published_at', `gte.${start}`);
    params.append('published_at', `lt.${end}`);
    params.set('order', 'published_at.desc');
    params.set('limit', '100');
    const response = await fetch(`${SUPABASE_URL}?${params.toString()}`, { headers: supabaseHeaders() });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rows = await response.json();
    return { dayKey, articles: rows.map(mapArticle) };
  } catch (error) {
    console.error('❌ Erreur articles du jour:', error);
    return { dayKey: null, articles: [] };
  }
}

// Classement éditorial du jour : les articles dont rang_date est aujourd'hui
// (heure de Paris), triés par rang_du_jour. Tableau vide s'il n'y en a pas encore
// (le workflow tourne à 10h45 et 18h45) ou si la requête échoue : le brief retombe
// alors sur le tri par importance.
export async function fetchRankedBrief(now = new Date()) {
  try {
    const dayKey = parisDayKey(now);
    const params = new URLSearchParams();
    params.set('select', ARTICLE_COLUMNS);
    params.set('rang_date', `eq.${dayKey}`);
    params.set('rang_du_jour', 'not.is.null');
    params.set('order', 'rang_du_jour.asc');
    params.set('limit', '10');
    const response = await fetch(`${SUPABASE_URL}?${params.toString()}`, { headers: supabaseHeaders() });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rows = await response.json();
    return { dayKey, articles: rows.map(mapArticle) };
  } catch (error) {
    console.error('❌ Erreur classement du jour:', error);
    return { dayKey: null, articles: [] };
  }
}

// Tous les articles correspondant aux filtres, sans pagination — réservé à
// l'export CSV/JSON (StatsPage), appelé à la demande au clic plutôt qu'au
// chargement de la page. Plafonné au max_rows Supabase (1000 lignes).
export async function fetchAllArticles(filters = {}) {
  const validationResult = validateFilters(filters);
  if (!validationResult.isValid) {
    throw new Error('Filtres invalides');
  }

  const validFilters = validationResult.value;
  if (validFilters.search) {
    validFilters.search = sanitizeSearch(validFilters.search);
  }

  const params = buildFilterParams(validFilters);
  params.set('select', ARTICLE_COLUMNS);

  const response = await fetch(`${SUPABASE_URL}?${params.toString()}`, {
    headers: supabaseHeaders()
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const rows = await response.json();
  return rows.map(mapArticle);
}

// Articles cochés par l'admin pour le portfolio BTS — lecture publique
// (clé anon), filtrée côté Supabase sur portfolio_publie=true.
export async function fetchPortfolioArticles() {
  try {
    const response = await fetch(
      `${SUPABASE_URL}?portfolio_publie=eq.true&select=${ARTICLE_COLUMNS},portfolio_note&order=published_at.desc`,
      { headers: supabaseHeaders() }
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rows = await response.json();
    return rows.map(mapArticle);
  } catch (error) {
    console.error('❌ Erreur portfolio:', error);
    return [];
  }
}

export async function fetchSectorHeat() {
  try {
    const response = await fetch(
      `${SUPABASE_BASE}/rest/v1/sector_heat?select=*`,
      { headers: supabaseHeaders() }
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } catch (error) {
    console.error('❌ Erreur sector_heat:', error);
    return [];
  }
}

export async function fetchArticleById(id) {
  if (!id || typeof id !== 'string') return null;
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const INT_RE = /^\d{1,20}$/;
  if (!UUID_RE.test(id) && !INT_RE.test(id)) return null;

  try {
    const response = await fetch(
      `${SUPABASE_URL}?article_id=eq.${encodeURIComponent(id)}&select=${ARTICLE_COLUMNS}&limit=1`,
      { headers: supabaseHeaders() }
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rows = await response.json();
    if (!rows.length) return null;
    return mapArticle(rows[0]);
  } catch (error) {
    console.error('fetchArticleById error:', error);
    return null;
  }
}

export async function fetchArticleBySlug(slug) {
  if (!slug || typeof slug !== 'string') return null;
  try {
    const response = await fetch(
      `${SUPABASE_URL}?slug=eq.${encodeURIComponent(slug)}&select=${ARTICLE_COLUMNS}&limit=1`,
      { headers: supabaseHeaders() }
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const rows = await response.json();
    if (!rows.length) return null;
    return mapArticle(rows[0]);
  } catch (error) {
    console.error('fetchArticleBySlug error:', error);
    return null;
  }
}
