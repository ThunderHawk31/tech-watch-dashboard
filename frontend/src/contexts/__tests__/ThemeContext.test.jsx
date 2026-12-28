import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider, useTheme } from '../ThemeContext';

const Toggle = () => {
  const { isDark, setIsDark } = useTheme();
  return <button onClick={() => setIsDark(!isDark)}>{isDark ? 'sombre' : 'clair'}</button>;
};

const renderTheme = () => render(<ThemeProvider><Toggle /></ThemeProvider>);

describe('ThemeContext', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
  });

  it('sombre par défaut : pas de classe .light sur <html>', () => {
    renderTheme();
    expect(document.documentElement).not.toHaveClass('light');
    expect(localStorage.getItem('theme')).toBe('dark');
  });

  it('le bouton pose et retire .light sur <html>, là où index.css définit les jetons clairs', () => {
    renderTheme();
    fireEvent.click(screen.getByRole('button'));
    expect(document.documentElement).toHaveClass('light');
    expect(localStorage.getItem('theme')).toBe('light');
    fireEvent.click(screen.getByRole('button'));
    expect(document.documentElement).not.toHaveClass('light');
  });

  it('un choix « clair » enregistré est appliqué au chargement, sans être écrasé', () => {
    localStorage.setItem('theme', 'light');
    renderTheme();
    expect(document.documentElement).toHaveClass('light');
    expect(localStorage.getItem('theme')).toBe('light');
    expect(screen.getByRole('button')).toHaveTextContent('clair');
  });

  it('les jetons clairs sont bien sous le sélecteur .light', () => {
    const css = require('fs').readFileSync(require('path').join(__dirname, '../../index.css'), 'utf8');
    expect(css).toMatch(/^\.light\s*\{/m);
    expect(css).toMatch(/^\.light\s*\{[^}]*--background:/m);
  });
});
