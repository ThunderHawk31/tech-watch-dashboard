import { fetchArticles, fetchAllArticles, fetchStats, fetchDayArticles, fetchRankedBrief } from '../api';

// On mocke fetch pour inspecter l'URL PostgREST réellement construite,
// sans dépendre d'un vrai Supabase. C'est le point qui a cassé l'export
// CSV/JSON : fetchAllArticles réutilisait fetchArticles(filters, 1), qui
// envoie toujours limit=15 — ces tests verrouillent que chaque fonction
// envoie (ou n'envoie pas) limit/offset comme elle le doit.
function mockFetchOnce({ body = [], contentRange = null, ok = true } = {}) {
  global.fetch = jest.fn().mockResolvedValue({
    ok,
    status: ok ? 200 : 500,
    headers: { get: (name) => (name.toLowerCase() === 'content-range' ? contentRange : null) },
    json: async () => body
  });
}

function calledUrl() {
  return new URL(global.fetch.mock.calls[0][0]);
}

describe('fetchArticles (pagination serveur)', () => {
  it('envoie limit et offset calculés depuis la page demandée', async () => {
    mockFetchOnce({ body: [], contentRange: '0-14/42' });
    await fetchArticles({}, 3);

    const url = calledUrl();
    expect(url.searchParams.get('limit')).toBe('15');
    expect(url.searchParams.get('offset')).toBe('30'); // (page 3 - 1) * 15
  });

  it('lit le total depuis l\'en-tête Content-Range plutôt que la longueur de la page reçue', async () => {
    mockFetchOnce({ body: Array(15).fill({}), contentRange: '0-14/810' });
    const { total, articles } = await fetchArticles({}, 1);

    expect(total).toBe(810);
    expect(articles).toHaveLength(15);
  });

  it('traduit le filtre secteur multiple en sector=in.(...)', async () => {
    mockFetchOnce({ body: [], contentRange: '0-0/0' });
    await fetchArticles({ sectors: ['IA', 'Finance'] }, 1);

    const url = calledUrl();
    expect(url.searchParams.get('sector')).toBe('in.(IA,Finance)');
  });

  it('traduit le filtre ticker en tickers=ilike.*...* (il était silencieusement perdu avant la validation Joi)', async () => {
    mockFetchOnce({ body: [], contentRange: '0-0/0' });
    await fetchArticles({ ticker: 'AAPL' }, 1);

    const url = calledUrl();
    expect(url.searchParams.get('tickers')).toBe('ilike.*AAPL*');
  });

  it('envoie Prefer: count=exact', async () => {
    mockFetchOnce({ body: [], contentRange: '0-0/0' });
    await fetchArticles({}, 1);

    const headers = global.fetch.mock.calls[0][1].headers;
    expect(headers.Prefer).toBe('count=exact');
  });
});

describe('fetchAllArticles (export CSV/JSON)', () => {
  it('n\'envoie ni limit ni offset — régression du bug "export limité à 15 articles"', async () => {
    mockFetchOnce({ body: [] });
    await fetchAllArticles();

    const url = calledUrl();
    expect(url.searchParams.has('limit')).toBe(false);
    expect(url.searchParams.has('offset')).toBe(false);
  });

  it('retourne tous les articles renvoyés par Supabase, pas une page', async () => {
    const rows = Array.from({ length: 42 }, (_, i) => ({
      article_id: String(i), title: `A${i}`, sector: 'IA', sentiment: 'Positif',
      importance: 1, published_at: '2026-10-14T00:00:00Z', url: 'https://x', tickers: ''
    }));
    mockFetchOnce({ body: rows });

    const articles = await fetchAllArticles();
    expect(articles).toHaveLength(42);
  });
});

