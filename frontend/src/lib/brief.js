import { parisDayKey } from './dates';

// Échelle d'importance 1-5 (DESIGN.md). Le niveau 3 est la normale : aucune
// marque. Seuls 4 et 5 sont mis en avant, 1-2 sont atténués.
export const LEVELS = [
  { key: 'systemique', label: 'Systémique', range: '5', min: 5, max: 5 },
  { key: 'majeur', label: 'Majeur', range: '4', min: 4, max: 4 },
  { key: 'notable', label: 'Notable', range: '3', min: 3, max: 3 },
  { key: 'mineur', label: 'Mineur', range: '1-2', min: 0, max: 2 }
];

export const levelOf = (importance) => {
  const n = Number(importance) || 0;
  if (n >= 5) return 'systemique';
  if (n === 4) return 'majeur';
  if (n === 3) return 'notable';
  return 'mineur';
};

export const isMarked = (importance) => (Number(importance) || 0) >= 4;

// Niveaux présents dans la répartition { 5: n, 4: n, 3: n, 2: n, 1: n }.
export function presentLevels(parImportance = {}) {
  return LEVELS.filter(l => {
    for (let i = l.min; i <= l.max; i++) if ((parImportance[i] || 0) > 0) return true;
    return false;
  });
}

// Répartition { 5: n, 4: n, … } d'une liste d'articles, au format de presentLevels.
export function levelCounts(articles = []) {
  const counts = {};
  articles.forEach(a => {
    const n = Number(a.importance) || 0;
    counts[n] = (counts[n] || 0) + 1;
  });
  return counts;
}

const byImportanceThenDate = (a, b) =>
  (b.importance || 0) - (a.importance || 0) || new Date(b.date) - new Date(a.date);

// Classement du brief. Si le classement éditorial `rang_du_jour` existe (rempli
// plus tard par n8n), il prime ; sinon importance puis date, plus récent d'abord.
// 3 articles minimum, jusqu'à 5 s'il y a 4 niveaux « majeur » ou plus.
export function rankBrief(articles = []) {
  const ranked = [...articles].sort((a, b) => {
    const ra = Number.isFinite(a.rangDuJour) ? a.rangDuJour : null;
    const rb = Number.isFinite(b.rangDuJour) ? b.rangDuJour : null;
    if (ra !== null && rb !== null && ra !== rb) return ra - rb;
    if (ra !== null && rb === null) return -1;
    if (ra === null && rb !== null) return 1;
    return byImportanceThenDate(a, b);
  });
  const marked = ranked.filter(a => isMarked(a.importance)).length;
  const size = Math.min(5, Math.max(3, marked));
  return ranked.slice(0, size);
}

// Choix du brief : le classement éditorial du jour (rang_du_jour, déjà filtré sur
// rang_date = aujourd'hui) s'il existe, sinon le tri importance puis date des
// articles du dernier jour. 5 articles au plus dans les deux cas.
export function selectBrief(ranked = [], dayArticles = []) {
  const editorial = ranked
    .filter(a => Number.isFinite(a.rangDuJour))
    .sort((a, b) => a.rangDuJour - b.rangDuJour)
    .slice(0, 5);
  if (editorial.length > 0) return { items: editorial, editorial: true };
  return { items: rankBrief(dayArticles), editorial: false };
}

// Segments de justification de la note : on coupe avant eux.
const CUT = /;|,\s*ce qui\b|,\s*mais\b|\s+mais\s|,\s*soit\b|,\s*correspond|\.\s+[A-ZÉÈÀ]/i;
// Vocabulaire de la grille de notation : si la phrase en parle, on n'affiche rien.
const CRITERIA = /crit[èe]re|seuil|ne remplit|requis|palier|bar[èe]me|\bnotes?\s*[1-5]\b|\bcorrespond|fait chiffr|mouvement (sectoriel|d'un titre)|titre isol/i;

// Ligne « pourquoi » du brief : `pourquoi` (écrit pour le lecteur) s'il existe,
// sinon `score_reason` nettoyé (préfixe retiré, coupé avant la justification de
// la note), et chaîne vide si le texte parle des critères de notation.
export function briefReason(article) {
  if (article && typeof article.pourquoi === 'string' && article.pourquoi.trim()) {
    return article.pourquoi.trim();
  }
  const raw = article && article.scoreReason;
  if (typeof raw !== 'string' || !raw.trim()) return '';
  let s = raw.replace(/^\s*News principale\s*:\s*/i, '');
  const cut = s.search(CUT);
  if (cut > 0) s = s.slice(0, cut);
  s = s.trim().replace(/[\s.,:;]+$/, '');
  if (s.length < 20 || CRITERIA.test(s)) return '';
  return s;
}

// Regroupe par jour de Paris, en gardant l'ordre d'apparition des jours.
// `levelsFirst` : dans chaque jour, importance décroissante puis plus récent.
export function groupByDay(articles = [], { levelsFirst = true } = {}) {
  const order = [];
  const map = new Map();
  articles.forEach(a => {
    const key = parisDayKey(a.date);
    if (!map.has(key)) { map.set(key, []); order.push(key); }
    map.get(key).push(a);
  });
  return order.map(key => {
    const items = map.get(key);
    return { key, items: levelsFirst ? [...items].sort(byImportanceThenDate) : items };
  });
}

// Chiffres du jour : nombre d'articles et secteur le plus actif (égalité : ordre
// alphabétique). `normalize` range un secteur inconnu dans « Autre ».
export function daySummary(articles = [], normalize = (s) => s) {
  const counts = {};
  articles.forEach(a => {
    const name = normalize(a.secteur) || 'Autre';
    counts[name] = (counts[name] || 0) + 1;
  });
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr'))[0];
  return { count: articles.length, counts, topSector: top ? top[0] : null, topCount: top ? top[1] : 0 };
}
