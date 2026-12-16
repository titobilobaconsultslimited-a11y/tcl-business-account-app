"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

function isStandaloneApp() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

function isAppleMobile() {
  if (typeof window === "undefined") return false;
  const userAgent = window.navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(userAgent) ||
    (window.navigator.platform === "MacIntel" &&
      window.navigator.maxTouchPoints > 1)
  );
}

function subscribeToDisplayMode(callback) {
  const standaloneQuery = window.matchMedia("(display-mode: standalone)");
  standaloneQuery.addEventListener("change", callback);
  return () => standaloneQuery.removeEventListener("change", callback);
}

function getServerDisplayMode() {
  return false;
}

export default function PwaInstallPrompt() {
  const [installPrompt, setInstallPrompt] = useState(null);
  const isStandalone = useSyncExternalStore(
    subscribeToDisplayMode,
    isStandaloneApp,
    getServerDisplayMode
  );
  const [appInstalled, setAppInstalled] = useState(false);
  const [isIOS] = useState(isAppleMobile);
  const [showInstructions, setShowInstructions] = useState(false);
  const isInstalled = isStandalone || appInstalled;

  useEffect(() => {
    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const handleAppInstalled = () => {
      setAppInstalled(true);
      setInstallPrompt(null);
      setShowInstructions(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) {
      setShowInstructions((visible) => !visible);
      return;
    }

    try {
      await installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (outcome === "accepted") setAppInstalled(true);
    } catch (error) {
      console.error("Unable to open the app install prompt:", error);
    }
  };

  if (isInstalled) return null;

  return (
    <div className="pwa-install">
      <button
        className="pwa-install-button"
        type="button"
        onClick={handleInstall}
        aria-expanded={showInstructions}
      >
        Install app
      </button>
      {showInstructions && (
        <p className="pwa-install-help" role="status">
          {isIOS
            ? "In Safari, tap Share, then Add to Home Screen."
            : "Open your browser menu and choose Install app or Add to Home screen."}
        </p>
      )}
    </div>
  );
}
