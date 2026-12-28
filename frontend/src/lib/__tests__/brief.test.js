import { levelOf, presentLevels, levelCounts, selectBrief, rankBrief, briefReason, groupByDay, daySummary } from '../brief';
import { parisDayKey, parisDayBounds, formatDayHeading, formatTime, nextCollection } from '../dates';

const art = (id, importance, date, extra = {}) => ({ id, importance, date, ...extra });

describe('levelOf / presentLevels', () => {
  it('3 = notable, 4 = majeur, 5 = systémique, 1-2 = mineur', () => {
    expect([5, 4, 3, 2, 1, 0].map(levelOf)).toEqual(
      ['systemique', 'majeur', 'notable', 'mineur', 'mineur', 'mineur']
    );
  });

  it("n'expose que les niveaux qui ont au moins un article (aucun 5 aujourd'hui)", () => {
    const keys = presentLevels({ 4: 192, 3: 770, 2: 197, 1: 8 }).map(l => l.key);
    expect(keys).toEqual(['majeur', 'notable', 'mineur']);
    expect(presentLevels({ 5: 1, 3: 2 }).map(l => l.key)).toEqual(['systemique', 'notable']);
    expect(presentLevels({})).toEqual([]);
  });
});

describe('rankBrief', () => {
  it('importance puis plus récent', () => {
    const list = [
      art('a', 3, '2026-12-22T09:00:00Z'),
      art('b', 3, '2026-12-22T09:30:00Z'),
      art('c', 4, '2026-12-22T08:00:00Z'),
      art('d', 2, '2026-12-22T10:00:00Z')
    ];
    expect(rankBrief(list).map(a => a.id)).toEqual(['c', 'b', 'a']);
  });

  it('3 articles même sans niveau 4 (jour calme)', () => {
    const list = Array.from({ length: 7 }, (_, i) => art(`n${i}`, 3, `2026-12-22T0${i}:00:00Z`));
    expect(rankBrief(list)).toHaveLength(3);
  });

  it("jusqu'à 5 quand il y a 4 articles « majeur » ou plus, jamais plus", () => {
    const list = Array.from({ length: 8 }, (_, i) => art(`m${i}`, 4, `2026-12-14T1${i}:00:00Z`));
    expect(rankBrief(list)).toHaveLength(5);
  });

  it('le rang éditorial rang_du_jour prime quand il existe', () => {
    const list = [
      art('a', 4, '2026-12-22T09:00:00Z'),
      art('b', 3, '2026-12-22T08:00:00Z', { rangDuJour: 1 }),
      art('c', 3, '2026-12-22T07:00:00Z', { rangDuJour: 2 })
    ];
    expect(rankBrief(list).map(a => a.id)).toEqual(['b', 'c', 'a']);
  });
});

describe('briefReason', () => {
  it('préfère « pourquoi » (écrit pour le lecteur) à score_reason', () => {
    expect(briefReason({ pourquoi: ' Une faille touche des millions d\'appareils. ', scoreReason: 'x'.repeat(40) }))
      .toBe("Une faille touche des millions d'appareils.");
  });

  it('retire le préfixe « News principale : » et coupe avant la justification', () => {
    const r = briefReason({
      scoreReason: "News principale : Faille RCE critique sur Apache ActiveMQ, produit largement déployé et exposable sur Internet, ce qui correspond au critère note 4 (exécution de code)"
    });
    expect(r).toBe('Faille RCE critique sur Apache ActiveMQ, produit largement déployé et exposable sur Internet');
  });

  it('coupe au point-virgule', () => {
    expect(briefReason({
      scoreReason: "Lancement d'un nouveau produit IA spécialisé par un acteur majeur (OpenAI, non coté) ; constitue un lancement"
    })).toBe("Lancement d'un nouveau produit IA spécialisé par un acteur majeur (OpenAI, non coté)");
  });

  it('garde la partie propre quand le critère de notation vient après la coupure', () => {
    expect(briefReason({
      scoreReason: "Acquisition d'une insurtech avec valorisation entre 250 et 300 M€, soit dans la fourchette du critère note 3"
    })).toBe("Acquisition d'une insurtech avec valorisation entre 250 et 300 M€");
  });

  it("n'affiche rien si la partie conservée parle des critères de notation", () => {
    expect(briefReason({
      scoreReason: "Article de type listicle sans fait nouveau, qui correspond exactement au critère note 1"
    })).toBe('');
    expect(briefReason({ scoreReason: 'Décès du fondateur d\'un grand groupe, fait chiffré présent dans le texte' })).toBe('');
    expect(briefReason({
      scoreReason: "Incident de sécurité impliquant un acteur notable, critère 'incident important' rempli"
    })).toBe('');
  });

  it("n'affiche rien s'il n'y a pas de raison ou si elle est trop courte", () => {
    expect(briefReason({})).toBe('');
    expect(briefReason({ scoreReason: '' })).toBe('');
    expect(briefReason({ scoreReason: 'Court.' })).toBe('');
  });
});