describe('fetchStats (agrégats globaux)', () => {
  it('ne demande que les colonnes nécessaires au calcul, sans limit', async () => {
    mockFetchOnce({ body: [] });
    await fetchStats();

    const url = calledUrl();
    expect(url.searchParams.get('select')).toBe('sector,sentiment,importance');
    expect(url.searchParams.has('limit')).toBe(false);
  });

  it('calcule total / parSecteur / sentimentPositif / importanceMoyenne', async () => {
    mockFetchOnce({
      body: [
        { sector: 'IA', sentiment: 'Positif', importance: 4 },
        { sector: 'IA', sentiment: 'Négatif', importance: 2 },
        { sector: 'Finance', sentiment: 'Positif', importance: 3 }
      ]
    });

    const stats = await fetchStats();
    expect(stats.total).toBe(3);
    expect(stats.parSecteur).toEqual({ IA: 2, Finance: 1 });
    expect(stats.sentimentPositif).toBe(2);
    expect(stats.importanceMoyenne).toBe('3.00');
  });

  it('lit tous les blocs de 1000 lignes : le total n\'est pas plafonné à 1000', async () => {
    const full = Array.from({ length: 1000 }, () => ({ sector: 'IA', sentiment: 'Neutre', importance: 3 }));
    const rest = Array.from({ length: 167 }, () => ({ sector: 'Finance', sentiment: 'Positif', importance: 3 }));
    global.fetch = jest.fn()
      .mockResolvedValueOnce({ ok: true, status: 200, headers: { get: () => null }, json: async () => full })
      .mockResolvedValueOnce({ ok: true, status: 200, headers: { get: () => null }, json: async () => rest });

    const stats = await fetchStats();
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(global.fetch.mock.calls[0][1].headers.Range).toBe('0-999');
    expect(global.fetch.mock.calls[1][1].headers.Range).toBe('1000-1999');
    expect(stats.total).toBe(1167);
    expect(stats.sentimentPositif).toBe(167);
  });

  it('range un secteur inconnu dans « Autre » (pas de 9e secteur)', async () => {
    mockFetchOnce({
      body: [
        { sector: 'IA', sentiment: 'Neutre', importance: 3 },
        { sector: 'Immobilier', sentiment: 'Neutre', importance: 2 }
      ]
    });
    const stats = await fetchStats();
    expect(stats.parSecteur).toEqual({ IA: 1, Autre: 1 });
  });
});

describe('fetchStats : répartition par importance', () => {
  it('compte les articles par niveau (aucun 5 : la clé n\'existe pas)', async () => {
    mockFetchOnce({
      body: [
        { sector: 'IA', sentiment: 'Neutre', importance: 4 },
        { sector: 'IA', sentiment: 'Neutre', importance: 3 },
        { sector: 'IA', sentiment: 'Neutre', importance: 3 }
      ]
    });
    const stats = await fetchStats();
    expect(stats.parImportance).toEqual({ 3: 2, 4: 1 });
    expect(stats.parImportance[5]).toBeUndefined();
  });
});

describe('fetchDayArticles (brief du jour)', () => {
  it('borne la requête au jour de Paris du dernier article', async () => {
    mockFetchOnce({ body: [{ article_id: 'a', title: 't', published_at: '2026-12-22T09:33:00Z', importance: 3 }] });
    const res = await fetchDayArticles('2026-12-22T09:33:00Z');

    const url = calledUrl();
    expect(url.searchParams.getAll('published_at')).toEqual([
      'gte.2026-12-21T23:00:00.000Z',
      'lt.2026-12-22T23:00:00.000Z'
    ]);
    expect(url.searchParams.get('limit')).toBe('100');
    expect(res.dayKey).toBe('2026-12-22');
    expect(res.articles).toHaveLength(1);
  });

  it('retourne un jour vide plutôt que de lever une erreur', async () => {
    mockFetchOnce({ ok: false });
    const res = await fetchDayArticles('2026-12-22T09:33:00Z');
    expect(res).toEqual({ dayKey: null, articles: [] });
  });
});

describe('fetchRankedBrief (classement du jour n8n)', () => {
  it("filtre sur rang_date = aujourd'hui à Paris et trie par rang_du_jour", async () => {
    mockFetchOnce({
      body: [
        { article_id: 'a', title: 't1', importance: 3, rang_du_jour: 1, rang_date: '2026-12-28', pourquoi: 'Parce que.' },
        { article_id: 'b', title: 't2', importance: 3, rang_du_jour: 2, rang_date: '2026-12-28', pourquoi: null }
      ]
    });
    // 23h30 UTC le 27 = 00h30 à Paris le 28 : le jour de Paris, pas celui d'UTC
    const res = await fetchRankedBrief(new Date('2026-12-27T23:30:00Z'));

    const url = calledUrl();
    expect(url.searchParams.get('rang_date')).toBe('eq.2026-12-28');
    expect(url.searchParams.get('order')).toBe('rang_du_jour.asc');
    expect(url.searchParams.get('select')).toMatch(/pourquoi.*rang_du_jour.*rang_date/);
    expect(res.dayKey).toBe('2026-12-28');
    expect(res.articles.map(a => [a.id, a.rangDuJour, a.pourquoi])).toEqual([['a', 1, 'Parce que.'], ['b', 2, '']]);
  });

  it('retourne une liste vide plutôt que de lever une erreur', async () => {
    mockFetchOnce({ ok: false });
    expect(await fetchRankedBrief(new Date('2026-12-28T10:00:00Z'))).toEqual({ dayKey: null, articles: [] });
  });
});
