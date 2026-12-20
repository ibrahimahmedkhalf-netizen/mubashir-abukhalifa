"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaContextValue {
  canInstallNative: boolean;
  isStandalone: boolean;
  isInstalled: boolean;
  isIos: boolean;
  triggerInstall: () => Promise<"installed" | "dismissed" | "ios-guide" | "unavailable">;
  requestNotificationPermission: () => Promise<NotificationPermission | "unsupported">;
}

const PwaContext = createContext<PwaContextValue>({
  canInstallNative: false,
  isStandalone: false,
  isInstalled: false,
  isIos: false,
  triggerInstall: async () => "unavailable",
  requestNotificationPermission: async () => "unsupported",
});

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const mediaQuery = window.matchMedia("(display-mode: standalone)");
    const standalone =
      mediaQuery.matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const savedInstalled = localStorage.getItem("ak_app_installed") === "1";
    if (standalone || savedInstalled) {
      setIsInstalled(true);
    }

    const nav = navigator as Navigator & {
      getInstalledRelatedApps?: () => Promise<Array<{ id?: string }>>;
    };
    if (typeof nav.getInstalledRelatedApps === "function") {
      nav
        .getInstalledRelatedApps()
        .then((apps) => {
          if (apps && apps.length > 0) {
            setIsInstalled(true);
            localStorage.setItem("ak_app_installed", "1");
          }
        })
        .catch(() => {});
    }

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIos(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      // المتصفح يعرض حدث التثبيت فقط عندما لا يكون التطبيق مثبتاً
      if (!standalone) {
        setIsInstalled(false);
        localStorage.removeItem("ak_app_installed");
      }
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      localStorage.setItem("ak_app_installed", "1");
    };

    const handleDisplayChange = (e: MediaQueryListEvent) => {
      setIsStandalone(e.matches);
      if (e.matches) {
        setIsInstalled(true);
        localStorage.setItem("ak_app_installed", "1");
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);
    mediaQuery.addEventListener?.("change", handleDisplayChange);

    if (!sessionStorage.getItem("ak_visited")) {
      sessionStorage.setItem("ak_visited", "1");
      fetch("/api/settings", { method: "POST" }).catch(() => {});
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
      mediaQuery.removeEventListener?.("change", handleDisplayChange);
    };
  }, []);

  const triggerInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (outcome === "accepted") {
        setIsInstalled(true);
        localStorage.setItem("ak_app_installed", "1");
        return "installed";
      }
      return "dismissed";
    }
    if (isIos) {
      return "ios-guide";
    }
    return "unavailable";
  };

  const requestNotificationPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      return "unsupported";
    }
    const perm = await Notification.requestPermission();
    return perm;
  };

  return (
    <PwaContext.Provider
      value={{
        canInstallNative: Boolean(deferredPrompt),
        isStandalone,
        isInstalled,
        isIos,
        triggerInstall,
        requestNotificationPermission,
      }}
    >
      {children}
    </PwaContext.Provider>
  );
}

export function usePwa() {
  return useContext(PwaContext);
}
