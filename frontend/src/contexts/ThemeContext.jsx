import { createContext, useContext, useState, useLayoutEffect } from "react";

const ThemeContext = createContext();

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
};

// Thème enregistré : « light » ou, par défaut, sombre. Lu à l'initialisation (et non
// dans un effet) : un effet de lecture suivi d'un effet d'écriture écrasait le choix
// enregistré avant de le relire, et le thème clair était perdu au rechargement.
const readStoredTheme = () => {
  try {
    return localStorage.getItem("theme") !== "light";
  } catch {
    return true;
  }
};

export const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(readStoredTheme);

  // Les jetons du thème clair sont sous `.light` sur <html> (index.css).
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("light", !isDark);
    try {
      localStorage.setItem("theme", isDark ? "dark" : "light");
    } catch { /* stockage indisponible : le thème vaut pour cette session */ }
  }, [isDark]);

  return (
    <ThemeContext.Provider value={{ isDark, setIsDark }}>
      {children}
    </ThemeContext.Provider>
  );
};
