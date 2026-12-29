import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Crown,
  LogOut,
  MessageSquare,
  RefreshCw,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  User,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { GameState, PlayMode } from '../game/types';
import type { AuthAccountSession } from '../services/firebaseRtdb';
import { soundFX } from '../utils/sound';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsDeskProps {
  state: GameState;
  accountSession: AuthAccountSession | null;
  playerCode: string;
  isPremium: boolean;
  playMode: PlayMode;
  isNetworkOnline: boolean;
  muted: boolean;
  reducedMotion: boolean;
  showFeedbackStrip: boolean;
  onToggleMute: () => void;
  onChangePlayMode: (mode: PlayMode) => void;
  onToggleReducedMotion: () => void;
  onToggleFeedbackStrip: () => void;
  onSyncNow: () => void;
  onOpenGovernance: () => void;
  onOpenGuide: () => void;
  onOpenFeedback: () => void;
  onLogout: () => void;
  onDeleteAccount: () => Promise<{ ok: boolean; warning?: string }>;
}

export function SettingsDesk({
  state,
  accountSession,
  playerCode,
  isPremium,
  playMode,
  isNetworkOnline,
  muted,
  reducedMotion,
  showFeedbackStrip,
  onToggleMute,
  onChangePlayMode,
  onToggleReducedMotion,
  onToggleFeedbackStrip,
  onSyncNow,
  onOpenGovernance,
  onOpenGuide,
  onOpenFeedback,
  onLogout,
  onDeleteAccount,
}: SettingsDeskProps) {
  const [syncing, setSyncing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);

  const handleSync = () => {
    setSyncing(true);
    onSyncNow();
    window.setTimeout(() => setSyncing(false), 700);
  };

  const handleClearCacheReload = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // ignore cleanup failures
    } finally {
      window.location.reload();
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmChecked || deleting) return;
    setDeleting(true);
    setDeleteNotice(null);
    const res = await onDeleteAccount();
    setDeleting(false);
    if (res.warning) {
      setDeleteNotice(res.warning);
    }
  };

  const providerLabel =
    accountSession?.authProvider === 'google'
      ? 'Google Hesabı'
      : accountSession?.authProvider === 'apple'
        ? 'iCloud / Apple'
        : 'E-posta & Şifre';

  return (
    <section
      data-testid="settings-desk"
      className="max-w-4xl mx-auto space-y-5 text-slate-100 pb-14"
    >
      {/* Header */}
      <div className="rounded-2xl border border-white/10 bg-[#0D1528] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0">
            <Settings className="w-5 h-5 text-sky-300" />
          </div>
          <div className="min-w-0">
            <h1
              className="text-lg sm:text-xl font-extrabold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Oyun Ayarları
            </h1>
            <p className="text-xs text-slate-400">
              Ses, bağlantı modu, görünüm, uygulama kurulumu ve hesap yönetimi
            </p>
          </div>
        </div>
        <div className="text-right font-mono text-xs text-slate-300 shrink-0">
          <div>{playerCode}</div>
          <div className="text-[11px] text-slate-400">
            {isPremium ? 'VIP Aktif' : 'Standart Üye'}
          </div>
        </div>
      </div>

      {/* Account Overview */}
      <div className="rounded-2xl border border-white/10 bg-[#111A2E] p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-extrabold text-white">
          <User className="w-4 h-4 text-emerald-300 shrink-0" />
          <span>Hesap &amp; Banka Bilgileri</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3">
            <div className="text-[10px] text-slate-400">Banka Adı</div>
            <div className="font-bold text-white mt-0.5 truncate">{state.bankName}</div>
          </div>
          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3">
            <div className="text-[10px] text-slate-400">Kurucu</div>
            <div className="font-bold text-white mt-0.5 truncate">{state.founderName}</div>
          </div>
          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3">
            <div className="text-[10px] text-slate-400">Giriş Yöntemi</div>
            <div className="font-bold text-sky-300 mt-0.5 truncate">{providerLabel}</div>
          </div>
          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3">
            <div className="text-[10px] text-slate-400">Üyelik Durumu</div>
            <div className="font-bold text-amber-300 mt-0.5 inline-flex items-center gap-1">
              {isPremium && <Crown className="w-3.5 h-3.5" />}
              <span>{isPremium ? 'VIP Aktif' : 'Standart'}</span>
            </div>
          </div>
        </div>

        {accountSession?.email && (
          <div className="text-xs text-slate-400">
            Kayıtlı e-posta:{' '}
            <span className="font-mono text-slate-200">{accountSession.email}</span>
          </div>
        )}
      </div>

      {/* Mode, Audio & Interface Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Game Mode & Sync */}
        <div className="rounded-2xl border border-white/10 bg-[#111A2E] p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-white">
              {playMode === 'online' ? (
                <Wifi className="w-4 h-4 text-emerald-300 shrink-0" />
              ) : (
                <WifiOff className="w-4 h-4 text-sky-300 shrink-0" />
              )}
              <span>Oyun Modu &amp; Senkron</span>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              {isNetworkOnline ? 'Bağlı' : 'Çevrimdışı'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              data-testid="settings-mode-online"
              onClick={() => onChangePlayMode('online')}
              className={`rounded-xl border px-3 py-2.5 font-bold cursor-pointer transition-colors ${
                playMode === 'online'
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                  : 'border-white/10 bg-[#0B1222] text-slate-300 hover:border-emerald-400/40'
              }`}
            >
              Online Mod
            </button>
            <button
              type="button"
              data-testid="settings-mode-offline"
              onClick={() => onChangePlayMode('offline')}
              className={`rounded-xl border px-3 py-2.5 font-bold cursor-pointer transition-colors ${
                playMode === 'offline'
                  ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                  : 'border-white/10 bg-[#0B1222] text-slate-300 hover:border-sky-400/40'
              }`}
            >
              Offline Mod
            </button>
          </div>

          <button
            type="button"
            onClick={handleSync}
            className="w-full rounded-xl border border-white/15 bg-[#172340] hover:bg-[#1E2E52] px-3.5 py-2 text-xs font-bold text-slate-100 cursor-pointer inline-flex items-center justify-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Senkronize ediliyor...' : 'Borsa ve Sıralamayı Şimdi Eşitle'}</span>
          </button>
        </div>

        {/* Sound & Visual Preferences */}
        <div className="rounded-2xl border border-white/10 bg-[#111A2E] p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <Volume2 className="w-4 h-4 text-amber-300 shrink-0" />
            <span>Ses ve Görünüm</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B1222] px-3 py-2.5">
              <div>
                <div className="font-bold text-white">Ses Efektleri</div>
                <div className="text-[11px] text-slate-400">
                  İmza, mühür, kasa ve uyarı sesleri
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => soundFX.playSignature()}
                  disabled={muted}
                  className="px-2.5 py-1.5 rounded-lg border border-white/15 bg-[#172340] text-slate-200 hover:bg-[#1E2E52] disabled:opacity-40 cursor-pointer font-semibold"
                >
                  Test
                </button>
                <button
                  type="button"
                  data-testid="settings-toggle-mute"
                  onClick={onToggleMute}
                  className={`px-3 py-1.5 rounded-lg font-extrabold cursor-pointer inline-flex items-center gap-1 ${
                    muted
                      ? 'bg-rose-500/20 border border-rose-400/45 text-rose-200'
                      : 'bg-emerald-500 text-slate-950'
                  }`}
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{muted ? 'Kapalı' : 'Açık'}</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B1222] px-3 py-2.5">
              <div>
                <div className="font-bold text-white">Sakin Animasyonlar</div>
                <div className="text-[11px] text-slate-400">
                  Eski telefonlarda daha akıcı çalışması için hareketi azaltır
                </div>
              </div>
              <button
                type="button"
                data-testid="settings-toggle-motion"
                onClick={onToggleReducedMotion}
                className={`px-3 py-1.5 rounded-lg font-extrabold cursor-pointer shrink-0 ${
                  reducedMotion
                    ? 'bg-sky-400 text-slate-950'
                    : 'bg-[#172340] border border-white/15 text-slate-200'
                }`}
              >
                {reducedMotion ? 'Açık' : 'Kapalı'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B1222] px-3 py-2.5">
              <div>
                <div className="font-bold text-white">Mobil Bilgi Şeridi</div>
                <div className="text-[11px] text-slate-400">
                  Son işlem geri bildirimlerini üst şeritte göster
                </div>
              </div>
              <button
                type="button"
                data-testid="settings-toggle-feedback"
                onClick={onToggleFeedbackStrip}
                className={`px-3 py-1.5 rounded-lg font-extrabold cursor-pointer shrink-0 ${
                  showFeedbackStrip
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-[#172340] border border-white/15 text-slate-200'
                }`}
              >
                {showFeedbackStrip ? 'Açık' : 'Kapalı'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* App Install & Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-white/10 bg-[#111A2E] p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <Smartphone className="w-4 h-4 text-amber-300 shrink-0" />
            <span>Uygulama &amp; Önbellek</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            MİZAN&apos;ı telefonunuzun veya bilgisayarınızın ana ekranına uygulama olarak ekleyebilir, güncelleme sonrası eski önbelleği tek dokunuşla temizleyebilirsiniz.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => void handleClearCacheReload()}
              className="px-3 py-1.5 rounded-xl border border-white/15 bg-[#172340] hover:bg-[#1E2E52] text-xs font-bold text-slate-200 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-sky-300" />
              <span>Önbelleği Temizle</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#111A2E] p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-white">
            <ShieldCheck className="w-4 h-4 text-sky-300 shrink-0" />
            <span>Hızlı Erişim</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <button
              type="button"
              onClick={onOpenGovernance}
              className="rounded-xl border border-white/10 bg-[#0B1222] hover:bg-[#172340] p-2.5 font-bold text-slate-200 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Building2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span>Kurul</span>
            </button>
            <button
              type="button"
              onClick={onOpenGuide}
              className="rounded-xl border border-white/10 bg-[#0B1222] hover:bg-[#172340] p-2.5 font-bold text-slate-200 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span>Rehber</span>
            </button>
            <button
              type="button"
              onClick={onOpenFeedback}
              className="rounded-xl border border-white/10 bg-[#0B1222] hover:bg-[#172340] p-2.5 font-bold text-slate-200 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>Bildir</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sign Out & Danger Zone (Delete Account) */}
      <div className="rounded-2xl border border-rose-400/35 bg-[#161224] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-extrabold text-white">
              Oturum ve Hesap Güvenliği
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Çıkış yaparsanız ilerlemeniz hesabınızda korunur. Hesabı silerseniz banka verileriniz kalıcı olarak kaldırılır.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="settings-logout-btn"
              onClick={onLogout}
              className="px-4 py-2.5 rounded-xl border border-white/20 bg-[#1B2742] hover:bg-[#243456] text-white text-xs font-extrabold cursor-pointer inline-flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4 text-sky-300" />
              <span>Çıkış Yap</span>
            </button>

            <button
              type="button"
              data-testid="settings-delete-open-btn"
              onClick={() => {
                setShowDeleteConfirm(true);
                setConfirmChecked(false);
                setDeleteNotice(null);
              }}
              className="px-4 py-2.5 rounded-xl border border-rose-400/55 bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 text-xs font-extrabold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>Hesabı Sil</span>
            </button>
          </div>
        </div>

        {showDeleteConfirm && (
          <div
            data-testid="settings-delete-confirm-box"
            className="rounded-2xl border border-rose-400/50 bg-rose-950/45 p-4 space-y-3 text-xs"
          >
            <div className="flex items-start gap-2 text-rose-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <p className="leading-relaxed">
                <strong>Dikkat:</strong> Bu işlem geri alınamaz. <strong>{state.bankName}</strong> bankanız, sıralama kaydınız, imza dosyalarınız ve hesabınız bu cihazdan ve sunucudan kalıcı olarak silinecektir.
              </p>
            </div>

            <label className="flex items-start gap-2 text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                data-testid="settings-delete-checkbox"
                checked={confirmChecked}
                onChange={(e) => setConfirmChecked(e.target.checked)}
                className="accent-rose-500 mt-0.5"
              />
              <span>
                Hesabımın ve tüm banka verilerimin kalıcı olarak silinmesini onaylıyorum.
              </span>
            </label>

            {deleteNotice && (
              <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-amber-100">
                {deleteNotice}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setConfirmChecked(false);
                }}
                className="px-3.5 py-2 rounded-xl border border-white/15 bg-[#172340] text-slate-200 font-bold cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                data-testid="settings-delete-confirm-btn"
                disabled={!confirmChecked || deleting}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-45 text-white font-extrabold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{deleting ? 'Siliniyor...' : 'Evet, Hesabımı Sil'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
