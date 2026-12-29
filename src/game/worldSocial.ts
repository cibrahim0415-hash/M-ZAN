import type { GameState, GovernanceRole, PlayMode } from './types';

export const STARTER_AI_BANK_NAMES = new Set([
  'Bereket Katılım A.Ş.',
  'Anadolu Ticaret Bankası',
  'Avrasya İktisat Finans',
]);

export function isStarterAiPartnerBank(name: string): boolean {
  const clean = name.trim();
  if (!clean) return false;
  if (STARTER_AI_BANK_NAMES.has(clean)) return true;
  const lower = clean.toLowerCase();
  return (
    lower.includes('bereket katılım') ||
    lower.includes('anadolu ticaret bank') ||
    lower.includes('avrasya iktisat') ||
    lower.includes('avrasya finans')
  );
}

export interface PublicBoardMember {
  slotId: string;
  role: GovernanceRole;
  roleTitle: string;
  name: string;
  university: string;
  experienceYears: number;
  perkLabel: string;
}

export interface BankGovernanceRules {
  salaryPolicy: 'rekabetci' | 'dengeli' | 'prim_odakli';
  profitSharePct: number;
  workModel: 'hibrit' | 'ofis' | 'esnek';
  trainingLevel: 'temel' | 'ileri' | 'akademi';
  openToTransfers: boolean;
  cultureNote: string;
}

export const DEFAULT_GOVERNANCE_RULES: BankGovernanceRules = {
  salaryPolicy: 'dengeli',
  profitSharePct: 12,
  workModel: 'hibrit',
  trainingLevel: 'ileri',
  openToTransfers: true,
  cultureNote: 'Şeffaf yönetim, düzenli eğitim ve liyakate dayalı terfi esasları uygulanır.',
};

export const SALARY_POLICY_LABELS: Record<BankGovernanceRules['salaryPolicy'], string> = {
  rekabetci: 'Piyasa Üstü Maaş',
  dengeli: 'Dengeli Sabit Maaş',
  prim_odakli: 'Yüksek Performans Primi',
};

export const WORK_MODEL_LABELS: Record<BankGovernanceRules['workModel'], string> = {
  ofis: 'Merkez Ofis',
  hibrit: 'Hibrit Çalışma',
  esnek: 'Esnek Mesai',
};

export const TRAINING_LEVEL_LABELS: Record<BankGovernanceRules['trainingLevel'], string> = {
  temel: 'Temel Oryantasyon',
  ileri: 'İleri Uzmanlık Programı',
  akademi: 'Bankacılık Akademisi',
};

export function normalizeGovernanceRules(raw: unknown): BankGovernanceRules {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_GOVERNANCE_RULES };
  }
  const obj = raw as Record<string, unknown>;
  const salaryPolicy: BankGovernanceRules['salaryPolicy'] =
    obj.salaryPolicy === 'rekabetci' || obj.salaryPolicy === 'prim_odakli'
      ? obj.salaryPolicy
      : 'dengeli';
  const workModel: BankGovernanceRules['workModel'] =
    obj.workModel === 'ofis' || obj.workModel === 'esnek' ? obj.workModel : 'hibrit';
  const trainingLevel: BankGovernanceRules['trainingLevel'] =
    obj.trainingLevel === 'temel' || obj.trainingLevel === 'akademi'
      ? obj.trainingLevel
      : 'ileri';
  const rawShare = Number(obj.profitSharePct);
  const profitSharePct =
    Number.isFinite(rawShare) && rawShare >= 0 && rawShare <= 40
      ? Math.round(rawShare)
      : DEFAULT_GOVERNANCE_RULES.profitSharePct;
  const openToTransfers =
    obj.openToTransfers === undefined ? true : Boolean(obj.openToTransfers);
  const cultureNote =
    typeof obj.cultureNote === 'string' && obj.cultureNote.trim()
      ? obj.cultureNote.trim().slice(0, 220)
      : DEFAULT_GOVERNANCE_RULES.cultureNote;

  return {
    salaryPolicy,
    profitSharePct,
    workModel,
    trainingLevel,
    openToTransfers,
    cultureNote,
  };
}

