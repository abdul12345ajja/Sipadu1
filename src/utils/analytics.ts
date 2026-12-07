import { recordAnalyticsEventLocal } from '../services/localMonitoringStore.ts';
import { isValidGaMeasurementId } from './security.ts';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let activeGaId = '';

export function initGa4(measurementId: string): void {
  const check = isValidGaMeasurementId(measurementId);
  if (!check.valid || !check.normalized || activeGaId === check.normalized) {
    return;
  }

  activeGaId = check.normalized;
  const scriptId = 'ga4-gtag-script';
  if (!document.getElementById(scriptId)) {
    const script = document.createElement('script');
    script.id = scriptId;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(check.normalized)}`;
    document.head.appendChild(script);
  }

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = (...args: unknown[]) => {
      window.dataLayer?.push(args);
    };
  }
  window.gtag('js', new Date());
  window.gtag('config', check.normalized);
}

export function trackAnalytics(
  category: 'feature' | 'funnel' | 'pageview',
  name: string
): void {
  try {
    recordAnalyticsEventLocal({ category, name });

    if (typeof window.gtag === 'function' && activeGaId) {
      window.gtag('event', name, { event_category: category });
    }
  } catch {
    // Analytics must never interrupt UX
  }
}

export function sendExitAnalyticsBeacon(lastStep: string): void {
  try {
    recordAnalyticsEventLocal({ category: 'exit', name: lastStep });
  } catch {
    // Ignore failures during unload
  }
}
