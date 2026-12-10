import { useState, useEffect, useCallback, useRef } from 'react';
import { APP_VERSION, APP_BUILD_ID } from '../constants/version';

export interface VersionMismatchInfo {
  currentVersion: string;
  currentBuildId: string;
  serverVersion: string;
  serverBuildId: string;
  serverBuiltAt?: number;
}

interface RemoteVersionManifest {
  version: string;
  buildId: string;
  builtAt?: number;
}

const CHECK_INTERVAL_MS = 2 * 60 * 1000; // 2 minúty
const MIN_CHECK_GAP_MS = 15 * 1000; // Ochrana proti zbytočne častým požiadavkám pri prepínaní okien

export const clearAppCachesAndServiceWorkers = async (): Promise<void> => {
  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cacheKeys = await window.caches.keys();
      await Promise.all(cacheKeys.map((key) => window.caches.delete(key)));
    }
  } catch (err) {
    console.warn('Cache cleanup warning:', err);
  }

  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.unregister()));
    }
  } catch (err) {
    console.warn('Service worker unregister warning:', err);
  }
};

export const useVersionCheck = () => {
  const [versionMismatch, setVersionMismatch] = useState<VersionMismatchInfo | null>(null);
  const lastCheckAtRef = useRef<number>(0);
  const mismatchFoundRef = useRef<boolean>(false);

  const checkVersion = useCallback(async (force = false) => {
    if (mismatchFoundRef.current) return;
    if (typeof window === 'undefined' || APP_BUILD_ID === 'dev') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

    const now = Date.now();
    if (!force && now - lastCheckAtRef.current < MIN_CHECK_GAP_MS) return;
    lastCheckAtRef.current = now;

    try {
      const response = await fetch(`/version.json?t=${now}`, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache, no-store, must-revalidate',
          Pragma: 'no-cache',
        },
      });

      if (!response.ok) return;

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) return;

      const remote = (await response.json()) as Partial<RemoteVersionManifest>;
      if (!remote || typeof remote.buildId !== 'string' || typeof remote.version !== 'string') {
        return;
      }

      if (remote.buildId !== APP_BUILD_ID) {
        mismatchFoundRef.current = true;
        // Hneď na pozadí vyčistíme staré PWA cache a Service Workera,
        // aby sa po zatvorení a opätovnom otvorení aplikácie načítala nová verzia.
        void clearAppCachesAndServiceWorkers();

        setVersionMismatch({
          currentVersion: APP_VERSION,
          currentBuildId: APP_BUILD_ID,
          serverVersion: remote.version,
          serverBuildId: remote.buildId,
          serverBuiltAt: remote.builtAt,
        });
      }
    } catch {
      // Sieťová chyba / offline stav — neblokujeme používateľa falošným poplachom
    }
  }, []);

  useEffect(() => {
    void checkVersion(true);

    const intervalId = window.setInterval(() => {
      void checkVersion(false);
    }, CHECK_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void checkVersion(false);
      }
    };

    const handleFocus = () => {
      void checkVersion(false);
    };

    const handleOnline = () => {
      void checkVersion(true);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
    };
  }, [checkVersion]);

  return { versionMismatch };
};
