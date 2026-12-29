import {
  ACADEMY_QUIZ,
  AUDIT_BRANCH_TEMPLATES,
  AVAILABLE_PARTNERS,
  COMMERCE_CATALOG,
  DYNAMIC_EVENT_TEMPLATES,
  INITIAL_AWARDS,
  INITIAL_MARKET_ASSETS,
  INITIAL_PROVINCES,
  INITIAL_UNIVERSITY_OFFERS,
  MARKET_CLIMATES,
  PLAYER_EXECUTIVE_POOL,
  REQUEST_TEMPLATES,
  RIVAL_TRANSFER_POOL,
  TENDER_CUSTOMER_APPLICANTS,
  TENDER_TEMPLATES,
} from './data';
import type {
  AwardSnapshot,
  BankGoalStage,
  BankGovernanceSlot,
  BankMissionSummary,
  BankRating,
  BankRiskMetrics,
  BuyerOffer,
  CompetitorEntry,
  CustomerTenderOfferInput,
  DevelopmentDesign,
  DifficultyMode,
  DifficultyProfile,
  DynamicEvent,
  ExecutiveProfile,
  ExternalBranchAuditCase,
  FoundingPartner,
  GameState,
  GoalCheckItem,
  Lawsuit,
  LawsuitReason,
  LedgerEntry,
  ModelScenarioComparison,
  OpenedBranch,
  OwnedTradeAsset,
  PartnershipModel,
  PartnershipVenture,
  PoolShareMode,
  PropertyAsset,
  ProvinceNode,
  StaffMember,
  Tender,
  TenderCustomerApplicant,
  TradeRequest,
} from './types';

export const MAX_MONTHS = 0; // 0 = Sınırsız gün / dönem
export const STARTING_CASH = 4_500_000;
export const STARTING_DEPOSIT_POOL = 3_000_000;
export const LEGAL_DEFENSE_FEE = 75_000;
export const ACCELERATE_SHIFT_COST = 120_000;
export const VIP_FAST_COMPLETE_COST = 90_000;
export const MIN_RESERVE_RATIO = 0.15;
export const DEFAULT_BANK_NAME = 'MİZAN Katılım Bankası';
export const DEFAULT_FOUNDER_NAME = 'Kurucu Genel Müdür';

export const DIFFICULTY_PROFILES: Record<DifficultyMode, DifficultyProfile> = {
  kolay: {
    mode: 'kolay',
    label: 'Rahat Piyasa',
    shortLabel: 'Kolay',
    badge: '0.75x',
    description: 'Düşük şube gideri, hafif piyasa dalgaları ve yeni başlayanlar için daha toleranslı denetim.',
    multiplier: 0.75,
    profitMult: 1.12,
    overheadPerBranch: 42_000,
    baseComplianceOverhead: 20_000,
    tradeSpreadPct: 0.03,
    exchangeFeePct: 0.004,
    volatilityMult: 0.85,
    defaultRiskChancePct: 0,
    partnershipReturnDragPct: -4,
    demandDrag: 0.03,
  },
  normal: {
    mode: 'normal',
    label: 'Gerçekçi Piyasa',
    shortLabel: 'Normal',
    badge: '1.00x',
    description: 'Dengeli ama gerçekçi kâr-zarar riski: alım-satım makası, şube gideri ve dalgalı talep.',
    multiplier: 1.0,
    profitMult: 0.86,
    overheadPerBranch: 68_000,
    baseComplianceOverhead: 32_000,
    tradeSpreadPct: 0.06,
    exchangeFeePct: 0.0085,
    volatilityMult: 1.05,
    defaultRiskChancePct: 2,
    partnershipReturnDragPct: 0,
    demandDrag: 0,
  },
  zor: {
    mode: 'zor',
    label: 'Sıkı Rekabet',
    shortLabel: 'Zor',
    badge: '1.35x',
    description: 'Yüksek işletme maliyeti, dar ticari marjlar, sert piyasa düşüşleri ve sıkı İKA yaptırımları.',
    multiplier: 1.35,
    profitMult: 0.7,
    overheadPerBranch: 102_000,
    baseComplianceOverhead: 58_000,
    tradeSpreadPct: 0.095,
    exchangeFeePct: 0.014,
    volatilityMult: 1.35,
    defaultRiskChancePct: 5,
    partnershipReturnDragPct: 9,
    demandDrag: -0.05,
  },
  kriz: {
    mode: 'kriz',
    label: 'Ekonomik Kriz (En Zor)',
    shortLabel: 'Kriz',
    badge: '1.85x',
    description: 'Acımasız hayatta kalma modu: ince marj, yüksek zarar olasılığı, ağır şube gideri, temerrüt şokları ve sert İKA cezaları.',
    multiplier: 1.85,
    profitMult: 0.54,
    overheadPerBranch: 148_000,
    baseComplianceOverhead: 95_000,
    tradeSpreadPct: 0.135,
    exchangeFeePct: 0.022,
    volatilityMult: 1.65,
    defaultRiskChancePct: 10,
    partnershipReturnDragPct: 18,
    demandDrag: -0.1,
  },
};

export const DIFFICULTY_ORDER: DifficultyMode[] = ['kolay', 'normal', 'zor', 'kriz'];

export function getDifficultyMode(state: Pick<GameState, 'difficultyMode' | 'liveConfig'>): DifficultyMode {
  if (state.difficultyMode && DIFFICULTY_PROFILES[state.difficultyMode]) {
    return state.difficultyMode;
  }
  const mul = state.liveConfig?.difficultyMultiplier ?? 1;
  if (mul >= 1.65) return 'kriz';
  if (mul >= 1.25) return 'zor';
  if (mul <= 0.85) return 'kolay';
  return 'normal';
}

export function getDifficultyProfile(
  state: Pick<GameState, 'difficultyMode' | 'liveConfig'>
): DifficultyProfile {
  return DIFFICULTY_PROFILES[getDifficultyMode(state)];
}

export function setDifficultyMode(state: GameState, mode: DifficultyMode): GameState {
  const profile = DIFFICULTY_PROFILES[mode];
  if (!profile) return state;
  const next: GameState = {
    ...state,
    difficultyMode: mode,
    liveConfig: {
      difficultyMultiplier: profile.multiplier,
      rewardMultiplier: state.liveConfig?.rewardMultiplier ?? 1,
    },
    ledger: appendLedger(
      state.ledger,
      state.month,
      `Yönetim Kurulu zorluk politikasını güncelledi: ${profile.label} (${profile.badge}).`,
      0,
      mode === 'kriz' || mode === 'zor' ? 'warning' : 'neutral'
    ),
    lastFeedback: {
      title: `Zorluk Modu: ${profile.label}`,
      detail: profile.description,
      tone: mode === 'kriz' ? 'negative' : mode === 'zor' ? 'warning' : 'positive',
    },
  };
  return syncRatingAndCheckEnd(next);
}
export const PARTNER_CYCLE_LENGTH = 20;
export const MAX_PARTNER_EQUITY_PCT = 75;
export const BANK_OPEN_MINUTES = 9 * 60; // 09:00
export const BANK_CLOSING_MINUTES = 17 * 60; // 17:00
export const BANK_DAY_END_MINUTES = 20 * 60; // 20:00 Gün Sonu Otomatik Devri
export const BANK_START_YEAR = 2026;

const TR_MONTH_NAMES = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
] as const;

export function getBankCalendarParts(dayNumber: number): {
  day: number;
  monthIndex: number;
  monthName: string;
  year: number;
} {
  const safeDayOffset = Math.max(0, Math.round(dayNumber || 1) - 1);
  const dt = new Date(Date.UTC(BANK_START_YEAR, 0, 1 + safeDayOffset));
  const monthIndex = dt.getUTCMonth();
  return {
    day: dt.getUTCDate(),
    monthIndex,
    monthName: TR_MONTH_NAMES[monthIndex] ?? 'Ocak',
    year: dt.getUTCFullYear(),
  };
}

export function formatBankDate(dayNumber: number): string {
  const parts = getBankCalendarParts(dayNumber);
  return `${parts.day} ${parts.monthName} ${parts.year}`;
}

export function normalizeOpeningCycle(cycleIndex: number): number {
  if (!Number.isFinite(cycleIndex) || cycleIndex < 1) return 1;
  return ((Math.round(cycleIndex) - 1) % PARTNER_CYCLE_LENGTH) + 1;
}

export function getPartnersForCycle(cycleIndex: number): FoundingPartner[] {
  const c = normalizeOpeningCycle(cycleIndex);
  return AVAILABLE_PARTNERS.map((base, idx) => {
    if (c === 1) {
      return { ...base };
    }
    const equityDelta = ((c * 3 + idx * 5) % 9) - 4; // -4..+4%
    const nextEquity = clamp(base.equityPct + equityDelta, 5, 22);
    const capWave = 1 + ((((c + idx * 2) % 7) - 3) * 0.04);
    const scaledCap =
      Math.round(
        ((base.capitalContribution * (nextEquity / base.equityPct) * capWave) /
          25_000)
      ) * 25_000;
    return {
      ...base,
      equityPct: nextEquity,
      capitalContribution: Math.max(450_000, scaledCap),
    };
  });
}

