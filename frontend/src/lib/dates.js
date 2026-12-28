// Jours calendaires à l'heure de Paris. Les articles sont horodatés en UTC ;
// « aujourd'hui » doit suivre le jour de Paris, y compris autour des
// changements d'heure.
const TZ = 'Europe/Paris';

const keyFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit'
});

// "2026-12-22" (jour de Paris) pour un instant donné.
export const parisDayKey = (date) => keyFormat.format(new Date(date));

const partsFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ, hourCycle: 'h23',
  year: 'numeric', month: 'numeric', day: 'numeric',
  hour: 'numeric', minute: 'numeric', second: 'numeric'
});

// Décalage de Paris par rapport à UTC (en ms) à l'instant donné.
function parisOffsetMs(utcMs) {
  const p = {};
  partsFormat.formatToParts(new Date(utcMs)).forEach(({ type, value }) => { p[type] = Number(value); });
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

// Instant UTC (ms) du minuit de Paris pour y-m-d.
function parisMidnightMs(y, m, d) {
  const guess = Date.UTC(y, m - 1, d, 0, 0, 0);
  let t = guess - parisOffsetMs(guess);
  const off2 = parisOffsetMs(t);
  if (guess - off2 !== t) t = guess - off2;
  return t;
}

// { start, end } en ISO UTC : [minuit de Paris du jour, minuit du lendemain[.
export function parisDayBounds(dayKey) {
  const [y, m, d] = dayKey.split('-').map(Number);
  const start = parisMidnightMs(y, m, d);
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  const end = parisMidnightMs(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate());
  return { start: new Date(start).toISOString(), end: new Date(end).toISOString() };
}

const dayLabelFormat = new Intl.DateTimeFormat('fr-FR', {
  timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long'
});

// "mardi 22 décembre"
export const formatDayLong = (dayKey) => {
  const [y, m, d] = dayKey.split('-').map(Number);
  // midi UTC : toujours le même jour calendaire à Paris
  return dayLabelFormat.format(new Date(Date.UTC(y, m - 1, d, 12)));
};

// "Aujourd'hui", "Hier" ou "lundi 14 décembre".
export function formatDayHeading(dayKey, nowKey = parisDayKey(new Date())) {
  if (dayKey === nowKey) return "Aujourd'hui";
  const [y, m, d] = nowKey.split('-').map(Number);
  const yesterday = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
  if (dayKey === yesterday) return 'Hier';
  return formatDayLong(dayKey);
}

const timeFormat = new Intl.DateTimeFormat('fr-FR', {
  timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});

// "10:33"
export const formatTime = (date) => timeFormat.format(new Date(date));

const shortDateFormat = new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, day: 'numeric', month: 'short' });

// "22 déc."
export const formatShortDate = (date) => shortDateFormat.format(new Date(date));

// Heures (Paris) des deux collectes n8n quotidiennes.
export const COLLECTION_TIMES = ['10:30', '18:30'];

// Prochaine collecte à partir de `now` : { time: '18:30', tomorrow: false }.
// Avant 10:30 → 10:30 ; entre 10:30 et 18:30 → 18:30 ; ensuite → demain 10:30.
export function nextCollection(now = new Date()) {
  const current = timeFormat.format(now); // "HH:MM" à Paris
  const next = COLLECTION_TIMES.find(t => current < t);
  return next ? { time: next, tomorrow: false } : { time: COLLECTION_TIMES[0], tomorrow: true };
}
