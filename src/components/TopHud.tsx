import { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  BookOpen,
  Compass,
  Clock,
  Radio,
  MessageSquarePlus,
  Play,
  FastForward,
  Crown,
  Lock,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { GameState, PlayMode } from '../game/types';
import {
  BANK_CLOSING_MINUTES,
  formatBankClock,
  formatBankDate,
  formatTRY,
  getBankRiskMetrics,
  getRatingLabel,
} from '../game/rules';
import { PWAInstallButton } from './PWAInstallButton';

export type ClockSpeed = 'normal' | 'fast' | 'vip';

interface TopHudProps {
  state: GameState;
  muted: boolean;
  clockSpeed: ClockSpeed;
  isPremium: boolean;
  serverEnabled: boolean;
  wsStatus: 'disconnected' | 'connecting' | 'connected';
  playerCode: string;
  liveOnlineCount?: number;
  difficultyMultiplier: number;
  rewardMultiplier: number;
  onToggleMute: () => void;
  onCycleClockSpeed: () => void;
  onSelectVipSpeed: () => void;
  onOpenVipModal: () => void;
  onOpenGuide: () => void;
  onOpenTour: () => void;
  onJumpToCourt: () => void;
  onJumpToAudit: () => void;
  onOpenOnlineServer: () => void;
  onOpenFeedback: () => void;
  onOpenGovernance: () => void;
  playMode?: PlayMode;
  isNetworkOnline?: boolean;
  onTogglePlayMode?: () => void;
}

export function TopHud({
  state,
  muted,
  clockSpeed,
  isPremium,
  serverEnabled,
  wsStatus,
  playerCode,
  liveOnlineCount = 1,
  difficultyMultiplier,
  rewardMultiplier,
  onToggleMute,
  onCycleClockSpeed,
  onSelectVipSpeed,
  onOpenVipModal,
  onOpenGuide,
  onOpenTour,
  onJumpToCourt,
  onJumpToAudit,
  onOpenOnlineServer,
  onOpenFeedback,
  onOpenGovernance,
  playMode = 'online',
  isNetworkOnline = true,
  onTogglePlayMode,
}: TopHudProps) {
  const prevCashRef = useRef<number>(state.cash);
  const [cashPopup, setCashPopup] = useState<{ id: number; delta: number } | null>(null);

  useEffect(() => {
    const diff = Math.round(state.cash - prevCashRef.current);
    prevCashRef.current = state.cash;
    if (Math.abs(diff) >= 1000) {
      const id = Date.now();
      setCashPopup({ id, delta: diff });
      const timer = window.setTimeout(() => {
        setCashPopup((cur) => (cur?.id === id ? null : cur));
      }, 2100);
      return () => window.clearTimeout(timer);
    }
  }, [state.cash]);

  const activeLawsuits = state.lawsuits.filter((l) => l.status === 'active').length;
  const currentDay = state.day ?? state.month;
  const satState =
    state.satisfaction >= 70 ? 'Memnun' : state.satisfaction >= 45 ? 'Hassas' : 'Kriz';
  const natState =
    state.nationalFoundation >= 75
      ? 'Sağlam'
      : state.nationalFoundation >= 45
        ? 'Riskli'
        : 'Tehlikede';
  const riskMetrics = getBankRiskMetrics(state);
  const isPast17 = state.bankClockMinutes > BANK_CLOSING_MINUTES;
  void difficultyMultiplier;
  void rewardMultiplier;

  return (
    <header className="shrink-0 bg-gradient-to-r from-[#0B1224] via-[#101930] to-[#0B1224] text-[#F8FAFC] border-b border-sky-400/20 px-3 lg:px-5 py-2 flex flex-wrap 2xl:flex-nowrap items-center justify-between gap-x-3 gap-y-2 shadow-[0_6px_22px_rgba(2,6,23,0.5)]">
      {/* Brand mark & Real Date (1 Ocak 2026+) + Calm Live Clock */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenGovernance}
          data-testid="hud-logo-governance-btn"
          aria-label="Banka Tanıtımı ve Yönetim Kurulu (1 Genel Müdür, 5 GMY, 10 Üye)"
          title="Banka Tanıtımı, Yönetim Kurulu & Rakip Kurullar"
          className="flex items-center gap-2 min-w-0 rounded-xl p-1 -m-1 hover:bg-emerald-500/15 hover:ring-1 hover:ring-emerald-400/40 transition-colors cursor-pointer text-left"
        >
          <svg viewBox="0 0 28 28" className="w-7 h-7 shrink-0" aria-hidden="true">
            <rect x="1" y="1" width="26" height="26" rx="7" fill="#13223F" stroke="#10B981" strokeWidth="1.6" />
            <line x1="14" y1="6" x2="14" y2="22" stroke="#F8FAFC" strokeWidth="1.8" />
            <line x1="8" y1="10" x2="20" y2="10" stroke="#34D399" strokeWidth="1.8" />
            <path d="M8 10 L5.5 16 L10.5 16 Z" fill="none" stroke="#38BDF8" strokeWidth="1.4" />
            <path d="M20 10 L17.5 16 L22.5 16 Z" fill="none" stroke="#FBBF24" strokeWidth="1.4" />
          </svg>
          <div className="flex flex-col leading-tight min-w-0">
            <span
              className="text-xs sm:text-base font-extrabold tracking-tight text-white truncate max-w-[115px] sm:max-w-[180px] xl:max-w-[210px]"
              style={{ fontFamily: 'var(--font-display)' }}
              title={state.bankName}
              data-testid="hud-bank-name"
            >
              {state.bankName}
            </span>
            <span className="text-[10px] sm:text-[11px] text-sky-300/90 truncate max-w-[115px] sm:max-w-[180px] xl:max-w-[210px]">
              {state.founderName} · YK
            </span>
          </div>
        </button>

        <span aria-hidden="true" className="text-white/15 hidden sm:inline">|</span>

        <div className="flex flex-col leading-tight shrink-0">
          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-300 whitespace-nowrap" data-testid="hud-day-badge">
            {formatBankDate(currentDay)} · {state.openedBranches.length} Şube
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onJumpToAudit}
              title="17:00 Kasa Kapanışı & İKA Denetimine Git"
              className={`text-left text-[11px] sm:text-xs font-bold tabular-nums font-mono whitespace-nowrap flex items-center gap-1 cursor-pointer ${
                isPast17 ? 'text-amber-300' : 'text-emerald-300 hover:text-emerald-200'
              }`}
              data-testid="hud-clock-ika"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  isPast17 ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400 animate-pulse'
                }`}
              />
              <Clock className="w-3 h-3 shrink-0 hidden sm:inline" />
              <span>
                {formatBankClock(state.bankClockMinutes)} · İKA %{state.ikaComplianceScore}
              </span>
            </button>

            <button
              type="button"
              onClick={onCycleClockSpeed}
              data-testid="hud-clock-speed-btn"
              title="Canlı Saat Hızı (0.5x Sakin / 1.5x Hızlı — Duraklatma Yok)"
              aria-label="Oyun saati hızını değiştir"
              className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold flex items-center gap-0.5 cursor-pointer ${
                clockSpeed === 'fast'
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                  : 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
              }`}
            >
              {clockSpeed === 'fast' ? (
                <FastForward className="w-2.5 h-2.5" />
              ) : (
                <Play className="w-2.5 h-2.5" />
              )}
              <span>{clockSpeed === 'fast' ? '1.5x' : '0.5x'}</span>
            </button>

            <button
              type="button"
              onClick={onSelectVipSpeed}
              data-testid="hud-vip-speed-btn"
              title={
                isPremium
                  ? 'VIP 3.0x Turbo Saat Hızı'
                  : '3.0x Turbo Saat Hızı (VIP Pakete Dahil)'
              }
              aria-label="3.0x VIP Turbo Saat Hızı"
              className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold flex items-center gap-0.5 cursor-pointer whitespace-nowrap ${
                isPremium && clockSpeed === 'vip'
                  ? 'border-amber-400 bg-amber-400 text-slate-950 shadow-sm'
                  : isPremium
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                    : 'border-white/15 bg-[#16223C] text-slate-300 hover:border-amber-400/60 hover:text-amber-200'
              }`}
            >
              {isPremium ? (
                <Crown className="w-2.5 h-2.5" />
              ) : (
                <Lock className="w-2.5 h-2.5 text-amber-300" />
              )}
              <span>3.0x VIP</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Metrics Cluster */}
      <div className="order-last 2xl:order-none w-full 2xl:w-auto grid grid-cols-2 sm:grid-cols-4 2xl:flex items-center 2xl:justify-start gap-2 2xl:gap-3 pt-2 2xl:pt-0 border-t border-white/10 2xl:border-t-0">
        {/* Kasa with animated cash delta pop */}
        <div className="relative flex items-center gap-1.5 shrink-0 rounded-xl bg-[#16223E] px-2.5 py-1.5 border border-emerald-400/25">
          <svg viewBox="0 0 24 24" className="w-4 h-4 text-emerald-400 shrink-0 hidden sm:block" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" fill="rgba(16,185,129,0.16)" stroke="currentColor" strokeWidth="1.7" />
            <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.7" />
          </svg>
          <div className="flex flex-col leading-tight min-w-0">
            <span className="text-[10px] font-medium text-slate-300 whitespace-nowrap">
              Kasa · {state.rating}
            </span>
            <span
              className={`text-xs sm:text-sm font-extrabold tabular-nums font-mono truncate ${
                state.cash < state.depositPool * 0.15 ? 'text-rose-400' : 'text-emerald-300'
              }`}
              data-testid="hud-cash"
            >
              {formatTRY(state.cash)}
            </span>
          </div>

          {cashPopup && (
            <span
              key={cashPopup.id}
              aria-hidden="true"
              className={`animate-cash-pop pointer-events-none absolute -top-4 right-1 px-1.5 py-0.5 rounded-md font-mono text-[10px] font-extrabold shadow-md whitespace-nowrap ${
                cashPopup.delta > 0
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-rose-500 text-white'
              }`}
            >
              {cashPopup.delta > 0 ? `+${formatTRY(cashPopup.delta)}` : formatTRY(cashPopup.delta)}
            </span>
          )}
        </div>

        {/* Müşteri Memnuniyeti */}
        <div className="flex flex-col leading-tight shrink-0 md:min-w-[104px] rounded-xl bg-[#16223E] px-2.5 py-1.5 border border-white/10">
          <div className="flex items-center justify-between gap-1 text-[10px] text-slate-300">
            <span>Memnuniyet</span>
            <span className="font-mono tabular-nums font-bold text-white" data-testid="hud-satisfaction">
              %{state.satisfaction} · {satState}
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                state.satisfaction >= 70
                  ? 'bg-emerald-400'
                  : state.satisfaction >= 45
                    ? 'bg-amber-400'
                    : 'bg-rose-500'
              }`}
              style={{ width: `${state.satisfaction}%` }}
            />
          </div>
        </div>

        {/* Ulusal Temel */}
        <div className="flex flex-col leading-tight shrink-0 md:min-w-[104px] rounded-xl bg-[#16223E] px-2.5 py-1.5 border border-white/10">
          <div className="flex items-center justify-between gap-1 text-[10px] text-slate-300">
            <span>Ulusal</span>
            <span className="font-mono tabular-nums font-bold text-white" data-testid="hud-national">
              %{state.nationalFoundation} · {natState}
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                state.nationalFoundation >= 75
                  ? 'bg-sky-400'
                  : state.nationalFoundation >= 45
                    ? 'bg-amber-400'
                    : 'bg-rose-500'
              }`}
              style={{ width: `${state.nationalFoundation}%` }}
            />
          </div>
        </div>

        {/* Banka Genel Riski */}
        <div className="flex flex-col leading-tight shrink-0 md:min-w-[108px] rounded-xl bg-[#16223E] px-2.5 py-1.5 border border-white/10">
          <div className="flex items-center justify-between gap-1 text-[10px] text-slate-300">
            <span>Genel Risk</span>
            <span
              className={`font-mono tabular-nums font-bold ${
                riskMetrics.overallRiskPct >= 68
                  ? 'text-rose-400'
                  : riskMetrics.overallRiskPct >= 45
                    ? 'text-amber-300'
                    : 'text-emerald-300'
              }`}
              data-testid="hud-overall-risk"
            >
              %{riskMetrics.overallRiskPct} · {riskMetrics.riskLevelLabel.split(' ')[0]}
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${
                riskMetrics.overallRiskPct >= 68
                  ? 'bg-rose-500'
                  : riskMetrics.overallRiskPct >= 45
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
              }`}
              style={{ width: `${riskMetrics.overallRiskPct}%` }}
            />
          </div>
        </div>

        {/* Derece (2XL Desktop only) */}
        <div className="hidden 2xl:flex flex-col leading-tight shrink-0">
          <span className="text-[11px] font-medium text-slate-400">
            Derece
          </span>
          <span className="text-xs font-bold font-mono text-amber-300 whitespace-nowrap" data-testid="hud-rating">
            {state.rating} · {getRatingLabel(state.rating)}
          </span>
        </div>
      </div>

      {/* Right Action Buttons & Live Online Player Count (Top-Right) */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 flex-wrap justify-end">
        <PWAInstallButton compact />
        {isPremium ? (
          <div
            data-testid="vip-active-badge"
            className="relative overflow-hidden px-2.5 h-8 rounded-lg border border-amber-400/70 bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap shadow-sm"
            title="VIP Üyelik Aktif — Tüm VIP özellikler açık"
          >
            <Crown className="w-3.5 h-3.5 shrink-0" />
            <span>VIP Aktif</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenVipModal();
            }}
            data-testid="vip-locked-badge"
            aria-label="VIP Paketini Aç"
            title="VIP Paket ve Ödeme Yöntemleri"
            className="px-2 h-8 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>VIP</span>
          </button>
        )}

        {activeLawsuits > 0 && (
          <button
            type="button"
            onClick={onJumpToCourt}
            className="px-2 py-1.5 rounded-lg bg-rose-500/20 border border-rose-400/50 text-rose-200 text-[11px] font-bold hover:bg-rose-500/30 cursor-pointer whitespace-nowrap tabular-nums"
          >
            {activeLawsuits} Dava
          </button>
        )}

        {onTogglePlayMode && (
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePlayMode();
            }}
            data-testid="hud-play-mode-btn"
            aria-label={playMode === 'online' ? 'Online Mod aktif, Offline Moda geç' : 'Offline Mod aktif, Online Moda geç'}
            title={
              playMode === 'online'
                ? isNetworkOnline
                  ? 'Online Mod · Canlı borsa ve gerçek sıralama senkronu aktif (Değiştirmek için tıkla)'
                  : 'Online Mod · Bağlantı bekleniyor (Değiştirmek için tıkla)'
                : 'Offline Mod · İnternete bağlandığında borsa verileri alınır (Online Moda geçmek için tıkla)'
            }
            className={`px-2 h-8 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              playMode === 'online' && isNetworkOnline
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                : playMode === 'online'
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                  : 'border-sky-400/45 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
            }`}
          >
            {playMode === 'online' && isNetworkOnline ? (
              <Wifi className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{playMode === 'online' ? 'Online' : 'Offline'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenOnlineServer}
          title="Canlı Sunucu, Online Ortaklık & Oyuncu Kodu"
          data-testid="hud-server-status"
          className={`px-2 sm:px-2.5 h-8 rounded-lg border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            serverEnabled && wsStatus === 'connected'
              ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
              : 'border-white/15 bg-[#16223C] text-slate-200 hover:border-sky-400/50'
          }`}
        >
          <Radio className="w-3 h-3 hidden sm:inline shrink-0 text-sky-300" />
          <span className="font-mono">{playerCode}</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenFeedback();
          }}
          aria-label="Görüş ve Hata Bildir"
          title="Görüş / Hata Bildir"
          data-testid="hud-feedback-btn"
          className="px-2 h-8 rounded-lg border border-white/15 bg-[#16223C] hover:border-sky-400/50 flex items-center gap-1 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
        >
          <MessageSquarePlus className="w-3.5 h-3.5 text-emerald-300" />
          <span className="hidden 2xl:inline">Bildir</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenTour();
          }}
          aria-label="Seçenekli Oyun Tanıtımı"
          title="Bu Masa Ne İşe Yarar? (Oyun Tanıtımı)"
          className="px-2 h-8 rounded-lg border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 flex items-center gap-1 text-xs font-bold text-sky-200 cursor-pointer whitespace-nowrap"
        >
          <Compass className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Tanıtım</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenGuide();
          }}
          aria-label="Katılım Bankacılığı İlkeleri Rehberi"
          title="İlkeler Rehberi"
          className="h-8 w-8 rounded-lg border border-white/15 bg-[#16223C] hover:border-sky-400/50 flex items-center justify-center text-slate-200 cursor-pointer"
        >
          <BookOpen className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
          title={muted ? 'Sesi Aç (M)' : 'Sesi Kapat (M)'}
          className="hidden sm:flex h-8 w-8 rounded-lg border border-white/15 bg-[#16223C] hover:border-sky-400/50 items-center justify-center text-slate-200 cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {/* Live Online Player Count (Always Visible Top-Right) */}
        <button
          type="button"
          onClick={onOpenOnlineServer}
          data-testid="hud-live-players-count"
          title="Şu anda oyunda canlı bulunan toplam oyuncu sayısı"
          className="px-2.5 h-8 rounded-lg border border-emerald-400/45 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm"
        >
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-live-beacon absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
          <Users className="w-3 h-3 text-emerald-300 shrink-0 hidden sm:inline" />
          <span className="font-mono tabular-nums">
            Canlı: {liveOnlineCount}
          </span>
        </button>
      </div>
    </header>
  );
}
