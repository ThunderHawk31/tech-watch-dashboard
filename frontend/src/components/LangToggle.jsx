import { useLang } from "../contexts/LangContext";

// Langue des titres d'articles (FR / EN). Vit dans le header : c'est un réglage
// global, pas un filtre de la liste.
export const LangToggle = ({ className = "" }) => {
  const { lang, setLang } = useLang();
  return (
    <div role="group" aria-label="Langue des titres" className={`flex ${className}`}>
      {[['fr', 'FR'], ['en', 'EN']].map(([code, label], i) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={`h-11 min-w-[44px] px-3 font-mono text-sm border border-input ${i === 0 ? 'rounded-l-md' : 'rounded-r-md -ml-px'} ${lang === code ? 'bg-foreground text-background' : 'bg-transparent text-muted-foreground hover:text-foreground'}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
};