export function normalizePublicBoardMembers(raw: unknown): PublicBoardMember[] {
  if (!Array.isArray(raw)) return [];
  const out: PublicBoardMember[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const name = typeof rec.name === 'string' ? rec.name.trim().slice(0, 60) : '';
    const roleTitle =
      typeof rec.roleTitle === 'string' ? rec.roleTitle.trim().slice(0, 64) : '';
    if (!name || !roleTitle) continue;
    const role: GovernanceRole =
      rec.role === 'genel_mudur' || rec.role === 'gmy' ? rec.role : 'yonetim_kurulu';
    const rawExp = Number(rec.experienceYears);
    out.push({
      slotId:
        typeof rec.slotId === 'string' && rec.slotId.trim()
          ? rec.slotId.trim().slice(0, 40)
          : `slot-${out.length}`,
      role,
      roleTitle,
      name,
      university:
        typeof rec.university === 'string' && rec.university.trim()
          ? rec.university.trim().slice(0, 56)
          : 'Belirtilmedi',
      experienceYears:
        Number.isFinite(rawExp) && rawExp >= 0 ? Math.min(60, Math.round(rawExp)) : 5,
      perkLabel:
        typeof rec.perkLabel === 'string' && rec.perkLabel.trim()
          ? rec.perkLabel.trim().slice(0, 80)
          : 'Kurumsal yönetim deneyimi',
    });
    if (out.length >= 16) break;
  }
  return out;
}

export function buildPublicBoardSnapshot(state: GameState): PublicBoardMember[] {
  const slots = state.governanceSlots ?? [];
  const filled = slots
    .filter((s) => Boolean(s.assignee))
    .map((s) => ({
      slotId: s.slotId,
      role: s.role,
      roleTitle: s.roleTitle,
      name: s.assignee!.name.slice(0, 60),
      university: (s.assignee!.university || 'Belirtilmedi').slice(0, 56),
      experienceYears: Math.max(0, Math.min(60, Math.round(s.assignee!.experienceYears || 0))),
      perkLabel: (s.assignee!.perkLabel || 'Kurumsal deneyim').slice(0, 80),
    }));
  if (filled.length > 0) return filled.slice(0, 16);

  // Fallback so every real registered bank shows at least its founder on the board
  return [
    {
      slotId: 'gm-founder',
      role: 'genel_mudur',
      roleTitle: 'Kurucu Genel Müdür',
      name: (state.founderName || 'Kurucu Genel Müdür').slice(0, 60),
      university: 'Kurucu Ortak',
      experienceYears: Math.max(1, Math.round((state.month || 1) / 3) + 5),
      perkLabel: 'Stratejik banka yönetimi ve sermaye liderliği',
    },
  ];
}

export interface RecruitmentOffer {
  id: string;
  fromPlayerId: string;
  fromBankName: string;
  fromFounderName: string;
  toPlayerId: string;
  toBankName: string;
  targetRole: string;
  targetMemberName: string;
  monthlySalary: number;
  transferBonus: number;
  message: string;
  kind: 'transfer' | 'consultation';
  status: 'pending' | 'accepted' | 'declined';
  replyMessage?: string;
  createdAt: number;
  updatedAt: number;
}

export interface RecruitmentOfferInput {
  fromPlayerId: string;
  fromBankName: string;
  fromFounderName: string;
  toPlayerId: string;
  toBankName: string;
  kind: 'transfer' | 'consultation';
  targetRole: string;
  targetMemberName: string;
  monthlySalary: number;
  transferBonus: number;
  message: string;
}

