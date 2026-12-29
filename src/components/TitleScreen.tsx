import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  KeyRound,
  LogOut,
  Mail,
  Radio,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { PlayMode } from '../game/types';
import {
  formatTRY,
  getPartnersForCycle,
  MAX_PARTNER_EQUITY_PCT,
  PARTNER_CYCLE_LENGTH,
  STARTING_CASH,
} from '../game/rules';
import type { AuthAccountSession } from '../services/firebaseRtdb';
import { PWAInstallButton } from './PWAInstallButton';

interface TitleScreenProps {
  bankName: string;
  founderName: string;
  partnerIds: string[];
  openingCycle: number;
  playerCode: string;
  serverEnabled: boolean;
  liveOnlineCount?: number;
  accountSession: AuthAccountSession | null;
  isPremium?: boolean;
  authMode: 'register' | 'login';
  emailInput: string;
  passwordInput: string;
  authLoading: boolean;
  authError: string | null;
  authNotice?: string | null;
  resetLoading?: boolean;
  consentAccepted?: boolean;
  onConsentChange?: (accepted: boolean) => void;
  onForgotPassword?: () => void;
  onChangePassword?: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; message: string }>;
  onAuthModeChange: (mode: 'register' | 'login') => void;
  onEmailChange: (email: string) => void;
  onPasswordChange: (password: string) => void;
  onBankNameChange: (name: string) => void;
  onFounderNameChange: (name: string) => void;
  onTogglePartner: (partnerId: string) => void;
  onStepOpeningCycle: () => void;
  onToggleServer: () => void;
  onSubmitAuthAndStart: () => void;
  onGoogleLogin: () => void;
  onAppleLogin?: () => void;
  onLogoutAccount: () => void;
  onOpenGuide: () => void;
  onOpenTour: () => void;
  onOpenFeedback?: () => void;
  googleLoading?: boolean;
  appleLoading?: boolean;
  playMode?: PlayMode;
  onPlayModeChange?: (mode: PlayMode) => void;
}