describe('groupByDay', () => {
  it('regroupe par jour de Paris et classe les niveaux d\'abord dans chaque jour', () => {
    const list = [
      art('1', 3, '2026-12-22T10:30:00Z'),
      art('2', 2, '2026-12-22T09:00:00Z'),
      art('3', 4, '2026-12-22T08:00:00Z'),
      art('4', 3, '2026-12-21T17:00:00Z')
    ];
    const g = groupByDay(list);
    expect(g.map(x => x.key)).toEqual(['2026-12-22', '2026-12-21']);
    expect(g[0].items.map(a => a.id)).toEqual(['3', '1', '2']);
  });

  it('rattache 23:30 UTC au jour suivant à Paris (heure d\'hiver)', () => {
    expect(groupByDay([art('x', 3, '2026-12-21T23:30:00Z')])[0].key).toBe('2026-12-22');
  });
});

describe('dates Paris', () => {
  it('parisDayKey suit le jour de Paris', () => {
    expect(parisDayKey('2026-12-21T23:30:00Z')).toBe('2026-12-22');
    expect(parisDayKey('2026-07-01T22:30:00Z')).toBe('2026-07-02'); // été : UTC+2
  });

  it("bornes d'un jour en hiver (UTC+1) et en été (UTC+2)", () => {
    expect(parisDayBounds('2026-12-22')).toEqual({ start: '2026-12-21T23:00:00.000Z', end: '2026-12-22T23:00:00.000Z' });
    expect(parisDayBounds('2026-07-01')).toEqual({ start: '2026-06-30T22:00:00.000Z', end: '2026-07-01T22:00:00.000Z' });
  });

  it('un jour de changement d\'heure dure 23 h (passage à l\'heure d\'été, 29 mars 2026)', () => {
    const { start, end } = parisDayBounds('2026-03-29');
    expect(start).toBe('2026-03-28T23:00:00.000Z');
    expect(end).toBe('2026-03-29T22:00:00.000Z');
  });

  it('intitulés de jour', () => {
    expect(formatDayHeading('2026-12-22', '2026-12-22')).toBe("Aujourd'hui");
    expect(formatDayHeading('2026-12-21', '2026-12-22')).toBe('Hier');
    expect(formatDayHeading('2026-12-14', '2026-12-22')).toBe('lundi 14 décembre');
  });

  it("formatTime affiche l'heure de Paris", () => {
    expect(formatTime('2026-12-22T09:33:00Z')).toBe('10:33');
  });
});