export function validateRecruitmentOfferInput(
  input: RecruitmentOfferInput
): { ok: true; sanitized: RecruitmentOfferInput } | { ok: false; error: string } {
  const fromId = input.fromPlayerId.trim();
  const toId = input.toPlayerId.trim();
  if (!fromId || !toId) {
    return { ok: false, error: 'Gönderen veya alıcı banka kimliği eksik.' };
  }
  if (fromId === toId) {
    return { ok: false, error: 'Kendi bankanıza teklif veya görüşme gönderemezsiniz.' };
  }
  const kind: 'transfer' | 'consultation' =
    input.kind === 'consultation' ? 'consultation' : 'transfer';
  const cleanMsg = input.message.trim().slice(0, 320);
  const cleanRole = input.targetRole.trim().slice(0, 64) || 'Uzman Bankacı';
  const cleanMember = input.targetMemberName.trim().slice(0, 60) || 'Ekip Adayı';

  if (kind === 'consultation' && cleanMsg.length < 4) {
    return {
      ok: false,
      error: 'Görüşme notu için en az 4 karakterlik bir mesaj yazın.',
    };
  }

  const salary = Math.round(Number(input.monthlySalary));
  const bonus = Math.round(Number(input.transferBonus));

  if (kind === 'transfer') {
    if (!Number.isFinite(salary) || salary < 20_000 || salary > 2_000_000) {
      return {
        ok: false,
        error: 'Aylık maaş teklifi ₺20.000 ile ₺2.000.000 arasında olmalıdır.',
      };
    }
    if (!Number.isFinite(bonus) || bonus < 0 || bonus > 5_000_000) {
      return {
        ok: false,
        error: 'Bonservis / transfer bedeli ₺0 ile ₺5.000.000 arasında olmalıdır.',
      };
    }
  }

  return {
    ok: true,
    sanitized: {
      fromPlayerId: fromId,
      fromBankName: input.fromBankName.trim().slice(0, 48) || 'Katılım Bankası',
      fromFounderName: input.fromFounderName.trim().slice(0, 40) || 'Kurucu',
      toPlayerId: toId,
      toBankName: input.toBankName.trim().slice(0, 48) || 'Hedef Banka',
      kind,
      targetRole: cleanRole,
      targetMemberName: cleanMember,
      monthlySalary: kind === 'transfer' ? salary : 0,
      transferBonus: kind === 'transfer' ? bonus : 0,
      message: cleanMsg,
    },
  };
}

export function normalizeRecruitmentOffers(raw: unknown): RecruitmentOffer[] {
  if (!raw || typeof raw !== 'object') return [];
  const list: RecruitmentOffer[] = [];
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!val || typeof val !== 'object') continue;
    const rec = val as Record<string, unknown>;
    const fromPlayerId =
      typeof rec.fromPlayerId === 'string' ? rec.fromPlayerId.trim() : '';
    const toPlayerId = typeof rec.toPlayerId === 'string' ? rec.toPlayerId.trim() : '';
    if (!fromPlayerId || !toPlayerId) continue;
    const status: RecruitmentOffer['status'] =
      rec.status === 'accepted' || rec.status === 'declined' ? rec.status : 'pending';
    const kind: RecruitmentOffer['kind'] =
      rec.kind === 'consultation' ? 'consultation' : 'transfer';
    const createdAt = Number(rec.createdAt) > 0 ? Number(rec.createdAt) : 0;
    const updatedAt = Number(rec.updatedAt) > 0 ? Number(rec.updatedAt) : createdAt;
    list.push({
      id: key,
      fromPlayerId,
      fromBankName:
        typeof rec.fromBankName === 'string' && rec.fromBankName.trim()
          ? rec.fromBankName.trim().slice(0, 48)
          : 'Katılım Bankası',
      fromFounderName:
        typeof rec.fromFounderName === 'string' && rec.fromFounderName.trim()
          ? rec.fromFounderName.trim().slice(0, 40)
          : 'Kurucu',
      toPlayerId,
      toBankName:
        typeof rec.toBankName === 'string' && rec.toBankName.trim()
          ? rec.toBankName.trim().slice(0, 48)
          : 'Hedef Banka',
      targetRole:
        typeof rec.targetRole === 'string' && rec.targetRole.trim()
          ? rec.targetRole.trim().slice(0, 64)
          : 'Uzman Bankacı',
      targetMemberName:
        typeof rec.targetMemberName === 'string' && rec.targetMemberName.trim()
          ? rec.targetMemberName.trim().slice(0, 60)
          : 'Ekip Adayı',
      monthlySalary: Math.max(0, Math.round(Number(rec.monthlySalary) || 0)),
      transferBonus: Math.max(0, Math.round(Number(rec.transferBonus) || 0)),
      message: typeof rec.message === 'string' ? rec.message.trim().slice(0, 320) : '',
      kind,
      status,
      replyMessage:
        typeof rec.replyMessage === 'string' && rec.replyMessage.trim()
          ? rec.replyMessage.trim().slice(0, 240)
          : undefined,
      createdAt,
      updatedAt,
    });
  }
  return list.sort((a, b) => b.createdAt - a.createdAt).slice(0, 100);
}

