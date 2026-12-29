import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

async function clearStaleServiceWorkersAndCaches() {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k.startsWith('mizan-pwa-')).map((k) => caches.delete(k))
      );
    }
  } catch {
    // ignore cleanup failures
  }
}

interface BoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    origConsoleError('MİZAN runtime error:', error, info);
  }

  private handleReload = () => {
    void clearStaleServiceWorkersAndCaches().finally(() => {
      window.location.reload();
    });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#090E1C] text-slate-100 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl border border-amber-400/35 bg-[#101A32] p-6 text-center space-y-4 shadow-2xl">
            <h1 className="text-xl font-extrabold text-white">
              Ekran Yenilenmesi Gerekiyor
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Eski önbellek dosyaları nedeniyle oyun ekranı açılamadı. Aşağıdaki
              düğmeyle önbelleği temizleyip temiz sürümü yükleyebilirsiniz.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm py-2.5 cursor-pointer transition-colors"
            >
              Önbelleği Temizle ve Yenile
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);

if ('serviceWorker' in navigator && typeof window !== 'undefined') {
  window.addEventListener('load', () => {
    const hostname = window.location.hostname;
    let isInIframe = false;
    try {
      isInIframe = window.self !== window.top;
    } catch {
      isInIframe = true;
    }
    const isLocalDev =
      hostname === 'localhost' || hostname === '127.0.0.1';

    if (isLocalDev || isInIframe) {
      void clearStaleServiceWorkersAndCaches();
    } else if (window.location.protocol === 'https:') {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  });
}


