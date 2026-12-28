import { useState, useEffect } from "react";
import { SlidersHorizontal } from "lucide-react";
import { validateFilters } from "../validation/filters";
import { sectorConfig } from "../lib/config";
import { presentLevels } from "../lib/brief";
import { Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

const FIELD_LABEL = "text-xs text-muted-foreground";

// Seuils d'importance proposés : uniquement ceux qui ont au moins un article.
function importanceOptions(parImportance, current) {
  const keys = parImportance ? presentLevels(parImportance).map(l => l.key) : ['notable', 'majeur'];
  const has = (k) => keys.includes(k);
  const opts = [{ value: '0', label: 'Toutes' }];
  if (has('notable') || has('majeur') || has('systemique')) opts.push({ value: '3', label: 'Notable (3) et plus' });
  if (has('majeur') || has('systemique')) opts.push({ value: '4', label: 'Majeur (4) et plus' });
  if (has('systemique')) opts.push({ value: '5', label: 'Systémique (5)' });
  // Une valeur déjà choisie (URL, session) reste affichable même si plus aucun article n'y répond.
  if (!opts.some(o => o.value === String(current))) {
    opts.push({ value: String(current), label: `Importance ${current}+` });
  }
  return opts;
}

// Une seule ligne : recherche + puces de secteur (avec le compteur du jour) +
// bouton « Filtres ». Tri, sentiment et importance sont dans le panneau replié.
const FiltersBar = ({ filters, setFilters, dayCounts = {}, parImportance = null, dayLabel = "aujourd'hui" }) => {
  const [searchInput, setSearchInput] = useState(filters.search || "");

  const activeCount =
    (filters.sort !== 'recent' ? 1 : 0) +
    (filters.sentiment !== 'Tous' ? 1 : 0) +
    (String(filters.minImportance) !== '0' ? 1 : 0);
  const [open, setOpen] = useState(activeCount > 0);

  // Remise à zéro depuis l'extérieur (« Effacer les filtres ») : vide aussi le champ.
  useEffect(() => {
    if (!filters.search) setSearchInput("");
  }, [filters.search]); // eslint-disable-line

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: searchInput }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]); // eslint-disable-line

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    const { isValid, errors } = validateFilters(newFilters);
    if (!isValid) console.warn('Filtres invalides:', errors);
    setFilters(newFilters);
  };

  const toggleSector = (name) => {
    const current = filters.sectors || [];
    const next = current.includes(name)
      ? current.filter(s => s !== name)
      : [...current, name];
    setFilters(prev => ({ ...prev, sectors: next }));
  };

  const triggerClass = "h-11 bg-card";

  return (
    <form role="search" onSubmit={(e) => e.preventDefault()} className="pt-6 pb-1">
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
        <Input
          type="search"
          aria-label="Rechercher dans les articles"
          placeholder="Rechercher"
          className="h-11 w-full sm:w-[190px] bg-card mr-1.5"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        <span className="text-[13px] text-muted-foreground" aria-hidden="true">
          {/^(aujourd|hier)/.test(dayLabel) ? `Articles ${dayLabel}` : `Articles du ${dayLabel}`} :
        </span>
        <div role="group" aria-label={`Secteurs (compteurs de ${dayLabel})`} className="flex flex-wrap items-center gap-1.5">
          {Object.keys(sectorConfig).map((name) => {
            const active = (filters.sectors || []).includes(name);
            const count = dayCounts[name] || 0;
            return (
              <button
                key={name}
                type="button"
                onClick={() => toggleSector(name)}
                aria-pressed={active}
                className={`h-11 inline-flex items-center gap-1.5 px-3 rounded-full border text-sm ${
                  active
                    ? 'bg-foreground text-background border-foreground'
                    : count > 0
                      ? 'border-input bg-transparent text-foreground hover:bg-muted'
                      : 'border-border bg-transparent text-dim hover:bg-muted hover:text-foreground'
                }`}
              >
                {name}
                {count > 0 && (
                  <span className={`font-mono tabular text-xs ${active ? 'text-background/80' : 'text-muted-foreground'}`}>{count}</span>
                )}
              </button>
            );
          })}
          {(filters.sectors || []).length > 0 && (
            <button
              type="button"
              onClick={() => setFilters(prev => ({ ...prev, sectors: [] }))}
              className="h-11 px-2 text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
            >
              Tout afficher
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          aria-controls="filters-panel"
          className="h-11 ml-auto inline-flex items-center gap-1.5 px-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          Filtres
          {activeCount > 0 && <span className="font-mono tabular text-xs text-foreground">· {activeCount}</span>}
        </button>
      </div>

      {open && (
        <div id="filters-panel" className="flex flex-wrap items-end gap-4 pt-3 pb-1">
          <div className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL}>Trier par</span>
            <Select value={filters.sort} onValueChange={(value) => handleFilterChange('sort', value)}>
              <SelectTrigger className={`${triggerClass} w-[150px]`} aria-label="Trier par">
                <SelectValue placeholder="Trier par" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">Par jour</SelectItem>
                <SelectItem value="importance">Importance</SelectItem>
                <SelectItem value="az">A–Z</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL}>Sentiment</span>
            <Select value={filters.sentiment} onValueChange={(value) => handleFilterChange('sentiment', value)}>
              <SelectTrigger className={`${triggerClass} w-[130px]`} aria-label="Sentiment">
                <SelectValue placeholder="Sentiment" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Tous">Tous</SelectItem>
                <SelectItem value="Positif">Positif</SelectItem>
                <SelectItem value="Négatif">Négatif</SelectItem>
                <SelectItem value="Neutre">Neutre</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL}>Importance minimale</span>
            <Select value={String(filters.minImportance)} onValueChange={(value) => handleFilterChange('minImportance', value)}>
              <SelectTrigger className={`${triggerClass} w-[190px]`} aria-label="Importance minimale">
                <SelectValue placeholder="Importance" />
              </SelectTrigger>
              <SelectContent>
                {importanceOptions(parImportance, filters.minImportance).map(o => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}
    </form>
  );
};

export default FiltersBar;
