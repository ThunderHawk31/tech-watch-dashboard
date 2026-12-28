import { render, screen, fireEvent } from '@testing-library/react';
import ArticleRow from '../ArticleRow';

jest.mock('../../contexts/LangContext', () => ({
  useLang: () => ({ lang: 'fr', setLang: jest.fn() })
}));
jest.mock('../../contexts/AdminContext', () => ({
  useAdmin: () => ({ isAdmin: false })
}));
jest.mock('../../contexts/FavoritesContext', () => ({
  useFavorites: () => ({ isFavorite: () => false, toggleFavorite: jest.fn(() => true) })
}));

function makeArticle(overrides = {}) {
  return {
    id: 'abc-123',
    titre: 'Deezer lance un filtre anti-IA',
    titre_en: '',
    date: '2026-12-14T16:33:31.213+00:00',
    url: 'https://techcrunch.com/deezer',
    analyse: JSON.stringify({ resume: 'Deezer va filtrer la musique générée par IA avant fin 2026.' }),
    importance: 3,
    sentiment: 'Positif',
    actions: ['SPOT', 'AAPL'],
    secteur: 'Tech',
    ...overrides
  };
}

describe('ArticleRow', () => {
  it('le titre est un vrai lien vers ?article=ID et ouvre la modale au clic', () => {
    const onOpenModal = jest.fn();
    const article = makeArticle();
    render(<ArticleRow article={article} onOpenModal={onOpenModal} />);

    const link = screen.getByRole('link', { name: 'Deezer lance un filtre anti-IA' });
    expect(link).toHaveAttribute('href', '/app?article=abc-123');
    fireEvent.click(link);
    expect(onOpenModal).toHaveBeenCalledWith(article);
  });

  it("l'heure est dans la ligne de méta (pas de colonne d'heures séparée)", () => {
    render(<ArticleRow article={makeArticle()} onOpenModal={jest.fn()} />);
    const row = screen.getByTestId('article-row');
    expect(row.className).not.toMatch(/72px/);
    expect(screen.getByText('17:33')).toBeInTheDocument(); // 16:33Z = 17:33 à Paris en décembre
  });

  it('les boutons Partager et Favori ont un nom qui contient le titre', () => {
    render(<ArticleRow article={makeArticle()} onOpenModal={jest.fn()} />);
    expect(screen.getByRole('button', { name: /Partager : Deezer lance un filtre anti-IA/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ajouter aux favoris : Deezer lance un filtre anti-IA/ })).toBeInTheDocument();
  });

  it('déclenche onTickerClick avec le ticker cliqué, sans ouvrir la modale', () => {
    const onOpenModal = jest.fn();
    const onTickerClick = jest.fn();
    render(<ArticleRow article={makeArticle()} onOpenModal={onOpenModal} onTickerClick={onTickerClick} />);

    fireEvent.click(screen.getByRole('button', { name: 'Filtrer sur AAPL' }));
    expect(onTickerClick).toHaveBeenCalledWith('AAPL');
    expect(onOpenModal).not.toHaveBeenCalled();
  });

  it('sans onTickerClick (page Favoris), les tickers sont du texte, pas des boutons morts', () => {
    render(<ArticleRow article={makeArticle()} onOpenModal={jest.fn()} />);
    expect(screen.getByText('AAPL')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Filtrer sur AAPL' })).not.toBeInTheDocument();
  });

  it('un favori ancien sans date ni secteur ne casse pas la ligne', () => {
    render(<ArticleRow article={makeArticle({ date: undefined, secteur: undefined, id: undefined })} onOpenModal={jest.fn()} showDate />);
    expect(screen.getByText('Autre')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Deezer lance un filtre anti-IA' })).toHaveAttribute('href', 'https://techcrunch.com/deezer');
  });

  it('marque « Majeur » pour importance 4 et affiche le résumé ; rien pour 3', () => {
    const { rerender } = render(<ArticleRow article={makeArticle({ importance: 4 })} onOpenModal={jest.fn()} />);
    expect(screen.getByText('Majeur')).toBeInTheDocument();
    expect(screen.getByText(/Deezer va filtrer/)).toBeInTheDocument();
    rerender(<ArticleRow article={makeArticle({ importance: 3 })} onOpenModal={jest.fn()} />);
    expect(screen.queryByText('Majeur')).not.toBeInTheDocument();
    expect(screen.queryByText(/Deezer va filtrer/)).not.toBeInTheDocument();
  });
});
