// ============================================
// COMPOSANT INSTALLATION PWA - InstallPWA.jsx
// ============================================

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { InstallBar } from './InstallBar';

const DISMISS_KEY = 'pwa-install-dismissed';
const DISMISS_DAYS = 7;

const recentlyDismissed = () => {
  const raw = localStorage.getItem(DISMISS_KEY);
  if (!raw) return false;
  return (Date.now() - new Date(raw).getTime()) / 86400000 < DISMISS_DAYS;
};

export const InstallPWA = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstall, setShowInstall] = useState(false);

  useEffect(() => {
    // Écouter l'événement beforeinstallprompt
    const handler = (e) => {
      e.preventDefault();
      console.log('📱 PWA installable détectée');
      setDeferredPrompt(e);
      if (!recentlyDismissed()) setShowInstall(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    // Écouter l'événement appinstalled
    const installedHandler = () => {
      console.log('✅ PWA installée avec succès');
      setShowInstall(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('appinstalled', installedHandler);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    // Afficher le prompt d'installation
    deferredPrompt.prompt();

    // Attendre la réponse de l'utilisateur
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      console.log('✅ Utilisateur a accepté l\'installation');
    } else {
      console.log('❌ Utilisateur a refusé l\'installation');
    }

    // Reset
    setDeferredPrompt(null);
    setShowInstall(false);
  };

  const handleDismiss = () => {
    setShowInstall(false);
    localStorage.setItem(DISMISS_KEY, new Date().toISOString());
  };

  if (!showInstall) return null;

  return (
    <InstallBar
      message="Installer Tech Watch sur votre écran d'accueil"
      actionLabel="Installer"
      onAction={handleInstall}
      onDismiss={handleDismiss}
    />
  );
};

// Version alternative : Bouton simple dans header
export const InstallPWAButton = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showButton, setShowButton] = useState(false);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowButton(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      console.log('✅ PWA installée');
    }

    setDeferredPrompt(null);
    setShowButton(false);
  };

  if (!showButton) return null;

  return (
    <Button
      onClick={handleInstall}
      variant="outline"
      size="sm"
      className="gap-2"
    >
      <Download className="w-4 h-4" />
      Installer l'app
    </Button>
  );
};