export interface RatingTheme {
  text: string;
  bg: string;
  border: string;
  barFrom: string;
  barTo: string;
  label: string;
}

export function getRatingTheme(rating: string): RatingTheme {
  switch (rating.toUpperCase()) {
    case 'AAA':
      return {
        text: 'text-emerald-200',
        bg: 'bg-emerald-500/20',
        border: 'border-emerald-400/50',
        barFrom: 'from-emerald-400',
        barTo: 'to-cyan-400',
        label: 'Üstün Güven',
      };
    case 'AA':
      return {
        text: 'text-cyan-200',
        bg: 'bg-cyan-500/20',
        border: 'border-cyan-400/45',
        barFrom: 'from-cyan-400',
        barTo: 'to-sky-500',
        label: 'Çok Güçlü',
      };
    case 'A':
      return {
        text: 'text-sky-200',
        bg: 'bg-sky-500/20',
        border: 'border-sky-400/45',
        barFrom: 'from-sky-400',
        barTo: 'to-indigo-400',
        label: 'Güçlü',
      };
    case 'BBB':
      return {
        text: 'text-amber-200',
        bg: 'bg-amber-500/20',
        border: 'border-amber-400/45',
        barFrom: 'from-amber-400',
        barTo: 'to-orange-400',
        label: 'Dengeli',
      };
    case 'BB':
      return {
        text: 'text-orange-200',
        bg: 'bg-orange-500/20',
        border: 'border-orange-400/45',
        barFrom: 'from-orange-400',
        barTo: 'to-rose-400',
        label: 'Dikkat',
      };
    default:
      return {
        text: 'text-rose-200',
        bg: 'bg-rose-500/20',
        border: 'border-rose-400/45',
        barFrom: 'from-rose-500',
        barTo: 'to-red-400',
        label: 'Riskli',
      };
  }
}

export function getAssetSharePct(score: number, maxScore: number): number {
  if (!Number.isFinite(score) || score <= 0 || !Number.isFinite(maxScore) || maxScore <= 0) {
    return 4;
  }
  return Math.max(4, Math.min(100, Math.round((score / maxScore) * 100)));
}

export interface CompactDirectoryPlayer {
  playerId: string;
  bankName: string;
  founderName: string;
  rating: string;
  branchesCount: number;
  assetScore: number;
  isPremium: boolean;
  online: boolean;
  gameMode: PlayMode;
  updatedAt: number;
  boardMembers?: PublicBoardMember[];
  governanceRules?: BankGovernanceRules;
}

