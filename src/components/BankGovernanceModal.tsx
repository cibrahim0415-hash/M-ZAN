import { useState } from 'react';
import {
  Award,
  Building2,
  Compass,
  Crown,
  FileSignature,
  FileX2,
  Lock,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { RIVAL_BANK_GOVERNANCE } from '../game/data';
import {
  BANK_MAIN_PURPOSE,
  ensureGovernanceDefaults,
  formatTRY,
  getGovernanceBonuses,
  getGovernanceCandidatePool,
} from '../game/rules';
import type {
  BankGovernanceSlot,
  ExecutiveProfile,
  GameState,
} from '../game/types';
import type { AgreementScope, BankPartnershipAgreement } from '../game/worldSocial';
import {
  SignatureDossierModal,
  type SignatureDossierTarget,
} from './SignatureDossierModal';

interface BankGovernanceModalProps {
  state: GameState;
  isPremium?: boolean;
  onClose: () => void;
  onAssignSeat: (slotId: string, candidateId: string) => void;
  onUnassignSeat: (slotId: string) => void;
  onAutoFillSeats: () => void;
  onOpenFullTour: () => void;
  onJumpToHr: () => void;
  onOpenLeaderboard?: () => void;
  onSignAgreement?: (payload: {
    partnerId: string;
    partnerName: string;
    isAiStarter: boolean;
    scope: AgreementScope;
    signatureDataUrl?: string;
    customNote?: string;
  }) => void;
  onTerminateAgreement?: (agreementId: string, reason: string) => void;
}

type ModalTab = 'intro' | 'own_board' | 'rivals';

function GovernanceSeatCard({
  slot,
  candidates,
  assignedIdsElsewhere,
  onAssign,
  onUnassign,
}: {
  slot: BankGovernanceSlot;
  candidates: ExecutiveProfile[];
  assignedIdsElsewhere: Set<string>;
  onAssign: (slotId: string, candidateId: string) => void;
  onUnassign: (slotId: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(
    slot.assignee?.id ?? candidates.find((c) => !assignedIdsElsewhere.has(c.id))?.id ?? candidates[0]?.id ?? ''
  );

  const badgeTone =
    slot.role === 'genel_mudur'
      ? 'bg-sky-400 text-slate-950'
      : slot.role === 'gmy'
        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
        : 'bg-amber-500/15 text-amber-300 border border-amber-400/35';

  const roleShort =
    slot.role === 'genel_mudur'
      ? 'Genel Müdür'
      : slot.role === 'gmy'
        ? 'GMY'
        : 'YK Üyesi';

  return (
    <article
      data-testid={`gov-seat-${slot.slotId}`}
      className={`rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 ${
        slot.assignee
          ? 'border-sky-400/30 bg-[#121D36]'
          : 'border-dashed border-white/20 bg-[#0B1222]'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${badgeTone}`}>
            {roleShort}
          </span>
          <span className="text-[11px] font-mono text-slate-400">
            {slot.assignee
              ? slot.assignee.monthlyCost > 0
                ? `${formatTRY(slot.assignee.monthlyCost)}/ay`
                : 'Kurucu'
              : 'Boş Koltuk'}
          </span>
        </div>

        <h4 className="text-xs sm:text-sm font-extrabold text-white leading-snug">
          {slot.roleTitle}
        </h4>
        <p className="text-[11px] text-slate-400 mt-0.5">{slot.departmentNote}</p>

        {slot.assignee ? (
          <div className="mt-2.5 rounded-xl border border-white/10 bg-[#0B1222] p-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-sky-300">
                {slot.assignee.name}
              </span>
              <span className="text-[10px] font-mono font-bold text-amber-300">
                {slot.assignee.experienceYears} Yıl
              </span>
            </div>
            <div className="text-[11px] text-slate-400">
              {slot.assignee.university}
            </div>
            <div className="text-[11px] font-bold text-emerald-300">
              {slot.assignee.perkLabel}
            </div>
          </div>
        ) : (
          <div className="mt-2.5 rounded-xl border border-dashed border-white/15 bg-[#090E1C] px-2.5 py-2 text-[11px] text-slate-400">
            Henüz atama yapılmadı. Aşağıdan yönetici veya üniversite uzmanı seçip atayın.
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5">
        <select
          aria-label={`${slot.roleTitle} için yönetici seç`}
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="flex-1 min-w-0 rounded-xl border border-white/15 bg-[#0B1222] px-2 py-1.5 text-[11px] font-semibold text-white"
        >
          {candidates.map((cand) => {
            const busyElsewhere =
              assignedIdsElsewhere.has(cand.id) && slot.assignee?.id !== cand.id;
            return (
              <option key={cand.id} value={cand.id} className="bg-[#0B1222] text-white">
                {cand.name} · {cand.source === 'kadro' ? 'Kadro' : cand.source === 'kurucu' ? 'Kurucu' : 'Havuz'}
                {busyElsewhere ? ' (Başka koltukta)' : ''}
              </option>
            );
          })}
        </select>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={!selectedId}
            onClick={() => onAssign(slot.slotId, selectedId)}
            className="game-btn-3d flex-1 sm:flex-none px-2.5 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-[11px] font-extrabold hover:bg-emerald-400 disabled:opacity-45 cursor-pointer whitespace-nowrap flex items-center justify-center gap-1"
          >
            <UserCheck className="w-3 h-3" />
            <span>{slot.assignee ? 'Değiştir' : 'Ata'}</span>
          </button>

          {slot.assignee && (
            <button
              type="button"
              onClick={() => onUnassign(slot.slotId)}
              aria-label={`${slot.roleTitle} koltuğunu boşalt`}
              title="Koltuktan Al"
              className="px-2 py-1.5 rounded-xl border border-white/15 bg-[#172340] text-slate-300 hover:text-rose-300 hover:border-rose-400/45 text-[11px] cursor-pointer flex items-center justify-center"
            >
              <UserMinus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function BankGovernanceModal({
  state,
  isPremium = false,
  onClose,
  onAssignSeat,
  onUnassignSeat,
  onAutoFillSeats,
  onOpenFullTour,
  onJumpToHr,
  onOpenLeaderboard,
  onSignAgreement,
  onTerminateAgreement,
}: BankGovernanceModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('own_board');
  const [selectedRivalIdx, setSelectedRivalIdx] = useState(0);
  const [dossierTarget, setDossierTarget] = useState<{
    target: SignatureDossierTarget;
    existing: BankPartnershipAgreement | null;
  } | null>(null);

  const safeState = ensureGovernanceDefaults(state);
  const allAgreements = (safeState.signedAgreements ?? []) as BankPartnershipAgreement[];
  const activeAgreements = allAgreements.filter((a) => a.status === 'aktif');
  const slots = safeState.governanceSlots ?? [];
  const candidates = getGovernanceCandidatePool(safeState);
  const bonuses = getGovernanceBonuses(safeState);

  const gmSlots = slots.filter((s) => s.role === 'genel_mudur');
  const gmySlots = slots.filter((s) => s.role === 'gmy');
  const boardSlots = slots.filter((s) => s.role === 'yonetim_kurulu');

  const assignedIdsSet = new Set(
    slots.map((s) => s.assignee?.id).filter((id): id is string => Boolean(id))
  );

  const rival = RIVAL_BANK_GOVERNANCE[selectedRivalIdx] ?? RIVAL_BANK_GOVERNANCE[0];
  const rivalActiveAgreement =
    activeAgreements.find((a) => a.partnerName === rival.bankName) ?? null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Banka Tanıtımı ve Yönetim Kurulu Merkezi"
      data-testid="governance-modal"
      className="fixed inset-0 z-50 bg-[#050814]/80 flex items-center justify-center p-2 sm:p-4"
    >
      <div className="game-panel max-w-5xl w-full max-h-[92dvh] rounded-2xl border-sky-400/35 bg-[#0D1528] shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-[#0B1222] border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <svg viewBox="0 0 28 28" className="w-9 h-9 shrink-0" aria-hidden="true">
              <rect x="1" y="1" width="26" height="26" rx="7" fill="#0D223B" stroke="#34D399" strokeWidth="1.5" />
              <line x1="14" y1="6" x2="14" y2="22" stroke="#FFFFFF" strokeWidth="1.8" />
              <line x1="8" y1="10" x2="20" y2="10" stroke="#34D399" strokeWidth="1.8" />
              <path d="M8 10 L5.5 16 L10.5 16 Z" fill="none" stroke="#FBBF24" strokeWidth="1.4" />
              <path d="M20 10 L17.5 16 L22.5 16 Z" fill="none" stroke="#FBBF24" strokeWidth="1.4" />
            </svg>
            <div className="min-w-0">
              <h2
                className="text-base sm:text-lg font-extrabold text-white truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {safeState.bankName} · Tanıtım &amp; Yönetim Kurulu
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                1 Genel Müdür · 5 Genel Müdür Yardımcısı · 10 Yönetim Kurulu Üyesi ({bonuses.totalFilled}/{bonuses.totalSeats} Atandı)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Yönetim kurulu penceresini kapat"
            data-testid="governance-close-btn"
            className="h-9 w-9 rounded-xl border border-white/15 bg-[#172340] hover:bg-[#1E2E52] flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="shrink-0 px-4 sm:px-6 py-2.5 bg-[#0B1222] border-b border-white/10 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('own_board')}
            data-testid="gov-tab-own"
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-colors ${
              activeTab === 'own_board'
                ? 'bg-sky-400 text-slate-950'
                : 'bg-[#172340] text-slate-300 hover:bg-[#1E2E52]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Bankamın Yönetim Kurulu ({bonuses.totalFilled}/16)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('rivals')}
            data-testid="gov-tab-rivals"
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-colors ${
              activeTab === 'rivals'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-[#172340] text-slate-300 hover:bg-[#1E2E52]'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Başlangıç İş Birliği</span>
            <span
              title="Başlangıç iş birliği için yapay zeka kurumlar"
              className={`px-1 py-0.2 rounded text-[9px] font-medium tracking-wider leading-tight border ${
                activeTab === 'rivals'
                  ? 'border-slate-950/25 bg-slate-950/10 text-slate-900'
                  : 'border-white/15 bg-white/[0.04] text-slate-400'
              }`}
            >
              AI
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('intro')}
            data-testid="gov-tab-intro"
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-colors ${
              activeTab === 'intro'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/25'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Tanıtım</span>
          </button>

          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLeaderboard();
              }}
              data-testid="gov-open-leaderboard-btn"
              className="px-3.5 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer flex items-center gap-1.5 transition-colors bg-amber-500/15 border border-amber-400/40 text-amber-200 hover:bg-amber-500/25"
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Dünya Sıralaması</span>
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5">
          {activeTab === 'intro' && (
            <div className="space-y-4">
              <div className="game-panel rounded-2xl border-emerald-400/35 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Kurumsal Banka Tanıtımı · 1 Ocak 2026
                  </span>
                  <span className="font-mono text-xs font-bold text-amber-300">
                    Kredi Derecesi: {safeState.rating}
                  </span>
                </div>
                <h3
                  className="text-lg sm:text-xl font-extrabold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {safeState.bankName} — Gerçek Katılım Bankası İşletimi
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {BANK_MAIN_PURPOSE} Bankanız gerçek bir katılım bankası organizasyonuyla yönetilir: en üstte{' '}
                  <strong className="text-white">1 Genel Müdür</strong>, operasyonları yürüten{' '}
                  <strong className="text-white">5 Genel Müdür Yardımcısı (GMY)</strong> ve stratejik kararları denetleyen{' '}
                  <strong className="text-white">10 Yönetim Kurulu Üyesi</strong> ile toplam 16 kişilik üst yönetim yapısına sahiptir.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
                  <div className="rounded-xl border border-white/10 bg-[#0B1222] p-3">
                    <div className="font-bold text-sky-300">1 Genel Müdür + 5 GMY</div>
                    <p className="text-slate-400 mt-1">
                      Hazine, Murabaha Kredi, Şube Ağı, İKA Risk ve İhale birimlerine doğrudan lider atayın.
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#0B1222] p-3">
                    <div className="font-bold text-amber-300">10 Yönetim Kurulu Üyesi</div>
                    <p className="text-slate-400 mt-1">
                      Denetim, kredi, danışma, şehircilik ve enerji komitelerini doldurarak bankayı güçlendirin.
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#0B1222] p-3">
                    <div className="font-bold text-emerald-300">Üniversite &amp; Kadro Terfisi</div>
                    <p className="text-slate-400 mt-1">
                      6. Kadro masasından işe aldığınız üniversite mezunlarını GMY veya Yönetim Kurulu üyesi olarak atayabilirsiniz.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={onOpenFullTour}
                    className="game-btn-3d px-4 py-2 rounded-xl bg-emerald-500 border-b-2 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer flex items-center gap-1.5"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>11 Masalı Seçenekli Oyun Tanıtımını Aç</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('own_board')}
                    className="game-btn-3d px-4 py-2 rounded-xl border border-sky-400/35 bg-[#172340] text-sky-200 text-xs font-bold hover:bg-[#1E2E52] cursor-pointer"
                  >
                    Yönetim Kuruluna Geç &amp; Atama Yap
                  </button>
                </div>
              </div>

              <div className="game-panel rounded-2xl p-4">
                <h4 className="text-xs font-bold text-slate-200 mb-2.5 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-emerald-400" />
                  <span>Aktif Yönetim Kurulu Katkıları ({bonuses.totalFilled}/16 Koltuk Dolu)</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 p-2.5">
                    <div className="text-[11px] text-emerald-300">Ticari Kâr Bonusu</div>
                    <div className="font-mono font-bold text-sm text-white">+%{bonuses.profitBoostPct}</div>
                  </div>
                  <div className="rounded-xl bg-sky-500/15 border border-sky-400/35 p-2.5">
                    <div className="text-[11px] text-sky-300">İKA Uyum Kalkanı</div>
                    <div className="font-mono font-bold text-sm text-white">+%{bonuses.ikaShieldPct}</div>
                  </div>
                  <div className="rounded-xl bg-amber-500/15 border border-amber-400/35 p-2.5">
                    <div className="text-[11px] text-amber-300">Risk Kontrolü</div>
                    <div className="font-mono font-bold text-sm text-white">-%{bonuses.riskControlPct}</div>
                  </div>
                  <div className="rounded-xl bg-[#0B1222] border border-white/10 p-2.5">
                    <div className="text-[11px] text-slate-400">İhale Maliyet Avantajı</div>
                    <div className="font-mono font-bold text-sm text-white">-%{bonuses.tenderDiscountPct}</div>
                  </div>
                  <div className="rounded-xl bg-[#0B1222] border border-white/10 p-2.5 col-span-2 sm:col-span-1">
                    <div className="text-[11px] text-slate-400">Mevduat Güveni</div>
                    <div className="font-mono font-bold text-sm text-white">+%{bonuses.depositTrustPct}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'own_board' && (
            <div className="space-y-5">
              {/* Bonus & Action Bar */}
              <div className="game-panel rounded-2xl border-sky-400/25 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-extrabold text-sky-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>
                      Kurul Durumu: {bonuses.gmFilled}/1 Genel Müdür · {bonuses.gmyFilled}/5 GMY · {bonuses.boardFilled}/10 Yönetim Kurulu
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Aktif Yönetim Katkısı: <strong className="text-emerald-300">+%{bonuses.profitBoostPct} Kâr</strong> ·{' '}
                    <strong className="text-sky-300">+%{bonuses.ikaShieldPct} İKA</strong> ·{' '}
                    <strong className="text-amber-300">-%{bonuses.riskControlPct} Risk</strong> · Kurul Gideri:{' '}
                    <span className="font-mono font-bold text-white">
                      {formatTRY(bonuses.monthlyGovernanceCost)}/ay
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onJumpToHr}
                    className="game-btn-3d px-3 py-1.5 rounded-xl border border-white/15 bg-[#172340] text-xs font-bold text-slate-200 hover:bg-[#1E2E52] cursor-pointer"
                  >
                    6. Kadro (Üniversiteler)
                  </button>
                  {bonuses.totalFilled < bonuses.totalSeats && (
                    <button
                      type="button"
                      data-testid="gov-autofill-btn"
                      onClick={onAutoFillSeats}
                      className={`game-btn-3d px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer flex items-center gap-1.5 ${
                        isPremium
                          ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                          : 'bg-amber-500/15 border border-amber-400/45 text-amber-200 hover:bg-amber-500/25'
                      }`}
                    >
                      {isPremium ? (
                        <Sparkles className="w-3.5 h-3.5" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                      <span>Boş Koltukları Otomatik Ata</span>
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/20 text-[10px] font-bold">
                        <Crown className="w-2.5 h-2.5" />
                        VIP
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* 1 Genel Müdür */}
              <section className="space-y-2">
                <h3 className="text-xs sm:text-sm font-extrabold text-sky-300 uppercase tracking-wide">
                  1. Genel Müdür (1 Koltuk)
                </h3>
                <div className="grid grid-cols-1 gap-3">
                  {gmSlots.map((slot) => (
                    <GovernanceSeatCard
                      key={slot.slotId}
                      slot={slot}
                      candidates={candidates}
                      assignedIdsElsewhere={assignedIdsSet}
                      onAssign={onAssignSeat}
                      onUnassign={onUnassignSeat}
                    />
                  ))}
                </div>
              </section>

              {/* 5 Genel Müdür Yardımcısı */}
              <section className="space-y-2">
                <h3 className="text-xs sm:text-sm font-extrabold text-emerald-300 uppercase tracking-wide">
                  2. Genel Müdür Yardımcıları (5 Koltuk)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {gmySlots.map((slot) => (
                    <GovernanceSeatCard
                      key={slot.slotId}
                      slot={slot}
                      candidates={candidates}
                      assignedIdsElsewhere={assignedIdsSet}
                      onAssign={onAssignSeat}
                      onUnassign={onUnassignSeat}
                    />
                  ))}
                </div>
              </section>

              {/* 10 Yönetim Kurulu Üyesi */}
              <section className="space-y-2">
                <h3 className="text-xs sm:text-sm font-extrabold text-amber-300 uppercase tracking-wide">
                  3. Yönetim Kurulu Üyeleri (10 Koltuk)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {boardSlots.map((slot) => (
                    <GovernanceSeatCard
                      key={slot.slotId}
                      slot={slot}
                      candidates={candidates}
                      assignedIdsElsewhere={assignedIdsSet}
                      onAssign={onAssignSeat}
                      onUnassign={onUnassignSeat}
                    />
                  ))}
                </div>
              </section>
            </div>
          )}

          {activeTab === 'rivals' && (
            <div className="space-y-4">
              {/* Calm AI Starter Partner Clarification */}
              <div className="rounded-xl border border-white/10 bg-[#0B1222] px-3.5 py-2.5 text-[11px] text-slate-300 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Bu 3 kurum yalnızca <strong className="text-slate-100">oyunun başında iş birliği</strong> amacıyla sunulan örnek bankalardır; gerçek sıralamada yer almazlar. Gerçek kullanıcıların kurulları için <strong className="text-sky-300">Dünya Sıralaması</strong>na göz atabilirsiniz.
                </span>
                {onOpenLeaderboard && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLeaderboard();
                    }}
                    className="text-sky-300 hover:text-white font-bold cursor-pointer whitespace-nowrap"
                  >
                    Gerçek Bankalar →
                  </button>
                )}
              </div>

              {/* Starter AI Partner Selector */}
              <div className="flex flex-wrap items-center gap-2">
                {RIVAL_BANK_GOVERNANCE.map((r, idx) => (
                  <button
                    key={r.bankName}
                    type="button"
                    data-testid={`rival-bank-btn-${idx}`}
                    onClick={() => setSelectedRivalIdx(idx)}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors inline-flex items-center gap-1.5 ${
                      selectedRivalIdx === idx
                        ? 'bg-amber-400 border-amber-400 text-slate-950'
                        : 'bg-[#121D36] border-white/15 text-slate-200 hover:bg-[#1A2848]'
                    }`}
                  >
                    <span>{r.bankName}</span>
                    <span
                      title="Başlangıç iş birliği için yapay zeka kurum"
                      className={`px-1 py-0.5 rounded text-[9px] font-medium leading-none border ${
                        selectedRivalIdx === idx
                          ? 'border-slate-950/25 bg-slate-950/10 text-slate-900'
                          : 'border-white/15 bg-white/[0.04] text-slate-400'
                      }`}
                    >
                      AI
                    </span>
                    <span className="opacity-70 font-mono text-[10px]">({r.rating})</span>
                  </button>
                ))}
              </div>

              {/* Active Signed Partnership Dossiers */}
              {activeAgreements.length > 0 && (
                <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-extrabold text-emerald-200 inline-flex items-center gap-1.5">
                      <FileSignature className="w-3.5 h-3.5" />
                      <span>İmzalı İş Birliği Dosyaları ({activeAgreements.length})</span>
                    </span>
                    <span className="text-[11px] text-emerald-300/80">
                      İncelemek veya anlaşmayı bozmak için dosyaya dokunun
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeAgreements.map((agr) => (
                      <button
                        key={agr.id}
                        type="button"
                        onClick={() =>
                          setDossierTarget({
                            target: {
                              partnerId: agr.partnerId,
                              partnerName: agr.partnerName,
                              isAiStarter: agr.isAiStarter,
                              defaultScope: agr.scope,
                            },
                            existing: agr,
                          })
                        }
                        className="px-3 py-1.5 rounded-xl border border-emerald-400/35 bg-[#0D1A2B] hover:bg-[#13263E] text-xs font-bold text-white cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <FileSignature className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        <span>{agr.partnerName}</span>
                        {agr.isAiStarter && (
                          <span className="px-1 py-0.5 rounded border border-white/15 bg-white/[0.04] text-[9px] text-slate-400 leading-none">
                            AI
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-emerald-300">
                          {agr.protocolNo}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Selected Starter Partner Overview */}
              <div className="game-panel rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-extrabold text-white">{rival.bankName}</h3>
                      <span
                        data-testid="starter-ai-partner-badge"
                        title="Başlangıç iş birliği için yapay zeka kurum"
                        className="px-1.5 py-0.5 rounded border border-white/15 bg-white/[0.04] text-[10px] font-medium text-slate-400 tracking-wide leading-none"
                      >
                        AI
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {rival.tagline} · Başlangıç iş birliği kurumu
                    </p>
                  </div>
                  <div className="text-right text-xs">
                    <span className="font-mono font-bold text-amber-300 block">
                      Derece: {rival.rating}
                    </span>
                    <span className="text-slate-400">{rival.hqCity}</span>
                  </div>
                </div>

                {/* Sign / View / Cancel Agreement Dossier Actions */}
                <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-slate-300">
                    {rivalActiveAgreement ? (
                      <span className="text-emerald-300 font-bold inline-flex items-center gap-1.5">
                        <FileSignature className="w-3.5 h-3.5" />
                        <span>
                          Aktif Dosya: {rivalActiveAgreement.protocolNo} · {rivalActiveAgreement.scopeLabel}
                        </span>
                      </span>
                    ) : (
                      <span>
                        Bu kurumla resmi iş birliği protokolü imzalayıp arşivleyebilirsiniz.
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {rivalActiveAgreement ? (
                      <button
                        type="button"
                        data-testid="open-signed-dossier-btn"
                        onClick={() =>
                          setDossierTarget({
                            target: {
                              partnerId: rivalActiveAgreement.partnerId,
                              partnerName: rival.bankName,
                              isAiStarter: true,
                              defaultScope: rivalActiveAgreement.scope,
                            },
                            existing: rivalActiveAgreement,
                          })
                        }
                        className="px-3.5 py-2 rounded-xl border border-rose-400/45 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <FileX2 className="w-3.5 h-3.5" />
                        <span>Dosyayı Gör / Anlaşmayı Boz</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid="open-sign-dossier-btn"
                        onClick={() =>
                          setDossierTarget({
                            target: {
                              partnerId: `ai-${selectedRivalIdx}`,
                              partnerName: rival.bankName,
                              isAiStarter: true,
                              defaultScope: 'likidite',
                            },
                            existing: null,
                          })
                        }
                        className="game-btn-3d px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 text-xs font-extrabold hover:brightness-105 cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <FileSignature className="w-3.5 h-3.5" />
                        <span>İş Birliği Dosyası İmzala</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Rival GM (1) */}
              <section className="space-y-2">
                <h4 className="text-xs font-extrabold uppercase tracking-wide text-sky-300">
                  Genel Müdür (1 Kişi)
                </h4>
                <div className="game-panel rounded-2xl p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-white">
                      {rival.generalManager.name}
                    </span>
                    <span className="font-mono text-xs text-emerald-300 font-bold">
                      {rival.generalManager.experienceYears} Yıl Tecrübe
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    {rival.generalManager.title} · {rival.generalManager.university}
                  </div>
                  <div className="text-xs font-bold text-sky-300 mt-1">
                    {rival.generalManager.perkLabel}
                  </div>
                </div>
              </section>

              {/* Rival GMYs (5) */}
              <section className="space-y-2">
                <h4 className="text-xs font-extrabold uppercase tracking-wide text-emerald-300">
                  Genel Müdür Yardımcıları ({rival.deputyManagers.length} Kişi)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {rival.deputyManagers.map((gmy) => (
                    <div
                      key={gmy.id}
                      className="game-panel rounded-2xl p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-white">{gmy.name}</span>
                        <span className="font-mono text-[11px] text-emerald-300">
                          {gmy.experienceYears} Yıl
                        </span>
                      </div>
                      <div className="font-bold text-sky-300">{gmy.title}</div>
                      <div className="text-slate-400">
                        {gmy.university} · {gmy.perkLabel}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Rival Board Members (10) */}
              <section className="space-y-2">
                <h4 className="text-xs font-extrabold uppercase tracking-wide text-amber-300">
                  Yönetim Kurulu Üyeleri ({rival.boardMembers.length} Üye)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {rival.boardMembers.map((member, idx) => (
                    <div
                      key={member.id}
                      className="game-panel rounded-2xl p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-white">
                          {idx + 1}. {member.name}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {member.experienceYears} Yıl
                        </span>
                      </div>
                      <div className="font-bold text-amber-300">{member.title}</div>
                      <div className="text-slate-400">
                        {member.university} · {member.perkLabel}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>

      {dossierTarget && (
        <SignatureDossierModal
          bankName={safeState.bankName}
          founderName={safeState.founderName}
          currentMonth={safeState.month}
          target={dossierTarget.target}
          existingAgreement={dossierTarget.existing}
          onClose={() => setDossierTarget(null)}
          onSign={(payload) => onSignAgreement?.(payload)}
          onTerminate={(agreementId, reason) =>
            onTerminateAgreement?.(agreementId, reason)
          }
        />
      )}
    </div>
  );
}