export function formatBankClock(minutes: number): string {
  const clamped = clamp(Math.round(minutes), 0, 23 * 60 + 59);
  const hh = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mm = String(clamped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getConstructionStageInfo(
  turnsRemaining: number,
  totalBuildTurns: number
): { progressPct: number; stageLabel: string } {
  if (turnsRemaining <= 0) {
    return { progressPct: 100, stageLabel: 'Tamamlandı · Teslime Hazır' };
  }
  const total = Math.max(1, totalBuildTurns);
  const completedRatio = (total - turnsRemaining) / total;
  if (total === 1) {
    return { progressPct: 45, stageLabel: 'Kaba İnşaat & Cephe Montajı' };
  }
  const progressPct = clamp(Math.round(24 + completedRatio * 64), 22, 88);
  if (progressPct < 45) {
    return { progressPct, stageLabel: 'Hafriyat, Radye Temel & Demir' };
  }
  if (progressPct < 74) {
    return { progressPct, stageLabel: 'Kaba İnşaat, Kat Tabliyesi & Kule Vinç' };
  }
  return { progressPct, stageLabel: 'Dış Cephe, Doğrama & Peyzaj' };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function formatTRY(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded).toLocaleString('tr-TR');
  return rounded < 0 ? `-₺${abs}` : `₺${abs}`;
}

export function calculateBankRating(
  satisfaction: number,
  nationalFoundation: number,
  activeLawsuitsCount: number
): BankRating {
  const composite =
    satisfaction * 0.5 + nationalFoundation * 0.5 - activeLawsuitsCount * 7;
  if (composite >= 88) return 'AAA';
  if (composite >= 78) return 'AA';
  if (composite >= 68) return 'A';
  if (composite >= 56) return 'BBB';
  if (composite >= 42) return 'BB';
  if (composite >= 25) return 'C';
  return 'D';
}

export function getRatingLabel(rating: BankRating): string {
  switch (rating) {
    case 'AAA':
      return 'Örnek Katılım Kurumu';
    case 'AA':
      return 'Yüksek Güvenilirlik';
    case 'A':
      return 'İstikrarlı Ticaret';
    case 'BBB':
      return 'Dengeli Görünüm';
    case 'BB':
      return 'İtibar Baskısı';
    case 'C':
      return 'Soruşturma Riski';
    case 'D':
      return 'Kritik Denetim';
  }
}

const BUYER_PROFILES: Array<{
  buyerName: string;
  buyerProfile: string;
  paymentModel: 'Peşin' | '6 Ay Murabaha' | '12 Ay Murabaha';
  multiplier: number;
  reliability: 'Yüksek' | 'Orta';
  satisfactionDelta: number;
}> = [
  {
    buyerName: 'Demirtaş İnşaat & Yapı',
    buyerProfile: 'Güçlü özsermayeli ticari alıcı · Sorunsuz sicil',
    paymentModel: 'Peşin',
    multiplier: 1.02,
    reliability: 'Yüksek',
    satisfactionDelta: 6,
  },
  {
    buyerName: 'Yıldız Aile Konut Kooperatifi',
    buyerProfile: 'Uzun vadeli Murabaha talibi · Yüksek memnuniyet potansiyeli',
    paymentModel: '12 Ay Murabaha',
    multiplier: 1.12,
    reliability: 'Yüksek',
    satisfactionDelta: 8,
  },
  {
    buyerName: 'Kuzey Perakende Dağıtım',
    buyerProfile: 'Hızlı devir isteyen ticari talip · Orta vade',
    paymentModel: '6 Ay Murabaha',
    multiplier: 1.07,
    reliability: 'Orta',
    satisfactionDelta: 4,
  },
];

export function generateMonthRequests(month: number): TradeRequest[] {
  const start = ((month - 1) * 3) % REQUEST_TEMPLATES.length;
  const picks: TradeRequest[] = [];
  for (let i = 0; i < 4; i++) {
    const tpl = REQUEST_TEMPLATES[(start + i) % REQUEST_TEMPLATES.length];
    picks.push({
      ...tpl,
      id: `req-m${month}-${i}`,
      resolved: false,
    });
  }
  return picks;
}

export function generateApplicantsForTender(
  tenderIndex: number,
  month: number,
  tender: Omit<Tender, 'id' | 'status' | 'customerApplicants'>,
  tenderId: string
): TenderCustomerApplicant[] {
  const musarekePool = TENDER_CUSTOMER_APPLICANTS.filter(
    (a) => a.preferredModel === 'ortaklik_musareke' && !a.isSpeculativeTrap
  );
  const mudarebePool = TENDER_CUSTOMER_APPLICANTS.filter(
    (a) => a.preferredModel === 'kar_zarar_mudarebe' && !a.isSpeculativeTrap
  );
  const murabahaPool = TENDER_CUSTOMER_APPLICANTS.filter(
    (a) => a.preferredModel === 'ticari_murabaha' && !a.isSpeculativeTrap
  );
  const trapPool = TENDER_CUSTOMER_APPLICANTS.filter((a) => a.isSpeculativeTrap);

  const pickMusareke = musarekePool[(month + tenderIndex) % musarekePool.length];
  const pickMudarebe = mudarebePool[(month + tenderIndex) % mudarebePool.length];
  const showTrap =
    trapPool.length > 0 && (tender.riskPct >= 50 || (month + tenderIndex) % 3 === 2);
  const pickThird = showTrap
    ? trapPool[0]
    : murabahaPool[(month + tenderIndex) % murabahaPool.length];

  return [pickMusareke, pickMudarebe, pickThird].map((tpl, idx) => {
    const offerMultiplier =
      tpl.isSpeculativeTrap
        ? 1.18
        : idx === 0
          ? 1.04 + ((month + tenderIndex) % 3) * 0.02
          : idx === 1
            ? 1.07 + ((month + tenderIndex) % 3) * 0.02
            : 1.02 + ((month + tenderIndex) % 2) * 0.03;
    const proposedOfferAmount = Math.max(
      tender.basePrice,
      Math.round((tender.basePrice * offerMultiplier) / 10_000) * 10_000
    );
    return {
      ...tpl,
      id: `${tenderId}-app-${idx}`,
      proposedOfferAmount,
      isCustomBid: false,
      riskFactorPct: clamp(
        Math.round((tpl.riskFactorPct + tender.riskPct) / 2),
        8,
        85
      ),
    };
  });
}

export function generateMonthTenders(month: number): Tender[] {
  const start = ((month - 1) * 2) % TENDER_TEMPLATES.length;
  const picks: Tender[] = [];
  for (let i = 0; i < 3; i++) {
    const tpl = TENDER_TEMPLATES[(start + i) % TENDER_TEMPLATES.length];
    const id = `tnd-m${month}-${i}`;
    picks.push({
      ...tpl,
      id,
      status: 'open',
      customerApplicants: generateApplicantsForTender(i, month, tpl, id),
    });
  }
  return picks;
}

export function generateBuyersForAsset(
  propertyId: string,
  estimatedValue: number,
  month: number,
  bonusMultiplier = 1
): BuyerOffer[] {
  return BUYER_PROFILES.slice(0, 2 + (month % 2)).map((p, idx) => ({
    id: `buy-${propertyId}-m${month}-${idx}`,
    buyerName: p.buyerName,
    buyerProfile: p.buyerProfile,
    offerAmount:
      Math.round((estimatedValue * p.multiplier * bonusMultiplier) / 1000) * 1000,
    paymentModel: p.paymentModel,
    reliability: p.reliability,
    satisfactionDelta: p.satisfactionDelta,
    status: 'pending',
  }));
}

let uniqueIdSequence = 0;

function ensureUniqueId(baseId: string, existingItems: ReadonlyArray<{ id: string }>): string {
  const existing = new Set(existingItems.map((item) => item.id));
  if (!existing.has(baseId)) {
    return baseId;
  }
  let suffix = 1;
  while (existing.has(`${baseId}-${suffix}`)) {
    suffix += 1;
  }
  return `${baseId}-${suffix}`;
}

function deduplicateById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.map((item, idx) => {
    const rawId = typeof item.id === 'string' && item.id.length > 0 ? item.id : `item-${idx}`;
    if (!seen.has(rawId)) {
      seen.add(rawId);
      return rawId === item.id ? item : { ...item, id: rawId };
    }
    let suffix = 1;
    let uniqueId = `${rawId}-u${suffix}`;
    while (seen.has(uniqueId)) {
      suffix += 1;
      uniqueId = `${rawId}-u${suffix}`;
    }
    seen.add(uniqueId);
    return { ...item, id: uniqueId };
  });
}

function appendLedger(
  ledger: LedgerEntry[],
  month: number,
  text: string,
  amountDelta: number,
  tone: LedgerEntry['tone']
): LedgerEntry[] {
  uniqueIdSequence += 1;
  const baseId = `log-${month}-${ledger.length}-${uniqueIdSequence}-${Math.abs(Math.round(amountDelta))}`;
  const entry: LedgerEntry = {
    id: ensureUniqueId(baseId, ledger),
    month,
    text,
    amountDelta,
    tone,
  };
  return [entry, ...ledger].slice(0, 35);
}

function createLawsuit(
  state: GameState,
  plaintiffName: string,
  reason: LawsuitReason,
  summary: string,
  claimAmount: number,
  bankAtFault: boolean
): Lawsuit {
  return {
    id: ensureUniqueId(
      `law-m${state.month}-${state.lawsuits.length + 1}`,
      state.lawsuits
    ),
    plaintiffName,
    reason,
    summary,
    claimAmount: Math.round(claimAmount / 1000) * 1000,
    turnsLeft: 2,
    bankAtFault,
    status: 'active',
  };
}

export function calculateRequestRiskPoints(
  req: Pick<TradeRequest, 'amount' | 'fairProfit' | 'greedyProfit' | 'isTrap'>,
  initialCapital: number
): number {
  if (req.isTrap) return 18;
  const excessMargin = Math.max(0, req.greedyProfit - req.fairProfit);
  const capitalRatio = req.amount / Math.max(1, initialCapital);
  return clamp(
    Math.round(excessMargin / 16_000 + capitalRatio * 34),
    4,
    26
  );
}

export function calculateRequestRiskPct(
  req: Pick<TradeRequest, 'amount' | 'fairProfit' | 'greedyProfit' | 'isTrap'>,
  initialCapital: number
): number {
  const pts = calculateRequestRiskPoints(req, initialCapital);
  return clamp(Math.round((pts / 26) * 34 + 6), 6, 42);
}

export function getBankRiskMetrics(
  state: Pick<
    GameState,
    | 'satisfaction'
    | 'nationalFoundation'
    | 'riskExposure'
    | 'greedWarnings'
    | 'lawsuits'
    | 'cash'
    | 'depositPool'
  >
): BankRiskMetrics {
  const dissatisfactionPct = clamp(Math.round(100 - state.satisfaction), 0, 100);
  const riskMagnitudeScore = clamp(Math.round(state.riskExposure), 0, 60);
  const nationalRiskPct = clamp(
    Math.round(100 - state.nationalFoundation),
    0,
    100
  );
  const activeLawsuits = state.lawsuits.filter(
    (l) => l.status === 'active'
  ).length;
  const minReserve = Math.round(state.depositPool * MIN_RESERVE_RATIO);
  const liquidityRisk = state.cash < minReserve ? 14 : 0;

  const overallRiskPct = clamp(
    Math.round(
      dissatisfactionPct * 0.34 +
        riskMagnitudeScore * 0.72 +
        nationalRiskPct * 0.4 +
        activeLawsuits * 9 +
        liquidityRisk
    ),
    4,
    98
  );

  const lawsuitPressurePct = clamp(
    Math.round(
      (Math.min(3, state.greedWarnings) / 3) * 42 +
        dissatisfactionPct * 0.52 +
        riskMagnitudeScore * 0.58
    ),
    0,
    100
  );

  const riskLevelLabel: BankRiskMetrics['riskLevelLabel'] =
    overallRiskPct >= 68
      ? 'Kritik Risk'
      : overallRiskPct >= 45
        ? 'Yüksek Risk'
        : overallRiskPct >= 25
          ? 'Kontrollü'
          : 'Düşük Risk';

  return {
    dissatisfactionPct,
    riskMagnitudeScore,
    nationalRiskPct,
    lawsuitPressurePct,
    overallRiskPct,
    riskLevelLabel,
  };
}

function buildAwardSnapshot(state: GameState): AwardSnapshot {
  const riskMetrics = getBankRiskMetrics(state);
  const profitPct =
    state.initialCapital > 0
      ? Math.round((state.totalProfit / state.initialCapital) * 100)
      : 0;
  const currentDay = state.day ?? state.month;
  const cal = getBankCalendarParts(currentDay);

  return {
    unlockedMonth: currentDay,
    unlockedYear: cal.year,
    netProfitLoss: Math.round(state.totalProfit),
    totalRevenue: Math.round(state.totalRevenue),
    customersGained: state.dealsCompleted + state.propertiesSold * 4,
    riskPct: riskMetrics.overallRiskPct,
    profitPct,
  };
}

function evaluateAwards(state: GameState): GameState {
  const hasSeismic = state.properties.some(
    (p) => p.materialQuality === 'deprem_guvenli'
  );
  const snapshot = buildAwardSnapshot(state);

  const updatedAwards = state.awards.map((aw) => {
    if (aw.unlocked) return aw;
    let shouldUnlock = false;
    if (aw.id === 'awd-cash-5m' && state.cash >= 6_000_000) shouldUnlock = true;
    if (aw.id === 'awd-profit-2m' && state.totalProfit >= 1_500_000) shouldUnlock = true;
    if (aw.id === 'awd-units-20' && state.unitsDelivered >= 20) shouldUnlock = true;
    if (aw.id === 'awd-seismic' && hasSeismic) shouldUnlock = true;
    if (aw.id === 'awd-branches-3' && state.openedBranches.length >= 3) shouldUnlock = true;
    if (aw.id === 'awd-aaa' && state.rating === 'AAA') shouldUnlock = true;

    return shouldUnlock ? { ...aw, unlocked: true, snapshot } : aw;
  });

  return { ...state, awards: updatedAwards };
}

export const BANK_MAIN_PURPOSE =
  'Faizsiz bankacılık ilkelerini koruyarak Türkiye genelinde büyüyen, saat 17:00 İKA disiplinini sağlayan lider Katılım Bankası olmak.';

export function evaluateBankMission(state: GameState): BankMissionSummary {
  const activeLawsuits = state.lawsuits.filter((l) => l.status === 'active').length;
  const balance = getBalanceSheetSummary(state);
  const completedSet = new Set(state.completedGoalIds ?? []);
  const branchesCount = state.openedBranches.length;

  const rawStages: Array<{
    id: string;
    order: number;
    title: string;
    subtitle: string;
    rewardCash: number;
    checks: GoalCheckItem[];
  }> = [
    {
      id: 'goal-1-foundation',
      order: 1,
      title: '1. Aşama: İlk Güven ve Temel',
      subtitle: 'İlk yeni şubeni aç, ticaret finansmanı onayla ve kasanı güçlendir.',
      rewardCash: 250_000,
      checks: [
        {
          id: 'g1-branches',
          label: '2 Şube Aç',
          currentText: `${branchesCount}/2 Şube`,
          met: branchesCount >= 2,
          actionTab: 'map',
        },
        {
          id: 'g1-deals',
          label: '2 Müşteri İşlemi',
          currentText: `${state.dealsCompleted}/2 İşlem`,
          met: state.dealsCompleted >= 2,
          actionTab: 'customers',
        },
        {
          id: 'g1-cash',
          label: 'Kasa ₺6M+',
          currentText: `${formatTRY(state.cash)}`,
          met: state.cash >= 6_000_000,
          actionTab: 'customers',
        },
      ],
    },
    {
      id: 'goal-2-compliance',
      order: 2,
      title: '2. Aşama: Temiz İKA ve Disiplin',
      subtitle: 'Saat 17:00 kasa kapanışlarını aksatma, davasız kal ve aktif varlıkları büyüt.',
      rewardCash: 450_000,
      checks: [
        {
          id: 'g2-branches',
          label: '3 Şube Ağı',
          currentText: `${branchesCount}/3 Şube`,
          met: branchesCount >= 3,
          actionTab: 'map',
        },
        {
          id: 'g2-ika',
          label: 'İKA Uyumu %90+',
          currentText: `%${state.ikaComplianceScore}/%90`,
          met: state.ikaComplianceScore >= 90,
          actionTab: 'audit',
        },
        {
          id: 'g2-lawsuits',
          label: 'Aktif Dava: 0',
          currentText: `${activeLawsuits} Dava`,
          met: activeLawsuits === 0,
          actionTab: 'court',
        },
        {
          id: 'g2-assets',
          label: 'Varlık ₺10M+',
          currentText: `${formatTRY(balance.totalAssets)}`,
          met: balance.totalAssets >= 10_000_000,
          actionTab: 'awards',
        },
      ],
    },
    {
      id: 'goal-3-expansion',
      order: 3,
      title: '3. Aşama: Anadolu Açılımı',
      subtitle: 'Uzman kadro kur, şubelerini Anadolu’ya yay ve müşteri memnuniyetini yüksek tut.',
      rewardCash: 750_000,
      checks: [
        {
          id: 'g3-branches',
          label: '5 Şube Ağı',
          currentText: `${branchesCount}/5 Şube`,
          met: branchesCount >= 5,
          actionTab: 'map',
        },
        {
          id: 'g3-staff',
          label: '1 Kadrolu Uzman',
          currentText: `${state.staff.length}/1 Uzman`,
          met: state.staff.length >= 1,
          actionTab: 'hr',
        },
        {
          id: 'g3-satisfaction',
          label: 'Memnuniyet %75+',
          currentText: `%${state.satisfaction}/%75`,
          met: state.satisfaction >= 75,
          actionTab: 'customers',
        },
        {
          id: 'g3-assets',
          label: 'Varlık ₺16M+',
          currentText: `${formatTRY(balance.totalAssets)}`,
          met: balance.totalAssets >= 16_000_000,
          actionTab: 'awards',
        },
      ],
    },
    {
      id: 'goal-4-leader',
      order: 4,
      title: '4. Aşama: Lider Katılım Bankası',
      subtitle: 'Büyük amaç: AA/AAA derecesi ve 8+ şubeyle Türkiye’nin öncü katılım bankası ol.',
      rewardCash: 1_500_000,
      checks: [
        {
          id: 'g4-branches',
          label: '8 Şube Ağı',
          currentText: `${branchesCount}/8 Şube`,
          met: branchesCount >= 8,
          actionTab: 'map',
        },
        {
          id: 'g4-assets',
          label: 'Varlık ₺25M+',
          currentText: `${formatTRY(balance.totalAssets)}`,
          met: balance.totalAssets >= 25_000_000,
          actionTab: 'awards',
        },
        {
          id: 'g4-rating',
          label: 'Derece AA / AAA',
          currentText: `${state.rating}`,
          met: state.rating === 'AA' || state.rating === 'AAA',
          actionTab: 'customers',
        },
        {
          id: 'g4-national',
          label: 'Ulusal Temel %80+',
          currentText: `%${state.nationalFoundation}/%80`,
          met: state.nationalFoundation >= 80,
          actionTab: 'court',
        },
      ],
    },
  ];

  const stages: BankGoalStage[] = rawStages.map((s) => {
    const metCount = s.checks.filter((c) => c.met).length;
    const allMet = metCount === s.checks.length;
    const completed = completedSet.has(s.id) || allMet;
    const progressPct = completed
      ? 100
      : Math.round((metCount / Math.max(1, s.checks.length)) * 100);
    return {
      ...s,
      completed,
      progressPct,
    };
  });

  const completedCount = stages.filter((s) => s.completed).length;
  const activeStage =
    stages.find((s) => !s.completed) ?? stages[stages.length - 1];
  const overallProgressPct = Math.round(
    stages.reduce((acc, s) => acc + s.progressPct, 0) / stages.length
  );

  return {
    mainPurpose: BANK_MAIN_PURPOSE,
    stages,
    activeStage,
    completedCount,
    totalCount: stages.length,
    overallProgressPct,
    allCompleted: completedCount === stages.length,
  };
}

function syncRatingAndCheckEnd(state: GameState): GameState {
  const activeLawsuits = state.lawsuits.filter((l) => l.status === 'active');
  const satisfaction = clamp(Math.round(state.satisfaction), 0, 100);
  const nationalFoundation = clamp(Math.round(state.nationalFoundation), 0, 100);
  const rating = calculateBankRating(
    satisfaction,
    nationalFoundation,
    activeLawsuits.length
  );

  let status = state.status;
  let endReason = state.endReason;

  if (nationalFoundation <= 0) {
    status = 'gameover';
    endReason = 'license_revoked';
  } else if (state.cash < -500_000) {
    status = 'gameover';
    endReason = 'bankrupt';
  } else if (satisfaction <= 5) {
    status = 'gameover';
    endReason = 'satisfaction_collapse';
  }

  let cash = state.cash;
  let totalProfit = state.totalProfit;
  let totalRevenue = state.totalRevenue;
  let ledger = state.ledger;
  let completedGoalIds = [...(state.completedGoalIds ?? [])];
  let lastFeedback = state.lastFeedback;

  const prelim: GameState = {
    ...state,
    satisfaction,
    nationalFoundation,
    rating,
    status,
    endReason,
    completedGoalIds,
  };

  if (status === 'playing') {
    const mission = evaluateBankMission(prelim);
    const currentPeriod = state.day ?? state.month;
    for (const stage of mission.stages) {
      if (stage.checks.every((c) => c.met) && !completedGoalIds.includes(stage.id)) {
        completedGoalIds.push(stage.id);
        cash += stage.rewardCash;
        totalProfit += stage.rewardCash;
        totalRevenue += stage.rewardCash;
        ledger = appendLedger(
          ledger,
          currentPeriod,
          `Banka Amacı Tamamlandı: ${stage.title} (+${formatTRY(stage.rewardCash)} Ödül)`,
          stage.rewardCash,
          'positive'
        );
        lastFeedback = {
          title: `Hedef Tamamlandı: ${stage.title}`,
          detail: `Tebrikler! +${formatTRY(stage.rewardCash)} banka teşvik ödülü kasaya eklendi.`,
          tone: 'positive',
        };
      }
    }
  }

  return evaluateAwards({
    ...prelim,
    cash,
    totalProfit,
    totalRevenue,
    ledger,
    completedGoalIds,
    lastFeedback,
  });
}

export function getDesignCostAndOutput(
  baseEstimatedValue: number,
  areaSqm: number,
  design: DevelopmentDesign
): {
  cashCost: number;
  buildTurns: number;
  newEstimatedValue: number;
  nationalDelta: number;
  satisfactionDelta: number;
  riskPct: number;
  labelSuffix: string;
  assetType: 'residential' | 'commercial' | 'villa';
} {
  const floors = clamp(Math.round(design.floors), 1, 14);
  const units = clamp(Math.round(design.unitsCount), 1, 64);

  let unitBaseCost = 22_000;
  let unitSaleValue = 38_000;
  let floorFactor = 1 + floors * 0.04;
  let buildTurns = 1;
  let labelSuffix = 'Apartman Binası';
  let assetType: 'residential' | 'commercial' | 'villa' = 'residential';

  if (design.buildingType === 'villa') {
    unitBaseCost = 72_000;
    unitSaleValue = 128_000;
    floorFactor = 1 + Math.min(floors, 3) * 0.06;
    buildTurns = units > 6 ? 2 : 1;
    labelSuffix = `${units} Villalık Butik Site`;
    assetType = 'villa';
  } else if (design.buildingType === 'site') {
    unitBaseCost = 26_000;
    unitSaleValue = 45_000;
    buildTurns = floors >= 8 || units >= 36 ? 3 : floors >= 5 || units >= 20 ? 2 : 1;
    labelSuffix = `${floors} Katlı ${units} Daireli Site`;
    assetType = 'residential';
  } else if (design.buildingType === 'bina') {
    unitBaseCost = 23_000;
    unitSaleValue = 39_500;
    buildTurns = floors >= 9 ? 3 : floors >= 6 ? 2 : 1;
    labelSuffix = `${floors} Katlı ${units} Daireli Bina`;
    assetType = 'residential';
  } else if (design.buildingType === 'plaza') {
    unitBaseCost = 34_000;
    unitSaleValue = 60_000;
    buildTurns = floors >= 8 ? 3 : 2;
    labelSuffix = `${floors} Katlı ${units} Ofisli Plaza`;
    assetType = 'commercial';
  }

  let rawCost = (units * unitBaseCost + areaSqm * 45) * floorFactor;
  let rawValue =
    baseEstimatedValue * 0.55 + units * unitSaleValue * floorFactor;

  let nationalDelta = 3;
  let satisfactionDelta = 3;
  let riskPct = 14;

  if (design.materialQuality === 'ekonomik') {
    rawCost *= 0.78;
    rawValue *= 0.86;
    nationalDelta = -4;
    satisfactionDelta = -5;
    riskPct = 42;
  } else if (design.materialQuality === 'deprem_guvenli') {
    rawCost *= 1.18;
    rawValue *= 1.22;
    nationalDelta = 7;
    satisfactionDelta = 6;
    riskPct = 8;
  }

  if (design.katKarsiligi) {
    rawCost *= 0.65;
    rawValue *= 0.85;
  }

  return {
    cashCost: Math.round(rawCost / 1000) * 1000,
    buildTurns,
    newEstimatedValue: Math.round(rawValue / 1000) * 1000,
    nationalDelta,
    satisfactionDelta,
    riskPct,
    labelSuffix,
    assetType,
  };
}

export function getPortfolioMarketValue(state: GameState): number {
  return state.marketAssets.reduce(
    (sum, a) => sum + Math.round(a.heldQty * a.price),
    0
  );
}

export function getProvinceLeader(
  state: GameState,
  province: ProvinceNode
): { leaderName: string; playerBranchesHere: number; isPlayerLeading: boolean } {
  const playerBranchesHere = province.districts.filter((d) => d.opened).length;
  const playerProvinceScore =
    playerBranchesHere * 950_000 +
    (province.id === 'istanbul' ? 400_000 : 0) +
    Math.round(state.totalProfit * 0.15) * (playerBranchesHere > 0 ? 1 : 0);

  const isPlayerLeading =
    playerBranchesHere > 0 && playerProvinceScore >= province.initialLeaderScore;

  return {
    leaderName: isPlayerLeading ? state.bankName : province.initialLeaderBank,
    playerBranchesHere,
    isPlayerLeading,
  };
}

export function getTradeResalePrice(
  state: GameState,
  asset: Pick<OwnedTradeAsset, 'category' | 'baseResaleValue'> & {
    boughtMonth?: number;
    isLeased?: boolean;
  }
): number {
  const diff = getDifficultyProfile(state);
  let idx = state.energyDemandIndex;
  if (asset.category === 'otomobil') idx = state.autoDemandIndex;
  if (asset.category === 'petrol') {
    const hasPortBranch = state.openedBranches.some(
      (b) =>
        b.provinceId === 'izmir' ||
        b.provinceId === 'mersin' ||
        b.provinceId === 'kocaeli'
    );
    idx = state.oilDemandIndex * (hasPortBranch ? 1.12 : 1);
  }
  const monthsHeld =
    typeof asset.boughtMonth === 'number' ? Math.max(0, state.month - asset.boughtMonth) : 0;
  const depreciationPct =
    asset.category === 'otomobil' && !asset.isLeased
      ? Math.min(0.22, monthsHeld * 0.02)
      : asset.category === 'petrol'
        ? Math.min(0.12, monthsHeld * 0.01)
        : Math.min(0.14, monthsHeld * 0.012);
  const netFactor = idx * (1 - diff.tradeSpreadPct) * (1 - depreciationPct);
  return Math.max(
    10_000,
    Math.round((asset.baseResaleValue * netFactor) / 1000) * 1000
  );
}

export function getMarketLeaderboard(state: GameState): CompetitorEntry[] {
  const portfolioVal = getPortfolioMarketValue(state);
  const tradeVal = state.tradeInventory.reduce(
    (acc, item) => acc + getTradeResalePrice(state, item),
    0
  );
  const activePartnershipCapital = (state.partnershipVentures ?? [])
    .filter((v) => v.status === 'aktif')
    .reduce((acc, v) => acc + v.bankCapital, 0);
  const playerAssetScore = Math.max(
    0,
    state.cash +
      portfolioVal +
      tradeVal +
      activePartnershipCapital +
      state.openedBranches.length * 750_000 +
      state.properties
        .filter((p) => !p.sold)
        .reduce((acc, p) => acc + p.estimatedValue * 0.7, 0)
  );

  const rivals: CompetitorEntry[] = [
    {
      name: 'Bereket Katılım A.Ş.',
      assetScore: 8_400_000 + state.month * 450_000,
      branchesCount: Math.min(12, 5 + Math.floor(state.month / 2)),
      rating: 'AA',
      isPlayer: false,
    },
    {
      name: 'Anadolu Ticaret Bankası',
      assetScore: 6_850_000 + state.month * 380_000,
      branchesCount: Math.min(10, 4 + Math.floor(state.month / 3)),
      rating: 'A',
      isPlayer: false,
    },
    {
      name: 'Avrasya İktisat Finans',
      assetScore: 5_500_000 + state.month * 290_000,
      branchesCount: 3 + Math.floor(state.month / 4),
      rating: 'BBB',
      isPlayer: false,
    },
    {
      name: state.bankName,
      assetScore: playerAssetScore,
      branchesCount: state.openedBranches.length,
      rating: state.rating,
      isPlayer: true,
    },
  ];

  return rivals.sort((a, b) => b.assetScore - a.assetScore);
}

export function getBalanceSheetSummary(state: GameState) {
  const marketPortfolio = getPortfolioMarketValue(state);
  const commercePortfolio = state.tradeInventory.reduce(
    (acc, item) => acc + getTradeResalePrice(state, item),
    0
  );
  const partnershipPortfolio = (state.partnershipVentures ?? [])
    .filter((v) => v.status === 'aktif')
    .reduce((acc, v) => acc + v.bankCapital, 0);
  const propertyPortfolio =
    state.properties
      .filter((p) => !p.sold)
      .reduce((acc, p) => acc + p.estimatedValue, 0) +
    commercePortfolio +
    partnershipPortfolio;
  const receivables = state.contracts.reduce(
    (acc, c) => acc + c.monthlyInflow * c.monthsLeft,
    0
  );
  const totalAssets =
    state.cash + marketPortfolio + propertyPortfolio + receivables;
  const partnerCapital = state.partners.reduce(
    (acc, p) => acc + p.capitalContribution,
    0
  );
  const equity = state.initialCapital + state.totalProfit;
  const reserveRatioPct =
    state.depositPool > 0
      ? Math.round((state.cash / state.depositPool) * 100)
      : 100;
  const monthlySalaries = state.staff.reduce(
    (acc, s) => acc + s.monthlySalary,
    0
  );

  return {
    cash: state.cash,
    marketPortfolio,
    propertyPortfolio,
    commercePortfolio,
    partnershipPortfolio,
    receivables,
    totalAssets,
    depositPool: state.depositPool,
    partnerCapital,
    equity,
    reserveRatioPct,
    monthlySalaries,
  };
}

function buildBranchRegisterForMonth(
  branch: Omit<
    OpenedBranch,
    | 'registerExpected'
    | 'registerCounted'
    | 'registerDiff'
    | 'registerStatus'
    | 'closedAtTime'
    | 'ikaScore'
    | 'ikaPenaltiesApplied'
  >,
  month: number,
  idx: number,
  prevIkaScore = 92,
  prevPenalties = 0
): OpenedBranch {
  const registerExpected =
    Math.round((branch.monthlyBaseRevenue * 6.5 + 350_000) / 5_000) * 5_000;
  // Every few branches/months, introduce a realistic cashier discrepancy to catch before/at 17:00
  const hasDeficit = (month + idx) % 3 === 2;
  const deficit = hasDeficit ? 25_000 + ((month + idx) % 3) * 15_000 : 0;
  const registerCounted = registerExpected - deficit;
  return {
    ...branch,
    registerExpected,
    registerCounted,
    registerDiff: registerCounted - registerExpected,
    registerStatus: hasDeficit ? 'kasa_acigi' : 'acik',
    closedAtTime: null,
    ikaScore: prevIkaScore,
    ikaPenaltiesApplied: prevPenalties,
  };
}

export function generateMonthAuditCases(
  month: number,
  branches: OpenedBranch[]
): ExternalBranchAuditCase[] {
  const start = (month - 1) % AUDIT_BRANCH_TEMPLATES.length;
  const extCases: ExternalBranchAuditCase[] = [];
  for (let i = 0; i < 3; i++) {
    const tpl =
      AUDIT_BRANCH_TEMPLATES[(start + i) % AUDIT_BRANCH_TEMPLATES.length];
    extCases.push({
      id: `ika-ext-m${month}-${i}`,
      branchName: tpl.branchName,
      cityDistrict: tpl.cityDistrict,
      cashierOrManager: tpl.cashierOrManager,
      expectedCash: tpl.expectedCash,
      countedCash: tpl.countedCash,
      deficitAmount: Math.max(0, tpl.expectedCash - tpl.countedCash),
      closedBefore17: tpl.closedBefore17,
      closingTimeLabel: tpl.closingTimeLabel,
      isPlayerBranch: false,
      status: 'bekliyor',
      penaltyFine: tpl.penaltyFine,
      ikaNote: tpl.ikaNote,
    });
  }

  const playerIssueCases: ExternalBranchAuditCase[] = branches
    .filter((b) => b.registerStatus === 'kasa_acigi' || b.registerStatus === 'gecikmis_17')
    .map((b) => ({
      id: `ika-own-m${month}-${b.id}`,
      branchName: `${b.provinceName} / ${b.districtName}`,
      cityDistrict: `${b.provinceName} / ${b.districtName}`,
      cashierOrManager: b.managerId
        ? 'Atanmış Şube Müdürü & Kasa Şefi'
        : 'Vekaleten Kasa Sorumlusu',
      expectedCash: b.registerExpected,
      countedCash: b.registerCounted,
      deficitAmount: Math.max(0, b.registerExpected - b.registerCounted),
      closedBefore17: b.registerStatus !== 'gecikmis_17',
      closingTimeLabel:
        b.registerStatus === 'gecikmis_17'
          ? '17:00 Sonrası Açık Kaldı'
          : '17:00 Öncesi Açık Tespit Edildi',
      isPlayerBranch: true,
      branchId: b.id,
      status: 'bekliyor',
      penaltyFine: Math.max(65_000, Math.abs(b.registerDiff) + 45_000),
      ikaNote:
        b.registerDiff < 0
          ? `Şube kasasında ${formatTRY(Math.abs(b.registerDiff))} açık bulunuyor. İKA denetimi & ceza uygulanabilir.`
          : 'Saat 17:00 itibarıyla şube kasası kapatılmadı; acil İKA mutabakatı gerekiyor.',
    }));

  return [...playerIssueCases, ...extCases];
}

export function createInitialState(
  startPlaying = false,
  bankName = DEFAULT_BANK_NAME,
  founderName = DEFAULT_FOUNDER_NAME,
  partnerIds: string[] = ['ptr-kalyon'],
  openingCycle = 1
): GameState {
  const cleanName = bankName.trim() || DEFAULT_BANK_NAME;
  const cleanFounder = founderName.trim() || DEFAULT_FOUNDER_NAME;
  const normalizedCycle = normalizeOpeningCycle(openingCycle);
  const cyclePartners = getPartnersForCycle(normalizedCycle);
  const selectedPartners: FoundingPartner[] = [];
  let accumulatedEquity = 0;
  for (const partner of cyclePartners) {
    if (!partnerIds.includes(partner.id)) continue;
    if (accumulatedEquity + partner.equityPct > MAX_PARTNER_EQUITY_PCT) continue;
    selectedPartners.push(partner);
    accumulatedEquity += partner.equityPct;
  }
  const partnerCapital = selectedPartners.reduce(
    (acc, p) => acc + p.capitalContribution,
    0
  );
  const startingCash = STARTING_CASH + partnerCapital;

  const provinces: ProvinceNode[] = INITIAL_PROVINCES.map((prov) => ({
    ...prov,
    districts: prov.districts.map((d) => ({ ...d })),
  }));

  const initialBranch = buildBranchRegisterForMonth(
    {
      id: 'ist-fatih',
      provinceId: 'istanbul',
      provinceName: 'İstanbul',
      districtName: 'Fatih (Genel Merkez)',
      openedMonth: 1,
      monthlyBaseRevenue: 95_000,
      managerId: null,
      profitSharePct: 10,
      lastMonthNetProfit: 95_000,
    },
    1,
    0,
    92,
    0
  );

  const initialProperty: PropertyAsset = {
    id: 'prop-init-1',
    name: 'İstanbul Fatih İş Hanı',
    location: 'İstanbul / Fatih',
    assetType: 'commercial',
    areaSqm: 2_400,
    floors: 5,
    unitsCount: 16,
    riskPct: 12,
    costBasis: 1_200_000,
    turnsRemaining: 0,
    totalBuildTurns: 1,
    constructionProgressPct: 100,
    constructionStageLabel: 'Tamamlandı · Teslime Hazır',
    estimatedValue: 1_650_000,
    canDevelopBuilding: false,
    materialQuality: 'standart',
    isLeased: false,
    monthlyRent: 0,
    buyers: generateBuyersForAsset('prop-init-1', 1_650_000, 1),
    sold: false,
  };

  const base: GameState = {
    bankName: cleanName,
    founderName: cleanFounder,
    openingCycle: normalizedCycle,
    partners: selectedPartners,
    status: startPlaying ? 'playing' : 'title',
    endReason: null,
    day: 1,
    month: 1,
    maxMonths: MAX_MONTHS,
    bankClockMinutes: BANK_OPEN_MINUTES,
    ikaComplianceScore: 90,
    auditCases: generateMonthAuditCases(1, [initialBranch]),
    marketClimate: MARKET_CLIMATES[0],
    cash: startingCash,
    initialCapital: startingCash,
    depositPool: STARTING_DEPOSIT_POOL,
    totalProfit: 0,
    totalRevenue: 0,
    monthlyProfit: 0,
    constructionSpendMomentum: 0,
    fxDemandMomentum: 0,
    satisfaction: 78,
    nationalFoundation: 92,
    rating: 'AA',
    greedWarnings: 0,
    riskExposure: 6,
    poolDistributedThisMonth: false,
    provinces,
    openedBranches: [initialBranch],
    staff: [],
    jobOffers: INITIAL_UNIVERSITY_OFFERS.slice(0, 8).map((s) => ({ ...s })),
    rivalTransfers: RIVAL_TRANSFER_POOL.map((s) => ({ ...s })),
    governanceSlots: createDefaultGovernanceSlots(cleanFounder),
    executivePool: PLAYER_EXECUTIVE_POOL.map((e) => ({ ...e })),
    marketAssets: INITIAL_MARKET_ASSETS.map((a) => ({
      ...a,
      history: [...a.history],
    })),
    marketSummaryNote: 'Piyasa açılışında inşaat ve ihracat hisseleri dengeli seyrediyor.',
    autoDemandIndex: 1.04,
    oilDemandIndex: 1.06,
    energyDemandIndex: 1.08,
    tradeInventory: [],
    awards: INITIAL_AWARDS.map((a) => ({ ...a })),
    answeredQuizIds: [],
    completedGoalIds: [],
    activeEvent: null,
    requests: generateMonthRequests(1),
    tenders: generateMonthTenders(1),
    partnershipVentures: [],
    properties: [initialProperty],
    contracts: [
      {
        id: 'ctr-init-1',
        title: 'Makine Murabaha Taksidi',
        customerName: 'Ostim Kalıp Sanayi',
        monthlyInflow: 145_000,
        monthsLeft: 4,
      },
    ],
    lawsuits: [],
    penalties: [],
    ledger: [
      {
        id: 'log-init',
        month: 1,
        text: `${cleanName} (${cleanFounder}), 1 Ocak 2026 tarihinde İstanbul Fatih Merkez Şube ile kuruldu (Açılış Döngüsü ${normalizedCycle}/20).`,
        amountDelta: 0,
        tone: 'neutral',
      },
    ],
    dealsCompleted: 0,
    propertiesSold: 0,
    difficultyMode: 'normal',
    unitsDelivered: 16,
    lawsuitsWonOrSettled: 0,
    lawsuitsLost: 0,
    liveConfig: {
      difficultyMultiplier: 1,
      rewardMultiplier: 1,
    },
    lastFeedback: null,
  };

  return syncRatingAndCheckEnd(base);
}

export function createFounderExecutive(founderName: string): ExecutiveProfile {
  return {
    id: 'exec-founder',
    name: founderName.trim() || DEFAULT_FOUNDER_NAME,
    title: 'Kurucu Genel Müdür',
    background: 'Bankanın kurucu lideri ve Yönetim Kurulu doğal üyesi.',
    university: 'Kurucu Yönetim',
    experienceYears: 20,
    specialty: 'Şube Yöneticisi',
    monthlyCost: 0,
    perkLabel: 'Kurucu liderlik & stratejik koordinasyon (+%5 verim)',
    bonusType: 'profit_boost',
    bonusValue: 5,
    source: 'kurucu',
  };
}

export function createDefaultGovernanceSlots(
  founderName: string
): BankGovernanceSlot[] {
  const boardRoles: Array<{ title: string; note: string }> = [
    { title: 'Yönetim Kurulu Başkanı', note: 'Banka stratejisi ve genel kurul temsili' },
    { title: 'Yönetim Kurulu Başkan Vekili', note: 'Üst düzey ortaklıklar ve büyüme' },
    { title: 'YK Üyesi · Denetim Komitesi', note: 'İç kontrol, İKA ve 17:00 denetim uyumu' },
    { title: 'YK Üyesi · Kredi & Murabaha Komitesi', note: 'Ticari finansman tahsis limitleri' },
    { title: 'YK Üyesi · Risk Yönetimi Komitesi', note: 'Likidite, döviz ve genel risk limiti' },
    { title: 'YK Üyesi · Katılım Danışma Kurulu', note: 'Faizsiz finans ve fetva standartları' },
    { title: 'YK Üyesi · İhale & Şehircilik', note: 'Gayrimenkul ve deprem güvenli şantiye' },
    { title: 'YK Üyesi · Hukuk & Regülasyon', note: 'BDDK mevzuatı ve dava savunması' },
    { title: 'YK Üyesi · Enerji & Reel Ticaret', note: 'GES, otomotiv filo ve emtia ticareti' },
    { title: 'YK Üyesi · Müşteri & Şube Ağı', note: '81 il yaygınlaşma ve katılma fonları' },
  ];

  const gmyRoles: Array<{ title: string; note: string }> = [
    { title: 'Hazine & Sermaye Piyasaları GMY', note: 'Döviz, Altın, Borsa ve likidite yönetimi' },
    { title: 'Kredi & Murabaha Finansmanı GMY', note: 'KOBİ, Murabaha ve ticari tahsis' },
    { title: 'Şubeler & Saha Operasyon GMY', note: 'İlçe şubeleri, müdürler ve mevduat' },
    { title: 'Risk Yönetimi & İKA İç Kontrol GMY', note: '17:00 kasa kapanışı ve risk kalkanı' },
    { title: 'Teknoloji, Proje & İhale GMY', note: 'Müteahhitlik, şantiye ve dijital kanallar' },
  ];

  return [
    {
      slotId: 'gov-gm-1',
      role: 'genel_mudur',
      roleTitle: 'Genel Müdür',
      departmentNote: 'İcra başkanı, şube ağı ve yönetim kurulu koordinasyonu',
      assignee: createFounderExecutive(founderName),
    },
    ...gmyRoles.map((item, idx) => ({
      slotId: `gov-gmy-${idx + 1}`,
      role: 'gmy' as const,
      roleTitle: item.title,
      departmentNote: item.note,
      assignee: null,
    })),
    ...boardRoles.map((item, idx) => ({
      slotId: `gov-yk-${idx + 1}`,
      role: 'yonetim_kurulu' as const,
      roleTitle: item.title,
      departmentNote: item.note,
      assignee: null,
    })),
  ];
}

export function staffToExecutiveCandidate(staff: StaffMember): ExecutiveProfile {
  const bonusType: ExecutiveProfile['bonusType'] =
    staff.specialty === 'Hazine & Borsa Analisti'
      ? 'profit_boost'
      : staff.specialty === 'Proje & İhale Uzmanı'
        ? 'tender_discount'
        : staff.specialty === 'Murabaha Uzmanı'
          ? 'risk_control'
          : 'deposit_trust';
  return {
    id: `staff-${staff.id}`,
    name: staff.name,
    title: `${staff.specialty} (Kadro İçi Terfi)`,
    background: `${staff.university} · ${staff.bonusLabel}`,
    university: staff.university,
    experienceYears: Math.max(2, Math.round((staff.skillLevel - 65) / 2)),
    specialty: staff.specialty,
    monthlyCost: Math.round(staff.monthlySalary * 0.25),
    perkLabel: staff.bonusLabel,
    bonusType,
    bonusValue: staff.skillLevel >= 88 ? 4 : 3,
    source: 'kadro',
  };
}

export function ensureGovernanceDefaults(state: GameState): GameState {
  const hasSlots =
    Array.isArray(state.governanceSlots) && state.governanceSlots.length === 16;
  const hasPool =
    Array.isArray(state.executivePool) && state.executivePool.length > 0;

  return {
    ...state,
    partners: Array.isArray(state.partners) ? state.partners : [],
    auditCases: deduplicateById(Array.isArray(state.auditCases) ? state.auditCases : []),
    provinces: Array.isArray(state.provinces)
      ? state.provinces.map((p) => ({
          ...p,
          districts: Array.isArray(p.districts) ? p.districts : [],
        }))
      : [],
    openedBranches: deduplicateById(
      Array.isArray(state.openedBranches) ? state.openedBranches : []
    ),
    staff: deduplicateById(Array.isArray(state.staff) ? state.staff : []),
    jobOffers: Array.isArray(state.jobOffers) ? state.jobOffers : [],
    rivalTransfers: Array.isArray(state.rivalTransfers) ? state.rivalTransfers : [],
    marketAssets: Array.isArray(state.marketAssets) ? state.marketAssets : [],
    tradeInventory: deduplicateById(
      Array.isArray(state.tradeInventory) ? state.tradeInventory : []
    ),
    awards: Array.isArray(state.awards) ? state.awards : [],
    answeredQuizIds: Array.isArray(state.answeredQuizIds) ? state.answeredQuizIds : [],
    completedGoalIds: Array.isArray(state.completedGoalIds) ? state.completedGoalIds : [],
    requests: Array.isArray(state.requests) ? state.requests : [],
    tenders: Array.isArray(state.tenders)
      ? state.tenders.map((t, idx) =>
          Array.isArray(t.customerApplicants) && t.customerApplicants.length > 0
            ? {
                ...t,
                customerApplicants: t.customerApplicants.map((app, aIdx) =>
                  typeof app.proposedOfferAmount === 'number' &&
                  app.proposedOfferAmount > 0
                    ? app
                    : {
                        ...app,
                        proposedOfferAmount: Math.max(
                          t.basePrice,
                          Math.round(
                            (t.basePrice * (app.isSpeculativeTrap ? 1.18 : 1.04 + aIdx * 0.03)) /
                              10_000
                          ) * 10_000
                        ),
                      }
                ),
              }
            : {
                ...t,
                customerApplicants: generateApplicantsForTender(
                  idx,
                  state.month || 1,
                  t,
                  t.id
                ),
              }
        )
      : [],
    partnershipVentures: deduplicateById(
      Array.isArray(state.partnershipVentures) ? state.partnershipVentures : []
    ),
    properties: Array.isArray(state.properties) ? state.properties : [],
    contracts: deduplicateById(Array.isArray(state.contracts) ? state.contracts : []),
    lawsuits: deduplicateById(Array.isArray(state.lawsuits) ? state.lawsuits : []),
    penalties: deduplicateById(Array.isArray(state.penalties) ? state.penalties : []),
    ledger: deduplicateById(Array.isArray(state.ledger) ? state.ledger : []),
    governanceSlots: hasSlots
      ? state.governanceSlots
      : createDefaultGovernanceSlots(state.founderName),
    executivePool: hasPool
      ? state.executivePool
      : PLAYER_EXECUTIVE_POOL.map((e) => ({ ...e })),
  };
}

export function getGovernanceCandidatePool(state: GameState): ExecutiveProfile[] {
  const normalized = ensureGovernanceDefaults(state);
  const founder = createFounderExecutive(normalized.founderName);
  const pool = normalized.executivePool ?? [];
  const staffCandidates = normalized.staff.map(staffToExecutiveCandidate);
  return [founder, ...pool, ...staffCandidates];
}

export function getGovernanceBonuses(state: GameState) {
  const slots =
    Array.isArray(state.governanceSlots) && state.governanceSlots.length > 0
      ? state.governanceSlots
      : createDefaultGovernanceSlots(state.founderName);

  let profitBoostPct = 0;
  let ikaShieldPct = 0;
  let tenderDiscountPct = 0;
  let depositTrustPct = 0;
  let riskControlPct = 0;
  let monthlyGovernanceCost = 0;
  let gmFilled = 0;
  let gmyFilled = 0;
  let boardFilled = 0;

  for (const slot of slots) {
    if (!slot.assignee) continue;
    if (slot.role === 'genel_mudur') gmFilled += 1;
    if (slot.role === 'gmy') gmyFilled += 1;
    if (slot.role === 'yonetim_kurulu') boardFilled += 1;
    monthlyGovernanceCost += slot.assignee.monthlyCost;
    if (slot.assignee.bonusType === 'profit_boost') {
      profitBoostPct += slot.assignee.bonusValue;
    } else if (slot.assignee.bonusType === 'ika_shield') {
      ikaShieldPct += slot.assignee.bonusValue;
    } else if (slot.assignee.bonusType === 'tender_discount') {
      tenderDiscountPct += slot.assignee.bonusValue;
    } else if (slot.assignee.bonusType === 'deposit_trust') {
      depositTrustPct += slot.assignee.bonusValue;
    } else if (slot.assignee.bonusType === 'risk_control') {
      riskControlPct += slot.assignee.bonusValue;
    }
  }

  return {
    gmFilled,
    gmyFilled,
    boardFilled,
    totalFilled: gmFilled + gmyFilled + boardFilled,
    totalSeats: slots.length,
    profitBoostPct: clamp(profitBoostPct, 0, 35),
    ikaShieldPct: clamp(ikaShieldPct, 0, 30),
    tenderDiscountPct: clamp(tenderDiscountPct, 0, 20),
    depositTrustPct: clamp(depositTrustPct, 0, 25),
    riskControlPct: clamp(riskControlPct, 0, 25),
    monthlyGovernanceCost,
  };
}

export function assignGovernanceSeat(
  state: GameState,
  slotId: string,
  candidateId: string
): GameState {
  const safeState = ensureGovernanceDefaults(state);
  const slots = safeState.governanceSlots ?? [];
  const targetSlot = slots.find((s) => s.slotId === slotId);
  if (!targetSlot) return safeState;

  const candidates = getGovernanceCandidatePool(safeState);
  const chosen = candidates.find((c) => c.id === candidateId);
  if (!chosen) return safeState;

  const updatedSlots = slots.map((s) => {
    if (s.slotId === slotId) {
      return { ...s, assignee: { ...chosen } };
    }
    if (s.assignee?.id === candidateId) {
      return { ...s, assignee: null };
    }
    return s;
  });

  const next: GameState = {
    ...safeState,
    governanceSlots: updatedSlots,
    ledger: appendLedger(
      safeState.ledger,
      safeState.month,
      `Yönetim Ataması: ${chosen.name} -> ${targetSlot.roleTitle} (${chosen.perkLabel}).`,
      0,
      'positive'
    ),
    lastFeedback: {
      title: `${targetSlot.roleTitle} Atandı`,
      detail: `${chosen.name} göreve başladı · ${chosen.perkLabel}`,
      tone: 'positive',
    },
  };
  return syncRatingAndCheckEnd(next);
}

export function unassignGovernanceSeat(
  state: GameState,
  slotId: string
): GameState {
  const safeState = ensureGovernanceDefaults(state);
  const slots = safeState.governanceSlots ?? [];
  const targetSlot = slots.find((s) => s.slotId === slotId);
  if (!targetSlot || !targetSlot.assignee) return safeState;

  const prevName = targetSlot.assignee.name;
  const updatedSlots = slots.map((s) =>
    s.slotId === slotId ? { ...s, assignee: null } : s
  );

  const next: GameState = {
    ...safeState,
    governanceSlots: updatedSlots,
    ledger: appendLedger(
      safeState.ledger,
      safeState.month,
      `${targetSlot.roleTitle} görevindeki ${prevName} koltuktan alındı.`,
      0,
      'neutral'
    ),
    lastFeedback: {
      title: 'Koltuk Boşaltıldı',
      detail: `${targetSlot.roleTitle} koltuğuna yeni atama yapabilirsiniz.`,
      tone: 'neutral',
    },
  };
  return syncRatingAndCheckEnd(next);
}

export function autoFillEmptyGovernanceSeats(state: GameState): GameState {
  const safeState = ensureGovernanceDefaults(state);
  const slots = safeState.governanceSlots ?? [];
  const candidates = getGovernanceCandidatePool(safeState);
  const usedIds = new Set(
    slots.map((s) => s.assignee?.id).filter((id): id is string => Boolean(id))
  );

  let assignedCount = 0;
  const updatedSlots = slots.map((slot) => {
    if (slot.assignee) return slot;
    const match = candidates.find((c) => !usedIds.has(c.id));
    if (!match) return slot;
    usedIds.add(match.id);
    assignedCount += 1;
    return { ...slot, assignee: { ...match } };
  });

  if (assignedCount === 0) return safeState;

  const next: GameState = {
    ...safeState,
    governanceSlots: updatedSlots,
    ledger: appendLedger(
      safeState.ledger,
      safeState.month,
      `Kurumsal Yönetim Kurulu tamamlandı: ${assignedCount} boş GMY / YK koltuğuna atama yapıldı.`,
      0,
      'positive'
    ),
    lastFeedback: {
      title: 'Yönetim Kurulu Tamamlandı',
      detail: `${assignedCount} koltuk profesyonel yönetici ve kurul üyeleriyle dolduruldu.`,
      tone: 'positive',
    },
  };
  return syncRatingAndCheckEnd(next);
}

export function refreshUniversityCandidates(state: GameState): GameState {
  const hiredIds = new Set(state.staff.map((s) => s.id));
  const currentIds = new Set(state.jobOffers.map((j) => j.id));
  const remainingAll = INITIAL_UNIVERSITY_OFFERS.filter((c) => !hiredIds.has(c.id));
  const unseen = remainingAll.filter((c) => !currentIds.has(c.id));
  const combined =
    unseen.length >= 8
      ? unseen.slice(0, 8)
      : [...unseen, ...remainingAll.filter((c) => currentIds.has(c.id))].slice(0, 8);

  return {
    ...state,
    jobOffers: combined.map((c) => ({ ...c })),
    lastFeedback: {
      title: 'Üniversite Kariyer Havuzu Yenilendi',
      detail: `${combined.length} güncel üniversite adayı listelendi (Toplam ${remainingAll.length} müsait aday).`,
      tone: 'positive',
    },
  };
}

export function refreshVipEliteUniversityCandidates(state: GameState): GameState {
  const hiredIds = new Set(state.staff.map((s) => s.id));
  const eliteSorted = INITIAL_UNIVERSITY_OFFERS
    .filter((c) => !hiredIds.has(c.id))
    .slice()
    .sort((a, b) => b.skillLevel - a.skillLevel || a.monthlySalary - b.monthlySalary)
    .slice(0, 8);

  return {
    ...state,
    jobOffers: eliteSorted.map((c) => ({ ...c })),
    lastFeedback: {
      title: 'VIP Yıldız Kadro Seçkisi Açıldı',
      detail: `En yüksek yetkinlik puanına sahip ${eliteSorted.length} üniversite mezunu adayı öncelikli olarak listelendi.`,
      tone: 'positive',
    },
  };
}

export function openDistrictBranch(
  state: GameState,
  provinceId: string,
  districtId: string
): GameState {
  if (state.status !== 'playing') return state;
  const province = state.provinces.find((p) => p.id === provinceId);
  const district = province?.districts.find((d) => d.id === districtId);
  if (!province || !district || district.opened) return state;

  if (state.cash < district.openCost) {
    return {
      ...state,
      lastFeedback: {
        title: 'Şube Açılışı İçin Nakit Yetersiz',
        detail: `${province.name} / ${district.name} şubesi için ${formatTRY(district.openCost)} gereklidir.`,
        tone: 'warning',
      },
    };
  }

  const newBranch = buildBranchRegisterForMonth(
    {
      id: district.id,
      provinceId: province.id,
      provinceName: province.name,
      districtName: district.name,
      openedMonth: state.month,
      monthlyBaseRevenue: district.monthlyBaseRevenue,
      managerId: null,
      profitSharePct: 10,
      lastMonthNetProfit: district.monthlyBaseRevenue,
    },
    state.month,
    state.openedBranches.length,
    92,
    0
  );

  const netCash = -district.openCost + district.depositBonus;
  const updatedProvinces = state.provinces.map((p) =>
    p.id === provinceId
      ? {
          ...p,
          districts: p.districts.map((d) =>
            d.id === districtId ? { ...d, opened: true } : d
          ),
        }
      : p
  );

  const next: GameState = {
    ...state,
    cash: state.cash + netCash,
    depositPool: state.depositPool + district.depositBonus,
    satisfaction: state.satisfaction + 4,
    nationalFoundation: Math.min(100, state.nationalFoundation + 2),
    provinces: updatedProvinces,
    openedBranches: [...state.openedBranches, newBranch],
    ledger: appendLedger(
      state.ledger,
      state.month,
      `${province.name} (${district.name}) şubesi açıldı (${formatTRY(district.depositBonus)} yerel mevduat).`,
      netCash,
      'positive'
    ),
    lastFeedback: {
      title: `${province.name} — ${district.name} Şubesi Açıldı!`,
      detail: `Her ay taban +${formatTRY(district.monthlyBaseRevenue)} şube geliri üretecek. Müdür atamayı unutmayın.`,
      tone: 'positive',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function hireUniversityCandidate(
  state: GameState,
  candidateId: string
): GameState {
  if (state.status !== 'playing') return state;
  const candidate = state.jobOffers.find((c) => c.id === candidateId);
  if (!candidate) return state;

  const next: GameState = {
    ...state,
    staff: [...state.staff, { ...candidate }],
    jobOffers: state.jobOffers.filter((c) => c.id !== candidateId),
    satisfaction: state.satisfaction + 2,
    ledger: appendLedger(
      state.ledger,
      state.month,
      `${candidate.name} (${candidate.university}) bankanıza işe alındı.`,
      0,
      'positive'
    ),
    lastFeedback: {
      title: 'Yeni Uzman İşe Alındı',
      detail: `${candidate.name} kadroya katıldı. Şube Müdürü olarak atayabilirsiniz.`,
      tone: 'positive',
    },
  };
  return syncRatingAndCheckEnd(next);
}

export function poachRivalStaff(
  state: GameState,
  candidateId: string
): GameState {
  if (state.status !== 'playing') return state;
  const candidate = state.rivalTransfers.find((c) => c.id === candidateId);
  if (!candidate) return state;

  if (state.cash < candidate.transferFee) {
    return {
      ...state,
      lastFeedback: {
        title: 'Transfer Bütçesi Yetersiz',
        detail: `${candidate.name} transferi için ${formatTRY(candidate.transferFee)} bonservis/imza bedeli gereklidir.`,
        tone: 'warning',
      },
    };
  }

  const next: GameState = {
    ...state,
    cash: state.cash - candidate.transferFee,
    staff: [...state.staff, { ...candidate, transferFee: 0 }],
    rivalTransfers: state.rivalTransfers.filter((c) => c.id !== candidateId),
    ledger: appendLedger(
      state.ledger,
      state.month,
      `${candidate.name} (${candidate.previousBank}) bankamıza transfer edildi.`,
      -candidate.transferFee,
      'positive'
    ),
    lastFeedback: {
      title: 'Başarılı Yönetici Transfer Edildi!',
      detail: `${candidate.name} artık kadronuzda. İstediğiniz şubeye müdür atayabilirsiniz.`,
      tone: 'positive',
    },
  };
  return syncRatingAndCheckEnd(next);
}

export function assignManagerToBranch(
  state: GameState,
  staffId: string,
  branchId: string,
  profitSharePct: number
): GameState {
  if (state.status !== 'playing') return state;
  const person = state.staff.find((s) => s.id === staffId);
  const targetBranch = state.openedBranches.find((b) => b.id === branchId);
  if (!person || !targetBranch) return state;

  const cleanShare = clamp(Math.round(profitSharePct), 5, 25);

  // Remove person from previous branch if they were managing another branch, and replace previous manager on target branch
  const updatedBranches = state.openedBranches.map((b) => {
    if (b.id === branchId) {
      return { ...b, managerId: staffId, profitSharePct: cleanShare };
    }
    if (b.managerId === staffId) {
      return { ...b, managerId: null };
    }
    return b;
  });

  const updatedStaff = state.staff.map((s) => {
    if (s.id === staffId) {
      return { ...s, assignedBranchId: branchId };
    }
    if (s.assignedBranchId === branchId) {
      return { ...s, assignedBranchId: null };
    }
    return s;
  });

  const next: GameState = {
    ...state,
    openedBranches: updatedBranches,
    staff: updatedStaff,
    ledger: appendLedger(
      state.ledger,
      state.month,
      `${person.name}, ${targetBranch.provinceName}/${targetBranch.districtName} şubesine %${cleanShare} kâr payıyla müdür atandı.`,
      0,
      'neutral'
    ),
    lastFeedback: {
      title: 'Şube Müdürü Ataması Tamamlandı',
      detail: `${person.name} (%${cleanShare} şube kâr payı) görevine başladı.`,
      tone: 'positive',
    },
  };
  return syncRatingAndCheckEnd(next);
}

export function tradeMarketAsset(
  state: GameState,
  assetId: string,
  side: 'buy' | 'sell',
  qty: number
): GameState {
  if (state.status !== 'playing' || qty <= 0) return state;
  const asset = state.marketAssets.find((a) => a.id === assetId);
  if (!asset) return state;

  const cleanQty = Math.round(qty);
  const gross = Math.round(asset.price * cleanQty);
  const diff = getDifficultyProfile(state);
  const commission = Math.max(50, Math.round(gross * diff.exchangeFeePct));

  if (side === 'buy') {
    const totalDebit = gross + commission;
    if (state.cash < totalDebit) {
      return {
        ...state,
        lastFeedback: {
          title: 'Borsa Alımı İçin Nakit Yetersiz',
          detail: `${cleanQty} ${asset.unitLabel} ${asset.symbol} alımı (${formatTRY(commission)} komisyon dahil) için ${formatTRY(totalDebit)} gereklidir.`,
          tone: 'warning',
        },
      };
    }

    const newQty = asset.heldQty + cleanQty;
    const totalCost = asset.avgCost * asset.heldQty + totalDebit;
    const newAvg = totalCost / newQty;

    // Player's demand nudges the market price upward slightly!
    const demandNudge = gross >= 300_000 ? 1.025 : gross >= 100_000 ? 1.01 : 1.003;
    const nextPrice = Number((asset.price * demandNudge).toFixed(2));
    const isFxOrGold = asset.group === 'Döviz' || asset.group === 'Altın';

    const next: GameState = {
      ...state,
      cash: state.cash - totalDebit,
      totalProfit: state.totalProfit - commission,
      fxDemandMomentum: isFxOrGold
        ? state.fxDemandMomentum + gross / 1_000_000
        : state.fxDemandMomentum,
      marketAssets: state.marketAssets.map((a) =>
        a.id === assetId
          ? {
              ...a,
              heldQty: newQty,
              avgCost: newAvg,
              prevPrice: a.price,
              price: nextPrice,
              history: [...a.history.slice(1), nextPrice],
            }
          : a
      ),
      ledger: appendLedger(
        state.ledger,
        state.month,
        `Hazine Alımı: ${cleanQty} ${asset.unitLabel} ${asset.symbol} (Komisyon: ${formatTRY(commission)})`,
        -totalDebit,
        'neutral'
      ),
      lastFeedback: {
        title: `${asset.symbol} Alımı Gerçekleşti`,
        detail: `${cleanQty} ${asset.unitLabel} portföye eklendi (${formatTRY(commission)} alım makası/komisyon düşüldü).`,
        tone: 'positive',
      },
    };
    return syncRatingAndCheckEnd(next);
  }

  // Sell
  if (asset.heldQty < cleanQty) {
    return {
      ...state,
      lastFeedback: {
        title: 'Yetersiz Portföy Adedi',
        detail: `Elinizde yalnızca ${asset.heldQty} ${asset.unitLabel} ${asset.symbol} bulunuyor.`,
        tone: 'warning',
      },
    };
  }

  const netProceeds = Math.max(0, gross - commission);
  const realizedProfit = Math.round(netProceeds - asset.avgCost * cleanQty);
  const supplyNudge = gross >= 300_000 ? 0.98 : 0.992;
  const nextPrice = Number((asset.price * supplyNudge).toFixed(2));

  const next: GameState = {
    ...state,
    cash: state.cash + netProceeds,
    totalProfit: state.totalProfit + realizedProfit,
    totalRevenue: state.totalRevenue + Math.max(0, realizedProfit),
    marketAssets: state.marketAssets.map((a) =>
      a.id === assetId
        ? {
            ...a,
            heldQty: a.heldQty - cleanQty,
            avgCost: a.heldQty - cleanQty === 0 ? 0 : a.avgCost,
            prevPrice: a.price,
            price: nextPrice,
            history: [...a.history.slice(1), nextPrice],
          }
        : a
    ),
    ledger: appendLedger(
      state.ledger,
      state.month,
      `Hazine Satışı: ${cleanQty} ${asset.unitLabel} ${asset.symbol} (Komisyon: ${formatTRY(commission)} · Net: ${formatTRY(realizedProfit)})`,
      netProceeds,
      realizedProfit >= 0 ? 'positive' : 'warning'
    ),
    lastFeedback: {
      title: `${asset.symbol} Satışı Tamamlandı`,
      detail: `${formatTRY(netProceeds)} kasaya geçti (${formatTRY(commission)} makas düşüldü · Sonuç: ${formatTRY(realizedProfit)}).`,
      tone: realizedProfit >= 0 ? 'positive' : 'warning',
    },
  };
  return syncRatingAndCheckEnd(next);
}

export interface LiveMarketQuote {
  price: number;
  prevPrice: number;
  history: number[];
}

export function applyLiveMarketQuotes(
  state: GameState,
  quotes: Record<string, LiveMarketQuote>,
  source: 'live' | 'fallback',
  updatedAt?: string
): GameState {
  if (!quotes || Object.keys(quotes).length === 0) return state;

  const updatedAssets = state.marketAssets.map((asset) => {
    const q = quotes[asset.id];
    if (!q || !Number.isFinite(q.price) || q.price <= 0) return asset;
    const cleanPrice = Number(q.price.toFixed(q.price < 100 ? 2 : 0));
    const cleanPrev = Number((q.prevPrice || q.price).toFixed(q.price < 100 ? 2 : 0));
    const cleanHistory =
      Array.isArray(q.history) && q.history.length >= 4
        ? q.history.slice(-14).map((v) => Number(v.toFixed(v < 100 ? 2 : 0)))
        : [...asset.history.slice(1), cleanPrice];

    return {
      ...asset,
      price: cleanPrice,
      prevPrice: cleanPrev,
      history: cleanHistory,
    };
  });

  const timeLabel = updatedAt
    ? new Date(updatedAt).toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Anlık';

  return {
    ...state,
    marketAssets: updatedAssets,
    isLiveMarketSynced: source === 'live',
    lastMarketSyncLabel:
      source === 'live'
        ? `Canlı piyasa verisi (${timeLabel})`
        : `Simülasyon yedek verisi (${timeLabel})`,
    marketSummaryNote:
      source === 'live'
        ? `Gerçek Borsa İstanbul, TCMB/Küresel Kur, Brent Petrol ve Altın fiyatları (${timeLabel}) senkronize edildi.`
        : state.marketSummaryNote,
  };
}

export function buyTradeLot(state: GameState, templateId: string): GameState {
  if (state.status !== 'playing') return state;
  const tpl = COMMERCE_CATALOG.find((t) => t.id === templateId);
  if (!tpl) return state;

  const hasAutoHub = state.openedBranches.some(
    (b) => b.provinceId === 'bursa' || b.provinceId === 'kocaeli'
  );
  const effectiveCost =
    tpl.category === 'otomobil' && hasAutoHub
      ? Math.round((tpl.buyCost * 0.92) / 1000) * 1000
      : tpl.buyCost;

  if (state.cash < effectiveCost) {
    return {
      ...state,
      lastFeedback: {
        title: 'Ticaret Sermayesi Yetersiz',
        detail: `${tpl.title} alımı için kasada ${formatTRY(effectiveCost)} bulunmalıdır.`,
        tone: 'warning',
      },
    };
  }

  const owned: OwnedTradeAsset = {
    id: ensureUniqueId(
      `trd-own-m${state.month}-${state.tradeInventory.length + 1}`,
      state.tradeInventory
    ),
    templateId: tpl.id,
    category: tpl.category,
    title: tpl.title,
    quantityLabel: tpl.quantityLabel,
    costBasis: effectiveCost,
    baseResaleValue: tpl.baseResaleValue,
    canLease: tpl.canLease,
    isLeased: false,
    monthlyLeaseIncome: tpl.monthlyLeaseIncome,
    boughtMonth: state.month,
    imagePath: tpl.imagePath,
  };

  const next: GameState = {
    ...state,
    cash: state.cash - effectiveCost,
    satisfaction: state.satisfaction + tpl.satisfactionImpact,
    nationalFoundation: Math.min(
      100,
      state.nationalFoundation + tpl.nationalImpact
    ),
    riskExposure: clamp(
      state.riskExposure + Math.round(tpl.riskPct * 0.14),
      0,
      60
    ),
    tradeInventory: [owned, ...state.tradeInventory],
    ledger: appendLedger(
      state.ledger,
      state.month,
      `Ticari Emtia Alımı: ${tpl.title} (${tpl.quantityLabel})`,
      -effectiveCost,
      'neutral'
    ),
    lastFeedback: {
      title: 'Ticari Mal Stoka Alındı',
      detail: `${tpl.title} envantere eklendi. Piyasa yükseldiğinde satabilir veya uygun ise İcare kiraya bağlayabilirsiniz.`,
      tone: 'positive',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function leaseTradeAsset(state: GameState, assetId: string): GameState {
  if (state.status !== 'playing') return state;
  const item = state.tradeInventory.find((i) => i.id === assetId);
  if (!item || !item.canLease || item.isLeased) return state;

  const next: GameState = {
    ...state,
    satisfaction: state.satisfaction + 2,
    tradeInventory: state.tradeInventory.map((i) =>
      i.id === assetId ? { ...i, isLeased: true } : i
    ),
    ledger: appendLedger(
      state.ledger,
      state.month,
      `${item.title} İcare filo/ekipman kirasına bağlandı (+${formatTRY(item.monthlyLeaseIncome)}/ay).`,
      0,
      'positive'
    ),
    lastFeedback: {
      title: 'İcare Kira Geliri Aktif',
      detail: `${item.title} her ay ${formatTRY(item.monthlyLeaseIncome)} düzenli kira kazandıracak.`,
      tone: 'positive',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function sellTradeAsset(state: GameState, assetId: string): GameState {
  if (state.status !== 'playing') return state;
  const item = state.tradeInventory.find((i) => i.id === assetId);
  if (!item) return state;

  const salePrice = getTradeResalePrice(state, item);
  const profit = salePrice - item.costBasis;

  const next: GameState = {
    ...state,
    cash: state.cash + salePrice,
    totalProfit: state.totalProfit + profit,
    totalRevenue: state.totalRevenue + Math.max(0, profit),
    monthlyProfit: state.monthlyProfit + profit,
    dealsCompleted: state.dealsCompleted + 1,
    satisfaction: state.satisfaction + (profit > 0 ? 2 : 0),
    tradeInventory: state.tradeInventory.filter((i) => i.id !== assetId),
    ledger: appendLedger(
      state.ledger,
      state.month,
      `Ticari Satış: ${item.title} (Kâr: ${formatTRY(profit)})`,
      salePrice,
      profit >= 0 ? 'positive' : 'warning'
    ),
    lastFeedback: {
      title: 'Ticari Satış Tamamlandı',
      detail: `${item.title} ${formatTRY(salePrice)} bedelle satıldı (Net Kâr: ${formatTRY(profit)}).`,
      tone: profit >= 0 ? 'positive' : 'warning',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function answerAcademyQuestion(
  state: GameState,
  questionId: string,
  selectedIdx: number
): GameState {
  if (state.status !== 'playing' || state.answeredQuizIds.includes(questionId)) {
    return state;
  }
  const q = ACADEMY_QUIZ.find((item) => item.id === questionId);
  if (!q) return state;

  const isCorrect = selectedIdx === q.correctIndex;
  const bonus = isCorrect ? 65_000 : 0;
  const natDelta = isCorrect ? 2 : 0;

  const next: GameState = {
    ...state,
    cash: state.cash + bonus,
    totalProfit: state.totalProfit + bonus,
    totalRevenue: state.totalRevenue + bonus,
    nationalFoundation: state.nationalFoundation + natDelta,
    answeredQuizIds: [...state.answeredQuizIds, questionId],
    ledger: appendLedger(
      state.ledger,
      state.month,
      isCorrect
        ? `Katılım Akademisi (${q.topic}) doğru yanıtlandı (+${formatTRY(bonus)} teşvik).`
        : `Katılım Akademisi (${q.topic}) sorusu gözden geçirildi.`,
      bonus,
      isCorrect ? 'positive' : 'neutral'
    ),
    lastFeedback: {
      title: isCorrect ? 'Doğru! Katılım Teşviki Kazanıldı' : 'Bilgi Notu İncelendi',
      detail: q.explanation,
      tone: isCorrect ? 'positive' : 'neutral',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function resolveMonthlyEvent(
  state: GameState,
  choiceId: string
): GameState {
  if (
    state.status !== 'playing' ||
    !state.activeEvent ||
    state.activeEvent.resolved
  ) {
    return state;
  }

  const choice = state.activeEvent.choices.find((c) => c.id === choiceId);
  if (!choice) return state;

  let lawsuits = state.lawsuits;
  if (
    choice.triggersLawsuit &&
    choice.lawsuitPlaintiff &&
    choice.lawsuitReason
  ) {
    lawsuits = [
      createLawsuit(
        state,
        choice.lawsuitPlaintiff,
        choice.lawsuitReason,
        `${state.activeEvent.title}: ${choice.outcomeSummary}`,
        300_000,
        true
      ),
      ...state.lawsuits,
    ];
  }

  const next: GameState = {
    ...state,
    cash: state.cash + choice.cashDelta,
    totalProfit: state.totalProfit + choice.cashDelta,
    satisfaction: state.satisfaction + choice.satisfactionDelta,
    nationalFoundation: state.nationalFoundation + choice.nationalDelta,
    lawsuits,
    activeEvent: {
      ...state.activeEvent,
      resolved: true,
      chosenSummary: choice.outcomeSummary,
    },
    ledger: appendLedger(
      state.ledger,
      state.month,
      `${state.activeEvent.title}: ${choice.outcomeSummary}`,
      choice.cashDelta,
      choice.nationalDelta < 0
        ? 'negative'
        : choice.cashDelta < 0
          ? 'neutral'
          : 'positive'
    ),
    lastFeedback: {
      title: state.activeEvent.title,
      detail: choice.outcomeSummary,
      tone: choice.nationalDelta < 0 ? 'negative' : 'positive',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function processCustomerRequest(
  state: GameState,
  requestId: string,
  decision: 'approve_fair' | 'approve_greedy' | 'reject'
): GameState {
  if (state.status !== 'playing') return state;
  const req = state.requests.find((r) => r.id === requestId);
  if (!req || req.resolved) return state;

  if (decision === 'reject') {
    const satDelta = req.isTrap ? 3 : -2;
    const outcomeText = req.isTrap
      ? 'Usulsüz talep reddedildi · Ulusal Temel korundu (+3 Memnuniyet)'
      : 'Talep reddedildi (-2 Memnuniyet)';
    const next: GameState = {
      ...state,
      satisfaction: state.satisfaction + satDelta,
      nationalFoundation: req.isTrap
        ? Math.min(100, state.nationalFoundation + 2)
        : state.nationalFoundation,
      requests: state.requests.map((r) =>
        r.id === requestId ? { ...r, resolved: true, outcomeText } : r
      ),
      ledger: appendLedger(
        state.ledger,
        state.month,
        req.isTrap
          ? `${req.customerName} usulsüz talebi reddedildi.`
          : `${req.customerName} finansman talebi reddedildi.`,
        0,
        req.isTrap ? 'positive' : 'neutral'
      ),
      lastFeedback: {
        title: req.isTrap ? 'İlke İhlali Önledi' : 'Talep Reddedildi',
        detail: outcomeText,
        tone: req.isTrap ? 'positive' : 'neutral',
      },
    };
    return syncRatingAndCheckEnd(next);
  }

  if (req.category === 'katilma') {
    const next: GameState = {
      ...state,
      cash: state.cash + req.amount,
      depositPool: state.depositPool + req.amount,
      satisfaction: state.satisfaction + req.fairSatisfaction,
      dealsCompleted: state.dealsCompleted + 1,
      requests: state.requests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              resolved: true,
              outcomeText: `Katılma havuzuna ${formatTRY(req.amount)} fon girişi sağlandı.`,
            }
          : r
      ),
      ledger: appendLedger(
        state.ledger,
        state.month,
        `${req.customerName} Katılma Hesabı açılışı`,
        req.amount,
        'positive'
      ),
      lastFeedback: {
        title: 'Katılma Fonu Girişi',
        detail: `${formatTRY(req.amount)} kasaya ve katılma havuzuna eklendi.`,
        tone: 'positive',
      },
    };
    return syncRatingAndCheckEnd(next);
  }

  if (state.cash < req.amount) {
    return {
      ...state,
      lastFeedback: {
        title: 'Yetersiz Likidite',
        detail: `Bu işlem için kasada en az ${formatTRY(req.amount)} bulunmalıdır.`,
        tone: 'warning',
      },
    };
  }

  if (req.isTrap) {
    const fine = req.trapFine ?? 480_000;
    const natHit = req.trapNationalHit ?? 20;
    const shortProfit =
      decision === 'approve_greedy' ? req.greedyProfit : req.fairProfit;
    const netCashChange = shortProfit - fine;
    const penalty = {
      id: ensureUniqueId(
        `pen-m${state.month}-${state.penalties.length + 1}`,
        state.penalties
      ),
      month: state.month,
      authority: 'BDDK & Katılım Denetim Kurulu',
      reason:
        req.trapReason ?? 'Faizsiz bankacılık ve ulusal iktisat ilkesi ihlali.',
      fineAmount: fine,
      nationalImpact: -natHit,
    };

    const newLawsuit = createLawsuit(
      state,
      req.customerName,
      'Tek Taraflı Sözleşme İhlali',
      `${req.title} işlemindeki hukuksuz yapılandırma nedeniyle müşteri ve denetçi itirazı dava dosyasına dönüştü.`,
      340_000,
      true
    );

    const next: GameState = {
      ...state,
      cash: state.cash + netCashChange,
      totalProfit: state.totalProfit + netCashChange,
      monthlyProfit: state.monthlyProfit + netCashChange,
      satisfaction:
        state.satisfaction +
        (decision === 'approve_greedy'
          ? req.greedySatisfaction
          : req.fairSatisfaction),
      nationalFoundation: state.nationalFoundation - natHit,
      riskExposure: clamp(state.riskExposure + 12, 0, 60),
      penalties: [penalty, ...state.penalties],
      lawsuits: [newLawsuit, ...state.lawsuits],
      requests: state.requests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              resolved: true,
              outcomeText: `ULUSAL TEMEL CEZASI: ${formatTRY(fine)} idari para cezası kesildi!`,
            }
          : r
      ),
      ledger: appendLedger(
        state.ledger,
        state.month,
        `BDDK Cezası (${req.customerName}): ${formatTRY(fine)} ceza kesildi (Net etki)`,
        netCashChange,
        'negative'
      ),
      lastFeedback: {
        title: 'Ulusal Temel Cezası Kesildi',
        detail: `${formatTRY(fine)} ceza kesildi, Ulusal Temel -${natHit} düştü ve dava açıldı!`,
        tone: 'negative',
      },
    };
    return syncRatingAndCheckEnd(next);
  }

  const isGreedy = decision === 'approve_greedy';
  const hasIzmir = state.openedBranches.some((b) => b.provinceId === 'izmir');
  const rewardMul = state.liveConfig?.rewardMultiplier ?? 1;
  const diffProfile = getDifficultyProfile(state);
  const diffMul = state.liveConfig?.difficultyMultiplier ?? diffProfile.multiplier;
  const dealRiskPct = calculateRequestRiskPct(req, state.initialCapital);
  const grossProfit = Math.round(
    (isGreedy ? req.greedyProfit : req.fairProfit) *
      (hasIzmir ? 1.08 : 1) *
      diffProfile.profitMult *
      rewardMul
  );
  // Realistic credit risk provision (şüpheli alacak karşılığı) reduces easy profit & creates real loss risk in Zor/Kriz
  const creditLossReserve =
    diffProfile.defaultRiskChancePct > 0
      ? Math.round(
          req.amount *
            ((dealRiskPct / 100) * (diffProfile.defaultRiskChancePct / 100) * (isGreedy ? 1.45 : 1))
        )
      : 0;
  const profit = grossProfit - creditLossReserve;
  const satDelta = isGreedy ? req.greedySatisfaction : req.fairSatisfaction;
  const totalRepayment = req.amount + grossProfit;
  const upFront = Math.round(totalRepayment * 0.35);
  const monthlyInstallment = Math.round((totalRepayment - upFront) / 4);

  const newContract = {
    id: ensureUniqueId(
      `ctr-m${state.month}-${state.contracts.length + 1}`,
      state.contracts
    ),
    title: req.title,
    customerName: req.customerName,
    monthlyInflow: monthlyInstallment,
    monthsLeft: 4,
  };

  // Dynamic lawsuit trigger: combines 3-warning limit, customer dissatisfaction %, and risk magnitude!
  let lawsuits = state.lawsuits;
  let greedWarnings = isGreedy ? state.greedWarnings + 1 : state.greedWarnings;
  const dealRiskPoints = isGreedy
    ? calculateRequestRiskPoints(req, state.initialCapital)
    : -2;
  const nextSatisfaction = clamp(state.satisfaction + satDelta, 0, 100);
  const nextRiskExposure = clamp(
    Math.round(state.riskExposure + dealRiskPoints * (isGreedy ? diffMul : 1)),
    0,
    60
  );
  const nextDissatisfactionPct = 100 - nextSatisfaction;
  const projectedPressure = Math.round(
    ((Math.min(3, greedWarnings) / 3) * 42 +
      nextDissatisfactionPct * 0.52 +
      nextRiskExposure * 0.58 +
      (isGreedy ? dealRiskPoints * 0.75 : 0)) *
      (isGreedy ? Math.max(0.85, Math.min(1.4, diffMul)) : 1)
  );

  let lawsuitMsg = '';
  if (isGreedy && (greedWarnings >= 3 || projectedPressure >= 75)) {
    const triggerReason =
      greedWarnings >= 3
        ? '3 uyarı sınırı aşıldığı için'
        : `müşteri memnuniyetsizliği (%${nextDissatisfactionPct}) ve işlem risk oranı (%${dealRiskPct}) dava eşiğini (%${Math.min(100, projectedPressure)}) geçtiği için`;
    greedWarnings = 0;
    const newLawsuit = createLawsuit(
      state,
      req.customerName,
      'Gizli Maliyet ve Fahiş Vade Farkı',
      `${req.title} sözleşmesinde fahiş vade farkı uygulandığı ve ${triggerReason} müşteri tarafından dava açıldı.`,
      Math.round(profit * 1.25 * diffMul),
      true
    );
    lawsuits = [newLawsuit, ...state.lawsuits];
    lawsuitMsg = ` · Dava açıldı (${projectedPressure >= 75 ? `Baskı %${Math.min(100, projectedPressure)}` : '3/3 Sınır'})!`;
  } else if (isGreedy) {
    lawsuitMsg = ` · Uyarı ${greedWarnings}/3 · Memnuniyetsizlik %${nextDissatisfactionPct} · Risk %${dealRiskPct} · Baskı %${Math.min(100, projectedPressure)}`;
  }

  const netImmediate = upFront - req.amount - creditLossReserve;
  const reserveNote =
    creditLossReserve > 0 ? ` · Risk karşılığı: -${formatTRY(creditLossReserve)}` : '';
  const next: GameState = {
    ...state,
    cash: state.cash + netImmediate,
    totalProfit: state.totalProfit + profit,
    totalRevenue: state.totalRevenue + Math.max(0, grossProfit),
    monthlyProfit: state.monthlyProfit + profit,
    satisfaction: state.satisfaction + satDelta,
    nationalFoundation: isGreedy
      ? state.nationalFoundation - 1
      : Math.min(100, state.nationalFoundation + 2),
    greedWarnings,
    riskExposure: nextRiskExposure,
    contracts: [newContract, ...state.contracts],
    lawsuits,
    dealsCompleted: state.dealsCompleted + 1,
    requests: state.requests.map((r) =>
      r.id === requestId
        ? {
            ...r,
            resolved: true,
            outcomeText: `${isGreedy ? 'Yüksek marjla' : 'Adil kârla'} onaylandı · Net ${formatTRY(profit)}${reserveNote}${lawsuitMsg}`,
          }
        : r
    ),
    ledger: appendLedger(
      state.ledger,
      state.month,
      `${req.customerName} (${req.category.toUpperCase()}) finansmanı${reserveNote}`,
      netImmediate,
      profit < 0 ? 'negative' : isGreedy ? 'warning' : 'positive'
    ),
    lastFeedback: {
      title: profit < 0 ? 'Risk Karşılığı Nedeniyle Zarar!' : isGreedy ? 'Yüksek Marjlı Onay' : 'Ticari Finansman Onaylandı',
      detail: `Peşinat alındı, kalan 4 ay ${formatTRY(monthlyInstallment)}/ay tahsil edilecek.${reserveNote}${lawsuitMsg}`,
      tone: profit < 0 ? 'negative' : isGreedy ? 'warning' : 'positive',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function submitTenderBid(
  state: GameState,
  tenderId: string,
  bidAmount: number
): GameState {
  if (state.status !== 'playing') return state;
  const tender = state.tenders.find((t) => t.id === tenderId);
  if (!tender || tender.status !== 'open') return state;

  if (bidAmount < tender.basePrice) {
    return {
      ...state,
      lastFeedback: {
        title: 'Geçersiz İhale Teklifi',
        detail: `Teklif tutarı muhammen bedel olan ${formatTRY(tender.basePrice)} altında olamaz.`,
        tone: 'warning',
      },
    };
  }

  const hasAnkara = state.openedBranches.some((b) => b.provinceId === 'ankara');
  const hasProExpert = state.staff.some(
    (s) => s.specialty === 'Proje & İhale Uzmanı'
  );
  const discountPct = (hasAnkara ? 0.06 : 0) + (hasProExpert ? 0.05 : 0);
  const effectiveBidCost = Math.round(bidAmount * (1 - discountPct));

  if (state.cash < effectiveBidCost) {
    return {
      ...state,
      lastFeedback: {
        title: 'Yetersiz Kasa Bakiyesi',
        detail: `${formatTRY(effectiveBidCost)} tutarındaki ihale bedeli için kasada yeterli nakit yok.`,
        tone: 'warning',
      },
    };
  }

  const won = bidAmount >= tender.rivalBid;
  if (!won) {
    const next: GameState = {
      ...state,
      tenders: state.tenders.map((t) =>
        t.id === tenderId ? { ...t, status: 'lost' } : t
      ),
      ledger: appendLedger(
        state.ledger,
        state.month,
        `${tender.title} ihalesi rakip teklif nedeniyle kaybedildi.`,
        0,
        'neutral'
      ),
      lastFeedback: {
        title: 'İhale Rakibe Gitti',
        detail: `Teklifiniz (${formatTRY(bidAmount)}) rakip konsorsiyumun altında kaldı.`,
        tone: 'neutral',
      },
    };
    return syncRatingAndCheckEnd(next);
  }

  const propId = `prop-m${state.month}-${state.properties.length + 1}`;
  const isReady = tender.buildTurns === 0;
  const hasAntalya = state.openedBranches.some((b) => b.provinceId === 'antalya');
  const antalyaBonus = hasAntalya ? 1.06 : 1;

  const tenderStage = getConstructionStageInfo(
    tender.buildTurns,
    Math.max(1, tender.buildTurns)
  );

  const newProp: PropertyAsset = {
    id: propId,
    name: tender.title.replace(' İhalesi', ''),
    location: tender.location,
    assetType: tender.assetType,
    areaSqm: tender.areaSqm,
    floors: tender.assetType === 'land' ? 0 : 6,
    unitsCount: tender.assetType === 'land' ? 0 : 24,
    riskPct: tender.riskPct,
    costBasis: effectiveBidCost,
    turnsRemaining: tender.buildTurns,
    totalBuildTurns: tender.buildTurns,
    constructionProgressPct: tenderStage.progressPct,
    constructionStageLabel: tenderStage.stageLabel,
    estimatedValue:
      Math.round((tender.estimatedSaleValue * antalyaBonus) / 1000) * 1000,
    canDevelopBuilding: tender.assetType === 'land',
    materialQuality: 'standart',
    isLeased: false,
    monthlyRent: 0,
    buyers: isReady
      ? generateBuyersForAsset(
          propId,
          tender.estimatedSaleValue,
          state.month,
          antalyaBonus
        )
      : [],
    sold: false,
  };

  let penalties = state.penalties;
  let extraFine = 0;
  if (tender.nationalImpact < 0) {
    extraFine = 400_000;
    penalties = [
      {
        id: ensureUniqueId(
          `pen-tnd-m${state.month}-${state.penalties.length + 1}`,
          state.penalties
        ),
        month: state.month,
        authority: 'Çevre & İmar Denetim Kurulu',
        reason: `${tender.title} ihalesi ulusal şehircilik ve kamu yararı ilkelerine aykırı bulundu.`,
        fineAmount: extraFine,
        nationalImpact: tender.nationalImpact,
      },
      ...state.penalties,
    ];
  }

  const netCashDelta = -effectiveBidCost - extraFine;
  const next: GameState = {
    ...state,
    cash: state.cash + netCashDelta,
    totalProfit: state.totalProfit - extraFine,
    constructionSpendMomentum:
      state.constructionSpendMomentum + effectiveBidCost / 1_000_000,
    nationalFoundation: state.nationalFoundation + tender.nationalImpact,
    riskExposure: clamp(
      state.riskExposure + Math.round(tender.riskPct * 0.14),
      0,
      60
    ),
    tenders: state.tenders.map((t) =>
      t.id === tenderId ? { ...t, status: 'won' } : t
    ),
    properties: [newProp, ...state.properties],
    penalties,
    ledger: appendLedger(
      state.ledger,
      state.month,
      extraFine > 0
        ? `${tender.title} ihalesi kazanıldı ancak Ulusal Temel Cezası (${formatTRY(extraFine)}) kesildi!`
        : `${tender.title} (${tender.areaSqm.toLocaleString('tr-TR')} m²) ihalesi ${formatTRY(effectiveBidCost)} maliyetle kazanıldı.`,
      netCashDelta,
      extraFine > 0 ? 'negative' : 'positive'
    ),
    lastFeedback: {
      title: extraFine > 0 ? 'İhale Kazanıldı + Ulusal Ceza!' : 'İhale Kazanıldı!',
      detail:
        extraFine > 0
          ? `${tender.title} portföye eklendi ancak ${formatTRY(extraFine)} kamu zararı cezası uygulandı.`
          : `${tender.title} ${isReady ? 'hemen talip almaya veya villa/bina inşa etmeye hazır.' : `${tender.buildTurns} ay sonra tamamlanacak.`}`,
      tone: extraFine > 0 ? 'negative' : 'positive',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function getPartnershipModelLabel(model: PartnershipModel): string {
  switch (model) {
    case 'ortaklik_musareke':
      return 'Ortaklık (Müşareke)';
    case 'kar_zarar_mudarebe':
      return 'Kâr-Zarar Ortaklığı (Mudarebe)';
    case 'ticari_murabaha':
      return 'Ticari Mal Devri (Murabaha)';
  }
}

export function previewPartnershipTerms(
  state: GameState,
  tender: Tender,
  applicant: TenderCustomerApplicant,
  selectedModel: PartnershipModel = applicant.preferredModel,
  customBankSharePct?: number
) {
  const hasAnkara = state.openedBranches.some((b) => b.provinceId === 'ankara');
  const hasProExpert = state.staff.some(
    (s) => s.specialty === 'Proje & İhale Uzmanı'
  );
  const govBonuses = getGovernanceBonuses(state);
  const discountPct = clamp(
    (hasAnkara ? 0.05 : 0) +
      (hasProExpert ? 0.04 : 0) +
      govBonuses.tenderDiscountPct / 100,
    0,
    0.24
  );

  const offerBasis =
    typeof applicant.proposedOfferAmount === 'number' &&
    applicant.proposedOfferAmount >= Math.round(tender.basePrice * 0.9)
      ? applicant.proposedOfferAmount
      : tender.rivalBid;

  const effectiveTotalCost = Math.max(
    Math.round(tender.basePrice * 0.9),
    Math.round((offerBasis * (1 - discountPct)) / 1000) * 1000
  );

  if (selectedModel === 'ticari_murabaha') {
    const markupPct = clamp(Math.round(tender.expectedProfitPct * 0.42), 14, 24);
    const murabahaSalePrice =
      Math.round((effectiveTotalCost * (1 + markupPct / 100)) / 1000) * 1000;
    const customerDownpayment = Math.round((murabahaSalePrice * 0.3) / 1000) * 1000;
    const installmentPrincipal = murabahaSalePrice - customerDownpayment;
    const monthlyInstallment = Math.round(installmentPrincipal / 4);
    const expectedNetProfit = murabahaSalePrice - effectiveTotalCost;

    return {
      model: selectedModel,
      modelLabel: getPartnershipModelLabel(selectedModel),
      effectiveTotalCost,
      bankCapital: effectiveTotalCost,
      customerCapital: customerDownpayment,
      bankCapPct: 100,
      customerCapPct: 0,
      bankProfitSharePct: 100,
      customerProfitSharePct: 0,
      murabahaSalePrice,
      customerDownpayment,
      monthlyInstallment,
      expectedNetProfit,
      lossRuleText:
        'Banka tapuyu satın alıp peşinat + 4 taksitli ticari kâr marjıyla müşteriye devreder; sabit nakit faiz yoktur.',
    };
  }

  if (selectedModel === 'ortaklik_musareke') {
    const defaultCustomerCapPct = clamp(applicant.customerSharePct || 35, 20, 55);
    const bankCapPct =
      typeof customBankSharePct === 'number'
        ? clamp(Math.round(customBankSharePct), 40, 80)
        : 100 - defaultCustomerCapPct;
    const customerCapPct = 100 - bankCapPct;
    const bankCapital =
      Math.round(((effectiveTotalCost * bankCapPct) / 100) / 1000) * 1000;
    const customerCapital = effectiveTotalCost - bankCapital;
    const bankProfitSharePct = clamp(
      Math.round((applicant.proposedBankProfitSharePct + bankCapPct) / 2),
      45,
      78
    );
    const customerProfitSharePct = 100 - bankProfitSharePct;

    return {
      model: selectedModel,
      modelLabel: getPartnershipModelLabel(selectedModel),
      effectiveTotalCost,
      bankCapital,
      customerCapital,
      bankCapPct,
      customerCapPct,
      bankProfitSharePct,
      customerProfitSharePct,
      murabahaSalePrice: 0,
      customerDownpayment: 0,
      monthlyInstallment: 0,
      expectedNetProfit: Math.round(
        ((effectiveTotalCost * (tender.expectedProfitPct * 0.65)) / 100) *
          (bankProfitSharePct / 100)
      ),
      lossRuleText: `Ortak sermaye modeli: Kâr %${bankProfitSharePct}/%${customerProfitSharePct} bölüşülür; olası zarar sermaye payı (%${bankCapPct}/%${customerCapPct}) oranında paylaşılır.`,
    };
  }

  // kar_zarar_mudarebe
  const bankProfitSharePct = clamp(
    applicant.proposedBankProfitSharePct || 65,
    45,
    78
  );
  const customerProfitSharePct = 100 - bankProfitSharePct;
  return {
    model: selectedModel,
    modelLabel: getPartnershipModelLabel(selectedModel),
    effectiveTotalCost,
    bankCapital: effectiveTotalCost,
    customerCapital: 0,
    bankCapPct: 100,
    customerCapPct: 0,
    bankProfitSharePct,
    customerProfitSharePct,
    murabahaSalePrice: 0,
    customerDownpayment: 0,
    monthlyInstallment: 0,
    expectedNetProfit: Math.round(
      ((effectiveTotalCost * (tender.expectedProfitPct * 0.72)) / 100) *
        (bankProfitSharePct / 100)
    ),
    lossRuleText: `Emek-Sermaye ortaklığı: Kâr %${bankProfitSharePct} Banka / %${customerProfitSharePct} Müşteri paylaşılır; olağan zarar sermayedara aittir, müşteri emeğini kaybeder.`,
  };
}

export function computeModelScenarioComparison(
  state: GameState,
  tender: Tender,
  applicant: TenderCustomerApplicant,
  selectedModel: PartnershipModel = applicant.preferredModel,
  customBankSharePct?: number
): ModelScenarioComparison {
  const terms = previewPartnershipTerms(
    state,
    tender,
    applicant,
    selectedModel,
    customBankSharePct
  );
  const totalCapital = Math.max(1, terms.effectiveTotalCost);

  if (selectedModel === 'ticari_murabaha') {
    const fixedProfit = Math.max(0, terms.murabahaSalePrice - terms.effectiveTotalCost);
    const note =
      'Mal devri kesinleşir; banka peşinat + 4 taksitle açıklanan ticari kâr marjını tahsil eder (değişken kâr-zarar ortaklığı değildir).';
    return {
      isFixedTradeTransfer: true,
      profitScenario: {
        label: 'Alım-Satım Gerçekleştiğinde',
        returnPct: Math.round((fixedProfit / totalCapital) * 100),
        totalValue: terms.murabahaSalePrice,
        netProfitLoss: fixedProfit,
        bankPayout: terms.murabahaSalePrice,
        bankDelta: fixedProfit,
        customerPayout: 0,
        customerDelta: -fixedProfit,
        ruleNote: note,
      },
      lossScenario: {
        label: 'Piyasa %15 Düşerse',
        returnPct: Math.round((fixedProfit / totalCapital) * 100),
        totalValue: terms.murabahaSalePrice,
        netProfitLoss: fixedProfit,
        bankPayout: terms.murabahaSalePrice,
        bankDelta: fixedProfit,
        customerPayout: 0,
        customerDelta: -fixedProfit,
        ruleNote:
          'Mülkiyet devri sonrası piyasa fiyat değişimi alıcıya (müşteriye) aittir; gecikmede bile faiz eklenmez.',
      },
    };
  }

  // Profit scenario: +20% commercial realization
  const profitPct = 20;
  const grossProfit = Math.round((totalCapital * profitPct) / 100);
  const bankProfit = Math.round((grossProfit * terms.bankProfitSharePct) / 100);
  const customerProfit = grossProfit - bankProfit;

  // Loss scenario: -15% market contraction
  const lossPct = -15;
  const grossLoss = Math.round((totalCapital * 15) / 100);

  if (selectedModel === 'ortaklik_musareke') {
    const bankLoss = Math.round(grossLoss * (terms.bankCapital / totalCapital));
    const customerLoss = grossLoss - bankLoss;
    return {
      isFixedTradeTransfer: false,
      profitScenario: {
        label: '+%20 Piyasa Kârı',
        returnPct: profitPct,
        totalValue: totalCapital + grossProfit,
        netProfitLoss: grossProfit,
        bankPayout: terms.bankCapital + bankProfit,
        bankDelta: bankProfit,
        customerPayout: terms.customerCapital + customerProfit,
        customerDelta: customerProfit,
        ruleNote: `Kâr %${terms.bankProfitSharePct} banka / %${terms.customerProfitSharePct} müşteri oranında bölüşülür.`,
      },
      lossScenario: {
        label: '-%15 Piyasa Zararı',
        returnPct: lossPct,
        totalValue: Math.max(0, totalCapital - grossLoss),
        netProfitLoss: -grossLoss,
        bankPayout: Math.max(0, terms.bankCapital - bankLoss),
        bankDelta: -bankLoss,
        customerPayout: Math.max(0, terms.customerCapital - customerLoss),
        customerDelta: -customerLoss,
        ruleNote: `Zarar sermaye katkısı (%${terms.bankCapPct} / %${terms.customerCapPct}) oranında ortak paylaşılır.`,
      },
    };
  }

  // kar_zarar_mudarebe
  const bankLoss = Math.min(terms.bankCapital, grossLoss);
  return {
    isFixedTradeTransfer: false,
    profitScenario: {
      label: '+%20 Piyasa Kârı',
      returnPct: profitPct,
      totalValue: totalCapital + grossProfit,
      netProfitLoss: grossProfit,
      bankPayout: terms.bankCapital + bankProfit,
      bankDelta: bankProfit,
      customerPayout: customerProfit,
      customerDelta: customerProfit,
      ruleNote: `Kâr %${terms.bankProfitSharePct} banka / %${terms.customerProfitSharePct} girişimci oranında paylaşılır.`,
    },
    lossScenario: {
      label: '-%15 Piyasa Zararı',
      returnPct: lossPct,
      totalValue: Math.max(0, totalCapital - bankLoss),
      netProfitLoss: -bankLoss,
      bankPayout: Math.max(0, terms.bankCapital - bankLoss),
      bankDelta: -bankLoss,
      customerPayout: 0,
      customerDelta: 0,
      ruleNote: 'Olağan zararı sermayedar (banka) üstlenir; girişimci emeğini kaybeder.',
    },
  };
}

export function submitCustomerTenderOffer(
  state: GameState,
  tenderId: string,
  input: CustomerTenderOfferInput
): GameState {
  if (state.status !== 'playing') return state;
  const safeState = ensureGovernanceDefaults(state);
  const tender = safeState.tenders.find((t) => t.id === tenderId);
  if (!tender || tender.status !== 'open') {
    return {
      ...safeState,
      lastFeedback: {
        title: 'Teklif Alınamadı',
        detail: 'Bu ihale artık açık teklif kabul etmiyor.',
        tone: 'warning',
      },
    };
  }

  const customerName = (input.customerName ?? '').trim();
  const sector = (input.sector ?? '').trim();
  const offerAmount = Math.round(Number(input.offerAmount));
  const bankProfitSharePct = Math.round(Number(input.proposedBankProfitSharePct));
  const model = input.preferredModel;
  const customerSharePct =
    model === 'ortaklik_musareke'
      ? Math.round(Number(input.customerSharePct))
      : 0;

  if (customerName.length < 2) {
    return {
      ...safeState,
      lastFeedback: {
        title: 'Eksik Müşteri Bilgisi',
        detail: 'Lütfen teklif veren müşteri veya kurum adını en az 2 karakter girin.',
        tone: 'warning',
      },
    };
  }

  if (sector.length < 2) {
    return {
      ...safeState,
      lastFeedback: {
        title: 'Eksik Sektör Bilgisi',
        detail: 'Lütfen müşterinin faaliyet sektörünü belirtin.',
        tone: 'warning',
      },
    };
  }

  if (!Number.isFinite(offerAmount) || offerAmount < tender.basePrice) {
    return {
      ...safeState,
      lastFeedback: {
        title: 'Teklif Muhammen Bedelin Altında',
        detail: `Müşteri teklifi en az ${formatTRY(tender.basePrice)} olmalıdır.`,
        tone: 'warning',
      },
    };
  }

  if (
    !Number.isFinite(bankProfitSharePct) ||
    bankProfitSharePct < 40 ||
    bankProfitSharePct > 85
  ) {
    return {
      ...safeState,
      lastFeedback: {
        title: 'Geçersiz Kâr Payı Oranı',
        detail: 'Banka kâr paylaşım oranı %40 ile %85 arasında olmalıdır.',
        tone: 'warning',
      },
    };
  }

  if (
    model === 'ortaklik_musareke' &&
    (!Number.isFinite(customerSharePct) ||
      customerSharePct < 15 ||
      customerSharePct > 60)
  ) {
    return {
      ...safeState,
      lastFeedback: {
        title: 'Geçersiz Sermaye Katkısı',
        detail: 'Müşareke modelinde müşteri sermaye payı %15 ile %60 arasında olmalıdır.',
        tone: 'warning',
      },
    };
  }

  const existingApplicants = tender.customerApplicants ?? [];
  const applicantId = ensureUniqueId(
    `${tender.id}-custom-${existingApplicants.length + 1}`,
    existingApplicants
  );

  // Deterministic reliability/risk score grounded in offer ratio, equity skin-in-the-game, and tender risk
  const skinInGameBonus = model === 'ortaklik_musareke' ? Math.round(customerSharePct * 0.28) : 0;
  const overbidRatio = offerAmount / Math.max(1, tender.basePrice);
  const overbidRiskPenalty = overbidRatio > 1.25 ? 10 : overbidRatio > 1.15 ? 4 : 0;
  const reliabilityScore = clamp(
    74 + skinInGameBonus - Math.round(overbidRiskPenalty * 0.6) - Math.round(tender.riskPct * 0.15),
    50,
    95
  );
  const riskFactorPct = clamp(
    Math.round(tender.riskPct * 0.72 + overbidRiskPenalty - skinInGameBonus * 0.5 + 6),
    8,
    78
  );

  const customPlan = (input.tradePlanSummary ?? '').trim();
  const modelText =
    model === 'ortaklik_musareke'
      ? `Müşteri %${customerSharePct} sermaye katkısıyla ortak alım teklif etti; kâr %${bankProfitSharePct}/%${100 - bankProfitSharePct}, zarar sermaye oranında bölüşülür.`
      : model === 'kar_zarar_mudarebe'
        ? `Müşteri işletme emeğini koyarak %${bankProfitSharePct}/%${100 - bankProfitSharePct} kâr-zarar ortaklığı teklif etti.`
        : `Müşteri varlığı %30 peşinat ve 4 taksitli Murabaha ile devralmak üzere ${formatTRY(offerAmount)} teklif verdi.`;

  const newApplicant: TenderCustomerApplicant = {
    id: applicantId,
    customerName,
    sector,
    profileNote: 'Banka aracılığıyla kaydedilen güncel müşteri teklifi.',
    preferredModel: model,
    customerSharePct,
    proposedBankProfitSharePct: bankProfitSharePct,
    proposedOfferAmount: offerAmount,
    isCustomBid: true,
    tradePlanSummary: customPlan.length >= 8 ? customPlan : modelText,
    reliabilityScore,
    riskFactorPct,
    isSpeculativeTrap: false,
    complianceClue:
      model === 'ticari_murabaha'
        ? 'Gerçek varlık devri ve açık kâr marjı şartına uygun müşteri teklifi.'
        : 'Sabit faiz taahhüdü içermez; kâr ve zarar reel varlık satışına bağlanmıştır.',
  };

  const next: GameState = {
    ...safeState,
    tenders: safeState.tenders.map((t) =>
      t.id === tenderId
        ? { ...t, customerApplicants: [...existingApplicants, newApplicant] }
        : t
    ),
    ledger: appendLedger(
      safeState.ledger,
      safeState.month,
      `${tender.title} için yeni müşteri teklifi alındı: ${customerName} · ${formatTRY(offerAmount)} (${getPartnershipModelLabel(model)}).`,
      0,
      'neutral'
    ),
    lastFeedback: {
      title: 'Yeni Müşteri Teklifi Kaydedildi',
      detail: `${customerName}, ${formatTRY(offerAmount)} tutarında ${getPartnershipModelLabel(model)} teklifi verdi. İsterseniz bu teklifi seçip ihaleyi sonuçlandırabilirsiniz.`,
      tone: 'positive',
    },
  };

  return next;
}

export function executeCustomerTenderPartnership(
  state: GameState,
  tenderId: string,
  applicantId: string,
  selectedModel?: PartnershipModel,
  customBankSharePct?: number
): GameState {
  if (state.status !== 'playing') return state;
  const safeState = ensureGovernanceDefaults(state);
  const tender = safeState.tenders.find((t) => t.id === tenderId);
  if (!tender || tender.status !== 'open') return safeState;

  const applicants = tender.customerApplicants ?? [];
  const applicant = applicants.find((a) => a.id === applicantId);
  if (!applicant) return safeState;

  const model = selectedModel ?? applicant.preferredModel;
  const terms = previewPartnershipTerms(
    safeState,
    tender,
    applicant,
    model,
    customBankSharePct
  );

  if (safeState.cash < terms.bankCapital) {
    return {
      ...safeState,
      lastFeedback: {
        title: 'Ortaklık Sermayesi Yetersiz',
        detail: `${applicant.customerName} ile ${terms.modelLabel} için kasada ${formatTRY(terms.bankCapital)} bulunmalıdır.`,
        tone: 'warning',
      },
    };
  }

  let penalties = [...safeState.penalties];
  let lawsuits = [...safeState.lawsuits];
  let extraFine = 0;
  let nationalDelta = tender.nationalImpact;
  let satDelta = 4;

  if (tender.nationalImpact < 0) {
    extraFine += 350_000;
    penalties = [
      {
        id: ensureUniqueId(
          `pen-tnd-m${safeState.month}-${penalties.length + 1}`,
          penalties
        ),
        month: safeState.month,
        authority: 'Çevre & İmar Denetim Kurulu',
        reason: `${tender.title} ihalesi kamu yararı ve imar hukukuna aykırı bulundu.`,
        fineAmount: 350_000,
        nationalImpact: tender.nationalImpact,
      },
      ...penalties,
    ];
  }

  if (applicant.isSpeculativeTrap) {
    const trapFine = 280_000;
    extraFine += trapFine;
    nationalDelta -= 12;
    satDelta -= 10;
    penalties = [
      {
        id: ensureUniqueId(
          `pen-trap-m${safeState.month}-${penalties.length + 1}`,
          penalties
        ),
        month: safeState.month,
        authority: 'Katılım Danışma Kurulu & BDDK',
        reason:
          applicant.trapReason ??
          `${applicant.customerName} ile sabit garanti getiri/usulsüz sözleşme ihlali.`,
        fineAmount: trapFine,
        nationalImpact: -12,
      },
      ...penalties,
    ];
    lawsuits = [
      createLawsuit(
        safeState,
        'Katılım Danışma Denetim Heyeti',
        'Kâr Payı Dağıtım Haksızlığı',
        `${tender.title} dosyasında faizsiz bankacılık ilkesine aykırı sabit getiri taahhüdü tespit edildi.`,
        240_000,
        true
      ),
      ...lawsuits,
    ];
  }

  // Murabaha immediate title transfer + 4-month installment contract
  if (model === 'ticari_murabaha') {
    const netCashChange = -terms.effectiveTotalCost + terms.customerDownpayment - extraFine;
    const profit = terms.murabahaSalePrice - terms.effectiveTotalCost;
    const rewardMul = safeState.liveConfig?.rewardMultiplier ?? 1;
    const scaledProfit = Math.round(profit * rewardMul);
    const newContract = {
      id: ensureUniqueId(
        `ctr-mrb-m${safeState.month}-${safeState.contracts.length + 1}`,
        safeState.contracts
      ),
      title: `${tender.title} (Murabaha Devri)`,
      customerName: applicant.customerName,
      monthlyInflow: terms.monthlyInstallment,
      monthsLeft: 4,
    };

    const next: GameState = {
      ...safeState,
      cash: safeState.cash + netCashChange,
      totalProfit: safeState.totalProfit + scaledProfit - extraFine,
      totalRevenue: safeState.totalRevenue + Math.max(0, scaledProfit),
      monthlyProfit: safeState.monthlyProfit + scaledProfit,
      satisfaction: safeState.satisfaction + satDelta,
      nationalFoundation: safeState.nationalFoundation + nationalDelta,
      dealsCompleted: safeState.dealsCompleted + 1,
      constructionSpendMomentum:
        safeState.constructionSpendMomentum + terms.effectiveTotalCost / 1_000_000,
      tenders: safeState.tenders.map((t) =>
        t.id === tenderId ? { ...t, status: 'won' } : t
      ),
      contracts: [newContract, ...safeState.contracts],
      penalties,
      lawsuits,
      ledger: appendLedger(
        safeState.ledger,
        safeState.month,
        `${tender.title} ihalesi ${applicant.customerName} adına Murabaha ile devredildi (%30 peşinat + 4 taksit).`,
        netCashChange,
        extraFine > 0 ? 'negative' : 'positive'
      ),
      lastFeedback: {
        title: extraFine > 0 ? 'Murabaha Devri + Denetim Cezası!' : 'Ticari Murabaha İhalesi Tamamlandı',
        detail: `Varlık ihaleden alınıp ${applicant.customerName} adına devredildi; peşinat tahsil edildi, kalan 4 ay ${formatTRY(terms.monthlyInstallment)}/ay gelecek.`,
        tone: extraFine > 0 ? 'negative' : 'positive',
      },
    };
    return syncRatingAndCheckEnd(next);
  }

  // Müşareke or Mudarebe active partnership venture
  const existingVentures = safeState.partnershipVentures ?? [];
  const ventureId = ensureUniqueId(
    `vnt-m${safeState.month}-${existingVentures.length + 1}`,
    existingVentures
  );
  const projectRiskPct = clamp(
    Math.round((tender.riskPct + applicant.riskFactorPct) / 2),
    8,
    85
  );

  const newVenture: PartnershipVenture = {
    id: ventureId,
    tenderId: tender.id,
    title: tender.title.replace(' İhalesi', ''),
    location: tender.location,
    provinceId: tender.provinceId,
    assetType: tender.assetType,
    areaSqm: tender.areaSqm,
    customerName: applicant.customerName,
    customerSector: applicant.sector,
    model,
    totalAssetCost: terms.effectiveTotalCost,
    bankCapital: terms.bankCapital,
    customerCapital: terms.customerCapital,
    bankProfitSharePct: terms.bankProfitSharePct,
    customerProfitSharePct: terms.customerProfitSharePct,
    baseExpectedProfitPct: tender.expectedProfitPct,
    projectRiskPct,
    turnsRemaining: tender.buildTurns,
    totalTurns: Math.max(1, tender.buildTurns),
    startedMonth: safeState.month,
    tradePlanSummary: applicant.tradePlanSummary,
    isNegligentCustomer: applicant.isSpeculativeTrap,
    status: 'aktif',
  };

  const netCashDelta = -terms.bankCapital - extraFine;
  const next: GameState = {
    ...safeState,
    cash: safeState.cash + netCashDelta,
    totalProfit: safeState.totalProfit - extraFine,
    satisfaction: safeState.satisfaction + (extraFine > 0 ? -6 : 3),
    nationalFoundation: safeState.nationalFoundation + nationalDelta,
    riskExposure: clamp(
      safeState.riskExposure + Math.round(projectRiskPct * 0.12),
      0,
      60
    ),
    constructionSpendMomentum:
      safeState.constructionSpendMomentum + terms.effectiveTotalCost / 1_000_000,
    tenders: safeState.tenders.map((t) =>
      t.id === tenderId ? { ...t, status: 'won' } : t
    ),
    partnershipVentures: [newVenture, ...existingVentures],
    penalties,
    lawsuits,
    ledger: appendLedger(
      safeState.ledger,
      safeState.month,
      `${tender.title} · ${applicant.customerName} ile ${terms.modelLabel} başlatıldı (Banka Sermayesi: ${formatTRY(terms.bankCapital)}).`,
      netCashDelta,
      extraFine > 0 ? 'negative' : 'positive'
    ),
    lastFeedback: {
      title:
        extraFine > 0
          ? 'Ortaklık Başlatıldı + İlke Cezası!'
          : `${terms.modelLabel} Başlatıldı`,
      detail:
        tender.buildTurns === 0
          ? `${applicant.customerName} ile arsa ortaklığı kuruldu. Ticari kapanışı şimdi sonuçlandırabilirsiniz.`
          : `${applicant.customerName} ile ortaklık kuruldu (${tender.buildTurns} gün/dönem sonra kâr-zarar sonuçlandırılacak).`,
      tone: extraFine > 0 ? 'negative' : 'positive',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function startPropertyPartnership(
  state: GameState,
  propertyId: string,
  model: 'ortaklik_musareke' | 'kar_zarar_mudarebe'
): GameState {
  if (state.status !== 'playing') return state;
  const safeState = ensureGovernanceDefaults(state);
  const prop = safeState.properties.find((p) => p.id === propertyId);
  if (!prop || prop.sold || prop.turnsRemaining > 0 || prop.isLeased) {
    return safeState;
  }

  const existingVentures = safeState.partnershipVentures ?? [];
  const ventureId = ensureUniqueId(
    `vnt-prop-m${safeState.month}-${existingVentures.length + 1}`,
    existingVentures
  );

  const isMusareke = model === 'ortaklik_musareke';
  const customerName = isMusareke
    ? 'Anadolu Çatı & Yapı Ortaklığı'
    : 'Karahan Lojistik & Depolama A.Ş.';
  const customerSector = isMusareke ? 'İnşaat & Şehircilik' : 'Ticari İşletme';

  const totalAssetValue = Math.max(prop.costBasis, prop.estimatedValue);
  const customerBuyIn = isMusareke
    ? Math.round((totalAssetValue * 0.35) / 1000) * 1000
    : 0;
  const bankCapital = isMusareke
    ? Math.max(100_000, prop.costBasis)
    : prop.costBasis;
  const effectivePool = isMusareke ? bankCapital + customerBuyIn : bankCapital;
  const bankProfitSharePct = isMusareke ? 60 : 65;
  const customerProfitSharePct = 100 - bankProfitSharePct;

  const newVenture: PartnershipVenture = {
    id: ventureId,
    propertyId: prop.id,
    title: prop.name,
    location: prop.location,
    provinceId: prop.location.toLowerCase().includes('istanbul')
      ? 'istanbul'
      : prop.location.toLowerCase().includes('izmir')
        ? 'izmir'
        : prop.location.toLowerCase().includes('antalya')
          ? 'antalya'
          : 'ankara',
    assetType: prop.assetType,
    areaSqm: prop.areaSqm,
    customerName,
    customerSector,
    model,
    totalAssetCost: effectivePool,
    bankCapital,
    customerCapital: customerBuyIn,
    bankProfitSharePct,
    customerProfitSharePct,
    baseExpectedProfitPct: Math.max(
      24,
      Math.round(((prop.estimatedValue - prop.costBasis) / Math.max(1, prop.costBasis)) * 100) + 12
    ),
    projectRiskPct: prop.riskPct,
    turnsRemaining: 0,
    totalTurns: 1,
    startedMonth: safeState.month,
    tradePlanSummary: isMusareke
      ? `Müşteri %35 ortaklık payı (${formatTRY(customerBuyIn)}) koydu; ticari satışta kâr %60/%40, zarar sermaye oranında paylaşılır.`
      : `Müşteri varlığın satış/işletme yönetimini üstlendi; kâr %65 Banka / %35 Müşteri paylaşılır.`,
    isNegligentCustomer: false,
    status: 'aktif',
  };

  const next: GameState = {
    ...safeState,
    cash: safeState.cash + customerBuyIn,
    satisfaction: safeState.satisfaction + 4,
    properties: safeState.properties.map((p) =>
      p.id === propertyId
        ? { ...p, sold: true, soldPrice: prop.estimatedValue }
        : p
    ),
    partnershipVentures: [newVenture, ...existingVentures],
    ledger: appendLedger(
      safeState.ledger,
      safeState.month,
      `${prop.name} varlığı ${customerName} ile ${getPartnershipModelLabel(model)} ortaklığına açıldı.`,
      customerBuyIn,
      'positive'
    ),
    lastFeedback: {
      title: `${getPartnershipModelLabel(model)} Kuruldu`,
      detail: isMusareke
        ? `Ortak müşteri ${formatTRY(customerBuyIn)} sermaye katkısı getirdi; İhale Salonu'ndan ticari kapanışla kâr-zarar sonuçlandırabilirsiniz.`
        : `${prop.name} Mudarebe girişimine devredildi; İhale Salonu'ndan kâr-zarar sonuçlandırabilirsiniz.`,
      tone: 'positive',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function computePartnershipSettlementPreview(
  state: GameState,
  venture: PartnershipVenture
) {
  const govBonuses = getGovernanceBonuses(state);
  const hasProvinceBranch = state.openedBranches.some(
    (b) => b.provinceId === venture.provinceId
  );
  const hasProExpert = state.staff.some(
    (s) => s.specialty === 'Proje & İhale Uzmanı'
  );

  const diffProfile = getDifficultyProfile(state);
  let climateShift = 0;
  if (state.marketClimate === 'Yüksek Konut Talebi') climateShift = 9;
  else if (state.marketClimate === 'Canlı İnşaat Sezonu') climateShift = 7;
  else if (state.marketClimate === 'İhracat Atılımı') climateShift = 3;
  else if (state.marketClimate === 'Sıkı Likidite Dönemi') climateShift = -26;

  const branchBonus = hasProvinceBranch ? 6 : 0;
  const expertBonus = hasProExpert ? 4 : 0;
  const govBoost = Math.round(govBonuses.profitBoostPct * 0.35);
  const riskMitigation = Math.round(govBonuses.riskControlPct * 0.45);

  const deterministicWave =
    (venture.startedMonth * 7 + venture.areaSqm + venture.projectRiskPct) % 10;

  let baseReturnPct: number;
  if (venture.isNegligentCustomer) {
    baseReturnPct = -36 - Math.max(0, Math.round(diffProfile.partnershipReturnDragPct * 0.4));
  } else if (venture.projectRiskPct >= 40) {
    baseReturnPct = -26 + riskMitigation - Math.round(diffProfile.partnershipReturnDragPct * 0.5);
  } else if (
    state.marketClimate === 'Sıkı Likidite Dönemi' &&
    venture.projectRiskPct >= 18
  ) {
    baseReturnPct = -19 + Math.min(7, riskMitigation) - Math.round(diffProfile.partnershipReturnDragPct * 0.4);
  } else if (venture.projectRiskPct >= 22 && deterministicWave <= (diffProfile.mode === 'kriz' ? 5 : 3)) {
    baseReturnPct = -14 + Math.min(5, riskMitigation) - Math.round(diffProfile.partnershipReturnDragPct * 0.35);
  } else {
    const grossFromExpected = Math.round(venture.baseExpectedProfitPct * 0.56);
    baseReturnPct =
      grossFromExpected +
      climateShift +
      branchBonus +
      expertBonus +
      govBoost -
      Math.round(venture.projectRiskPct * 0.38) -
      diffProfile.partnershipReturnDragPct;
  }

  const realizedPct = clamp(baseReturnPct, -62, 55);
  const totalCapital = Math.max(1, venture.totalAssetCost);

  if (realizedPct >= 0) {
    const netProfit = Math.round((totalCapital * realizedPct) / 100);
    const rewardMul = state.liveConfig?.rewardMultiplier ?? 1;
    const scaledProfit = Math.round(netProfit * rewardMul);
    const bankProfit = Math.round(
      (scaledProfit * venture.bankProfitSharePct) / 100
    );
    const customerProfit = scaledProfit - bankProfit;
    const bankPayout = venture.bankCapital + bankProfit;
    const customerPayout = venture.customerCapital + customerProfit;

    return {
      isProfit: true,
      realizedPct,
      realizedTotalValue: totalCapital + scaledProfit,
      netProfitLoss: scaledProfit,
      bankPayout,
      customerPayout,
      bankNetReturnDelta: bankProfit,
      summary: `Ticari proje +%${realizedPct} kârla tamamlandı. Kârın %${venture.bankProfitSharePct} payı (${formatTRY(bankProfit)}) bankaya, %${venture.customerProfitSharePct} payı (${formatTRY(customerProfit)}) müşteriye aktarıldı.`,
    };
  }

  // Realized loss (Zarar): NO guaranteed return! Follows strict Müşareke vs Mudarebe rule.
  const netLoss = Math.min(
    totalCapital,
    Math.round((totalCapital * Math.abs(realizedPct)) / 100)
  );

  if (venture.model === 'ortaklik_musareke') {
    const bankCapitalRatio = venture.bankCapital / totalCapital;
    const bankLoss = Math.round(netLoss * bankCapitalRatio);
    const customerLoss = netLoss - bankLoss;
    const bankPayout = Math.max(0, venture.bankCapital - bankLoss);
    const customerPayout = Math.max(0, venture.customerCapital - customerLoss);

    return {
      isProfit: false,
      realizedPct,
      realizedTotalValue: Math.max(0, totalCapital - netLoss),
      netProfitLoss: -netLoss,
      bankPayout,
      customerPayout,
      bankNetReturnDelta: bankPayout - venture.bankCapital,
      summary: `Piyasa daralmasıyla %${Math.abs(realizedPct)} zarar oluştu. Müşareke kuralı gereği zarar sermaye oranında bölüşüldü (Banka zararı: ${formatTRY(-bankLoss)}, Müşteri zararı: ${formatTRY(-customerLoss)}).`,
    };
  }

  // Mudarebe loss: Financial capital loss borne by Bank, entrepreneur loses labor.
  const bankLoss = Math.min(venture.bankCapital, netLoss);
  const bankPayout = Math.max(0, venture.bankCapital - bankLoss);
  return {
    isProfit: false,
    realizedPct,
    realizedTotalValue: Math.max(0, totalCapital - bankLoss),
    netProfitLoss: -bankLoss,
    bankPayout,
    customerPayout: 0,
    bankNetReturnDelta: bankPayout - venture.bankCapital,
    summary: `Proje %${Math.abs(realizedPct)} zararla kapandı. Mudarebe kuralı gereği sermaye kaybını banka üstlendi (${formatTRY(-bankLoss)}); girişimci emeğini kaybetti.`,
  };
}

export function acceleratePartnershipVenture(
  state: GameState,
  ventureId: string
): GameState {
  if (state.status !== 'playing') return state;
  const safeState = ensureGovernanceDefaults(state);
  const ventures = safeState.partnershipVentures ?? [];
  const venture = ventures.find((v) => v.id === ventureId);
  if (!venture || venture.status !== 'aktif' || venture.turnsRemaining <= 0) {
    return safeState;
  }

  const accelCost = 90_000;
  if (safeState.cash < accelCost) {
    return {
      ...safeState,
      lastFeedback: {
        title: 'Hızlandırma Bütçesi Yetersiz',
        detail: `Ekspertiz ve saha teslimini hızlandırmak için ${formatTRY(accelCost)} gereklidir.`,
        tone: 'warning',
      },
    };
  }

  const nextTurns = Math.max(0, venture.turnsRemaining - 1);
  const next: GameState = {
    ...safeState,
    cash: safeState.cash - accelCost,
    totalProfit: safeState.totalProfit - accelCost,
    partnershipVentures: ventures.map((v) =>
      v.id === ventureId ? { ...v, turnsRemaining: nextTurns } : v
    ),
    ledger: appendLedger(
      safeState.ledger,
      safeState.month,
      `${venture.title} ortaklık projesi ekspertizle hızlandırıldı (-${formatTRY(accelCost)}).`,
      -accelCost,
      'neutral'
    ),
    lastFeedback: {
      title: nextTurns === 0 ? 'Ortaklık Sonuçlandırmaya Hazır!' : 'Süreç Hızlandırıldı',
      detail:
        nextTurns === 0
          ? `${venture.title} tamamlandı; kâr-zarar dağılımını şimdi onaylayabilirsiniz.`
          : `${venture.title} için kalan süre ${nextTurns} döneme indi.`,
      tone: 'positive',
    },
  };
  return syncRatingAndCheckEnd(next);
}

export function settlePartnershipVenture(
  state: GameState,
  ventureId: string
): GameState {
  if (state.status !== 'playing') return state;
  const safeState = ensureGovernanceDefaults(state);
  const ventures = safeState.partnershipVentures ?? [];
  const venture = ventures.find((v) => v.id === ventureId);
  if (!venture || venture.status !== 'aktif' || venture.turnsRemaining > 0) {
    return safeState;
  }

  const outcome = computePartnershipSettlementPreview(safeState, venture);
  const status = outcome.isProfit ? 'kar_sonuclandi' : 'zarar_sonuclandi';
  const satDelta = outcome.isProfit ? 5 : -3;
  const natDelta = outcome.isProfit ? 3 : -2;

  const updatedVentures = ventures.map((v) =>
    v.id === ventureId
      ? {
          ...v,
          status: status as PartnershipVenture['status'],
          realizedTotalValue: outcome.realizedTotalValue,
          realizedNetProfitLoss: outcome.netProfitLoss,
          realizedBankPayout: outcome.bankPayout,
          realizedCustomerPayout: outcome.customerPayout,
          bankNetReturnDelta: outcome.bankNetReturnDelta,
          settlementSummary: outcome.summary,
          settledMonth: safeState.month,
        }
      : v
  );

  const next: GameState = {
    ...safeState,
    cash: safeState.cash + outcome.bankPayout,
    totalProfit: safeState.totalProfit + outcome.bankNetReturnDelta,
    totalRevenue:
      safeState.totalRevenue + Math.max(0, outcome.bankNetReturnDelta),
    monthlyProfit: safeState.monthlyProfit + outcome.bankNetReturnDelta,
    dealsCompleted: safeState.dealsCompleted + 1,
    propertiesSold: outcome.isProfit
      ? safeState.propertiesSold + 1
      : safeState.propertiesSold,
    satisfaction: safeState.satisfaction + satDelta,
    nationalFoundation: safeState.nationalFoundation + natDelta,
    partnershipVentures: updatedVentures,
    ledger: appendLedger(
      safeState.ledger,
      safeState.month,
      outcome.isProfit
        ? `${venture.title} (${getPartnershipModelLabel(venture.model)}) kârla sonuçlandı: Banka tahsilatı ${formatTRY(outcome.bankPayout)} (+${formatTRY(outcome.bankNetReturnDelta)} net kâr).`
        : `${venture.title} (${getPartnershipModelLabel(venture.model)}) zararla kapandı: İade ${formatTRY(outcome.bankPayout)} (${formatTRY(outcome.bankNetReturnDelta)} net zarar).`,
      outcome.bankPayout,
      outcome.isProfit ? 'positive' : 'warning'
    ),
    lastFeedback: {
      title: outcome.isProfit
        ? 'Ortaklık İhalesi Kârla Sonuçlandı!'
        : 'Ortaklık İhalesi Zararla Sonuçlandı',
      detail: outcome.summary,
      tone: outcome.isProfit ? 'positive' : 'warning',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function developLandToBuilding(
  state: GameState,
  propertyId: string,
  design: DevelopmentDesign
): GameState {
  if (state.status !== 'playing') return state;
  const prop = state.properties.find((p) => p.id === propertyId);
  if (
    !prop ||
    prop.sold ||
    !prop.canDevelopBuilding ||
    prop.turnsRemaining > 0
  ) {
    return state;
  }

  const plan = getDesignCostAndOutput(prop.estimatedValue, prop.areaSqm, design);
  if (state.cash < plan.cashCost) {
    return {
      ...state,
      lastFeedback: {
        title: 'İnşaat Sermayesi Yetersiz',
        detail: `${plan.labelSuffix} inşaatı için ${formatTRY(plan.cashCost)} nakit gereklidir.`,
        tone: 'warning',
      },
    };
  }

  let lawsuits = state.lawsuits;
  let greedWarnings = state.greedWarnings;
  let riskExposure = state.riskExposure;
  let extraMsg = '';
  if (design.materialQuality === 'ekonomik') {
    greedWarnings += 1;
    riskExposure = clamp(riskExposure + 10, 0, 60);
    const nextDissat = 100 - clamp(state.satisfaction + plan.satisfactionDelta, 0, 100);
    const pressure = Math.round((Math.min(3, greedWarnings) / 3) * 42 + nextDissat * 0.52 + riskExposure * 0.58);
    if (greedWarnings >= 2 || pressure >= 75) {
      greedWarnings = 0;
      lawsuits = [
        createLawsuit(
          state,
          'Yapı Denetim & Ön Talip Temsilcisi',
          'Ayıplı Teslimat ve Gecikme',
          `${prop.name} projesinde düşük kalite malzeme kullanımı ve yüksek risk baskısı nedeniyle dava açıldı.`,
          260_000,
          true
        ),
        ...state.lawsuits,
      ];
      extraMsg = ' Düşük malzeme kalitesi ve artan risk nedeniyle Ayıplı Eser davası açıldı!';
    } else {
      extraMsg = ` Uyarı: Ekonomik malzeme memnuniyetsizliği (%${nextDissat}) ve risk büyüklüğünü artırdı.`;
    }
  } else if (design.materialQuality === 'deprem_guvenli') {
    riskExposure = clamp(riskExposure - 4, 0, 60);
  }

  const devStage = getConstructionStageInfo(plan.buildTurns, plan.buildTurns);

  const next: GameState = {
    ...state,
    cash: state.cash - plan.cashCost,
    constructionSpendMomentum:
      state.constructionSpendMomentum + plan.cashCost / 1_000_000,
    satisfaction: state.satisfaction + plan.satisfactionDelta,
    nationalFoundation: state.nationalFoundation + plan.nationalDelta,
    greedWarnings,
    riskExposure,
    unitsDelivered: state.unitsDelivered + design.unitsCount,
    lawsuits,
    properties: state.properties.map((p) =>
      p.id === propertyId
        ? {
            ...p,
            name: `${p.name} — ${plan.labelSuffix}`,
            assetType: plan.assetType,
            floors: design.floors,
            unitsCount: design.unitsCount,
            riskPct: plan.riskPct,
            costBasis: p.costBasis + plan.cashCost,
            turnsRemaining: plan.buildTurns,
            totalBuildTurns: plan.buildTurns,
            constructionProgressPct: devStage.progressPct,
            constructionStageLabel: devStage.stageLabel,
            estimatedValue: plan.newEstimatedValue,
            canDevelopBuilding: false,
            materialQuality: design.materialQuality,
            buyers: [],
          }
        : p
    ),
    ledger: appendLedger(
      state.ledger,
      state.month,
      `${prop.name} için ${plan.labelSuffix} inşaatı başlatıldı (${design.katKarsiligi ? 'Kat Karşılığı' : 'Tam Sermaye'}).`,
      -plan.cashCost,
      design.materialQuality === 'ekonomik' ? 'warning' : 'positive'
    ),
    lastFeedback: {
      title: 'Müteahhit Projesi Başlatıldı',
      detail: `${plan.labelSuffix} ${plan.buildTurns} ay sonra tamamlanacak.${extraMsg}`,
      tone: design.materialQuality === 'ekonomik' ? 'warning' : 'positive',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function accelerateConstruction(
  state: GameState,
  propertyId: string
): GameState {
  if (state.status !== 'playing') return state;
  const prop = state.properties.find((p) => p.id === propertyId);
  if (!prop || prop.sold || prop.turnsRemaining <= 0) return state;

  if (state.cash < ACCELERATE_SHIFT_COST) {
    return {
      ...state,
      lastFeedback: {
        title: 'Ek Vardiya Bütçesi Yetersiz',
        detail: `Şantiyeyi hızlandırmak için ${formatTRY(ACCELERATE_SHIFT_COST)} gereklidir.`,
        tone: 'warning',
      },
    };
  }

  const nextTurns = Math.max(0, prop.turnsRemaining - 1);
  const stage = getConstructionStageInfo(nextTurns, prop.totalBuildTurns);
  const hasAntalya = state.openedBranches.some((b) => b.provinceId === 'antalya');
  const antalyaBonus = hasAntalya ? 1.06 : 1;

  const next: GameState = {
    ...state,
    cash: state.cash - ACCELERATE_SHIFT_COST,
    satisfaction: state.satisfaction + (nextTurns === 0 ? 3 : 1),
    properties: state.properties.map((p) =>
      p.id === propertyId
        ? {
            ...p,
            costBasis: p.costBasis + ACCELERATE_SHIFT_COST,
            turnsRemaining: nextTurns,
            constructionProgressPct: stage.progressPct,
            constructionStageLabel: stage.stageLabel,
            buyers:
              nextTurns === 0
                ? generateBuyersForAsset(
                    p.id,
                    p.estimatedValue,
                    state.month,
                    antalyaBonus
                  )
                : p.buyers,
          }
        : p
    ),
    ledger: appendLedger(
      state.ledger,
      state.month,
      nextTurns === 0
        ? `${prop.name} şantiyesi ek vardiya ile tamamlandı (-${formatTRY(ACCELERATE_SHIFT_COST)}).`
        : `${prop.name} şantiyesinde ek vardiya çalışması (${nextTurns} ay kaldı).`,
      -ACCELERATE_SHIFT_COST,
      'positive'
    ),
    lastFeedback: {
      title: nextTurns === 0 ? 'İnşaat Tamamlandı!' : 'Şantiye Hızlandırıldı',
      detail:
        nextTurns === 0
          ? `${prop.name} teslim edildi ve müşteri talipleri geldi.`
          : `${prop.name} tamamlanma süresi 1 ay kısaltıldı (${stage.stageLabel}).`,
      tone: 'positive',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function vipCompleteConstruction(
  state: GameState,
  propertyId: string
): GameState {
  if (state.status !== 'playing') return state;
  const prop = state.properties.find((p) => p.id === propertyId);
  if (!prop || prop.sold || prop.turnsRemaining <= 0) return state;

  if (state.cash < VIP_FAST_COMPLETE_COST) {
    return {
      ...state,
      lastFeedback: {
        title: 'VIP Hızlı Tamamlama Bütçesi Yetersiz',
        detail: `VIP şantiye teslimi için ${formatTRY(VIP_FAST_COMPLETE_COST)} gereklidir.`,
        tone: 'warning',
      },
    };
  }

  const stage = getConstructionStageInfo(0, prop.totalBuildTurns);
  const hasAntalya = state.openedBranches.some((b) => b.provinceId === 'antalya');
  const antalyaBonus = hasAntalya ? 1.06 : 1;

  const next: GameState = {
    ...state,
    cash: state.cash - VIP_FAST_COMPLETE_COST,
    satisfaction: state.satisfaction + 4,
    properties: state.properties.map((p) =>
      p.id === propertyId
        ? {
            ...p,
            costBasis: p.costBasis + VIP_FAST_COMPLETE_COST,
            turnsRemaining: 0,
            constructionProgressPct: stage.progressPct,
            constructionStageLabel: stage.stageLabel,
            buyers: generateBuyersForAsset(
              p.id,
              p.estimatedValue,
              state.month,
              antalyaBonus
            ),
          }
        : p
    ),
    ledger: appendLedger(
      state.ledger,
      state.month,
      `${prop.name} şantiyesi VIP Ekspres vardiya ile anında teslim edildi (-${formatTRY(VIP_FAST_COMPLETE_COST)}).`,
      -VIP_FAST_COMPLETE_COST,
      'positive'
    ),
    lastFeedback: {
      title: 'VIP Şantiye Teslim Edildi!',
      detail: `${prop.name} indirimli VIP ekip ile tamamlandı ve müşteri talipleri oluşturuldu.`,
      tone: 'positive',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function leaseProperty(state: GameState, propertyId: string): GameState {
  if (state.status !== 'playing') return state;
  const prop = state.properties.find((p) => p.id === propertyId);
  if (
    !prop ||
    prop.sold ||
    prop.turnsRemaining > 0 ||
    prop.isLeased ||
    prop.assetType === 'land'
  ) {
    return state;
  }

  const hasAntalya = state.openedBranches.some((b) => b.provinceId === 'antalya');
  const antalyaBonus = hasAntalya ? 1.15 : 1;
  const monthlyRent =
    Math.round((prop.estimatedValue * 0.085 * antalyaBonus) / 1000) * 1000;

  const next: GameState = {
    ...state,
    satisfaction: state.satisfaction + 4,
    properties: state.properties.map((p) =>
      p.id === propertyId ? { ...p, isLeased: true, monthlyRent } : p
    ),
    ledger: appendLedger(
      state.ledger,
      state.month,
      `${prop.name} İcare (Kiralama) modeline alındı (${formatTRY(monthlyRent)}/ay pasif gelir).`,
      0,
      'positive'
    ),
    lastFeedback: {
      title: 'İcare Kira Geliri Başladı',
      detail: `${prop.name} her ay ${formatTRY(monthlyRent)} düzenli kira getirisi sağlayacak.`,
      tone: 'positive',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function respondToBuyerOffer(
  state: GameState,
  propertyId: string,
  buyerId: string,
  action: 'accept' | 'counter_markup' | 'decline'
): GameState {
  if (state.status !== 'playing') return state;
  const prop = state.properties.find((p) => p.id === propertyId);
  if (!prop || prop.sold || prop.turnsRemaining > 0) return state;

  const buyer = prop.buyers.find((b) => b.id === buyerId);
  if (!buyer || buyer.status !== 'pending') return state;

  if (action === 'decline') {
    const next: GameState = {
      ...state,
      satisfaction: state.satisfaction - 1,
      properties: state.properties.map((p) =>
        p.id === propertyId
          ? {
              ...p,
              buyers: p.buyers.map((b) =>
                b.id === buyerId ? { ...b, status: 'declined' } : b
              ),
            }
          : p
      ),
      lastFeedback: {
        title: 'Talip Teklifi Reddedildi',
        detail: `${buyer.buyerName} teklifi geri çevrildi.`,
        tone: 'neutral',
      },
    };
    return syncRatingAndCheckEnd(next);
  }

  const isCounter = action === 'counter_markup';
  const finalPrice = isCounter
    ? Math.round(buyer.offerAmount * 1.14)
    : buyer.offerAmount;

  let greedWarnings = state.greedWarnings;
  if (isCounter && buyer.reliability === 'Yüksek') {
    greedWarnings += 1;
    const nextRisk = clamp(state.riskExposure + 8, 0, 60);
    const nextDissat = 100 - clamp(state.satisfaction - 7, 0, 100);
    const pressure = Math.round((Math.min(3, greedWarnings) / 3) * 42 + nextDissat * 0.52 + nextRisk * 0.58);
    let lawsuits = state.lawsuits;
    let extraTxt = 'Alıcı fiyat artırımını reddedip masadan kalktı.';
    if (greedWarnings >= 2 || pressure >= 75) {
      lawsuits = [
        createLawsuit(
          state,
          buyer.buyerName,
          'Tek Taraflı Sözleşme İhlali',
          `${prop.name} satışı sırasında ilan edilen şartların sonradan fahiş biçimde değiştirildiği iddiasıyla dava açıldı.`,
          280_000,
          true
        ),
        ...state.lawsuits,
      ];
      extraTxt = 'Alıcı fahiş fiyat artırımını reddetti ve hukuki dava başlattı!';
    }
    const next: GameState = {
      ...state,
      satisfaction: state.satisfaction - 7,
      greedWarnings,
      riskExposure: nextRisk,
      lawsuits,
      properties: state.properties.map((p) =>
        p.id === propertyId
          ? {
              ...p,
              buyers: p.buyers.map((b) =>
                b.id === buyerId ? { ...b, status: 'walked' } : b
              ),
            }
          : p
      ),
      ledger: appendLedger(
        state.ledger,
        state.month,
        `${buyer.buyerName} fiyat artırımı nedeniyle masadan kalktı.`,
        0,
        'warning'
      ),
      lastFeedback: {
        title: 'Talip Masadan Kalktı',
        detail: extraTxt,
        tone: greedWarnings >= 2 ? 'negative' : 'warning',
      },
    };
    return syncRatingAndCheckEnd(next);
  }

  const profit = finalPrice - prop.costBasis;
  const isCash = buyer.paymentModel === 'Peşin';
  const immediateCash = isCash ? finalPrice : Math.round(finalPrice * 0.4);
  const installmentMonths = buyer.paymentModel === '6 Ay Murabaha' ? 6 : 12;
  const remaining = finalPrice - immediateCash;
  const monthlyInstallment = isCash ? 0 : Math.round(remaining / installmentMonths);

  const newContract = isCash
    ? null
    : {
        id: ensureUniqueId(
          `ctr-sale-m${state.month}-${state.contracts.length + 1}`,
          state.contracts
        ),
        title: `${prop.name} (${buyer.paymentModel})`,
        customerName: buyer.buyerName,
        monthlyInflow: monthlyInstallment,
        monthsLeft: installmentMonths,
      };

  const satDelta = isCounter ? -4 : buyer.satisfactionDelta;
  const next: GameState = {
    ...state,
    cash: state.cash + immediateCash,
    totalProfit: state.totalProfit + profit,
    totalRevenue: state.totalRevenue + Math.max(0, profit),
    monthlyProfit: state.monthlyProfit + profit,
    satisfaction: state.satisfaction + satDelta,
    propertiesSold: state.propertiesSold + 1,
    contracts: newContract ? [newContract, ...state.contracts] : state.contracts,
    properties: state.properties.map((p) =>
      p.id === propertyId
        ? {
            ...p,
            sold: true,
            isLeased: false,
            monthlyRent: 0,
            soldPrice: finalPrice,
            buyers: p.buyers.map((b) =>
              b.id === buyerId ? { ...b, status: 'accepted' } : b
            ),
          }
        : p
    ),
    ledger: appendLedger(
      state.ledger,
      state.month,
      `${prop.name}, ${buyer.buyerName} firmasına satıldı (${buyer.paymentModel}).`,
      immediateCash,
      isCounter ? 'warning' : 'positive'
    ),
    lastFeedback: {
      title: isCounter
        ? 'Yüksek Fiyatla Satıldı'
        : 'Gayrimenkul Satışı Tamamlandı',
      detail: `${formatTRY(immediateCash)} kasaya girdi. Toplam işlem kârı: ${formatTRY(profit)}.`,
      tone: isCounter ? 'warning' : 'positive',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function resolveLawsuit(
  state: GameState,
  lawsuitId: string,
  strategy: 'settle' | 'defend' | 'delay'
): GameState {
  if (state.status !== 'playing') return state;
  const law = state.lawsuits.find((l) => l.id === lawsuitId);
  if (!law || law.status !== 'active') return state;

  if (strategy === 'delay') {
    const next: GameState = {
      ...state,
      satisfaction: state.satisfaction - 4,
      lawsuits: state.lawsuits.map((l) =>
        l.id === lawsuitId
          ? {
              ...l,
              turnsLeft: l.turnsLeft + 1,
              claimAmount: Math.round(l.claimAmount * 1.15),
            }
          : l
      ),
      ledger: appendLedger(
        state.ledger,
        state.month,
        `${law.plaintiffName} davası ertelendi (tazminat talebi %15 arttı).`,
        0,
        'warning'
      ),
      lastFeedback: {
        title: 'Dava Ertelendi',
        detail: `Süre 1 ay uzatıldı ancak talep tutarı %15 arttı ve memnuniyet -4 düştü.`,
        tone: 'warning',
      },
    };
    return syncRatingAndCheckEnd(next);
  }

  if (strategy === 'settle') {
    const settlementCost = Math.round(law.claimAmount * 0.6);
    const next: GameState = {
      ...state,
      cash: state.cash - settlementCost,
      totalProfit: state.totalProfit - settlementCost,
      satisfaction: state.satisfaction + 4,
      riskExposure: clamp(state.riskExposure - 4, 0, 60),
      lawsuitsWonOrSettled: state.lawsuitsWonOrSettled + 1,
      lawsuits: state.lawsuits.map((l) =>
        l.id === lawsuitId ? { ...l, status: 'settled' } : l
      ),
      ledger: appendLedger(
        state.ledger,
        state.month,
        `${law.plaintiffName} ile sulh sağlandı (${formatTRY(settlementCost)} tazminat).`,
        -settlementCost,
        'neutral'
      ),
      lastFeedback: {
        title: 'Sulh / Uzlaşma Sağlandı',
        detail: `${formatTRY(settlementCost)} ödenerek dava kapatıldı, müşteri memnuniyeti +4 toparlandı.`,
        tone: 'positive',
      },
    };
    return syncRatingAndCheckEnd(next);
  }

  const bankWins = !law.bankAtFault && state.nationalFoundation >= 60;
  if (bankWins) {
    const next: GameState = {
      ...state,
      cash: state.cash - LEGAL_DEFENSE_FEE,
      totalProfit: state.totalProfit - LEGAL_DEFENSE_FEE,
      satisfaction: state.satisfaction + 6,
      riskExposure: clamp(state.riskExposure - 5, 0, 60),
      lawsuitsWonOrSettled: state.lawsuitsWonOrSettled + 1,
      lawsuits: state.lawsuits.map((l) =>
        l.id === lawsuitId ? { ...l, status: 'won' } : l
      ),
      ledger: appendLedger(
        state.ledger,
        state.month,
        `${law.plaintiffName} davası mahkemede kazanıldı!`,
        -LEGAL_DEFENSE_FEE,
        'positive'
      ),
      lastFeedback: {
        title: 'Mahkeme Savunması Kazanıldı',
        detail: `Banka sözleşmeye uygun davrandığı için aklandı. İtibar ve memnuniyet +6 yükseldi.`,
        tone: 'positive',
      },
    };
    return syncRatingAndCheckEnd(next);
  }

  const penaltyTotal = Math.round(law.claimAmount * 1.25) + LEGAL_DEFENSE_FEE;
  const next: GameState = {
    ...state,
    cash: state.cash - penaltyTotal,
    totalProfit: state.totalProfit - penaltyTotal,
    satisfaction: state.satisfaction - 10,
    nationalFoundation: state.nationalFoundation - 6,
    lawsuitsLost: state.lawsuitsLost + 1,
    lawsuits: state.lawsuits.map((l) =>
      l.id === lawsuitId ? { ...l, status: 'lost' } : l
    ),
    ledger: appendLedger(
      state.ledger,
      state.month,
      `${law.plaintiffName} davası kaybedildi! (${formatTRY(penaltyTotal)} tazminat & harç)`,
      -penaltyTotal,
      'negative'
    ),
    lastFeedback: {
      title: 'Mahkeme Davası Kaybedildi',
      detail: `${formatTRY(penaltyTotal)} ödendi, Memnuniyet -10 ve Ulusal Temel -6 geriledi.`,
      tone: 'negative',
    },
  };
  return syncRatingAndCheckEnd(next);
}

export function distributePoolProfit(
  state: GameState,
  mode: PoolShareMode
): GameState {
  if (state.status !== 'playing' || state.poolDistributedThisMonth) return state;

  const baseSharePool = Math.max(120_000, Math.round(state.depositPool * 0.04));
  let payout = baseSharePool;
  let satDelta = 3;
  let natDelta = 1;
  let depositDelta = 150_000;
  let lawsuits = state.lawsuits;
  let greedWarnings = state.greedWarnings;
  let riskExposure = state.riskExposure;

  if (mode === 'generous') {
    payout = Math.round(baseSharePool * 1.3);
    satDelta = 7;
    natDelta = 3;
    depositDelta = 350_000;
    riskExposure = clamp(riskExposure - 4, 0, 60);
  } else if (mode === 'skim') {
    payout = Math.round(baseSharePool * 0.45);
    satDelta = -7;
    natDelta = -3;
    depositDelta = -300_000;
    greedWarnings += 1;
    riskExposure = clamp(riskExposure + 9, 0, 60);
    const nextDissat = 100 - clamp(state.satisfaction + satDelta, 0, 100);
    const pressure = Math.round((Math.min(3, greedWarnings) / 3) * 42 + nextDissat * 0.52 + riskExposure * 0.58);
    if (greedWarnings >= 2 || pressure >= 75) {
      greedWarnings = 0;
      lawsuits = [
        createLawsuit(
          state,
          'Katılma Hesabı Tasarruf Sahipleri',
          'Kâr Payı Dağıtım Haksızlığı',
          'Banka yüksek ticari kâr elde etmesine rağmen Mudarebe havuzu kâr payını kıstığı ve risk baskısı yükseldiği için dava açıldı.',
          340_000,
          true
        ),
        ...state.lawsuits,
      ];
    }
  } else {
    riskExposure = clamp(riskExposure - 1, 0, 60);
  }

  const next: GameState = {
    ...state,
    cash: state.cash - payout + depositDelta,
    depositPool: Math.max(500_000, state.depositPool + depositDelta),
    totalProfit: state.totalProfit - payout,
    satisfaction: state.satisfaction + satDelta,
    nationalFoundation: state.nationalFoundation + natDelta,
    greedWarnings,
    riskExposure,
    poolDistributedThisMonth: true,
    lawsuits,
    ledger: appendLedger(
      state.ledger,
      state.month,
      mode === 'skim'
        ? 'Katılma havuzu kâr payı düşük tutuldu · Mevduat çıkışı!'
        : `Katılma havuzu kâr payı dağıtıldı (${formatTRY(payout)}).`,
      depositDelta - payout,
      mode === 'skim' ? 'negative' : 'positive'
    ),
    lastFeedback: {
      title:
        mode === 'skim'
          ? 'Kâr Payı Kısıntısı Tepki Çekti'
          : 'Mudarebe Kâr Payı Dağıtıldı',
      detail:
        mode === 'skim'
          ? 'Müşteriler fon çekti; tekrarlanırsa Kâr Payı Haksızlığı davası açılabilir.'
          : `Mevduat sahiplerine ${formatTRY(payout)} kâr payı ödendi; yeni katılma fonu geldi.`,
      tone: mode === 'skim' ? 'negative' : 'positive',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function advanceMonth(state: GameState): GameState {
  if (state.status !== 'playing') return state;

  let installmentInflow = 0;
  const remainingContracts = state.contracts
    .map((c) => {
      installmentInflow += c.monthlyInflow;
      return { ...c, monthsLeft: c.monthsLeft - 1 };
    })
    .filter((c) => c.monthsLeft > 0);

  const govBonuses = getGovernanceBonuses(state);
  const govProfitMult = 1 + govBonuses.profitBoostPct / 100;

  // Branch revenue minus manager profit share %
  let branchGross = 0;
  let managerBonusPaid = 0;
  const updatedBranches = state.openedBranches.map((br) => {
    const manager = br.managerId
      ? state.staff.find((s) => s.id === br.managerId)
      : null;
    const skillMult = manager ? 1 + (manager.skillLevel - 60) * 0.01 : 1;
    const shareIncentive = manager ? 1 + br.profitSharePct * 0.015 : 1;
    const gross = Math.round(
      br.monthlyBaseRevenue * skillMult * shareIncentive * govProfitMult
    );
    const mgrCut = manager ? Math.round((gross * br.profitSharePct) / 100) : 0;
    branchGross += gross;
    managerBonusPaid += mgrCut;
    return { ...br, lastMonthNetProfit: gross - mgrCut };
  });

  const diffProfile = getDifficultyProfile(state);
  const staffSalaries = state.staff.reduce(
    (acc, s) => acc + s.monthlySalary,
    0
  );
  const branchOverhead =
    updatedBranches.length * diffProfile.overheadPerBranch +
    diffProfile.baseComplianceOverhead;
  const netBranchIncome =
    branchGross - managerBonusPaid - staffSalaries - branchOverhead;

  // Deterministic bad-debt default risk when exposure is elevated or under Zor/Kriz mode
  let badDebtLoss = 0;
  if (
    remainingContracts.length > 0 &&
    (diffProfile.mode === 'kriz' ||
      (diffProfile.mode === 'zor' && state.month % 2 === 0) ||
      state.riskExposure >= 18)
  ) {
    const lossFactor =
      diffProfile.mode === 'kriz' ? 0.18 : diffProfile.mode === 'zor' ? 0.11 : 0.08;
    badDebtLoss = Math.round(installmentInflow * lossFactor);
  }
  const effectiveInstallmentInflow = Math.max(0, installmentInflow - badDebtLoss);

  const rentIncome = state.properties
    .filter((p) => !p.sold && p.isLeased)
    .reduce((acc, p) => acc + p.monthlyRent, 0);

  const tradeLeaseIncome = state.tradeInventory
    .filter((t) => t.isLeased)
    .reduce((acc, t) => acc + t.monthlyLeaseIncome, 0);

  let cash =
    state.cash +
    effectiveInstallmentInflow +
    netBranchIncome +
    rentIncome +
    tradeLeaseIncome;
  let satisfaction = state.satisfaction;
  let nationalFoundation = state.nationalFoundation;
  let totalProfit =
    state.totalProfit + netBranchIncome + rentIncome + tradeLeaseIncome - badDebtLoss;
  let totalRevenue =
    state.totalRevenue + branchGross + rentIncome + tradeLeaseIncome;
  let penalties = [...state.penalties];
  let lawsuits = [...state.lawsuits];
  let ledger = [...state.ledger];

  if (effectiveInstallmentInflow > 0) {
    ledger = appendLedger(
      ledger,
      state.month,
      badDebtLoss > 0
        ? `Aylık Murabaha & İcare tahsilatı (${formatTRY(badDebtLoss)} temerrüt/gecikme düşüldü)`
        : `Aylık Murabaha & İcare taksit tahsilatı`,
      effectiveInstallmentInflow,
      badDebtLoss > 0 ? 'warning' : 'positive'
    );
  }
  if (netBranchIncome !== 0) {
    ledger = appendLedger(
      ledger,
      state.month,
      `Şube ağı net sonucu (Gider: ${formatTRY(branchOverhead)}, maaş & müdür payı düşüldü)`,
      netBranchIncome,
      netBranchIncome >= 0 ? 'positive' : 'negative'
    );
  }
  if (rentIncome + tradeLeaseIncome > 0) {
    ledger = appendLedger(
      ledger,
      state.month,
      `İcare gayrimenkul, araç filo & enerji kira tahsilatı`,
      rentIncome + tradeLeaseIncome,
      'positive'
    );
  }

  if (!state.poolDistributedThisMonth) {
    satisfaction -= 3;
    ledger = appendLedger(
      ledger,
      state.month,
      'Dönem içi katılma kâr payı dağıtımı yapılmadı (-3 Memnuniyet).',
      0,
      'warning'
    );
  }

  const diffMul = state.liveConfig?.difficultyMultiplier ?? 1;
  const minRequiredReserve = Math.round(state.depositPool * MIN_RESERVE_RATIO);
  let nextRiskExposure = clamp(state.riskExposure - 2, 0, 60);
  if (cash < minRequiredReserve) {
    const reserveFine = Math.round(250_000 * diffMul);
    cash -= reserveFine;
    totalProfit -= reserveFine;
    nationalFoundation -= 10;
    nextRiskExposure = clamp(nextRiskExposure + 10, 0, 60);
    penalties = [
      {
        id: ensureUniqueId(
          `pen-res-m${state.month}-${penalties.length + 1}`,
          penalties
        ),
        month: state.month,
        authority: 'TCMB & BDDK Likidite Denetimi',
        reason: `Zorunlu karşılık likidite oranı (%15) altına düşüldü.`,
        fineAmount: reserveFine,
        nationalImpact: -10,
      },
      ...penalties,
    ];
    ledger = appendLedger(
      ledger,
      state.month,
      `Zorunlu Karşılık İhlali Cezası (${formatTRY(reserveFine)})`,
      -reserveFine,
      'negative'
    );
  }

  // 17:00 Branch Cash Register Compliance Check
  let ikaComplianceScore = state.ikaComplianceScore;
  const unclosedBranches = updatedBranches.filter(
    (b) => b.registerStatus === 'acik' || b.registerStatus === 'kasa_acigi' || b.registerStatus === 'gecikmis_17'
  );
  if (unclosedBranches.length > 0) {
    const branchFine = Math.round(unclosedBranches.length * 85_000 * diffMul);
    cash -= branchFine;
    totalProfit -= branchFine;
    ikaComplianceScore = clamp(ikaComplianceScore - unclosedBranches.length * 4, 10, 100);
    nationalFoundation -= Math.min(6, unclosedBranches.length * 2);
    penalties = [
      {
        id: ensureUniqueId(
          `pen-ika-m${state.month}-${penalties.length + 1}`,
          penalties
        ),
        month: state.month,
        authority: 'İKA (İç Kontrol) & 17:00 Kasa Denetimi',
        reason: `${unclosedBranches.length} şube saat 17:00'a kadar kasasını kapatmadı veya açık verdi.`,
        fineAmount: branchFine,
        nationalImpact: -Math.min(6, unclosedBranches.length * 2),
      },
      ...penalties,
    ];
    ledger = appendLedger(
      ledger,
      state.month,
      `17:00 Kasa Kapanışı İhlali (${unclosedBranches.length} şube · ${formatTRY(branchFine)} İKA cezası)`,
      -branchFine,
      'negative'
    );
  } else {
    ikaComplianceScore = clamp(ikaComplianceScore + 2, 10, 100);
  }

  const nextMonth = state.month + 1;
  const nextClimate = MARKET_CLIMATES[(nextMonth - 1) % MARKET_CLIMATES.length];
  const hasAntalya = updatedBranches.some((b) => b.provinceId === 'antalya');
  const antalyaBonus = hasAntalya ? 1.06 : 1;
  const climateMultiplier =
    nextClimate === 'Yüksek Konut Talebi' ||
    nextClimate === 'Canlı İnşaat Sezonu'
      ? 1.04
      : 1;

  // Dynamic Borsa / Döviz / Altın Price Simulation driven by player's spending & branches!
  const hasExportBranch = updatedBranches.some(
    (b) => b.provinceId === 'izmir' || b.provinceId === 'gaziantep' || b.provinceId === 'kocaeli'
  );
  const constructionBoost = Math.min(0.06, state.constructionSpendMomentum * 0.018);
  const fxBoost = Math.min(0.05, state.fxDemandMomentum * 0.02);

  // Sharper zigzag market price swings scaled by difficulty volatility
  const updatedMarketAssets = state.marketAssets.map((asset, idx) => {
    const zigzagPattern = [-0.082, 0.064, -0.068, 0.052, -0.094, 0.059, -0.046, 0.072];
    const baseWave =
      zigzagPattern[(nextMonth + idx * 3) % zigzagPattern.length] *
      diffProfile.volatilityMult;
    const microJitter = ((nextMonth * 5 + idx * 11) % 5 - 2) * 0.009;
    let pctChange = baseWave + microJitter + diffProfile.demandDrag * 0.18;

    if (asset.symbol === 'EKGYO' || asset.symbol === 'EREGL') {
      pctChange += constructionBoost + (nextClimate === 'Canlı İnşaat Sezonu' ? 0.022 : -0.015);
    }
    if (asset.group === 'Döviz' || asset.group === 'Altın') {
      pctChange += fxBoost + (nextClimate === 'Sıkı Likidite Dönemi' ? 0.02 : -0.01);
    }
    if ((asset.symbol === 'THYAO' || asset.symbol === 'ASELS' || asset.symbol === 'TUPRS') && hasExportBranch) {
      pctChange += nextMonth % 2 === 0 ? 0.024 : -0.022;
    }

    const newPrice = Math.max(
      1,
      Number((asset.price * (1 + pctChange)).toFixed(asset.price < 100 ? 2 : 0))
    );
    return {
      ...asset,
      prevPrice: asset.price,
      price: newPrice,
      history: [...asset.history.slice(1), newPrice],
    };
  });

  const marketSummaryNote =
    constructionBoost > 0.015
      ? 'İnşaat ve ihale harcamalarınız EKGYO ve EREGL hisselerinde dalgalı yükseliş tetikledi.'
      : fxBoost > 0.01
        ? 'Artan döviz ve altın talebiniz kur ve emtia fiyatlarında sert hareketler yarattı.'
        : `${nextClimate} etkisiyle borsa ve döviz zikzaklı bir seyir izliyor.`;

  const updatedProperties = state.properties.map((p) => {
    if (p.sold) return p;
    if (p.turnsRemaining > 0) {
      const rem = p.turnsRemaining - 1;
      const stage = getConstructionStageInfo(rem, p.totalBuildTurns);
      return {
        ...p,
        turnsRemaining: rem,
        constructionProgressPct: stage.progressPct,
        constructionStageLabel: stage.stageLabel,
        buyers:
          rem === 0
            ? generateBuyersForAsset(
                p.id,
                p.estimatedValue,
                nextMonth,
                antalyaBonus * climateMultiplier
              )
            : p.buyers,
      };
    }
    const hasPending = p.buyers.some((b) => b.status === 'pending');
    if (!hasPending && !p.isLeased) {
      return {
        ...p,
        buyers: generateBuyersForAsset(
          p.id,
          p.estimatedValue,
          nextMonth,
          antalyaBonus * climateMultiplier
        ),
      };
    }
    return p;
  });

  let readyPartnershipsCount = 0;
  const updatedPartnershipVentures = (state.partnershipVentures ?? []).map((v) => {
    if (v.status !== 'aktif' || v.turnsRemaining <= 0) return v;
    const rem = Math.max(0, v.turnsRemaining - 1);
    if (rem === 0) readyPartnershipsCount += 1;
    return { ...v, turnsRemaining: rem };
  });
  if (readyPartnershipsCount > 0) {
    ledger = appendLedger(
      ledger,
      state.month,
      `${readyPartnershipsCount} ortaklık ihalesi tamamlandı ve İhale Salonu'nda kâr-zarar sonuçlandırmasını bekliyor.`,
      0,
      'positive'
    );
  }

  let lawsuitsLost = state.lawsuitsLost;
  lawsuits = lawsuits.map((l) => {
    if (l.status !== 'active') return l;
    const rem = l.turnsLeft - 1;
    if (rem <= 0) {
      const autoLoss = Math.round(l.claimAmount * 1.3);
      cash -= autoLoss;
      totalProfit -= autoLoss;
      satisfaction -= 9;
      nationalFoundation -= 5;
      lawsuitsLost += 1;
      ledger = appendLedger(
        ledger,
        state.month,
        `Süresi dolan dava gıyabında kaybedildi (${l.plaintiffName})!`,
        -autoLoss,
        'negative'
      );
      return { ...l, turnsLeft: 0, status: 'lost' as const };
    }
    return { ...l, turnsLeft: rem };
  });

  // Replenish university job offers (expanded 8-slot career pool)
  const hiredIds = new Set(state.staff.map((s) => s.id));
  const nextJobOffers = INITIAL_UNIVERSITY_OFFERS.filter(
    (c) => !hiredIds.has(c.id)
  )
    .slice(0, 8)
    .map((c) => ({ ...c }));

  const currentDay = state.day ?? state.month;
  const nextDay = currentDay + 1;

  let nextEvent: DynamicEvent | null = null;
  if (nextMonth % 2 === 0) {
    const tpl =
      DYNAMIC_EVENT_TEMPLATES[
        Math.floor((nextMonth / 2 - 1) % DYNAMIC_EVENT_TEMPLATES.length)
      ];
    nextEvent = {
      ...tpl,
      id: `evt-m${nextMonth}`,
      resolved: false,
    };
  }

  const autoWaves = [0.84, 1.09, 0.91, 1.15, 0.78, 1.11, 0.88, 1.19];
  const oilWaves = [1.08, 0.79, 1.17, 0.86, 1.22, 0.82, 1.14, 0.92];
  const energyWaves = [0.94, 1.1, 0.87, 1.16, 0.83, 1.12, 0.96, 1.18];
  const nextAutoDemandIndex = Number(
    clamp(autoWaves[nextMonth % autoWaves.length] + diffProfile.demandDrag, 0.65, 1.3).toFixed(2)
  );
  const nextOilDemandIndex = Number(
    clamp(oilWaves[nextMonth % oilWaves.length] + diffProfile.demandDrag, 0.65, 1.32).toFixed(2)
  );
  const nextEnergyDemandIndex = Number(
    clamp(energyWaves[nextMonth % energyWaves.length] + diffProfile.demandDrag, 0.65, 1.3).toFixed(2)
  );

  const refreshedBranchesForNextMonth = updatedBranches.map((br, idx) =>
    buildBranchRegisterForMonth(
      br,
      nextMonth,
      idx,
      br.ikaScore,
      br.ikaPenaltiesApplied
    )
  );

  const nextState: GameState = {
    ...state,
    day: nextDay,
    month: nextMonth,
    bankClockMinutes: BANK_OPEN_MINUTES,
    ikaComplianceScore,
    auditCases: generateMonthAuditCases(nextMonth, refreshedBranchesForNextMonth),
    marketClimate: nextClimate,
    cash,
    totalProfit,
    totalRevenue,
    monthlyProfit: 0,
    constructionSpendMomentum: 0,
    fxDemandMomentum: 0,
    satisfaction,
    nationalFoundation,
    riskExposure: nextRiskExposure,
    poolDistributedThisMonth: false,
    openedBranches: refreshedBranchesForNextMonth,
    jobOffers: nextJobOffers,
    marketAssets: updatedMarketAssets,
    marketSummaryNote,
    autoDemandIndex: nextAutoDemandIndex,
    oilDemandIndex: nextOilDemandIndex,
    energyDemandIndex: nextEnergyDemandIndex,
    activeEvent: nextEvent,
    requests: generateMonthRequests(nextMonth),
    tenders: generateMonthTenders(nextMonth),
    partnershipVentures: updatedPartnershipVentures,
    properties: updatedProperties,
    contracts: remainingContracts,
    lawsuits,
    penalties,
    ledger,
    lawsuitsLost,
    lastFeedback: {
      title: `${formatBankDate(nextDay)} · 09:00 (${nextClimate})`,
      detail: nextEvent
        ? `Müşteri masasında acil karar bekleyen yeni bir gündem olayı var!`
        : `Yeni mesai günü başladı. Müşteri talepleri, 17:00 şube kasaları ve piyasa verileri yenilendi.`,
      tone: nextEvent ? 'warning' : 'neutral',
    },
  };

  return syncRatingAndCheckEnd(nextState);
}

export function advanceBankClock(
  state: GameState,
  targetMinutes?: number
): GameState {
  if (state.status !== 'playing') return state;
  const nextMinutes =
    typeof targetMinutes === 'number'
      ? clamp(Math.round(targetMinutes), state.bankClockMinutes, BANK_DAY_END_MINUTES)
      : clamp(state.bankClockMinutes + 120, BANK_OPEN_MINUTES, BANK_DAY_END_MINUTES);

  const passed17 = nextMinutes > BANK_CLOSING_MINUTES;
  const updatedBranches = state.openedBranches.map((b) => {
    if (passed17 && b.registerStatus === 'acik') {
      return {
        ...b,
        registerStatus: 'gecikmis_17' as const,
        ikaScore: clamp(b.ikaScore - 8, 10, 100),
      };
    }
    return b;
  });

  const existingIds = new Set(state.auditCases.map((c) => c.id));
  const newlyFlaggedCases = updatedBranches
    .filter(
      (b) =>
        (b.registerStatus === 'gecikmis_17' || b.registerStatus === 'kasa_acigi') &&
        !existingIds.has(`ika-own-m${state.month}-${b.id}`)
    )
    .map((b) => ({
      id: `ika-own-m${state.month}-${b.id}`,
      branchName: `${b.provinceName} / ${b.districtName}`,
      cityDistrict: `${b.provinceName} / ${b.districtName}`,
      cashierOrManager: b.managerId
        ? 'Atanmış Şube Müdürü & Kasa Şefi'
        : 'Vekaleten Kasa Sorumlusu',
      expectedCash: b.registerExpected,
      countedCash: b.registerCounted,
      deficitAmount: Math.max(0, b.registerExpected - b.registerCounted),
      closedBefore17: false,
      closingTimeLabel: `${formatBankClock(nextMinutes)} (17:00 Sınırı Aşıldı)`,
      isPlayerBranch: true,
      branchId: b.id,
      status: 'bekliyor' as const,
      penaltyFine: Math.max(70_000, Math.abs(b.registerDiff) + 45_000),
      ikaNote:
        'Saat 17:00 itibarıyla şube kasası kapatılmadı! İKA denetimi ve idari ceza uygulanabilir.',
    }));

  const next: GameState = {
    ...state,
    bankClockMinutes: nextMinutes,
    openedBranches: updatedBranches,
    auditCases: [...newlyFlaggedCases, ...state.auditCases],
    ikaComplianceScore:
      newlyFlaggedCases.length > 0
        ? clamp(state.ikaComplianceScore - newlyFlaggedCases.length * 4, 10, 100)
        : state.ikaComplianceScore,
    lastFeedback: {
      title: `Banka Mesai Saati: ${formatBankClock(nextMinutes)}`,
      detail: passed17
        ? 'Saat 17:00 geçti! Kapanmayan kasalar İKA denetim listesine eklendi.'
        : `Saat 17:00 kapanışına ${Math.max(0, BANK_CLOSING_MINUTES - nextMinutes)} dakika kaldı.`,
      tone: passed17 ? 'warning' : 'neutral',
    },
  };

  return syncRatingAndCheckEnd(next);
}

export function tickLiveBankClock(
  state: GameState,
  deltaMinutes = 1
): GameState {
  if (state.status !== 'playing') return state;
  const safeDelta = Math.max(1, Math.round(deltaMinutes));
  const nextMinutes = state.bankClockMinutes + safeDelta;

  if (nextMinutes >= BANK_DAY_END_MINUTES) {
    return advanceMonth(state);
  }

  const wasBeforeOrAt17 = state.bankClockMinutes <= BANK_CLOSING_MINUTES;
  const nowAfter17 = nextMinutes > BANK_CLOSING_MINUTES;

  if (wasBeforeOrAt17 && nowAfter17) {
    return advanceBankClock(state, nextMinutes);
  }

  return {
    ...state,
    bankClockMinutes: nextMinutes,
  };
}

export function closeBranchRegister(
  state: GameState,
  branchId: string
): GameState {
  if (state.status !== 'playing') return state;
  const br = state.openedBranches.find((b) => b.id === branchId);
  if (!br) return state;
  if (br.registerStatus === 'kapali_tam' || br.registerStatus === 'denetlendi') {
    return state;
  }

  const clockLabel = formatBankClock(state.bankClockMinutes);
  const before17 = state.bankClockMinutes <= BANK_CLOSING_MINUTES;

  if (br.registerDiff < 0) {
    const updatedBranches = state.openedBranches.map((b) =>
      b.id === branchId
        ? { ...b, registerStatus: 'kasa_acigi' as const, closedAtTime: clockLabel }
        : b
    );
    const hasCase = state.auditCases.some((c) => c.branchId === branchId && c.status === 'bekliyor');
    const extraCases = hasCase
      ? state.auditCases
      : [
          {
            id: ensureUniqueId(`ika-own-m${state.month}-${br.id}`, state.auditCases),
            branchName: `${br.provinceName} / ${br.districtName}`,
            cityDistrict: `${br.provinceName} / ${br.districtName}`,
            cashierOrManager: 'Şube Kasa Sorumlusu',
            expectedCash: br.registerExpected,
            countedCash: br.registerCounted,
            deficitAmount: Math.abs(br.registerDiff),
            closedBefore17: before17,
            closingTimeLabel: `${clockLabel} (Açık Veren Kasa)`,
            isPlayerBranch: true,
            branchId: br.id,
            status: 'bekliyor' as const,
            penaltyFine: Math.abs(br.registerDiff) + 45_000,
            ikaNote: `Sayım sonucunda ${formatTRY(Math.abs(br.registerDiff))} kasa açığı belirlendi.`,
          },
          ...state.auditCases,
        ];

    return syncRatingAndCheckEnd({
      ...state,
      openedBranches: updatedBranches,
      auditCases: extraCases,
      lastFeedback: {
        title: `${br.districtName} Kasasında Açık Tespit Edildi!`,
        detail: `${formatTRY(Math.abs(br.registerDiff))} kasa açığı bulundu. İKA Denetimi veya Ceza uygulayın.`,
        tone: 'warning',
      },
    });
  }

  if (!before17) {
    const updatedBranches = state.openedBranches.map((b) =>
      b.id === branchId
        ? { ...b, registerStatus: 'gecikmis_17' as const, closedAtTime: clockLabel }
        : b
    );
    return syncRatingAndCheckEnd({
      ...state,
      openedBranches: updatedBranches,
      lastFeedback: {
        title: `${br.districtName} 17:00 Sonrası Kapanış`,
        detail: `Saat ${clockLabel} olduğu için İKA geç kapanış kaydı açıldı. Denetim masasından cezalandırın.`,
        tone: 'warning',
      },
    });
  }

  const updatedBranches = state.openedBranches.map((b) =>
    b.id === branchId
      ? {
          ...b,
          registerStatus: 'kapali_tam' as const,
          closedAtTime: clockLabel,
          ikaScore: clamp(b.ikaScore + 3, 10, 100),
        }
      : b
  );

  return syncRatingAndCheckEnd({
    ...state,
    ikaComplianceScore: clamp(state.ikaComplianceScore + 2, 10, 100),
    nationalFoundation: Math.min(100, state.nationalFoundation + 1),
    openedBranches: updatedBranches,
    ledger: appendLedger(
      state.ledger,
      state.month,
      `${br.provinceName}/${br.districtName} kasası saat ${clockLabel} mutabakatıyla kapatıldı.`,
      0,
      'positive'
    ),
    lastFeedback: {
      title: `17:00 Öncesi Kasa Mutabakatı Tamam`,
      detail: `${br.districtName} şube kasası ${clockLabel} itibarıyla eksiksiz mühürlendi.`,
      tone: 'positive',
    },
  });
}

export function closeAllRegistersBefore17(state: GameState): GameState {
  if (state.status !== 'playing') return state;
  let current = state;
  for (const br of state.openedBranches) {
    if (br.registerStatus === 'acik') {
      current = closeBranchRegister(current, br.id);
    }
  }
  return current;
}

export function auditBranchDeficit(
  state: GameState,
  caseId: string,
  action: 'ika_denetim' | 'ceza_kes'
): GameState {
  if (state.status !== 'playing') return state;
  const auditCase = state.auditCases.find((c) => c.id === caseId);
  if (!auditCase || auditCase.status === 'cezalandirildi') return state;
  if (action === 'ika_denetim' && auditCase.status === 'denetlendi') return state;

  if (action === 'ika_denetim') {
    const nextCases = state.auditCases.map((c) =>
      c.id === caseId ? { ...c, status: 'denetlendi' as const } : c
    );
    const nextBranches = auditCase.branchId
      ? state.openedBranches.map((b) =>
          b.id === auditCase.branchId
            ? {
                ...b,
                ikaScore: clamp(b.ikaScore + 5, 10, 100),
                registerStatus:
                  b.registerDiff === 0 ? ('denetlendi' as const) : b.registerStatus,
              }
            : b
        )
      : state.openedBranches;

    return syncRatingAndCheckEnd({
      ...state,
      ikaComplianceScore: clamp(state.ikaComplianceScore + 4, 10, 100),
      nationalFoundation: Math.min(100, state.nationalFoundation + 2),
      satisfaction: state.satisfaction + 2,
      riskExposure: clamp(state.riskExposure - 3, 0, 60),
      openedBranches: nextBranches,
      auditCases: nextCases,
      ledger: appendLedger(
        state.ledger,
        state.month,
        `İKA Denetimi: ${auditCase.branchName} vezne kayıtları mühürlendi.`,
        0,
        'positive'
      ),
      lastFeedback: {
        title: 'İKA Denetimi Tamamlandı',
        detail: `${auditCase.branchName} için fiş & kasa incelemesi yapıldı; İKA uyum puanı yükseldi.`,
        tone: 'positive',
      },
    });
  }

  // action === 'ceza_kes' (collect regulatory/indemnity fine & clear deficit)
  const fineCollected = auditCase.penaltyFine;
  const nextCases = state.auditCases.map((c) =>
    c.id === caseId
      ? { ...c, status: 'cezalandirildi' as const, deficitAmount: 0 }
      : c
  );
  const nextBranches = auditCase.branchId
    ? state.openedBranches.map((b) =>
        b.id === auditCase.branchId
          ? {
              ...b,
              registerCounted: b.registerExpected,
              registerDiff: 0,
              registerStatus: 'denetlendi' as const,
              closedAtTime: b.closedAtTime ?? formatBankClock(state.bankClockMinutes),
              ikaScore: clamp(b.ikaScore + 8, 10, 100),
              ikaPenaltiesApplied: b.ikaPenaltiesApplied + 1,
            }
          : b
      )
    : state.openedBranches;

  return syncRatingAndCheckEnd({
    ...state,
    cash: state.cash + fineCollected,
    totalProfit: state.totalProfit + fineCollected,
    totalRevenue: state.totalRevenue + fineCollected,
    ikaComplianceScore: clamp(state.ikaComplianceScore + 5, 10, 100),
    nationalFoundation: Math.min(100, state.nationalFoundation + 3),
    riskExposure: clamp(state.riskExposure - 5, 0, 60),
    openedBranches: nextBranches,
    auditCases: nextCases,
    ledger: appendLedger(
      state.ledger,
      state.month,
      `İKA Cezası Tahsil Edildi (${auditCase.branchName}): 17:00 / kasa açığı cezası + tazminat`,
      fineCollected,
      'positive'
    ),
    lastFeedback: {
      title: 'İKA Cezası & Kasa Tazminatı Uygulandı',
      detail: `${auditCase.branchName} sorumlusuna ${formatTRY(fineCollected)} ceza kesildi ve açık kapatıldı.`,
      tone: 'positive',
    },
  });
}

export function applyConsortiumCashResult(
  state: GameState,
  amountDelta: number,
  description: string
): GameState {
  if (state.status !== 'playing') return state;
  const cleanDelta = Math.round(amountDelta);
  if (cleanDelta < 0 && state.cash < Math.abs(cleanDelta)) {
    return {
      ...state,
      lastFeedback: {
        title: 'Ortaklık Aktarımı İçin Bakiye Yetersiz',
        detail: `${formatTRY(Math.abs(cleanDelta))} ortaklık payı için kasada yeterli nakit yok.`,
        tone: 'warning',
      },
    };
  }
  const next: GameState = {
    ...state,
    cash: state.cash + cleanDelta,
    totalProfit: cleanDelta > 0 ? state.totalProfit + cleanDelta : state.totalProfit,
    totalRevenue: cleanDelta > 0 ? state.totalRevenue + cleanDelta : state.totalRevenue,
    ledger: appendLedger(
      state.ledger,
      state.month,
      description,
      cleanDelta,
      cleanDelta >= 0 ? 'positive' : 'neutral'
    ),
    lastFeedback: {
      title: cleanDelta >= 0 ? 'Online Ortaklık Geliri' : 'Online Ortaklık Sermayesi Aktarıldı',
      detail: description,
      tone: cleanDelta >= 0 ? 'positive' : 'neutral',
    },
  };
  return syncRatingAndCheckEnd(next);
}

export function applyLiveGameConfigToState(
  state: GameState,
  config: { difficultyMultiplier: number; rewardMultiplier: number }
): GameState {
  const diff = clamp(Number(config.difficultyMultiplier) || 1, 0.5, 3);
  const reward = clamp(Number(config.rewardMultiplier) || 1, 0.5, 5);
  return {
    ...state,
    liveConfig: {
      difficultyMultiplier: Number(diff.toFixed(2)),
      rewardMultiplier: Number(reward.toFixed(2)),
    },
  };
}

