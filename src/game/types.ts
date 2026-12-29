export type GameStatus = 'title' | 'playing' | 'paused' | 'gameover';

export type PlayMode = 'online' | 'offline';

export type DeskTab =
  | 'customers'
  | 'trade'
  | 'tenders'
  | 'properties'
  | 'exchange'
  | 'map'
  | 'hr'
  | 'awards'
  | 'leaderboard'
  | 'court'
  | 'commerce'
  | 'audit'
  | 'online'
  | 'settings';

export type TradeSubTab = 'oto_petrol' | 'insaat' | 'ihale' | 'fon_borsa';

export type DifficultyMode = 'kolay' | 'normal' | 'zor' | 'kriz';

export interface DifficultyProfile {
  mode: DifficultyMode;
  label: string;
  shortLabel: string;
  badge: string;
  description: string;
  multiplier: number;
  profitMult: number;
  overheadPerBranch: number;
  baseComplianceOverhead: number;
  tradeSpreadPct: number;
  exchangeFeePct: number;
  volatilityMult: number;
  defaultRiskChancePct: number;
  partnershipReturnDragPct: number;
  demandDrag: number;
}

export type BankRating = 'AAA' | 'AA' | 'A' | 'BBB' | 'BB' | 'C' | 'D';

export interface BankRiskMetrics {
  dissatisfactionPct: number;
  riskMagnitudeScore: number;
  nationalRiskPct: number;
  lawsuitPressurePct: number;
  overallRiskPct: number;
  riskLevelLabel: 'Düşük Risk' | 'Kontrollü' | 'Yüksek Risk' | 'Kritik Risk';
}

export type RequestCategory = 'murabaha' | 'icare' | 'katilma' | 'istisna' | 'trap';

export interface TradeRequest {
  id: string;
  customerName: string;
  sector: string;
  title: string;
  description: string;
  assetSubject: string;
  category: RequestCategory;
  principleLesson: string;
  amount: number;
  fairProfit: number;
  greedyProfit: number;
  fairSatisfaction: number;
  greedySatisfaction: number;
  isTrap: boolean;
  trapReason?: string;
  trapFine?: number;
  trapNationalHit?: number;
  clueText: string;
  resolved: boolean;
  outcomeText?: string;
}

export type AssetVisualType = 'land' | 'residential' | 'commercial' | 'villa';

export type BuildingDesignType = 'villa' | 'site' | 'bina' | 'plaza';
export type MaterialQuality = 'ekonomik' | 'standart' | 'deprem_guvenli';

export interface DevelopmentDesign {
  buildingType: BuildingDesignType;
  floors: number;
  unitsCount: number;
  materialQuality: MaterialQuality;
  katKarsiligi: boolean;
}

export type PartnershipModel =
  | 'ortaklik_musareke'
  | 'kar_zarar_mudarebe'
  | 'ticari_murabaha';

export interface TenderCustomerApplicant {
  id: string;
  customerName: string;
  sector: string;
  profileNote: string;
  preferredModel: PartnershipModel;
  customerSharePct: number; // In Müşareke, customer capital % (e.g. 30..45); in Mudarebe 0 (labor only)
  proposedBankProfitSharePct: number; // Bank's share of realized net profit (e.g. 55..70)
  proposedOfferAmount?: number; // Customer bid price submitted through the bank (TRY)
  isCustomBid?: boolean; // True when submitted manually via customer offer form
  tradePlanSummary: string;
  reliabilityScore: number; // 45..96
  riskFactorPct: number; // 8..65
  isSpeculativeTrap: boolean;
  trapReason?: string;
  complianceClue: string;
}

export interface CustomerTenderOfferInput {
  customerName: string;
  sector: string;
  offerAmount: number;
  preferredModel: PartnershipModel;
  customerSharePct: number;
  proposedBankProfitSharePct: number;
  tradePlanSummary?: string;
}

export interface ModelScenarioOutcome {
  label: string;
  returnPct: number;
  totalValue: number;
  netProfitLoss: number;
  bankPayout: number;
  bankDelta: number;
  customerPayout: number;
  customerDelta: number;
  ruleNote: string;
}

export interface ModelScenarioComparison {
  profitScenario: ModelScenarioOutcome;
  lossScenario: ModelScenarioOutcome;
  isFixedTradeTransfer: boolean;
}