describe('daySummary', () => {
  it('compte les articles et trouve le secteur le plus actif', () => {
    const list = [
      { secteur: 'Cybersécurité' }, { secteur: 'Cybersécurité' }, { secteur: 'Cybersécurité' },
      { secteur: 'Finance' }, { secteur: 'Finance' }, { secteur: 'Tech' }
    ];
    expect(daySummary(list)).toEqual({
      count: 6, counts: { 'Cybersécurité': 3, Finance: 2, Tech: 1 }, topSector: 'Cybersécurité', topCount: 3
    });
  });

  it('égalité : ordre alphabétique, et un secteur inconnu devient « Autre »', () => {
    const r = daySummary([{ secteur: 'Tech' }, { secteur: 'Finance' }, { secteur: 'Immobilier' }],
      s => (['Tech', 'Finance', 'Autre'].includes(s) ? s : 'Autre'));
    expect(r.counts).toEqual({ Tech: 1, Finance: 1, Autre: 1 });
    expect(r.topSector).toBe('Autre');
  });

  it('jour vide : aucun secteur', () => {
    expect(daySummary([])).toEqual({ count: 0, counts: {}, topSector: null, topCount: 0 });
  });
});

describe('levelCounts', () => {
  it("compte les articles par importance, au format de presentLevels", () => {
    const counts = levelCounts([art('a', 3, 'x'), art('b', 3, 'x'), art('c', 2, 'x')]);
    expect(counts).toEqual({ 3: 2, 2: 1 });
    expect(presentLevels(counts).map(l => l.key)).toEqual(['notable', 'mineur']);
  });
});

describe('selectBrief', () => {
  const day = [art('a', 4, '2026-12-28T09:00:00Z'), art('b', 3, '2026-12-28T08:00:00Z'), art('c', 3, '2026-12-28T07:00:00Z')];

  it('prend le classement du jour, trié par rang_du_jour, même si un autre article est plus important', () => {
    const ranked = [art('c', 3, 'x', { rangDuJour: 2 }), art('b', 3, 'x', { rangDuJour: 1 })];
    const res = selectBrief(ranked, day);
    expect(res.editorial).toBe(true);
    expect(res.items.map(a => a.id)).toEqual(['b', 'c']);
  });

  it('garde le tri actuel (importance puis date) sans classement', () => {
    const res = selectBrief([], day);
    expect(res.editorial).toBe(false);
    expect(res.items.map(a => a.id)).toEqual(['a', 'b', 'c']);
  });

  it('plafonne à 5', () => {
    const ranked = Array.from({ length: 8 }, (_, i) => art(`r${i}`, 3, 'x', { rangDuJour: i + 1 }));
    expect(selectBrief(ranked, day).items).toHaveLength(5);
  });
});

describe('nextCollection (10:30 et 18:30, heure de Paris)', () => {
  it('avant 10:30 → 10:30 le jour même', () => {
    expect(nextCollection(new Date('2026-12-28T08:00:00Z'))).toEqual({ time: '10:30', tomorrow: false }); // 09:00 Paris
  });
  it('entre les deux passages → 18:30', () => {
    expect(nextCollection(new Date('2026-12-28T10:00:00Z'))).toEqual({ time: '18:30', tomorrow: false }); // 11:00
    expect(nextCollection(new Date('2026-12-28T09:30:00Z'))).toEqual({ time: '18:30', tomorrow: false }); // 10:30 pile : la passe a eu lieu
  });
  it('après 18:30 → demain 10:30', () => {
    expect(nextCollection(new Date('2026-12-28T17:30:00Z'))).toEqual({ time: '10:30', tomorrow: true }); // 18:30 pile
    expect(nextCollection(new Date('2026-12-28T22:00:00Z'))).toEqual({ time: '10:30', tomorrow: true }); // 23:00
  });
  it("suit l'heure d'été de Paris (UTC+2)", () => {
    expect(nextCollection(new Date('2026-07-01T08:00:00Z'))).toEqual({ time: '10:30', tomorrow: false }); // 10:00 Paris
    expect(nextCollection(new Date('2026-07-01T08:45:00Z'))).toEqual({ time: '18:30', tomorrow: false }); // 10:45 Paris
  });
});
