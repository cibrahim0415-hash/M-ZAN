import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  variant?: 'default' | 'hero';
}

function copyTextFallback(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function PWAInstallButton({
  compact = false,
  variant = 'default',
}: PWAInstallButtonProps) {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isInIframe,
    isDevPreviewHost,
    install,
  } = usePWAInstall();
  const [showGuide, setShowGuide] = useState<'ios' | 'pwa' | null>(null);
  const [copied, setCopied] = useState(false);

  const isStandaloneHtml =
    typeof window !== 'undefined' &&
    (Boolean((window as unknown as { __MIZAN_STANDALONE_HTML__?: boolean }).__MIZAN_STANDALONE_HTML__) ||
      window.location.protocol === 'file:');

  const isStandalone =
    typeof window !== 'undefined' &&
    (isStandaloneHtml ||
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true);

  if (isStandalone) {
    return null;
  }

  // Always use the actual live origin so the user never hits a dead 404 URL
  const currentUrl =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : '';

  const rawApkUrl = String(import.meta.env.VITE_APK_DOWNLOAD_URL ?? '').trim();
  const apkDownloadUrl =
    /^https:\/\//i.test(rawApkUrl) ? rawApkUrl : '';

  const isPreviewBlocked = isInIframe || isDevPreviewHost;

  const markCopied = () => {
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleCopyUrl = () => {
    if (!currentUrl) return;
    if (copyTextFallback(currentUrl)) {
      markCopied();
      return;
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(currentUrl)
        .then(markCopied)
        .catch(() => undefined);
    }
  };

  const handlePrimaryClick = () => {
    if (isInstallable && !isInstalled) {
      // Keep prompt invocation inside the synchronous user gesture tick
      void install().then((outcome) => {
        if (outcome === 'unavailable') {
          setShowGuide(isIOS ? 'ios' : 'pwa');
        }
      });
      return;
    }
    setShowGuide(isIOS ? 'ios' : 'pwa');
  };

  const isHero = variant === 'hero';
  const heroBtnCls =
    'game-btn-3d w-full sm:w-auto px-4 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 border-b-4 border-amber-700 text-slate-950 font-extrabold text-sm hover:brightness-105 cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 whitespace-nowrap touch-manipulation';
  const defaultBtnCls = compact
    ? 'px-2.5 h-8 rounded-lg border border-amber-400/55 bg-amber-400/20 hover:bg-amber-400/30 text-amber-100 text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap touch-manipulation'
    : 'inline-flex items-center gap-1.5 rounded-xl border border-amber-400/55 bg-amber-400/20 hover:bg-amber-400/30 px-3 py-1.5 text-xs font-extrabold text-amber-100 shadow-lg cursor-pointer whitespace-nowrap transition-colors touch-manipulation';
  const btnCls = isHero ? heroBtnCls : defaultBtnCls;

  const iosModal =
    showGuide === 'ios' ? (
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/85 p-4 select-text"
        role="dialog"
        aria-modal="true"
        aria-label="iPhone ve iPad kurulum rehberi"
        onClick={() => setShowGuide(null)}
      >
        <div
          className="game-panel w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-2xl border-amber-400/40 p-5 space-y-3 text-slate-100 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-extrabold text-white">
              iPhone / iPad&apos;e Ekle
            </h3>
            <button
              type="button"
              onClick={() => setShowGuide(null)}
              aria-label="Kapat"
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4 pointer-events-none" />
            </button>
          </div>
          {isPreviewBlocked && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 p-2.5 text-[11px] text-amber-100 flex items-start gap-2 leading-relaxed">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
              <span>
                Önizleme penceresi içinden doğrudan ana ekrana ekleme yapılamaz.
                Oyunu yayınlanmış bağlantıyla doğrudan <strong>Safari</strong>&apos;de açıp aşağıdaki adımları izleyin.
              </span>
            </div>
          )}
          <div className="space-y-1.5">
            <a
              href="/api/download-game-html"
              download="MIZAN-Oyunu.html"
              data-testid="ios-game-html-download-btn"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs py-2.5 transition-colors"
            >
              <Download className="w-4 h-4 shrink-0 pointer-events-none" />
              <span className="pointer-events-none">Tam Oyunu HTML İndir (MİZAN-Oyunu.html)</span>
            </a>
            <a
              href="/api/download-shortcut"
              download="MIZAN-Kisayol.html"
              data-testid="ios-shortcut-download-btn"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/45 text-amber-100 font-bold text-xs py-2 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0 pointer-events-none" />
              <span className="pointer-events-none">Sadece Hızlı Bağlantı Kısayolu İndir</span>
            </a>
          </div>
          <ol className="space-y-2 text-xs text-slate-300 leading-relaxed list-decimal list-inside">
            <li>
              Safari alt çubuğundaki <strong className="text-white">Paylaş</strong> simgesine dokun.
            </li>
            <li>
              Aşağı kaydırıp <strong className="text-white">Ana Ekrana Ekle</strong> seçeneğini seç.
            </li>
            <li>
              Sağ üstten <strong className="text-emerald-300">Ekle</strong> butonuna bas.
            </li>
          </ol>
          <button
            type="button"
            onClick={() => setShowGuide(null)}
            className="w-full rounded-xl border border-white/15 bg-[#172340] hover:bg-[#1E2E52] text-slate-200 font-bold text-xs py-2.5 cursor-pointer"
          >
            Anladım
          </button>
        </div>
      </div>
    ) : null;

  const pwaModal =
    showGuide === 'pwa' ? (
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/85 p-4 select-text"
        role="dialog"
        aria-modal="true"
        aria-label="Oyunu cihaza indirme ve kurulum rehberi"
        onClick={() => setShowGuide(null)}
      >
        <div
          className="game-panel w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-2xl border-amber-400/40 p-5 space-y-3 text-slate-100 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-amber-300 shrink-0" />
              <h3 className="text-base font-extrabold text-white">
                Oyunu Ana Ekrana Ekle
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(null)}
              aria-label="Kapat"
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4 pointer-events-none" />
            </button>
          </div>

          {isPreviewBlocked && (
            <div
              data-testid="pwa-preview-reason"
              className="rounded-xl border border-amber-400/45 bg-amber-500/15 p-3 text-[11px] text-amber-100 flex items-start gap-2 leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
              <span>
                Şu an <strong>AI Studio önizleme</strong> penceresindesiniz.
                Tarayıcı kuralları gereği bu pencere içinden doğrudan ana ekrana ekleme başlatılamaz.
                Aşağıdaki <strong>Tek Tık Kısayol</strong> dosyasını indirebilir veya adresi yeni sekmede doğrudan açıp <strong>Ana Ekrana Ekle</strong> yapabilirsiniz.
              </span>
            </div>
          )}

          <div className="space-y-2">
            <a
              href="/api/download-game-html"
              download="MIZAN-Oyunu.html"
              data-testid="pwa-game-html-download-btn"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs py-2.5 transition-colors"
            >
              <Download className="w-4 h-4 shrink-0 pointer-events-none" />
              <span className="pointer-events-none">Tam Oyunu HTML İndir (MİZAN-Oyunu.html)</span>
            </a>
            <p className="text-[11px] text-emerald-200/90 leading-snug text-center">
              Tüm oyun, görseller ve tasarımlar tek HTML dosyasında; internetsiz açıp oynayabilirsin.
            </p>
            <a
              href="/api/download-shortcut"
              download="MIZAN-Kisayol.html"
              data-testid="pwa-shortcut-download-btn"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/45 text-amber-100 font-bold text-xs py-2 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0 pointer-events-none" />
              <span className="pointer-events-none">Sadece Hızlı Bağlantı Kısayolu (Online)</span>
            </a>
          </div>

          {apkDownloadUrl ? (
            <a
              href={apkDownloadUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-xs py-2.5 transition-colors"
            >
              <Download className="w-4 h-4 shrink-0 pointer-events-none" />
              <span className="pointer-events-none">Android APK İndir</span>
            </a>
          ) : (
            <p className="text-[11px] text-slate-300 leading-relaxed rounded-xl border border-white/10 bg-[#0B1222] p-2.5">
              Gerçek bir <strong className="text-white">.apk</strong> dosyası da isterseniz oyunu yayınlayıp{' '}
              <a
                href="https://www.pwabuilder.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-300 underline font-semibold"
              >
                PWABuilder
              </a>{' '}
              ile paketleyebilirsiniz; uygulama ayarları ve ikonları zaten hazır.
            </p>
          )}

          <p className="text-xs text-slate-300 leading-relaxed">
            Ana ekrana uygulama simgesi eklemek için:
          </p>
          <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed list-disc list-inside">
            <li>
              <strong className="text-emerald-300">Android (Chrome):</strong> Sağ üst menü (⋮) → <strong className="text-white">Uygulamayı yükle / Ana ekrana ekle</strong>
            </li>
            <li>
              <strong className="text-sky-300">iPhone (Safari):</strong> <strong className="text-white">Paylaş</strong> → <strong className="text-white">Ana Ekrana Ekle</strong>
            </li>
            <li>
              <strong className="text-amber-300">Bilgisayar (Chrome/Edge):</strong> Adres çubuğunun sağındaki <strong className="text-white">Yükle</strong> simgesine tıklayın
            </li>
          </ul>

          {currentUrl && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950/60 px-2.5 py-2">
                <input
                  type="text"
                  readOnly
                  value={currentUrl}
                  aria-label="Oyun adresi"
                  onFocus={(e) => e.currentTarget.select()}
                  className="text-[11px] font-mono text-sky-200 bg-transparent outline-none flex-1 min-w-0 select-all"
                />
                <button
                  type="button"
                  data-testid="pwa-copy-url-btn"
                  onClick={handleCopyUrl}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/45 px-2 py-1 text-[11px] font-bold text-amber-100 cursor-pointer shrink-0"
                >
                  {copied ? (
                    <Check className="w-3 h-3 text-emerald-300 pointer-events-none" />
                  ) : (
                    <Copy className="w-3 h-3 pointer-events-none" />
                  )}
                  <span className="pointer-events-none">
                    {copied ? 'Kopyalandı' : 'Kopyala'}
                  </span>
                </button>
              </div>
              <a
                href={currentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs py-2.5 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0 pointer-events-none" />
                <span className="pointer-events-none">Bu Adresi Yeni Sekmede Aç</span>
              </a>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowGuide(null)}
            className="w-full rounded-xl border border-white/15 bg-[#172340] hover:bg-[#1E2E52] text-slate-200 font-bold text-xs py-2.5 cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>
    ) : null;

  return (
    <>
      <button
        type="button"
        onClick={handlePrimaryClick}
        data-testid={
          isInstallable && !isInstalled
            ? isHero
              ? 'pwa-install-hero-btn'
              : 'pwa-install-btn'
            : isIOS
              ? isHero
                ? 'pwa-ios-hero-btn'
                : 'pwa-ios-install-btn'
              : isHero
                ? 'pwa-guide-hero-btn'
                : 'pwa-guide-btn'
        }
        title={
          isInstallable && !isInstalled
            ? 'MİZAN oyununu cihazına indir ve ana ekrana ekle'
            : 'MİZAN oyununu ana ekrana ekleme rehberi'
        }
        className={btnCls}
      >
        <Download
          className={
            isHero
              ? 'w-4 h-4 shrink-0 pointer-events-none'
              : 'w-3.5 h-3.5 shrink-0 pointer-events-none'
          }
        />
        <span className="pointer-events-none">
          {compact
            ? 'İndir'
            : isInstallable && !isInstalled
              ? 'Ana Ekrana Ekle'
              : 'Oyunu İndir'}
        </span>
      </button>

      {typeof document !== 'undefined' && iosModal
        ? createPortal(iosModal, document.body)
        : null}
      {typeof document !== 'undefined' && pwaModal
        ? createPortal(pwaModal, document.body)
        : null}
    </>
  );
}
