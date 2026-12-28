import { useState, useEffect } from 'react';
import { InstallBar } from './InstallBar';

export const IOSInstallPrompt = () => {
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    // Détecter iOS
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    
    // Détecter si déjà installé (mode standalone)
    const isInStandaloneMode = 
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    
    // Afficher le prompt si iOS ET pas encore installé
    if (isIOS && !isInStandaloneMode) {
      // Vérifier si l'utilisateur a déjà dismissé le prompt
      const dismissed = localStorage.getItem('ios-install-prompt-dismissed');
      
      if (!dismissed) {
        // Attendre 3 secondes avant d'afficher
        setTimeout(() => {
          setShowPrompt(true);
        }, 5000);
      } else {
        // Si déjà dismissé, vérifier si c'était il y a plus de 7 jours
        const dismissedDate = new Date(dismissed);
        const now = new Date();
        const daysSinceDismissed = (now - dismissedDate) / (1000 * 60 * 60 * 24);
        
        if (daysSinceDismissed >= 7) {
          // Réafficher après 7 jours
          localStorage.removeItem('ios-install-prompt-dismissed');
          setTimeout(() => {
            setShowPrompt(true);
          }, 3000);
        }
      }
    }
  }, []);

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem('ios-install-prompt-dismissed', new Date().toISOString());
  };

  // Ne rien afficher si le prompt n'est pas actif
  if (!showPrompt) return null;

  return (
    <InstallBar
      message="Pour installer : touchez Partager, puis « Sur l'écran d'accueil »."
      onDismiss={handleDismiss}
    />
  );
};

// Composant pour détecter si on est sur iOS (utile ailleurs dans l'app)
export const useIsIOS = () => {
  const [isIOS, setIsIOS] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
    const standalone = 
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    
    setIsIOS(iOS);
    setIsInstalled(standalone);
  }, []);

  return { isIOS, isInstalled };
};
