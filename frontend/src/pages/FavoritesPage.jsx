import { useState } from "react";
import { Link } from "react-router-dom";
import { useFavorites as useFavoritesContext } from "../contexts/FavoritesContext";
import ArticleRow from "../components/ArticleRow";
import ArticleModal from "../components/ArticleModal";
import { useSEO } from "../hooks/useSEO";

// Même ligne d'article que l'accueil, avec la date (les favoris viennent de jours
// différents). Les favoris sont gardés dans ce navigateur (localStorage).
const FavoritesPage = () => {
  const { favorites } = useFavoritesContext();
  const [selectedArticle, setSelectedArticle] = useState(null);
  const seo = useSEO({ title: 'Mes Favoris', description: 'Vos articles de veille tech sauvegardés.' });

  return (
    <div className="mx-auto max-w-[1120px] px-4 pt-7 pb-24 sm:pb-16">
      {seo}
      <h1 className="text-[28px] font-semibold leading-tight">Mes favoris</h1>

      {favorites.length === 0 ? (
        <div className="pt-4 max-w-[560px]" data-testid="no-favorites">
          <p className="text-base text-muted-foreground">
            Aucun favori pour le moment. L'étoile à droite d'un article le garde ici ; les favoris restent sur cet appareil.
          </p>
          <Link
            to="/app"
            className="mt-4 inline-flex items-center min-h-[44px] text-base text-foreground underline underline-offset-4"
          >
            Voir les articles du jour →
          </Link>
        </div>
      ) : (
        <>
          <p className="text-[13px] text-muted-foreground" data-testid="favorites-count">
            <span className="font-mono tabular">{favorites.length}</span> article{favorites.length > 1 ? 's' : ''} sauvegardé{favorites.length > 1 ? 's' : ''} sur cet appareil
          </p>
          <div className="mt-4 border-t border-border">
            {favorites.map(article => (
              <ArticleRow
                key={article.url}
                article={article}
                showDate
                onOpenModal={setSelectedArticle}
              />
            ))}
          </div>
        </>
      )}

      <ArticleModal article={selectedArticle} open={!!selectedArticle} onClose={() => setSelectedArticle(null)} />
    </div>
  );
};

export default FavoritesPage;
