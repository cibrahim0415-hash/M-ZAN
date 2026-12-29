import { useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  CheckCircle2,
  Crown,
  FileSignature,
  FileX2,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { formatTRY } from '../game/rules';
import {
  DEFAULT_GOVERNANCE_RULES,
  formatRelativeTimeTr,
  getRatingTheme,
  SALARY_POLICY_LABELS,
  TRAINING_LEVEL_LABELS,
  WORK_MODEL_LABELS,
  type AgreementScope,
  type BankGovernanceRules,
  type BankPartnershipAgreement,
  type PublicBoardMember,
  type RecruitmentOfferInput,
} from '../game/worldSocial';
import { SignatureDossierModal } from './SignatureDossierModal';
import type { MergedLeaderboardRow } from './WorldLeaderboard';

interface BankBoardInspectModalProps {
  bank: MergedLeaderboardRow;
  currentPlayerId: string;
  currentBankName: string;
  currentFounderName: string;
  currentCash: number;
  currentMonth?: number;
  currentOwnRules: BankGovernanceRules;
  activeAgreement?: BankPartnershipAgreement | null;
  onClose: () => void;
  onSaveOwnRules?: (rules: BankGovernanceRules) => void;
  onSignAgreement?: (payload: {
    partnerId: string;
    partnerName: string;
    isAiStarter: boolean;
    scope: AgreementScope;
    signatureDataUrl?: string;
    customNote?: string;
  }) => void;
  onTerminateAgreement?: (agreementId: string, reason: string) => void;
  onSendOffer: (
    input: RecruitmentOfferInput
  ) => Promise<{ ok: boolean; error?: string }>;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'BK';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function BankBoardInspectModal({
  bank,
  currentPlayerId,
  currentBankName,
  currentFounderName,
  currentCash,
  currentMonth = 1,
  currentOwnRules,
  activeAgreement = null,
  onClose,
  onSaveOwnRules,
  onSignAgreement,
  onTerminateAgreement,
  onSendOffer,
}: BankBoardInspectModalProps) {
  const ratingTheme = getRatingTheme(bank.rating);
  const members: PublicBoardMember[] =
    bank.boardMembers && bank.boardMembers.length > 0
      ? bank.boardMembers
      : [
          {
            slotId: 'founder-default',
            role: 'genel_mudur',
            roleTitle: 'Kurucu Genel Müdür',
            name: bank.founderName || 'Kurucu',
            university: 'Kurucu Ortak',
            experienceYears: Math.max(4, bank.branchesCount + 3),
            perkLabel: 'Banka kurucu liderliği ve stratejik yönetim',
          },
        ];

  const gmMembers = members.filter((m) => m.role === 'genel_mudur');
  const gmyMembers = members.filter((m) => m.role === 'gmy');
  const ykMembers = members.filter((m) => m.role === 'yonetim_kurulu');

  const rules: BankGovernanceRules = bank.governanceRules ?? DEFAULT_GOVERNANCE_RULES;

  const [tab, setTab] = useState<'board' | 'rules' | 'offer'>('board');
  const [showDossier, setShowDossier] = useState(false);
  const [offerKind, setOfferKind] = useState<'transfer' | 'consultation'>('transfer');
  const [selectedMemberIdx, setSelectedMemberIdx] = useState(0);
  const [monthlySalary, setMonthlySalary] = useState('145000');
  const [transferBonus, setTransferBonus] = useState('250000');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  // Editable rules state when inspecting own bank
  const [draftRules, setDraftRules] = useState<BankGovernanceRules>(currentOwnRules);
  const [rulesSaved, setRulesSaved] = useState(false);

  const selectedMember = members[selectedMemberIdx] ?? members[0];

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    const res = await onSendOffer({
      fromPlayerId: currentPlayerId,
      fromBankName: currentBankName,
      fromFounderName: currentFounderName,
      toPlayerId: bank.id,
      toBankName: bank.name,
      kind: offerKind,
      targetRole: selectedMember?.roleTitle ?? 'Uzman Bankacı',
      targetMemberName: selectedMember?.name ?? bank.founderName,
      monthlySalary: Number(monthlySalary) || 0,
      transferBonus: Number(transferBonus) || 0,
      message,
    });
    setSubmitting(false);
    if (res.ok) {
      setFeedback({
        tone: 'ok',
        text:
          offerKind === 'transfer'
            ? `${bank.name} yönetimine işçi alımı / transfer teklifiniz iletildi.`
            : `${bank.name} yönetimine görüşme mesajınız gönderildi.`,
      });
      setMessage('');
    } else {
      setFeedback({ tone: 'err', text: res.error ?? 'Teklif gönderilemedi.' });
    }
  };

  const handleSaveRules = () => {
    if (!onSaveOwnRules) return;
    onSaveOwnRules(draftRules);
    setRulesSaved(true);
    window.setTimeout(() => setRulesSaved(false), 2400);
  };

  const avatarGradient = bank.isPlayer
    ? 'from-emerald-400 via-teal-500 to-cyan-600'
    : bank.isPremium
      ? 'from-amber-400 via-orange-500 to-rose-500'
      : 'from-sky-400 via-blue-500 to-indigo-600';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${bank.name} Yönetim Kurulu`}
      data-testid="bank-board-inspect-modal"
      className="fixed inset-0 z-[80] bg-[#040712]/90 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88dvh] rounded-t-3xl sm:rounded-3xl bg-[#0E172B] border border-sky-400/35 shadow-[0_20px_60px_rgba(2,6,23,0.9)] flex flex-col overflow-hidden text-white animate-tab-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Colorful Hero Banner */}
        <div className="shrink-0 relative overflow-hidden bg-[radial-gradient(circle_at_90%_12%,rgba(56,189,248,0.22),transparent_44%),radial-gradient(circle_at_8%_95%,rgba(16,185,129,0.18),transparent_45%),linear-gradient(125deg,#12203F_0%,#0F1B35_55%,#1A1633_100%)] px-4 sm:px-6 pt-4 pb-4 border-b border-white/10">

          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${avatarGradient} text-slate-950 font-black text-base flex items-center justify-center shadow-lg shrink-0`}
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {getInitials(bank.name)}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300 hover:text-white cursor-pointer mr-1"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    <span>Sıralamaya dön</span>
                  </button>
                  <span className="text-slate-500">·</span>
                  <span className="text-[11px] text-slate-300 font-mono">
                    #{bank.rank ?? '-'} Sıra
                  </span>
                </div>
                <div className="flex items-center gap-2 min-w-0 mt-0.5">
                  <h2
                    className="text-lg sm:text-xl font-extrabold text-white truncate"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {bank.name}
                  </h2>
                  {bank.isPremium && (
                    <Crown className="w-4 h-4 text-amber-300 shrink-0" aria-label="VIP Banka" />
                  )}
                  {bank.isPlayer && (
                    <span className="text-[11px] font-bold text-emerald-300 whitespace-nowrap">
                      (Bankanız)
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                  <span>{bank.founderName}</span>
                  <span aria-hidden="true">·</span>
                  {bank.isOnlineNow ? (
                    <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                      <Wifi className="w-3 h-3" />
                      Çevrimiçi
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <WifiOff className="w-3 h-3" />
                      {formatRelativeTimeTr(bank.updatedAt)}
                    </span>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-sky-300">{bank.branchesCount} şube</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Banka profilini kapat"
              data-testid="bank-inspect-close-btn"
              className="h-9 w-9 rounded-xl border border-white/15 bg-[#172340] hover:bg-[#1E2E52] flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Numeric Strip */}
          <div className="relative grid grid-cols-3 gap-2 mt-3.5 text-xs">
            <div className="rounded-xl bg-[#0A1120]/80 border border-white/10 px-3 py-2">
              <div className="text-[10px] text-slate-400">Varlık Gücü</div>
              <div className="font-mono font-extrabold text-emerald-300 tabular-nums truncate">
                {formatTRY(bank.assetScore)}
              </div>
            </div>
            <div className={`rounded-xl border px-3 py-2 ${ratingTheme.bg} ${ratingTheme.border}`}>
              <div className="text-[10px] text-slate-300">Kredi Derecesi</div>
              <div className={`font-mono font-extrabold tabular-nums ${ratingTheme.text}`}>
                {bank.rating} · {ratingTheme.label}
              </div>
            </div>
            <div className="rounded-xl bg-[#0A1120]/80 border border-white/10 px-3 py-2">
              <div className="text-[10px] text-slate-400">Kurul Üyesi</div>
              <div className="font-mono font-extrabold text-sky-300 tabular-nums">
                {members.length} kişi
              </div>
            </div>
          </div>

          {/* Sub Tabs */}
          <div className="relative flex flex-wrap items-center gap-1.5 mt-3.5">
            <button
              type="button"
              data-testid="inspect-tab-board"
              onClick={() => setTab('board')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                tab === 'board'
                  ? 'bg-sky-400 text-slate-950'
                  : 'bg-[#172340] text-slate-200 hover:bg-[#1E2E52]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Yönetim Kurulu ({members.length})</span>
            </button>
            <button
              type="button"
              data-testid="inspect-tab-rules"
              onClick={() => setTab('rules')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                tab === 'rules'
                  ? 'bg-violet-400 text-slate-950'
                  : 'bg-[#172340] text-slate-200 hover:bg-[#1E2E52]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{bank.isPlayer ? 'Yönetim Kurallarım' : 'Yönetim Kuralları'}</span>
            </button>
            {!bank.isPlayer && (
              <>
                <button
                  type="button"
                  data-testid="inspect-tab-offer"
                  onClick={() => setTab('offer')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    tab === 'offer'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Görüş &amp; İşçi Teklifi</span>
                </button>
                <button
                  type="button"
                  data-testid="inspect-sign-dossier-btn"
                  onClick={() => setShowDossier(true)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    activeAgreement
                      ? 'bg-rose-500/15 border border-rose-400/45 text-rose-200 hover:bg-rose-500/25'
                      : 'bg-amber-400/20 border border-amber-400/45 text-amber-200 hover:bg-amber-400/30'
                  }`}
                >
                  {activeAgreement ? (
                    <>
                      <FileX2 className="w-3.5 h-3.5" />
                      <span>Dosyayı Gör / Boz</span>
                    </>
                  ) : (
                    <>
                      <FileSignature className="w-3.5 h-3.5" />
                      <span>İmza Dosyası</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {tab === 'board' && (
            <div className="space-y-4" data-testid="inspect-board-list">
              {[
                { label: 'Genel Müdür', items: gmMembers, tone: 'text-sky-300' },
                { label: 'Genel Müdür Yardımcıları', items: gmyMembers, tone: 'text-emerald-300' },
                { label: 'Yönetim Kurulu Üyeleri', items: ykMembers, tone: 'text-amber-300' },
              ]
                .filter((g) => g.items.length > 0)
                .map((group) => (
                  <section key={group.label} className="space-y-2">
                    <h3 className={`text-xs font-extrabold tracking-wide ${group.tone}`}>
                      {group.label} ({group.items.length})
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {group.items.map((m) => (
                        <article
                          key={m.slotId}
                          className="rounded-2xl border border-white/10 bg-[#121D36] p-3 flex flex-col justify-between gap-2"
                        >
                          <div className="flex items-start gap-2.5">
                            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500/30 to-indigo-500/30 border border-white/15 flex items-center justify-center text-xs font-extrabold text-white shrink-0">
                              {getInitials(m.name)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs sm:text-sm font-extrabold text-white truncate">
                                  {m.name}
                                </span>
                                <span className="text-[10px] font-mono text-amber-300 whitespace-nowrap shrink-0">
                                  {m.experienceYears} yıl
                                </span>
                              </div>
                              <div className="text-[11px] font-semibold text-sky-300 truncate">
                                {m.roleTitle}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                {m.university}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                            <span className="text-[11px] text-emerald-300 truncate">
                              {m.perkLabel}
                            </span>
                            {!bank.isPlayer && (
                              <button
                                type="button"
                                onClick={() => {
                                  const idx = members.findIndex((x) => x.slotId === m.slotId);
                                  setSelectedMemberIdx(idx >= 0 ? idx : 0);
                                  setOfferKind('transfer');
                                  setTab('offer');
                                }}
                                className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/35 hover:bg-emerald-500/25 text-emerald-200 text-[10px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                              >
                                Teklif Et
                              </button>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                ))}
            </div>
          )}

          {tab === 'rules' && (
            <div className="space-y-4" data-testid="inspect-rules-panel">
              {!bank.isPlayer ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-2xl border border-white/10 bg-[#121D36] p-3.5">
                      <div className="text-slate-400">Maaş &amp; Ücret Politikası</div>
                      <div className="text-sm font-extrabold text-white mt-1">
                        {SALARY_POLICY_LABELS[rules.salaryPolicy]}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-[#121D36] p-3.5">
                      <div className="text-slate-400">Çalışan Kâr Payı</div>
                      <div className="text-sm font-extrabold text-emerald-300 font-mono mt-1">
                        %{rules.profitSharePct}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-[#121D36] p-3.5">
                      <div className="text-slate-400">Çalışma Düzeni</div>
                      <div className="text-sm font-extrabold text-sky-300 mt-1">
                        {WORK_MODEL_LABELS[rules.workModel]}
                      </div>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-[#121D36] p-3.5">
                      <div className="text-slate-400">Eğitim &amp; Gelişim</div>
                      <div className="text-sm font-extrabold text-amber-300 mt-1">
                        {TRAINING_LEVEL_LABELS[rules.trainingLevel]}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-violet-400/30 bg-violet-500/10 p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-violet-200 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5" />
                        <span>Kurum Kültürü &amp; Yönetim Prensipleri</span>
                      </span>
                      <span
                        className={`font-bold ${
                          rules.openToTransfers ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {rules.openToTransfers ? 'Transfer Görüşmelerine Açık' : 'Kapalı / Seçici'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                      {rules.cultureNote}
                    </p>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setOfferKind('consultation');
                        setTab('offer');
                      }}
                      className="game-btn-3d px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer flex items-center gap-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Bu Bankayla Görüş &amp; Teklif Gönder</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-3.5 text-xs">
                  <p className="text-slate-300">
                    Burada belirlediğiniz yönetim kuralları <strong>Dünya Sıralaması</strong>ndaki diğer gerçek oyuncular tarafından görülür ve işçi alımı / iş birliği tekliflerinde esas alınır.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="font-bold text-slate-200">Maaş Politikası</span>
                      <select
                        value={draftRules.salaryPolicy}
                        onChange={(e) =>
                          setDraftRules((prev) => ({
                            ...prev,
                            salaryPolicy: e.target.value as BankGovernanceRules['salaryPolicy'],
                          }))
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#0A1120] px-3 py-2 text-white font-semibold"
                      >
                        <option value="rekabetci">Piyasa Üstü Maaş</option>
                        <option value="dengeli">Dengeli Sabit Maaş</option>
                        <option value="prim_odakli">Yüksek Performans Primi</option>
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <span className="font-bold text-slate-200">Çalışan Kâr Payı (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={40}
                        value={draftRules.profitSharePct}
                        onChange={(e) =>
                          setDraftRules((prev) => ({
                            ...prev,
                            profitSharePct: Math.max(0, Math.min(40, Number(e.target.value) || 0)),
                          }))
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#0A1120] px-3 py-2 text-white font-mono"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="font-bold text-slate-200">Çalışma Düzeni</span>
                      <select
                        value={draftRules.workModel}
                        onChange={(e) =>
                          setDraftRules((prev) => ({
                            ...prev,
                            workModel: e.target.value as BankGovernanceRules['workModel'],
                          }))
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#0A1120] px-3 py-2 text-white font-semibold"
                      >
                        <option value="ofis">Merkez Ofis</option>
                        <option value="hibrit">Hibrit Çalışma</option>
                        <option value="esnek">Esnek Mesai</option>
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <span className="font-bold text-slate-200">Eğitim Seviyesi</span>
                      <select
                        value={draftRules.trainingLevel}
                        onChange={(e) =>
                          setDraftRules((prev) => ({
                            ...prev,
                            trainingLevel: e.target.value as BankGovernanceRules['trainingLevel'],
                          }))
                        }
                        className="w-full rounded-xl border border-white/15 bg-[#0A1120] px-3 py-2 text-white font-semibold"
                      >
                        <option value="temel">Temel Oryantasyon</option>
                        <option value="ileri">İleri Uzmanlık Programı</option>
                        <option value="akademi">Bankacılık Akademisi</option>
                      </select>
                    </label>
                  </div>

                  <label className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#121D36] px-3 py-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draftRules.openToTransfers}
                      onChange={(e) =>
                        setDraftRules((prev) => ({
                          ...prev,
                          openToTransfers: e.target.checked,
                        }))
                      }
                      className="accent-emerald-400"
                    />
                    <span className="font-bold text-white">
                      Diğer bankaların işçi alımı ve transfer görüşmelerine açığım
                    </span>
                  </label>

                  <label className="block space-y-1">
                    <span className="font-bold text-slate-200">Kurum Kültürü &amp; Kural Notu</span>
                    <textarea
                      rows={3}
                      maxLength={220}
                      value={draftRules.cultureNote}
                      onChange={(e) =>
                        setDraftRules((prev) => ({
                          ...prev,
                          cultureNote: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-white/15 bg-[#0A1120] px-3 py-2 text-white"
                      placeholder="Örn: Disiplinli çalışma, şeffaf kâr paylaşımı ve yüksek eğitim desteği..."
                    />
                  </label>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {rulesSaved ? (
                      <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Kurallar kaydedildi ve yayınlandı</span>
                      </span>
                    ) : (
                      <span className="text-slate-400">Online Modda tüm oyuncular anlık görür.</span>
                    )}
                    <button
                      type="button"
                      data-testid="save-own-rules-btn"
                      onClick={handleSaveRules}
                      className="game-btn-3d px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-extrabold hover:bg-emerald-400 cursor-pointer flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Kuralları Yayınla</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'offer' && !bank.isPlayer && (
            <form onSubmit={handleSubmitOffer} className="space-y-3.5 text-xs" data-testid="recruitment-offer-form">
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#0A1120] border border-white/10">
                <button
                  type="button"
                  onClick={() => setOfferKind('transfer')}
                  className={`flex-1 py-2 rounded-lg font-bold cursor-pointer flex items-center justify-center gap-1.5 transition-colors ${
                    offerKind === 'transfer'
                      ? 'bg-emerald-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>İşçi Alımı / Transfer Teklifi</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOfferKind('consultation')}
                  className={`flex-1 py-2 rounded-lg font-bold cursor-pointer flex items-center justify-center gap-1.5 transition-colors ${
                    offerKind === 'consultation'
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Yönetim Görüşmesi</span>
                </button>
              </div>

              <label className="block space-y-1">
                <span className="font-bold text-slate-200">
                  {offerKind === 'transfer' ? 'Teklif Yapılacak Yönetici / Uzman' : 'Görüşme Konusu / İlgili Birim'}
                </span>
                <select
                  value={selectedMemberIdx}
                  onChange={(e) => setSelectedMemberIdx(Number(e.target.value) || 0)}
                  className="w-full rounded-xl border border-white/15 bg-[#0A1120] px-3 py-2 text-white font-semibold"
                >
                  {members.map((m, idx) => (
                    <option key={m.slotId} value={idx} className="bg-[#0A1120] text-white">
                      {m.name} — {m.roleTitle} ({m.experienceYears} yıl)
                    </option>
                  ))}
                </select>
              </label>

              {offerKind === 'transfer' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="font-bold text-slate-200">Önerilen Aylık Maaş (₺)</span>
                    <input
                      type="number"
                      min={20000}
                      max={2000000}
                      step={5000}
                      value={monthlySalary}
                      onChange={(e) => setMonthlySalary(e.target.value)}
                      data-testid="offer-salary-input"
                      className="w-full rounded-xl border border-white/15 bg-[#0A1120] px-3 py-2 text-white font-mono"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-bold text-slate-200">
                      Bonservis / Transfer Bedeli (₺)
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={5000000}
                      step={10000}
                      value={transferBonus}
                      onChange={(e) => setTransferBonus(e.target.value)}
                      data-testid="offer-bonus-input"
                      className="w-full rounded-xl border border-white/15 bg-[#0A1120] px-3 py-2 text-white font-mono"
                    />
                    <span className="text-[10px] text-slate-400">
                      Mevcut kasanız: {formatTRY(currentCash)}
                    </span>
                  </label>
                </div>
              )}

              <label className="block space-y-1">
                <span className="font-bold text-slate-200">
                  {offerKind === 'transfer'
                    ? 'Yönetim Notu & Şartlar (İsteğe Bağlı)'
                    : 'Yönetim Kuralları / İş Birliği Mesajınız'}
                </span>
                <textarea
                  rows={3}
                  maxLength={320}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  data-testid="offer-message-input"
                  placeholder={
                    offerKind === 'transfer'
                      ? 'Örn: Kâr paylaşımı +%15 ve hibrit çalışma sunuyoruz, transfer görüşmesi bekliyoruz.'
                      : 'Örn: Yönetim kurallarınız ve ortak eğitim programları hakkında görüşmek isteriz.'
                  }
                  className="w-full rounded-xl border border-white/15 bg-[#0A1120] px-3 py-2 text-white"
                />
              </label>

              {feedback && (
                <div
                  data-testid="offer-feedback-banner"
                  className={`rounded-xl border px-3 py-2 font-bold ${
                    feedback.tone === 'ok'
                      ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                      : 'border-rose-400/45 bg-rose-500/15 text-rose-200'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTab('board')}
                  className="px-3.5 py-2 rounded-xl border border-white/15 bg-[#172340] text-slate-200 font-bold cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  data-testid="submit-offer-btn"
                  className="game-btn-3d px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {submitting
                      ? 'Gönderiliyor...'
                      : offerKind === 'transfer'
                        ? 'Transfer Teklifini Gönder'
                        : 'Görüşme Mesajını Gönder'}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {showDossier && !bank.isPlayer && (
        <SignatureDossierModal
          bankName={currentBankName}
          founderName={currentFounderName}
          currentMonth={currentMonth}
          target={{
            partnerId: bank.id,
            partnerName: bank.name,
            isAiStarter: false,
            defaultScope: activeAgreement?.scope ?? 'sendikasyon',
          }}
          existingAgreement={activeAgreement}
          onClose={() => setShowDossier(false)}
          onSign={(payload) => onSignAgreement?.(payload)}
          onTerminate={(agreementId, reason) =>
            onTerminateAgreement?.(agreementId, reason)
          }
        />
      )}
    </div>
  );
}
