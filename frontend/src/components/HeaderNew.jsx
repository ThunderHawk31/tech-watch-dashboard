import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bookmark, Menu, Sun, Moon } from "lucide-react";
import { NavigationMenu } from "./NavigationMenu";
import { useFavorites } from "../contexts/FavoritesContext";
import { useTheme } from "../contexts/ThemeContext";
import { Badge } from "./ui/badge";
import { InstallButton } from './InstallButton';
import { LangToggle } from './LangToggle';

export const HeaderNew = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { favorites, count } = useFavorites();
  const { isDark, setIsDark } = useTheme();
const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path;
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-background border-b border-border safe-area-header">
        <div className="mx-auto max-w-[1120px] px-4">
          <div className="flex items-center justify-between h-16">

            {/* Logo - Sur desktop = Link normal, sur mobile = bouton menu */}
            <div className="flex items-center gap-3">
              {/* Mobile: Logo cliquable = bouton menu */}
              <button
                onClick={() => setMenuOpen(true)}
                className="flex items-center gap-3 group md:hidden"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
                <span className="font-semibold text-lg">Tech Watch</span>
              </button>

              {/* Desktop: Logo normal comme avant */}
              <Link to="/app" className="hidden md:flex items-center gap-3">
                <span className="font-semibold text-lg">Tech Watch</span>
              </Link>
            </div>

            {/* Navigation desktop - cachée sur mobile (comme avant) */}
            <nav className="hidden md:flex items-center gap-1">
              <Link
                to="/app"
                className={`px-4 py-2 min-h-[44px] inline-flex items-center text-[15px] font-medium transition-colors ${
                  isActive('/app') ? 'text-foreground border-b-2 border-foreground' : 'text-muted-foreground border-b-2 border-transparent hover:text-foreground'
                }`}
              >
                Accueil
              </Link>
              <Link
                to="/stats"
                className={`px-4 py-2 min-h-[44px] inline-flex items-center text-[15px] font-medium transition-colors ${
                  isActive('/stats') ? 'text-foreground border-b-2 border-foreground' : 'text-muted-foreground border-b-2 border-transparent hover:text-foreground'
                }`}
              >
                Stats
              </Link>
              <Link
                to="/favoris"
                className={`px-4 py-2 min-h-[44px] inline-flex items-center text-[15px] font-medium transition-colors flex items-center gap-2 ${
                  isActive('/favoris') ? 'text-foreground border-b-2 border-foreground' : 'text-muted-foreground border-b-2 border-transparent hover:text-foreground'
                }`}
              >
                Favoris
                {count > 0 && (
                  <Badge className="bg-primary text-primary-foreground px-2 py-0.5 text-xs">
                    {count}
                  </Badge>
                )}
              </Link>
              <Link
                to="/tendances"
                className={`px-4 py-2 min-h-[44px] inline-flex items-center text-[15px] font-medium transition-colors ${
                  isActive('/tendances') ? 'text-foreground border-b-2 border-foreground' : 'text-muted-foreground border-b-2 border-transparent hover:text-foreground'
                }`}
              >
                Tendances
              </Link>
              <Link
                to="/about"
                className={`px-4 py-2 min-h-[44px] inline-flex items-center text-[15px] font-medium transition-colors ${
                  isActive('/about') ? 'text-foreground border-b-2 border-foreground' : 'text-muted-foreground border-b-2 border-transparent hover:text-foreground'
                }`}
              >
                À propos
              </Link>
              <Link
                to="/watchlist"
                className={`px-4 py-2 min-h-[44px] inline-flex items-center text-[15px] font-medium transition-colors ${
                  isActive('/watchlist') ? 'text-foreground border-b-2 border-foreground' : 'text-muted-foreground border-b-2 border-transparent hover:text-foreground'
                }`}
              >
                Watchlist
              </Link>
            </nav>

            {/* Actions - Desktop: boutons classiques, Mobile: badge favoris uniquement */}
            <div className="flex items-center gap-3">
              {/* Desktop: Boutons d'actions complets */}
              <div className="hidden md:flex items-center gap-3">
                <InstallButton />
                <LangToggle />

                <button
                  onClick={() => setIsDark(!isDark)}
                  className="p-2 rounded-lg hover:bg-muted transition-colors"
                  aria-label={isDark ? "Activer le mode clair" : "Activer le mode sombre"}
                >
                  {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>
              </div>

              {/* Mobile: Badge favoris uniquement (le toggle theme est dans le menu) */}
              <Link
                to="/favoris"
                aria-label={favorites.length > 0 ? `Mes favoris (${favorites.length})` : "Mes favoris"}
                className="relative p-2 rounded-lg hover:bg-muted transition-colors md:hidden"
              >
                <Bookmark className="w-5 h-5" />
                {favorites.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-secondary text-white text-xs rounded-full flex items-center justify-center">
                    {favorites.length}
                  </span>
                )}
              </Link>
            </div>

          </div>
        </div>
      </header>

      {/* Menu Drawer - uniquement sur mobile */}
      <NavigationMenu isOpen={menuOpen} setIsOpen={setMenuOpen} />
    </>
  );
};