export interface PartnershipVenture {
  id: string;
  tenderId?: string;
  propertyId?: string;
  title: string;
  location: string;
  provinceId: string;
  assetType: AssetVisualType;
  areaSqm: number;
  customerName: string;
  customerSector: string;
  model: PartnershipModel;
  totalAssetCost: number;
  bankCapital: number;
  customerCapital: number;
  bankProfitSharePct: number;
  customerProfitSharePct: number;
  baseExpectedProfitPct: number;
  projectRiskPct: number;
  turnsRemaining: number;
  totalTurns: number;
  startedMonth: number;
  tradePlanSummary: string;
  isNegligentCustomer: boolean;
  status: 'aktif' | 'kar_sonuclandi' | 'zarar_sonuclandi';
  realizedTotalValue?: number;
  realizedNetProfitLoss?: number;
  realizedBankPayout?: number;
  realizedCustomerPayout?: number;
  bankNetReturnDelta?: number;
  settlementSummary?: string;
  settledMonth?: number;
}

export interface Tender {
  id: string;
  title: string;
  location: string;
  provinceId: string;
  assetType: AssetVisualType;
  areaSqm: number;
  expectedProfitPct: number;
  riskPct: number;
  description: string;
  basePrice: number;
  rivalBid: number;
  rivalEstimateLabel: string;
  buildTurns: number;
  estimatedSaleValue: number;
  nationalImpact: number;
  nationalImpactNote: string;
  status: 'open' | 'won' | 'lost';
  customerApplicants?: TenderCustomerApplicant[];
}

export type PaymentModel = 'Peşin' | '6 Ay Murabaha' | '12 Ay Murabaha';

export interface BuyerOffer {
  id: string;
  buyerName: string;
  buyerProfile: string;
  offerAmount: number;
  paymentModel: PaymentModel;
  reliability: 'Yüksek' | 'Orta';
  satisfactionDelta: number;
  status: 'pending' | 'accepted' | 'declined' | 'walked';
}

export interface PropertyAsset {
  id: string;
  name: string;
  location: string;
  assetType: AssetVisualType;
  areaSqm: number;
  floors: number;
  unitsCount: number;
  riskPct: number;
  costBasis: number;
  turnsRemaining: number;
  totalBuildTurns: number;
  constructionProgressPct: number;
  constructionStageLabel: string;
  estimatedValue: number;
  canDevelopBuilding: boolean;
  materialQuality?: MaterialQuality;
  isLeased: boolean;
  monthlyRent: number;
  buyers: BuyerOffer[];
  sold: boolean;
  soldPrice?: number;
}

export interface InstallmentContract {
  id: string;
  title: string;
  customerName: string;
  monthlyInflow: number;
  monthsLeft: number;
}

export type LawsuitReason =
  | 'Gizli Maliyet ve Fahiş Vade Farkı'
  | 'Kâr Payı Dağıtım Haksızlığı'
  | 'Ayıplı Teslimat ve Gecikme'
  | 'Tek Taraflı Sözleşme İhlali';

export interface Lawsuit {
  id: string;
  plaintiffName: string;
  reason: LawsuitReason;
  summary: string;
  claimAmount: number;
  turnsLeft: number;
  bankAtFault: boolean;
  status: 'active' | 'settled' | 'won' | 'lost';
}

export interface PenaltyRecord {
  id: string;
  month: number;
  authority: string;
  reason: string;
  fineAmount: number;
  nationalImpact: number;
}

export interface LedgerEntry {
  id: string;
  month: number;
  text: string;
  amountDelta: number;
  tone: 'positive' | 'negative' | 'warning' | 'neutral';
}

export type PoolShareMode = 'generous' | 'balanced' | 'skim';

// Founding Partners
export interface FoundingPartner {
  id: string;
  name: string;
  sector: string;
  capitalContribution: number;
  equityPct: number;
  specialtyBonus?: string;
}

export type RegisterStatus =
  | 'acik'
  | 'kapali_tam'
  | 'kasa_acigi'
  | 'gecikmis_17'
  | 'denetlendi';

export interface ExternalBranchAuditCase {
  id: string;
  branchName: string;
  cityDistrict: string;
  cashierOrManager: string;
  expectedCash: number;
  countedCash: number;
  deficitAmount: number;
  closedBefore17: boolean;
  closingTimeLabel: string;
  isPlayerBranch: boolean;
  branchId?: string;
  status: 'bekliyor' | 'denetlendi' | 'cezalandirildi';
  penaltyFine: number;
  ikaNote: string;
}

// Turkish Province & District Maps
export interface DistrictNode {
  id: string;
  name: string;
  tier: string;
  mapX: number; // 0-100 inside province district canvas
  mapY: number; // 0-100
  openCost: number;
  monthlyBaseRevenue: number;
  depositBonus: number;
  opened: boolean;
}