export function TitleScreen({
  bankName,
  founderName,
  partnerIds,
  openingCycle,
  playerCode,
  serverEnabled,
  liveOnlineCount = 1,
  accountSession,
  isPremium = false,
  authMode,
  emailInput,
  passwordInput,
  authLoading,
  googleLoading = false,
  appleLoading = false,
  authError,
  authNotice = null,
  resetLoading = false,
  consentAccepted = false,
  onConsentChange,
  onForgotPassword,
  onChangePassword,
  onAuthModeChange,
  onEmailChange,
  onPasswordChange,
  onBankNameChange,
  onFounderNameChange,
  onTogglePartner,
  onStepOpeningCycle,
  onToggleServer,
  onSubmitAuthAndStart,
  onGoogleLogin,
  onAppleLogin,
  onLogoutAccount,
  onOpenGuide,
  onOpenTour,
  onOpenFeedback,
  playMode = 'online',
  onPlayModeChange,
}: TitleScreenProps) {
  const [imgError, setImgError] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [changePwdBusy, setChangePwdBusy] = useState(false);
  const [changePwdFeedback, setChangePwdFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const handleSubmitChangePassword = async () => {
    if (!onChangePassword || changePwdBusy) return;
    setChangePwdFeedback(null);
    setChangePwdBusy(true);
    const res = await onChangePassword(currentPasswordInput, newPasswordInput);
    setChangePwdBusy(false);
    setChangePwdFeedback(res);
    if (res.ok) {
      setCurrentPasswordInput('');
      setNewPasswordInput('');
    }
  };

  const cyclePartners = getPartnersForCycle(openingCycle);
  const selectedPartners = cyclePartners.filter((p) =>
    partnerIds.includes(p.id)
  );
  const partnerCapital = selectedPartners.reduce(
    (sum, p) => sum + p.capitalContribution,
    0
  );
  const totalCapital = STARTING_CASH + partnerCapital;
  const partnerEquitySum = selectedPartners.reduce(
    (sum, p) => sum + p.equityPct,
    0
  );
  const founderEquity = 100 - partnerEquitySum;

  const isLoginMode = !accountSession && authMode === 'login';

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden overflow-y-auto bg-[#090E1C] text-[#F8FAFC] select-none">
      {!imgError ? (
        <img
          src="/src/assets/images/game_hero_city_tycoon_1795795289702.jpg"
          alt="Işıltılı finans şehri ve MİZAN genel merkez kulesi"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="fixed inset-0 h-full w-full object-cover object-right opacity-90"
        />
      ) : (
        <div
          aria-hidden="true"
          className="fixed inset-0 bg-gradient-to-br from-[#090E1C] via-[#101B36] to-[#0B2938]"
        />
      )}

      {/* Rich directional game scrim: readable left arena, glowing skyline on right */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-r from-[#090E1C] via-[#090E1C]/92 to-[#090E1C]/35 lg:to-[#090E1C]/20"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-t from-[#090E1C]/90 via-transparent to-[#090E1C]/50"
      />

      <main className="relative z-10 flex min-h-screen w-full flex-col justify-between p-4 sm:p-6 lg:px-10 lg:py-6">
        {/* Top-Right Live Online Players Pill + Title Status */}
        <div className="w-full flex flex-wrap items-center justify-between gap-2.5 mb-3">
          <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-[#101A32]/90 px-3 py-1.5 text-xs font-semibold text-emerald-300 shadow-lg">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Sezon 2026 · Finans &amp; Şantiye Tycoon</span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <PWAInstallButton />
            <div
              data-testid="title-live-players-count"
              title="Şu anda oyunda canlı bulunan toplam oyuncu sayısı"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-[#0E1D2F]/95 px-3.5 py-1.5 text-xs font-bold text-emerald-200 shadow-lg"
            >
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="animate-live-beacon absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
              </span>
              <Users className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="font-mono tabular-nums">
                Canlı: {liveOnlineCount} Oyuncu
              </span>
            </div>
          </div>
        </div>

        <div className="max-w-2xl w-full my-auto">
          <div className="mb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <svg
                viewBox="0 0 70 70"
                className="h-12 w-12 sm:h-14 sm:w-14 shrink-0 animate-float-slow drop-shadow-[0_6px_18px_rgba(16,185,129,0.35)]"
                role="img"
                aria-label="MİZAN Katılım ve Ticaret Bankası"
              >
                <defs>
                  <linearGradient id="mizanLogoGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="#0EA5E9" />
                  </linearGradient>
                </defs>
                <rect
                  x="3"
                  y="3"
                  width="64"
                  height="64"
                  rx="16"
                  fill="#101B34"
                  stroke="url(#mizanLogoGrad)"
                  strokeWidth="2.5"
                />
                <line x1="35" y1="15" x2="35" y2="54" stroke="#F8FAFC" strokeWidth="2.8" strokeLinecap="round" />
                <line x1="20" y1="54" x2="50" y2="54" stroke="#34D399" strokeWidth="2.8" strokeLinecap="round" />
                <line x1="15" y1="25" x2="55" y2="25" stroke="#F8FAFC" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M15 25 L9 40 L21 40 Z" fill="rgba(56,189,248,0.22)" stroke="#38BDF8" strokeWidth="2" />
                <path d="M55 25 L49 40 L61 40 Z" fill="rgba(251,191,36,0.22)" stroke="#FBBF24" strokeWidth="2" />
                <circle cx="35" cy="25" r="4" fill="#FBBF24" />
              </svg>
              <div>
                <div
                  className="text-3xl sm:text-4xl font-extrabold tracking-wider bg-gradient-to-r from-white via-emerald-200 to-sky-300 bg-clip-text text-transparent leading-none"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  MİZAN
                </div>
                <div className="text-[11px] font-bold tracking-[0.18em] text-emerald-300 mt-1">
                  KATILIM BANKACILIĞI &amp; MÜTEAHHİTLİK
                </div>
              </div>
            </div>

            {/* Player Code & Separate Online Server Switch */}
            <div className="flex items-center justify-between sm:justify-start gap-2 rounded-xl border border-sky-400/25 bg-[#121D36]/95 px-3 py-2 shadow-lg w-full sm:w-auto">
              <div className="text-left sm:text-right pr-2.5 border-r border-white/10">
                <div className="text-[10px] font-semibold text-slate-400">Oyuncu Kodunuz</div>
                <div className="font-mono font-bold text-xs text-sky-300" data-testid="title-player-code">
                  {playerCode}
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleServer}
                className={`game-btn-3d px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap border-b-2 ${
                  serverEnabled
                    ? 'bg-emerald-500 border-emerald-700 text-slate-950'
                    : 'bg-[#1B2A4A] border-[#0F172A] text-slate-200 hover:bg-[#23355C]'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{serverEnabled ? 'Sunucu Açık (Canlı)' : 'Sunucuyu Aç'}</span>
              </button>
            </div>
          </div>

          <h1
            className="text-xl sm:text-3xl font-extrabold leading-tight text-white mb-2"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            Faizsiz bankanı kur, gökdelenler dik ve{' '}
            <span className="text-emerald-300">81 ilde liderliğe yüksel!</span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-3 max-w-xl">
            Bankan <strong className="text-amber-300">1 Ocak 2026</strong> tarihinde İstanbul Fatih Merkez Şube ile açılır. Sakin <strong className="text-emerald-300">0.5x canlı saatle</strong> her gün 09:00–20:00 arası kesintisiz çalış; duraklatma ve manuel ay atlama yoktur.
          </p>

          <div
            data-testid="title-purpose-card"
            className="rounded-xl border border-emerald-400/30 bg-gradient-to-r from-emerald-500/15 via-sky-500/10 to-amber-500/10 px-3.5 py-2.5 mb-3.5 text-xs text-emerald-100 leading-snug max-w-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
          >
            <strong className="font-bold text-amber-300">Oyunun Amacı (4 Aşamalı Hedef Yolu):</strong>{' '}
            Faizsiz ticaret ve şube ağını büyüterek 17:00 İKA kasa disiplinini sağla, yönetim kurulunu kur ve <strong className="font-mono text-emerald-300">AA / AAA</strong> Katılım Bankası ol!
          </div>

          {/* Game Mode Selector: Online vs Offline */}
          {onPlayModeChange && (
            <div
              role="radiogroup"
              aria-label="Oyun Modu Seçimi"
              data-testid="title-play-mode-selector"
              className="grid grid-cols-2 gap-2 mb-3.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={playMode === 'online'}
                data-testid="title-mode-online-btn"
                onClick={() => onPlayModeChange('online')}
                className={`rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                  playMode === 'online'
                    ? 'border-emerald-400 bg-[#0D2824]/95 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                    : 'border-white/10 bg-[#0D162A]/95 text-slate-300 hover:border-emerald-400/40'
                }`}
              >
                <Wifi
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    playMode === 'online' ? 'text-emerald-300' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold leading-tight">Online Mod</div>
                  <div className="text-[10px] text-slate-200/90 leading-snug mt-0.5">
                    Canlı borsa &amp; gerçek kullanıcı sıralaması
                  </div>
                </div>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={playMode === 'offline'}
                data-testid="title-mode-offline-btn"
                onClick={() => onPlayModeChange('offline')}
                className={`rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                  playMode === 'offline'
                    ? 'border-sky-400 bg-[#0C2138]/95 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                    : 'border-white/10 bg-[#0D162A]/95 text-slate-300 hover:border-sky-400/40'
                }`}
              >
                <WifiOff
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    playMode === 'offline' ? 'text-sky-300' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold leading-tight">Offline Mod</div>
                  <div className="text-[10px] text-slate-200/90 leading-snug mt-0.5">
                    İnternetsiz oyna; bağlanınca borsa güncellenir
                  </div>
                </div>
              </button>
            </div>
          )}

          {/* Pre-account prominent App Download Strip */}
          {!accountSession &&
            !(
              typeof window !== 'undefined' &&
              (Boolean(
                (window as unknown as { __MIZAN_STANDALONE_HTML__?: boolean })
                  .__MIZAN_STANDALONE_HTML__
              ) ||
                window.location.protocol === 'file:')
            ) && (
            <div
              data-testid="title-guest-download-strip"
              className="mb-3.5 rounded-2xl border border-amber-400/45 bg-[linear-gradient(115deg,rgba(245,158,11,0.18)_0%,rgba(14,23,43,0.96)_62%)] px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-lg"
            >
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold text-amber-200 leading-tight">
                  Ana Ekrana Uygulama Olarak Ekle
                </div>
                <div className="text-[11px] text-slate-200/90 leading-snug mt-0.5">
                  Hesap açmadan önce de oyunu cihazına indirip tek dokunuşla başlatabilirsin.
                </div>
              </div>
              <div className="shrink-0">
                <PWAInstallButton variant="hero" />
              </div>
            </div>
          )}

          {/* Account Authentication Card */}
          <div
            data-testid="title-auth-card"
            className="game-panel rounded-2xl p-3.5 sm:p-4 mb-3.5 space-y-3"
          >
            {accountSession ? (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-start sm:items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
                    <div className="text-xs">
                      <div className="font-bold text-white flex flex-wrap items-center gap-2">
                        <span>Hesap Aktif (Tüm Cihazlardan Giriş &amp; Admin Senkron)</span>
                        {accountSession.authProvider === 'google' && (
                          <span
                            data-testid="title-google-auth-badge"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-200 text-[10px] font-bold"
                          >
                            Google Doğrulamalı
                          </span>
                        )}
                        {accountSession.authProvider === 'apple' && (
                          <span
                            data-testid="title-apple-auth-badge"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-200/15 border border-white/30 text-slate-100 text-[10px] font-bold"
                          >
                            iCloud / Apple Doğrulamalı
                          </span>
                        )}
                        {isPremium && (
                          <span
                            data-testid="title-vip-active-badge"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-200 text-[10px] font-bold"
                          >
                            <Crown className="w-3 h-3 text-amber-300" />
                            VIP Aktif
                          </span>
                        )}
                      </div>
                      <div className="text-slate-300 mt-0.5">
                        E-posta: <strong className="text-white">{accountSession.email}</strong> · Kod:{' '}
                        <span className="font-mono font-semibold text-emerald-300">
                          {accountSession.playerId}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                    {accountSession.authProvider !== 'google' &&
                      accountSession.authProvider !== 'apple' &&
                      onChangePassword && (
                      <button
                        type="button"
                        data-testid="auth-change-password-toggle"
                        onClick={() => {
                          setChangePwdFeedback(null);
                          setShowChangePassword((prev) => !prev);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-sky-400/35 bg-sky-500/15 hover:bg-sky-500/25 text-xs font-semibold text-sky-200 cursor-pointer flex items-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Şifre Değiştir</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onLogoutAccount}
                      data-testid="auth-logout-btn"
                      className="px-3 py-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-semibold text-rose-200 cursor-pointer flex items-center gap-1.5"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Çıkış Yap</span>
                    </button>
                  </div>
                </div>

                {showChangePassword &&
                  accountSession.authProvider !== 'google' &&
                  accountSession.authProvider !== 'apple' &&
                  onChangePassword && (
                    <div
                      data-testid="auth-change-password-panel"
                      className="rounded-xl border border-sky-400/30 bg-[#0D162A] p-3 space-y-2.5"
                    >
                      <div className="text-xs font-bold text-sky-200 flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Hesap Şifresini Güncelle</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label
                            htmlFor="change-current-password"
                            className="block text-[11px] font-semibold text-slate-300 mb-1"
                          >
                            Mevcut Şifre
                          </label>
                          <input
                            id="change-current-password"
                            type="password"
                            autoComplete="current-password"
                            value={currentPasswordInput}
                            onChange={(e) => setCurrentPasswordInput(e.target.value)}
                            placeholder="••••••"
                            className="w-full px-3 py-2 rounded-lg border border-white/15 bg-[#0B1222] text-white text-xs placeholder-slate-500 focus:outline-none focus:border-sky-400"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="change-new-password"
                            className="block text-[11px] font-semibold text-slate-300 mb-1"
                          >
                            Yeni Şifre (En az 6 karakter)
                          </label>
                          <input
                            id="change-new-password"
                            type="password"
                            autoComplete="new-password"
                            value={newPasswordInput}
                            onChange={(e) => setNewPasswordInput(e.target.value)}
                            placeholder="••••••"
                            className="w-full px-3 py-2 rounded-lg border border-white/15 bg-[#0B1222] text-white text-xs placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          data-testid="auth-change-password-submit"
                          disabled={changePwdBusy}
                          onClick={() => void handleSubmitChangePassword()}
                          className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold disabled:opacity-55 cursor-pointer"
                        >
                          {changePwdBusy ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowChangePassword(false);
                            setChangePwdFeedback(null);
                            setCurrentPasswordInput('');
                            setNewPasswordInput('');
                          }}
                          className="px-3 py-1.5 rounded-lg border border-white/15 bg-[#17233D] text-slate-200 text-xs font-semibold hover:bg-[#1E2E4F] cursor-pointer"
                        >
                          Kapat
                        </button>
                      </div>
                      {changePwdFeedback && (
                        <div
                          role={changePwdFeedback.ok ? 'status' : 'alert'}
                          data-testid="auth-change-password-feedback"
                          className={`rounded-lg border px-3 py-2 text-xs flex items-center gap-2 ${
                            changePwdFeedback.ok
                              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                              : 'border-rose-400/50 bg-rose-500/15 text-rose-200'
                          }`}
                        >
                          {changePwdFeedback.ok ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300" />
                          ) : (
                            <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
                          )}
                          <span>{changePwdFeedback.message}</span>
                        </div>
                      )}
                    </div>
                  )}
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">
                      Hesap Açılışı &amp; Google / iCloud / Şifreli Giriş
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Google, iCloud / Apple ya da e-posta &amp; şifre ile her cihazdan giriş yapın.
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid="auth-tab-register"
                      onClick={() => onAuthModeChange('register')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1 ${
                        authMode === 'register'
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-[#192645] text-slate-300 hover:bg-[#223359]'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Yeni Hesap Aç</span>
                    </button>
                    <button
                      type="button"
                      data-testid="auth-tab-login"
                      onClick={() => onAuthModeChange('login')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1 ${
                        authMode === 'login'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-[#192645] text-slate-300 hover:bg-[#223359]'
                      }`}
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Giriş Yap</span>
                    </button>
                  </div>
                </div>

                {/* Google & iCloud / Apple Sign-In Options */}
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-testid="auth-google-btn"
                      disabled={authLoading || googleLoading || appleLoading}
                      onClick={onGoogleLogin}
                      className="game-btn-3d w-full px-3.5 py-2.5 rounded-xl border border-white/25 border-b-4 border-b-slate-300 bg-white hover:bg-slate-100 text-slate-900 text-xs sm:text-sm font-bold disabled:opacity-55 cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      >
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                        />
                      </svg>
                      <span>
                        {googleLoading ? 'Google Açılıyor...' : 'Google ile Giriş'}
                      </span>
                    </button>

                    {onAppleLogin && (
                      <button
                        type="button"
                        data-testid="auth-apple-btn"
                        disabled={authLoading || googleLoading || appleLoading}
                        onClick={onAppleLogin}
                        className="game-btn-3d w-full px-3.5 py-2.5 rounded-xl border border-white/25 border-b-4 border-b-black bg-[#0B0D12] hover:bg-[#161922] text-white text-xs sm:text-sm font-bold disabled:opacity-55 cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          className="w-4 h-4 shrink-0 fill-current"
                          aria-hidden="true"
                        >
                          <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
                        </svg>
                        <span>
                          {appleLoading ? 'iCloud Açılıyor...' : 'iCloud / Apple ile Giriş'}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span className="h-px flex-1 bg-white/10" />
                    <span>veya e-posta ve şifre ile devam et</span>
                    <span className="h-px flex-1 bg-white/10" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="auth-email-input"
                      className="block text-xs font-semibold text-slate-200 mb-1"
                    >
                      E-posta Adresi
                    </label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-email-input"
                        type="email"
                        autoComplete="email"
                        value={emailInput}
                        onChange={(e) => onEmailChange(e.target.value)}
                        placeholder="ornek@gmail.com"
                        className="w-full pl-8 pr-3 py-2 rounded-lg border border-white/15 bg-[#0B1222] text-white text-sm font-medium placeholder-slate-500 focus:outline-none focus:border-sky-400"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label
                        htmlFor="auth-password-input"
                        className="block text-xs font-semibold text-slate-200"
                      >
                        Şifre (En az 6 karakter)
                      </label>
                      {isLoginMode && onForgotPassword && (
                        <button
                          type="button"
                          data-testid="auth-forgot-password-btn"
                          disabled={resetLoading || authLoading}
                          onClick={onForgotPassword}
                          className="text-[11px] font-semibold text-sky-300 hover:text-sky-200 underline underline-offset-2 disabled:opacity-55 cursor-pointer whitespace-nowrap"
                        >
                          {resetLoading ? 'Mail Gönderiliyor...' : 'Şifremi Unuttum'}
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <KeyRound className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-password-input"
                        type="password"
                        autoComplete={isLoginMode ? 'current-password' : 'new-password'}
                        value={passwordInput}
                        onChange={(e) => onPasswordChange(e.target.value)}
                        placeholder="••••••"
                        className="w-full pl-8 pr-3 py-2 rounded-lg border border-white/15 bg-[#0B1222] text-white text-sm font-medium placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                      />
                    </div>
                  </div>
                </div>

                {authMode === 'register' && (
                  <label
                    htmlFor="auth-consent-checkbox"
                    className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-[11px] leading-snug cursor-pointer transition-colors ${
                      consentAccepted
                        ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-100'
                        : 'border-white/15 bg-[#0B1222]/85 text-slate-300 hover:border-sky-400/40'
                    }`}
                  >
                    <input
                      id="auth-consent-checkbox"
                      data-testid="auth-consent-checkbox"
                      type="checkbox"
                      checked={Boolean(consentAccepted)}
                      onChange={(e) => onConsentChange?.(e.target.checked)}
                      className="accent-emerald-400 w-4 h-4 shrink-0 mt-0.5 cursor-pointer"
                    />
                    <span className="flex-1">
                      <span className="inline-flex items-center gap-1 font-bold text-white mr-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        Kayıt ve Cihaz Bilgisi Onayı:
                      </span>
                      E-posta adresim, şifre doğrulama bilgilerim (güvenli şekilde şifrelenmiş olarak tutulur, düz metin saklanmaz) ve temel cihaz/tarayıcı bilgilerimin (cihaz türü, işletim sistemi, ekran boyutu, tarayıcı) kayıt, güvenlik ve çoklu cihaz senkronizasyonu amacıyla işlenmesini onaylıyorum.
                    </span>
                  </label>
                )}

                {authError && (
                  <div
                    role="alert"
                    data-testid="auth-error-box"
                    className="rounded-lg border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-xs text-rose-200 flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
                    <span>{authError}</span>
                  </div>
                )}

                {authNotice && (
                  <div
                    role="status"
                    data-testid="auth-notice-box"
                    className="rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300" />
                    <span>{authNotice}</span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Kuruluş Formu */}
          {!isLoginMode && (
            <div className="game-panel rounded-2xl p-3.5 sm:p-5 mb-4 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="bank-name-input"
                    className="block text-xs font-semibold text-slate-200 mb-1"
                  >
                    Banka Adı
                  </label>
                  <input
                    id="bank-name-input"
                    type="text"
                    maxLength={32}
                    value={bankName}
                    onChange={(e) => onBankNameChange(e.target.value)}
                    placeholder="Örn: Selçuklu Katılım Bankası"
                    className="w-full px-3 py-2.5 sm:py-2 rounded-lg border border-white/15 bg-[#0B1222] text-white text-sm font-medium placeholder-slate-500 focus:outline-none focus:border-sky-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="founder-name-input"
                    className="block text-xs font-semibold text-slate-200 mb-1"
                  >
                    Kurucu Adı / Genel Müdür
                  </label>
                  <input
                    id="founder-name-input"
                    type="text"
                    maxLength={32}
                    value={founderName}
                    onChange={(e) => onFounderNameChange(e.target.value)}
                    placeholder="Adınız Soyadınız"
                    className="w-full px-3 py-2.5 sm:py-2 rounded-lg border border-white/15 bg-[#0B1222] text-white text-sm font-medium placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                  <div>
                    <span className="font-semibold text-white">
                      Kurucu Ortaklar ({selectedPartners.length} / {cyclePartners.length} Seçili)
                    </span>
                    <span className="text-slate-400 block sm:inline sm:ml-2">
                      Açılış Döngüsü:{' '}
                      <strong className="font-mono text-sky-300" data-testid="opening-cycle-badge">
                        {openingCycle}/{PARTNER_CYCLE_LENGTH}
                      </strong>{' '}
                      (Her 20 açılışta oranlar tekrar eder)
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="cycle-partners-btn"
                      onClick={onStepOpeningCycle}
                      className="px-2.5 py-1.5 rounded-lg border border-white/15 bg-[#192645] text-[11px] font-semibold text-sky-200 hover:bg-[#22345B] cursor-pointer flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Oran Döngüsü (+1/20)</span>
                    </button>
                    <span className="font-mono font-bold text-emerald-300 tabular-nums">
                      Kurucu Payı: %{founderEquity}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                  {cyclePartners.map((partner) => {
                    const checked = partnerIds.includes(partner.id);
                    const wouldExceedLimit =
                      !checked && partnerEquitySum + partner.equityPct > MAX_PARTNER_EQUITY_PCT;
                    return (
                      <label
                        key={partner.id}
                        className={`flex flex-col justify-between gap-1 px-3 py-2 rounded-xl border text-xs transition-colors ${
                          wouldExceedLimit
                            ? 'border-white/5 bg-[#0C1426] text-slate-500 opacity-50 cursor-not-allowed'
                            : checked
                              ? 'border-emerald-400/60 bg-emerald-500/15 text-white cursor-pointer'
                              : 'border-white/10 bg-[#0D162A] text-slate-300 hover:border-sky-400/40 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={wouldExceedLimit}
                              onChange={() => onTogglePartner(partner.id)}
                              className="accent-emerald-400 w-4 h-4 shrink-0"
                            />
                            <span className="font-semibold truncate">{partner.name}</span>
                          </span>
                          <span className="font-mono font-bold text-sky-300 tabular-nums whitespace-nowrap shrink-0">
                            %{partner.equityPct}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 pl-6 text-[11px] text-slate-400">
                          <span className="truncate">{partner.sector}</span>
                          <span className="font-mono font-semibold text-emerald-300 whitespace-nowrap">
                            +{formatTRY(partner.capitalContribution)}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs">
                <span className="text-slate-300">
                  Merkez: <strong className="text-white">İstanbul / Fatih</strong> · Azami Ortak Payı: %{MAX_PARTNER_EQUITY_PCT}
                </span>
                <span className="font-mono font-bold text-sm text-amber-300 tabular-nums">
                  Toplam Başlangıç Sermayesi: {formatTRY(totalCapital)}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              data-start="true"
              disabled={authLoading}
              onClick={onSubmitAuthAndStart}
              className="game-btn-3d w-full sm:w-auto px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 border-b-4 border-emerald-700 text-slate-950 font-extrabold text-sm sm:text-base hover:brightness-105 disabled:opacity-55 cursor-pointer text-center flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <Rocket className="w-4 h-4 shrink-0" />
              <span>
                {authLoading
                  ? 'Hesap Doğrulanıyor...'
                  : accountSession
                    ? 'Bankayı Kur ve Başlat'
                    : isLoginMode
                      ? 'Giriş Yap ve Bankama Geç'
                      : 'Hesap Aç, Bankayı Kur ve Başlat'}
              </span>
            </button>
            <button
              type="button"
              data-testid="open-tour-btn"
              onClick={onOpenTour}
              className="game-btn-3d w-full sm:w-auto px-4 py-3 rounded-xl bg-sky-500 border-b-4 border-sky-700 text-slate-950 font-bold text-sm hover:brightness-105 cursor-pointer text-center"
            >
              Oyunu Seçeneklerle Tanı
            </button>
            <button
              type="button"
              onClick={onOpenGuide}
              className="game-btn-3d w-full sm:w-auto px-4 py-3 rounded-xl border border-white/20 border-b-4 border-b-slate-950 bg-[#17233D] text-slate-100 font-semibold text-sm hover:bg-[#1E2E4F] cursor-pointer text-center"
            >
              İlkeler Rehberi
            </button>
            <PWAInstallButton variant="hero" />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tracking-wide pt-4">
          <span className="hidden sm:inline">Enter: Başlat · 1-9: Masalar · M: Ses · 1 Ocak 2026 Canlı Akış</span>
          <span className="sm:hidden">1 Ocak 2026 · 0.5x Sakin Akış · Mobil Uyumlu</span>
          {onOpenFeedback && (
            <button
              type="button"
              onClick={onOpenFeedback}
              className="px-3 py-1.5 rounded-lg border border-white/20 bg-[#131D35]/95 font-semibold text-sky-200 hover:bg-[#1A2847] cursor-pointer"
            >
              Görüş / Hata Bildir
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
