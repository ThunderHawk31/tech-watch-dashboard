import { render, screen } from '@testing-library/react';
import FavoritesPage from '../FavoritesPage';

// react-router-dom v7 n'est pas résolu par le Jest de CRA : on ne teste que le rendu des liens.
jest.mock('react-router-dom', () => ({
  Link: ({ to, children, ...props }) => <a href={to} {...props}>{children}</a>
}));

let mockFavorites = [];
jest.mock('../../contexts/FavoritesContext', () => ({
  useFavorites: () => ({ favorites: mockFavorites, isFavorite: () => true, toggleFavorite: jest.fn() })
}));
jest.mock('../../contexts/LangContext', () => ({ useLang: () => ({ lang: 'fr' }) }));
jest.mock('../../contexts/AdminContext', () => ({ useAdmin: () => ({ isAdmin: false }) }));
jest.mock('../../hooks/useSEO', () => ({ useSEO: () => null }));
jest.mock('../../components/ArticleModal', () => () => null);

const fav = (n) => ({
  id: `id-${n}`, titre: `Article favori ${n}`, url: `https://exemple.test/${n}`,
  date: '2026-12-14T09:30:00Z', importance: 3, sentiment: 'Neutre', actions: [], secteur: 'IA', analyse: ''
});

const renderPage = () => render(<FavoritesPage />);

describe('FavoritesPage', () => {
  it('sans favori : une phrase et un lien vers les articles, sans grande icône', () => {
    mockFavorites = [];
    renderPage();
    expect(screen.getByTestId('no-favorites')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Voir les articles du jour/ })).toHaveAttribute('href', '/app');
  });

  it('affiche les favoris avec la ligne d\'article de l\'accueil et leur nombre', () => {
    mockFavorites = [fav(1), fav(2)];
    renderPage();
    expect(screen.getAllByTestId('article-row')).toHaveLength(2);
    expect(screen.getByTestId('favorites-count')).toHaveTextContent('2 articles sauvegardés sur cet appareil');
  });

  it('accorde au singulier avec un seul favori', () => {
    mockFavorites = [fav(1)];
    renderPage();
    expect(screen.getByTestId('favorites-count')).toHaveTextContent('1 article sauvegardé sur cet appareil');
  });
});