export interface ProvinceNode {
  id: string;
  plateNumber: number;
  name: string;
  region: string;
  developmentLevel: 1 | 2 | 3 | 4 | 5;
  mapX: number;
  mapY: number;
  initialLeaderBank: string;
  initialLeaderScore: number;
  districts: DistrictNode[];
}

export interface OpenedBranch {
  id: string; // matches district id
  provinceId: string;
  provinceName: string;
  districtName: string;
  openedMonth: number;
  monthlyBaseRevenue: number;
  managerId: string | null;
  profitSharePct: number; // 5, 10, 15, 20 (%)
  lastMonthNetProfit: number;
  registerExpected: number;
  registerCounted: number;
  registerDiff: number;
  registerStatus: RegisterStatus;
  closedAtTime: string | null;
  ikaScore: number;
  ikaPenaltiesApplied: number;
}

// HR: Universities, Staff, Rival Transfers
export type StaffRole =
  | 'Şube Yöneticisi'
  | 'Murabaha Uzmanı'
  | 'Proje & İhale Uzmanı'
  | 'Hazine & Borsa Analisti';

export interface StaffMember {
  id: string;
  name: string;
  university: string;
  gpa: string;
  specialty: StaffRole;
  skillLevel: number; // 1-100
  monthlySalary: number;
  transferFee: number; // 0 for uni graduates, >0 for rival bank staff
  previousBank?: string;
  bonusLabel: string;
  assignedBranchId: string | null;
}

// Borsa & Hazine (FX, Gold, Oil, Real Brand Stocks)
export type MarketAssetGroup = 'Döviz' | 'Altın' | 'Petrol & Emtia' | 'Borsa Hissesi';

export interface MarketAsset {
  id: string;
  symbol: string;
  name: string;
  group: MarketAssetGroup;
  unitLabel: string;
  price: number;
  prevPrice: number;
  history: number[];
  heldQty: number;
  avgCost: number;
}

// Auto, Oil & Real Goods Commerce
export type CommerceCategory = 'otomobil' | 'petrol' | 'enerji_tarim';

export interface TradeDealTemplate {
  id: string;
  category: CommerceCategory;
  title: string;
  quantityLabel: string;
  description: string;
  buyCost: number;
  baseResaleValue: number;
  canLease: boolean;
  monthlyLeaseIncome: number;
  nationalImpact: number;
  satisfactionImpact: number;
  riskPct: number;
  imagePath: string;
}

export interface OwnedTradeAsset {
  id: string;
  templateId: string;
  category: CommerceCategory;
  title: string;
  quantityLabel: string;
  costBasis: number;
  baseResaleValue: number;
  canLease: boolean;
  isLeased: boolean;
  monthlyLeaseIncome: number;
  boughtMonth: number;
  imagePath: string;
}

// Dynamic Events
export type MarketClimate =
  | 'Canlı İnşaat Sezonu'
  | 'İhracat Atılımı'
  | 'Sıkı Likidite Dönemi'
  | 'Yüksek Konut Talebi';

export interface DynamicEventChoice {
  id: string;
  label: string;
  cashDelta: number;
  satisfactionDelta: number;
  nationalDelta: number;
  triggersLawsuit?: boolean;
  lawsuitPlaintiff?: string;
  lawsuitReason?: LawsuitReason;
  outcomeSummary: string;
}

export interface DynamicEvent {
  id: string;
  title: string;
  category: 'Şantiye Sürprizi' | 'Piyasa Gelişmesi' | 'Denetim & Etik';
  description: string;
  choices: DynamicEventChoice[];
  resolved: boolean;
  chosenSummary?: string;
}

// Awards & Shelves
export type AwardShelf = 'Ticari Büyüme' | 'Müteahhitlik & Şehircilik' | 'İtibar & Şube Ağı';

export interface AwardSnapshot {
  unlockedMonth: number;
  unlockedYear: number;
  netProfitLoss: number;
  totalRevenue: number;
  customersGained: number;
  riskPct: number;
  profitPct: number;
}

export interface AwardRecord {
  id: string;
  title: string;
  shelf: AwardShelf;
  description: string;
  unlocked: boolean;
  snapshot: AwardSnapshot | null;
}

export interface CompetitorEntry {
  name: string;
  assetScore: number;
  branchesCount: number;
  rating: BankRating;
  isPlayer: boolean;
}

export interface AcademyQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface GoalCheckItem {
  id: string;
  label: string;
  currentText: string;
  met: boolean;
  actionTab: DeskTab;
}

export interface BankGoalStage {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  rewardCash: number;
  completed: boolean;
  checks: GoalCheckItem[];
  progressPct: number;
}

