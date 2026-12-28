import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

// Barre d'installation PWA, ancrée en bas de l'écran. Elle ne recouvre jamais
// le contenu : tant qu'elle est affichée, elle réserve sa hauteur sous la page
// (padding-bottom du body) et décale le bouton de chat via --install-bar-h.
export const InstallBar = ({ message, actionLabel, onAction, onDismiss }) => {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const root = document.documentElement;
    const apply = () => {
      const h = `${el.offsetHeight}px`;
      root.style.setProperty('--install-bar-h', h);
      document.body.style.paddingBottom = h;
    };
    apply();
    window.addEventListener('resize', apply);
    return () => {
      window.removeEventListener('resize', apply);
      root.style.removeProperty('--install-bar-h');
      document.body.style.paddingBottom = '';
    };
  }, []);

  return (
    <div
      ref={ref}
      role="region"
      aria-label="Installer l'application"
      className="fixed bottom-0 inset-x-0 z-40 bg-card border-t border-border"
    >
      <div className="container mx-auto px-4 flex items-center gap-3 min-h-[52px]">
        <p className="flex-1 min-w-0 text-sm text-foreground py-2">{message}</p>
        {onAction && (
          <button
            type="button"
            onClick={onAction}
            className="shrink-0 min-h-[44px] px-3 text-sm font-medium text-primary-text underline underline-offset-4"
          >
            {actionLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fermer"
          className="shrink-0 min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-muted-foreground hover:text-foreground"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