export function formatRelativeTimeTr(ts: number, nowMs = Date.now()): string {
  if (!ts || !Number.isFinite(ts) || ts <= 0) return 'Yeni kayıt';
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return 'Az önce';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} dk önce`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} sa önce`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} gün önce`;
  return `${Math.floor(diffDay / 30)} ay önce`;
}

export type AgreementScope = 'likidite' | 'egitim' | 'transfer' | 'sendikasyon';

export interface BankPartnershipAgreement {
  id: string;
  protocolNo: string;
  partnerId: string;
  partnerName: string;
  isAiStarter: boolean;
  scope: AgreementScope;
  scopeLabel: string;
  signerName: string;
  signatureDataUrl?: string;
  termsSummary: string;
  signedAt: number;
  signedMonth: number;
  durationMonths: number;
  status: 'aktif' | 'feshedildi';
  terminatedAt?: number;
  terminationReason?: string;
}

export const AGREEMENT_SCOPE_META: Record<
  AgreementScope,
  { label: string; summary: string; durationMonths: number; bonusHint: string }
> = {
  likidite: {
    label: 'Ortak Likidite & Katılım Desteği',
    summary:
      'Taraflar, piyasa dalgalanmalarında karşılıklı faizsiz kaynak paylaşımı ve şeffaf mutabakat sağlar.',
    durationMonths: 12,
    bonusHint: 'Güven ve bilanço direncini artırır.',
  },
  egitim: {
    label: 'Müşterek Bankacılık Akademisi',
    summary:
      'Uzman personel eğitimleri, İKA uyum seminerleri ve staj değişim programları ortak yürütülür.',
    durationMonths: 12,
    bonusHint: 'Kurumsal uyum ve ekip kalitesini destekler.',
  },
  transfer: {
    label: 'Personel & Uzman Transfer Protokolü',
    summary:
      'Yönetim kurulu ve şube uzmanları için karşılıklı rıza ve adil bonservis ilkeleri geçerlidir.',
    durationMonths: 18,
    bonusHint: 'Transfer süreçlerini düzenler.',
  },
  sendikasyon: {
    label: 'Sendikasyon & İhale Ortaklığı',
    summary:
      'Büyük ölçekli gayrimenkul, enerji ve ticaret ihalelerine müşterek katılım esasları belirlenir.',
    durationMonths: 24,
    bonusHint: 'Ortak yatırım kapasitesini büyütür.',
  },
};

export const TERMINATION_REASONS = [
  'Stratejik öncelik değişikliği',
  'Karşılıklı mutabakat ile fesih',
  'Yönetim kurulu kararı',
  'Anlaşma koşullarına uyumsuzluk',
] as const;

export function buildAgreementProtocolNo(
  year = 2026,
  seedMs = Date.now()
): string {
  const num = String(Math.abs(Math.floor(seedMs)) % 9000 + 1000);
  return `MZN-${year}-${num}`;
}

export function createPartnershipAgreement(params: {
  partnerId: string;
  partnerName: string;
  isAiStarter: boolean;
  scope: AgreementScope;
  signerName: string;
  signedMonth: number;
  signatureDataUrl?: string;
  customNote?: string;
  nowMs?: number;
}): BankPartnershipAgreement {
  const nowMs = params.nowMs ?? Date.now();
  const meta = AGREEMENT_SCOPE_META[params.scope];
  const note = params.customNote?.trim().slice(0, 180);
  return {
    id: `agr-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    protocolNo: buildAgreementProtocolNo(2026, nowMs),
    partnerId: params.partnerId.trim().slice(0, 64),
    partnerName: params.partnerName.trim().slice(0, 60),
    isAiStarter: Boolean(params.isAiStarter),
    scope: params.scope,
    scopeLabel: meta.label,
    signerName: params.signerName.trim().slice(0, 50) || 'Kurucu Genel Müdür',
    signatureDataUrl: params.signatureDataUrl,
    termsSummary: note ? `${meta.summary} Ek not: ${note}` : meta.summary,
    signedAt: nowMs,
    signedMonth: Math.max(1, Math.round(params.signedMonth || 1)),
    durationMonths: meta.durationMonths,
    status: 'aktif',
  };
}

export function terminatePartnershipAgreement(
  agreements: BankPartnershipAgreement[],
  agreementId: string,
  reason: string,
  nowMs = Date.now()
): BankPartnershipAgreement[] {
  const cleanReason = reason.trim().slice(0, 120) || 'Karşılıklı mutabakat ile fesih';
  return agreements.map((agr) =>
    agr.id === agreementId
      ? {
          ...agr,
          status: 'feshedildi',
          terminatedAt: nowMs,
          terminationReason: cleanReason,
        }
      : agr
  );
}