export interface BankMissionSummary {
  mainPurpose: string;
  stages: BankGoalStage[];
  activeStage: BankGoalStage;
  completedCount: number;
  totalCount: number;
  overallProgressPct: number;
  allCompleted: boolean;
}

export type GovernanceRole = 'genel_mudur' | 'gmy' | 'yonetim_kurulu';

export type GovernanceBonusType =
  | 'profit_boost'
  | 'ika_shield'
  | 'tender_discount'
  | 'deposit_trust'
  | 'risk_control';

export interface ExecutiveProfile {
  id: string;
  name: string;
  title: string;
  background: string;
  university: string;
  experienceYears: number;
  specialty: StaffRole;
  monthlyCost: number;
  perkLabel: string;
  bonusType: GovernanceBonusType;
  bonusValue: number;
  source?: 'kurucu' | 'havuz' | 'kadro' | 'rakip';
}

export interface BankGovernanceSlot {
  slotId: string;
  role: GovernanceRole;
  roleTitle: string;
  departmentNote: string;
  assignee: ExecutiveProfile | null;
}

export interface RivalBankGovernance {
  bankName: string;
  tagline: string;
  rating: BankRating;
  hqCity: string;
  generalManager: ExecutiveProfile;
  deputyManagers: ExecutiveProfile[];
  boardMembers: ExecutiveProfile[];
}

export interface GameState {
  bankName: string;
  founderName: string;
  openingCycle: number;
  partners: FoundingPartner[];
  status: GameStatus;
  endReason: 'victory' | 'bankrupt' | 'license_revoked' | 'satisfaction_collapse' | null;
  day?: number;
  month: number;
  maxMonths: number;
  bankClockMinutes: number;
  ikaComplianceScore: number;
  auditCases: ExternalBranchAuditCase[];
  marketClimate: MarketClimate;
  cash: number;
  initialCapital: number;
  depositPool: number;
  totalProfit: number;
  totalRevenue: number;
  monthlyProfit: number;
  constructionSpendMomentum: number; // Moves EREGL & EKGYO in market
  fxDemandMomentum: number; // Moves USD/EUR/Gold in market
  satisfaction: number;
  nationalFoundation: number;
  rating: BankRating;
  greedWarnings: number;
  riskExposure: number; // Cumulative magnitude of risky/excess-margin operations (0..60)
  poolDistributedThisMonth: boolean;
  provinces: ProvinceNode[];
  openedBranches: OpenedBranch[];
  staff: StaffMember[];
  jobOffers: StaffMember[]; // University graduates
  rivalTransfers: StaffMember[]; // Poachable top performers from rival banks
  governanceSlots?: BankGovernanceSlot[];
  executivePool?: ExecutiveProfile[];
  marketAssets: MarketAsset[];
  marketSummaryNote: string;
  isLiveMarketSynced?: boolean;
  lastMarketSyncLabel?: string;
  autoDemandIndex: number;
  oilDemandIndex: number;
  energyDemandIndex: number;
  tradeInventory: OwnedTradeAsset[];
  awards: AwardRecord[];
  answeredQuizIds: string[];
  completedGoalIds?: string[];
  activeEvent: DynamicEvent | null;
  requests: TradeRequest[];
  tenders: Tender[];
  partnershipVentures?: PartnershipVenture[];
  properties: PropertyAsset[];
  contracts: InstallmentContract[];
  lawsuits: Lawsuit[];
  penalties: PenaltyRecord[];
  ledger: LedgerEntry[];
  dealsCompleted: number;
  propertiesSold: number;
  unitsDelivered: number;
  lawsuitsWonOrSettled: number;
  lawsuitsLost: number;
  difficultyMode?: DifficultyMode;
  governanceRules?: {
    salaryPolicy: 'rekabetci' | 'dengeli' | 'prim_odakli';
    profitSharePct: number;
    workModel: 'hibrit' | 'ofis' | 'esnek';
    trainingLevel: 'temel' | 'ileri' | 'akademi';
    openToTransfers: boolean;
    cultureNote: string;
  };
  signedAgreements?: Array<{
    id: string;
    protocolNo: string;
    partnerId: string;
    partnerName: string;
    isAiStarter: boolean;
    scope: 'likidite' | 'egitim' | 'transfer' | 'sendikasyon';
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
  }>;
  liveConfig?: {
    difficultyMultiplier: number;
    rewardMultiplier: number;
  };
  lastFeedback: {
    title: string;
    detail: string;
    tone: 'positive' | 'negative' | 'warning' | 'neutral';
  } | null;
}
