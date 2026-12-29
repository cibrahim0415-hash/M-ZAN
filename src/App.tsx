import { useCallback, useEffect, useRef, useState } from 'react';
import { Settings, Trophy } from 'lucide-react';
import { BalanceAwards } from './components/BalanceAwards';
import { BankGovernanceModal } from './components/BankGovernanceModal';
import { CashRegisterAuditDesk } from './components/CashRegisterAuditDesk';
import { CourtAudit } from './components/CourtAudit';
import { CustomerDesk } from './components/CustomerDesk';
import {
  AnnouncementBanner,
  BannedOverlay,
  FeedbackModal,
  MaintenanceOverlay,
} from './components/FirebaseOverlays';
import { GoalBanner } from './components/GoalBanner';
import { HumanResources } from './components/HumanResources';
import { LedgerSidebar } from './components/LedgerSidebar';
import { GameOverModal, GuideModal } from './components/Modals';
import { OnboardingGuide } from './components/OnboardingGuide';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  MobileFeedbackStrip,
  MobileGameNav,
} from './components/MobileGameNav';
import {
  OnlineServerDesk,
  type PartnershipRoom,
  type ServerStatsSummary,
} from './components/OnlineServerDesk';
import { ResetPasswordModal } from './components/ResetPasswordModal';
import { SettingsDesk } from './components/SettingsDesk';
import { TitleScreen } from './components/TitleScreen';
import { TopHud, type ClockSpeed } from './components/TopHud';
import { TradeHub } from './components/TradeHub';
import { TurkeyMapBranches } from './components/TurkeyMapBranches';
import { VipUpgradeModal } from './components/VipUpgradeModal';
import {
  getPlayerWorldRank,
  WorldLeaderboardPanel,
  WorldLeaderboardSheet,
} from './components/WorldLeaderboard';
import {
  accelerateConstruction,
  acceleratePartnershipVenture,
  answerAcademyQuestion,
  applyConsortiumCashResult,
  applyLiveGameConfigToState,
  applyLiveMarketQuotes,
  assignGovernanceSeat,
  assignManagerToBranch,
  auditBranchDeficit,
  autoFillEmptyGovernanceSeats,
  buyTradeLot,
  closeAllRegistersBefore17,
  closeBranchRegister,
  createInitialState,
  DEFAULT_BANK_NAME,
  DEFAULT_FOUNDER_NAME,
  developLandToBuilding,
  distributePoolProfit,
  ensureGovernanceDefaults,
  executeCustomerTenderPartnership,
  formatTRY,
  getMarketLeaderboard,
  hireUniversityCandidate,
  leaseProperty,
  leaseTradeAsset,
  normalizeOpeningCycle,
  openDistrictBranch,
  poachRivalStaff,
  processCustomerRequest,
  refreshUniversityCandidates,
  refreshVipEliteUniversityCandidates,
  resolveLawsuit,
  resolveMonthlyEvent,
  respondToBuyerOffer,
  sellTradeAsset,
  settlePartnershipVenture,
  startPropertyPartnership,
  submitCustomerTenderOffer,
  submitTenderBid,
  tickLiveBankClock,
  tradeMarketAsset,
  unassignGovernanceSeat,
  vipCompleteConstruction,
} from './game/rules';
import type { LiveMarketQuote } from './game/rules';
import type {
  CustomerTenderOfferInput,
  DeskTab,
  DevelopmentDesign,
  GameState,
  PartnershipModel,
  PlayMode,
  PoolShareMode,
  TradeSubTab,
} from './game/types';
import {
  changeAccountPassword,
  DEFAULT_LIVE_CONFIG,
  deletePlayerAccount,
  emailToPlayerId,
  fetchRemotePlayerState,
  loginEmailAccount,
  loginWithAppleAccount,
  loginWithGoogleAccount,
  logoutFirebaseAuth,
  parseResetParamsFromSearch,
  registerEmailAccount,
  requestPasswordResetEmail,
  respondToRecruitmentOffer,
  submitPlayerFeedback,
  submitRecruitmentOffer,
  submitVipPaymentRequest,
  subscribeAnnouncements,
  subscribeGameConfig,
  subscribeLivePresence,
  subscribePlayerRecord,
  subscribeRecruitmentOffers,
  subscribeRegisteredPlayersDirectory,
  subscribeWorldLeaderboard,
  syncPlayerLeaderboardEntry,
  syncPlayerProgressToRtdb,
  validateAccountCredentials,
  type AdminAnnouncement,
  type AuthAccountSession,
  type LiveGameConfig,
  type PlayerBanInfo,
  type VipPaymentRequestInput,
  type WorldLeaderboardEntry,
} from './services/firebaseRtdb';
import {
  buildPublicBoardSnapshot,
  createPartnershipAgreement,
  normalizeGovernanceRules,
  terminatePartnershipAgreement,
  type AgreementScope,
  type BankGovernanceRules,
  type BankPartnershipAgreement,
  type RecruitmentOffer,
  type RecruitmentOfferInput,
} from './game/worldSocial';
import { soundFX } from './utils/sound';

const LS_CYCLE_KEY = 'mizan_opening_cycle';
const LS_PLAYER_CODE_KEY = 'mizan_player_code_v2';
const LS_SAVED_GAME_KEY = 'mizan_saved_game_v2';
const LS_AUTH_SESSION_KEY = 'mizan_auth_session_v2';
const LS_RESET_ACK_KEY = 'mizan_reset_ack_v2';
const LS_PLAY_MODE_KEY = 'mizan_play_mode_v1';
const LS_MARKET_CACHE_KEY = 'mizan_market_cache_v1';
const LS_REDUCED_MOTION_KEY = 'mizan_reduced_motion_v1';
const LS_SHOW_FEEDBACK_KEY = 'mizan_show_feedback_v1';

interface CachedMarketSnapshot {
  source: 'live' | 'fallback';
  updatedAt?: string;
  quotes: Record<string, LiveMarketQuote>;
}

function isStandaloneOfflineHtml(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    Boolean((window as unknown as { __MIZAN_STANDALONE_HTML__?: boolean }).__MIZAN_STANDALONE_HTML__) ||
    window.location.protocol === 'file:'
  );
}

function loadSavedPlayMode(): PlayMode {
  if (typeof window === 'undefined') return 'online';
  if (isStandaloneOfflineHtml()) return 'offline';
  try {
    return window.localStorage.getItem(LS_PLAY_MODE_KEY) === 'offline' ? 'offline' : 'online';
  } catch {
    return 'online';
  }
}

function loadCachedMarketSnapshot(): CachedMarketSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LS_MARKET_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedMarketSnapshot>;
    if (!parsed.quotes || typeof parsed.quotes !== 'object') return null;
    if (Object.keys(parsed.quotes).length === 0) return null;
    return {
      source: parsed.source === 'fallback' ? 'fallback' : 'live',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined,
      quotes: parsed.quotes,
    };
  } catch {
    return null;
  }
}

// Clear legacy pre-account / preview storage once so every device/preview starts cleanly
function purgeLegacyPreviewStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem('mizan_saved_game_v1');
    window.localStorage.removeItem('mizan_auth_session_v1');
    window.localStorage.removeItem('mizan_player_code');
  } catch {
    // Ignore storage errors
  }
}

purgeLegacyPreviewStorage();

interface LocalSavedEnvelope {
  updatedAt: number;
  lastLoginAt: number;
  accountEmail?: string;
  gameState: GameState;
}

function loadSavedAuthSession(): AuthAccountSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LS_AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthAccountSession;
    if (
      parsed &&
      typeof parsed.email === 'string' &&
      parsed.email.includes('@') &&
      typeof parsed.playerId === 'string' &&
      parsed.playerId.length >= 4
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function getSavedOpeningCycle(): number {
  if (typeof window === 'undefined') return 1;
  try {
    const raw = window.localStorage.getItem(LS_CYCLE_KEY);
    const parsed = raw ? Number(raw) : 1;
    return normalizeOpeningCycle(parsed);
  } catch {
    return 1;
  }
}

function loadLocalSavedEnvelope(activeEmail?: string): LocalSavedEnvelope | null {
  if (typeof window === 'undefined' || !activeEmail) return null;
  try {
    const raw = window.localStorage.getItem(LS_SAVED_GAME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalSavedEnvelope;
    if (
      parsed &&
      parsed.gameState &&
      typeof parsed.gameState === 'object' &&
      Array.isArray(parsed.gameState.openedBranches) &&
      typeof parsed.gameState.cash === 'number' &&
      (!parsed.accountEmail || parsed.accountEmail === activeEmail)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const [accountSession, setAccountSession] = useState<AuthAccountSession | null>(
    loadSavedAuthSession
  );
  const [authMode, setAuthMode] = useState<'register' | 'login'>(() => {
    if (typeof window === 'undefined') return 'register';
    const { authTab, oobCode } = parseResetParamsFromSearch(window.location.search);
    return authTab === 'login' || oobCode ? 'login' : 'register';
  });
  const [resetOobCode, setResetOobCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return parseResetParamsFromSearch(window.location.search).oobCode;
  });
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [appleLoading, setAppleLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [openingCycle, setOpeningCycle] = useState<number>(getSavedOpeningCycle);
  const [playerCode, setPlayerCode] = useState<string>(() => {
    const savedAuth = loadSavedAuthSession();
    return savedAuth?.playerId || 'OYN-KAYIT';
  });
  const [lastLoginAt, setLastLoginAt] = useState<number>(() => {
    const savedAuth = loadSavedAuthSession();
    return savedAuth?.loggedInAt || Date.now();
  });
  const localUpdatedAtRef = useRef<number>(0);

  const [bankNameInput, setBankNameInput] = useState(DEFAULT_BANK_NAME);
  const [founderNameInput, setFounderNameInput] = useState(DEFAULT_FOUNDER_NAME);
  const [partnerIds, setPartnerIds] = useState<string[]>(['ptr-kalyon']);

  const [state, setState] = useState<GameState>(() => {
    const params =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : null;
    const autostart = params?.get('autostart') === '1';
    const fresh = params?.get('fresh') === '1';
    const savedAuth = loadSavedAuthSession();

    if (!fresh && savedAuth) {
      const saved = loadLocalSavedEnvelope(savedAuth.email);
      if (
        saved &&
        (saved.gameState.status === 'playing' || saved.gameState.status === 'paused')
      ) {
        localUpdatedAtRef.current = saved.updatedAt;
        const normalized = ensureGovernanceDefaults(saved.gameState);
        return normalized.status === 'paused'
          ? { ...normalized, status: 'playing' }
          : normalized;
      }
    }

    return createInitialState(
      autostart,
      DEFAULT_BANK_NAME,
      DEFAULT_FOUNDER_NAME,
      ['ptr-kalyon'],
      getSavedOpeningCycle()
    );
  });

  const [activeTab, setActiveTab] = useState<DeskTab>('customers');
  const [tradeSubTab, setTradeSubTab] = useState<TradeSubTab>('oto_petrol');

  const navigateToTab = useCallback((tab: DeskTab) => {
    if (tab === 'commerce') {
      setTradeSubTab('oto_petrol');
      setActiveTab('trade');
      return;
    }
    if (tab === 'properties') {
      setTradeSubTab('insaat');
      setActiveTab('trade');
      return;
    }
    if (tab === 'tenders') {
      setTradeSubTab('ihale');
      setActiveTab('trade');
      return;
    }
    if (tab === 'exchange') {
      setTradeSubTab('fon_borsa');
      setActiveTab('trade');
      return;
    }
    setActiveTab(tab);
  }, []);

  const [muted, setMuted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(LS_REDUCED_MOTION_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [showFeedbackStrip, setShowFeedbackStrip] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(LS_SHOW_FEEDBACK_KEY) !== 'false';
    } catch {
      return true;
    }
  });
  const [clockSpeed, setClockSpeed] = useState<ClockSpeed>('normal');
  const [showMobileDesks, setShowMobileDesks] = useState(false);
  const [showMobileLedger, setShowMobileLedger] = useState(false);
  const [showLeaderboardSheet, setShowLeaderboardSheet] = useState(false);
  const [worldLeaderboard, setWorldLeaderboard] = useState<WorldLeaderboardEntry[]>([]);
  const [registeredDirectory, setRegisteredDirectory] = useState<WorldLeaderboardEntry[]>([]);
  const [recruitmentOffers, setRecruitmentOffers] = useState<RecruitmentOffer[]>([]);
  const [playMode, setPlayMode] = useState<PlayMode>(loadSavedPlayMode);
  const [isNetworkOnline, setIsNetworkOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const playModeRef = useRef<PlayMode>(playMode);
  playModeRef.current = playMode;
  const isNetworkOnlineRef = useRef<boolean>(isNetworkOnline);
  isNetworkOnlineRef.current = isNetworkOnline;
  const [showGuide, setShowGuide] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [showGovernanceModal, setShowGovernanceModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [isPremium, setIsPremium] = useState<boolean>(
    () => Boolean(loadSavedAuthSession()?.isPremium)
  );
  const [vipModalFeature, setVipModalFeature] = useState<string | null>(null);
  const pendingVipActionRef = useRef<(() => void) | null>(null);
  const isPremiumRef = useRef<boolean>(isPremium);
  isPremiumRef.current = isPremium;
  const [isLiveLoading, setIsLiveLoading] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [mapsApiKey, setMapsApiKey] = useState<string>(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? ''
  );

  // Firebase RTDB Live Config, Announcements & Ban States
  const [liveConfig, setLiveConfig] = useState<LiveGameConfig>(DEFAULT_LIVE_CONFIG);
  const [announcements, setAnnouncements] = useState<AdminAnnouncement[]>([]);
  const [dismissedAnnouncementIds, setDismissedAnnouncementIds] = useState<string[]>([]);
  const [banInfo, setBanInfo] = useState<PlayerBanInfo>({ isBanned: false });

  // Separate Live WebSocket Partnership Server States (Off by default)
  const [serverEnabled, setServerEnabled] = useState(false);
  const [wsStatus, setWsStatus] = useState<'disconnected' | 'connecting' | 'connected'>(
    'disconnected'
  );
  const [serverStats, setServerStats] = useState<ServerStatsSummary>({
    onlinePlayersCount: 0,
    activeRoomsCount: 0,
    roomsSummary: [],
  });
  const [liveOnlineCount, setLiveOnlineCount] = useState<number>(1);
  const liveClientIdRef = useRef<string>(
    `cli-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`
  );
  const [activeRoom, setActiveRoom] = useState<PartnershipRoom | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const stateRef = useRef<GameState>(state);
  stateRef.current = state;
  const playerCodeRef = useRef<string>(playerCode);
  playerCodeRef.current = playerCode;
  const accountSessionRef = useRef<AuthAccountSession | null>(accountSession);
  accountSessionRef.current = accountSession;

  useEffect(() => {
    document.body.dataset.state = state.status;
  }, [state.status]);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reducedMotion ? 'true' : 'false';
  }, [reducedMotion]);

  useEffect(() => {
    return subscribeLivePresence(
      liveClientIdRef.current,
      playerCode,
      (count) => setLiveOnlineCount(count)
    );
  }, [playerCode]);

  useEffect(() => {
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  // Subscribe to Firebase RTDB game_config, announcements, and authenticated players/{playerId}
  useEffect(() => {
    const isAutostartTest =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';

    const unsubConfig = subscribeGameConfig((cfg) => {
      setLiveConfig(cfg);

      // Enforce Admin resetAllAt & forceLogoutAt commands
      if (!isAutostartTest) {
        const currentAuth = accountSessionRef.current;
        let resetAck = 0;
        try {
          resetAck = Number(window.localStorage.getItem(LS_RESET_ACK_KEY) || 0);
        } catch {
          resetAck = 0;
        }

        const shouldResetAll =
          Boolean(cfg.resetAllAt && cfg.resetAllAt > 0) &&
          (currentAuth
            ? currentAuth.loggedInAt < (cfg.resetAllAt ?? 0)
            : resetAck < (cfg.resetAllAt ?? 0));

        const shouldForceLogout =
          !shouldResetAll &&
          Boolean(cfg.forceLogoutAt && cfg.forceLogoutAt > 0 && currentAuth) &&
          (currentAuth?.loggedInAt ?? 0) < (cfg.forceLogoutAt ?? 0);

        if (shouldResetAll || shouldForceLogout) {
          try {
            window.localStorage.removeItem(LS_SAVED_GAME_KEY);
            window.localStorage.removeItem(LS_AUTH_SESSION_KEY);
            window.localStorage.removeItem(LS_PLAYER_CODE_KEY);
            if (cfg.resetAllAt) {
              window.localStorage.setItem(LS_RESET_ACK_KEY, String(cfg.resetAllAt));
            }
          } catch {
            // Ignore storage errors
          }
          if (currentAuth) {
            void logoutFirebaseAuth();
            setAccountSession(null);
            setIsPremium(false);
            setClockSpeed('normal');
            setVipModalFeature(null);
            pendingVipActionRef.current = null;
            setPlayerCode('OYN-KAYIT');
            setEmailInput('');
            setPasswordInput('');
            setAuthError(
              shouldResetAll
                ? 'Yönetici tüm hesapları sıfırladı. Yeni e-posta ve şifre ile hesap açabilirsiniz.'
                : 'Yönetici oturumları sonlandırdı. Lütfen tekrar giriş yapın.'
            );
            setState((prev) =>
              prev.status === 'title'
                ? prev
                : createInitialState(
                    false,
                    DEFAULT_BANK_NAME,
                    DEFAULT_FOUNDER_NAME,
                    ['ptr-kalyon'],
                    getSavedOpeningCycle()
                  )
            );
            return;
          }
        }
      }

      setState((prev) => applyLiveGameConfigToState(prev, cfg));
    });

    const unsubAnn = subscribeAnnouncements((items) => {
      setAnnouncements(items);
    });

    const unsubPlayer = accountSession?.playerId
      ? subscribePlayerRecord(
          accountSession.playerId,
          (ban) => {
            setBanInfo(ban);
          },
          undefined,
          (remotePremium) => {
            setIsPremium(remotePremium);
          },
          accountSession.googleUid
        )
      : () => {
          setBanInfo({ isBanned: false });
        };

    const unsubLeaderboard = subscribeWorldLeaderboard((entries) => {
      setWorldLeaderboard(entries);
    });
    const unsubDirectory = subscribeRegisteredPlayersDirectory((entries) => {
      setRegisteredDirectory(entries);
    });
    const unsubOffers = subscribeRecruitmentOffers((offers) => {
      setRecruitmentOffers(offers);
    });

    return () => {
      unsubConfig();
      unsubAnn();
      unsubPlayer();
      unsubLeaderboard();
      unsubDirectory();
      unsubOffers();
    };
  }, [accountSession?.playerId, accountSession?.googleUid]);

  const publishMyLeaderboardScore = useCallback(
    (forceOnlineFlag?: boolean, forceMode?: PlayMode) => {
      const email = accountSessionRef.current?.email;
      const pid = playerCodeRef.current;
      if (!email || !pid || pid === 'OYN-KAYIT' || pid === 'OYN-LOCAL') return;
      const effectiveMode = forceMode ?? playModeRef.current;
      const effectiveOnline =
        forceOnlineFlag !== undefined
          ? forceOnlineFlag
          : effectiveMode === 'online' && isNetworkOnlineRef.current;
      const sector = getMarketLeaderboard(state);
      const myRow = sector.find((r) => r.isPlayer);
      void syncPlayerLeaderboardEntry({
        playerId: pid,
        bankName: state.bankName,
        founderName: state.founderName,
        rating: state.rating,
        branchesCount: state.openedBranches.length,
        assetScore: myRow?.assetScore ?? Math.max(0, state.cash),
        isPremium: isPremiumRef.current,
        online: effectiveOnline,
        gameMode: effectiveMode,
        accountEmail: email,
        boardMembers: buildPublicBoardSnapshot(state),
        governanceRules: state.governanceRules
          ? normalizeGovernanceRules(state.governanceRules)
          : undefined,
      });
    },
    [state]
  );

  const handleSaveGovernanceRules = useCallback(
    (rules: BankGovernanceRules) => {
      const clean = normalizeGovernanceRules(rules);
      setState((prev) => ({
        ...prev,
        governanceRules: clean,
        lastFeedback: {
          title: 'Yönetim Kuralları Yayınlandı',
          detail: 'Bankanızın güncel yönetim kuralları Dünya Sıralamasındaki diğer oyuncularla paylaşıldı.',
          tone: 'positive',
        },
      }));
      const email = accountSessionRef.current?.email;
      const pid = playerCodeRef.current;
      if (email && pid && pid !== 'OYN-KAYIT' && pid !== 'OYN-LOCAL') {
        const sector = getMarketLeaderboard(state);
        const myRow = sector.find((r) => r.isPlayer);
        void syncPlayerLeaderboardEntry({
          playerId: pid,
          bankName: state.bankName,
          founderName: state.founderName,
          rating: state.rating,
          branchesCount: state.openedBranches.length,
          assetScore: myRow?.assetScore ?? Math.max(0, state.cash),
          isPremium: isPremiumRef.current,
          online: playModeRef.current === 'online' && isNetworkOnlineRef.current,
          gameMode: playModeRef.current,
          accountEmail: email,
          boardMembers: buildPublicBoardSnapshot(state),
          governanceRules: clean,
        });
      }
    },
    [state]
  );

  const handleSignAgreement = useCallback(
    (payload: {
      partnerId: string;
      partnerName: string;
      isAiStarter: boolean;
      scope: AgreementScope;
      signatureDataUrl?: string;
      customNote?: string;
    }) => {
      setState((prev) => {
        const existing = (prev.signedAgreements ?? []) as BankPartnershipAgreement[];
        const agreement = createPartnershipAgreement({
          partnerId: payload.partnerId,
          partnerName: payload.partnerName,
          isAiStarter: payload.isAiStarter,
          scope: payload.scope,
          signerName: prev.founderName,
          signedMonth: prev.month,
          signatureDataUrl: payload.signatureDataUrl,
          customNote: payload.customNote,
        });
        const withoutOldSamePartner = existing.filter(
          (a) => !(a.status === 'aktif' && a.partnerName === payload.partnerName)
        );
        return {
          ...prev,
          signedAgreements: [agreement, ...withoutOldSamePartner].slice(0, 40),
          ledger: [
            {
              id: `led-agr-${Date.now()}`,
              month: prev.month,
              text: `${payload.partnerName} ile ${agreement.scopeLabel} imzalandı (${agreement.protocolNo}).`,
              amountDelta: 0,
              tone: 'positive' as const,
            },
            ...prev.ledger,
          ].slice(0, 80),
          lastFeedback: {
            title: 'İmza Dosyası Onaylandı',
            detail: `${payload.partnerName} ile ${agreement.protocolNo} numaralı iş birliği protokolü imzalandı.`,
            tone: 'positive',
          },
        };
      });
    },
    []
  );

  const handleTerminateAgreement = useCallback(
    (agreementId: string, reason: string) => {
      setState((prev) => {
        const current = (prev.signedAgreements ?? []) as BankPartnershipAgreement[];
        const target = current.find((a) => a.id === agreementId);
        const updated = terminatePartnershipAgreement(current, agreementId, reason);
        return {
          ...prev,
          signedAgreements: updated,
          ledger: [
            {
              id: `led-agr-cancel-${Date.now()}`,
              month: prev.month,
              text: `${target?.partnerName ?? 'Banka'} iş birliği anlaşması feshedildi (${reason}).`,
              amountDelta: 0,
              tone: 'warning' as const,
            },
            ...prev.ledger,
          ].slice(0, 80),
          lastFeedback: {
            title: 'Anlaşma Bozularak Dosya Kaldırıldı',
            detail: `${target?.partnerName ?? 'Banka'} ile yapılan ${target?.protocolNo ?? ''} dosyası yürürlükten kaldırıldı.`,
            tone: 'warning',
          },
        };
      });
    },
    []
  );

  const handleSendRecruitmentOffer = useCallback(
    async (input: RecruitmentOfferInput) => {
      if (!accountSessionRef.current?.email) {
        return {
          ok: false,
          error: 'Gerçek bankalara teklif veya görüşme göndermek için hesabınızla giriş yapın.',
        };
      }
      const res = await submitRecruitmentOffer(input);
      if (res.ok) {
        setRecruitmentOffers((prev) => [res.offer, ...prev.filter((o) => o.id !== res.offer.id)]);
      }
      return res;
    },
    []
  );

  const handleRespondRecruitmentOffer = useCallback(
    async (offer: RecruitmentOffer, status: 'accepted' | 'declined') => {
      const res = await respondToRecruitmentOffer({ offerId: offer.id, status });
      if (res.ok) {
        setRecruitmentOffers((prev) =>
          prev.map((item) =>
            item.id === offer.id ? { ...item, status, updatedAt: Date.now() } : item
          )
        );
        if (status === 'accepted' && offer.kind === 'transfer' && offer.transferBonus > 0) {
          setState((prev) => ({
            ...prev,
            cash: prev.cash + offer.transferBonus,
            totalRevenue: prev.totalRevenue + offer.transferBonus,
            ledger: [
              {
                id: `led-tr-${Date.now()}`,
                month: prev.month,
                text: `${offer.fromBankName} transfer bonservisi (${offer.targetMemberName})`,
                amountDelta: offer.transferBonus,
                tone: 'positive',
              },
              ...prev.ledger.slice(0, 79),
            ],
            lastFeedback: {
              title: 'Transfer Teklifi Kabul Edildi',
              detail: `${offer.fromBankName} ile anlaşma sağlandı; ${offer.targetMemberName} için bonservis bedeli kasanıza aktarıldı.`,
              tone: 'positive',
            },
          }));
        }
      }
      return res;
    },
    []
  );

  const handlePlayModeChange = useCallback(
    (nextMode: PlayMode) => {
      setPlayMode(nextMode);
      playModeRef.current = nextMode;
      try {
        window.localStorage.setItem(LS_PLAY_MODE_KEY, nextMode);
      } catch {
        // Ignore storage errors
      }
      if (nextMode === 'offline') {
        publishMyLeaderboardScore(false, 'offline');
      } else if (isNetworkOnlineRef.current) {
        publishMyLeaderboardScore(true, 'online');
      }
    },
    [publishMyLeaderboardScore]
  );

  // Online Mode: continuously sync real player's public non-PII leaderboard score & presence heartbeat
  useEffect(() => {
    if (
      state.status !== 'playing' ||
      !accountSession?.email ||
      playMode !== 'online' ||
      !isNetworkOnline
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      publishMyLeaderboardScore(true, 'online');
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [
    state.status,
    state.cash,
    state.month,
    state.openedBranches.length,
    state.rating,
    isPremium,
    playMode,
    isNetworkOnline,
    accountSession?.email,
    publishMyLeaderboardScore,
  ]);

  useEffect(() => {
    if (
      state.status !== 'playing' ||
      !accountSession?.email ||
      playMode !== 'online' ||
      !isNetworkOnline
    ) {
      return;
    }
    const hb = window.setInterval(() => {
      publishMyLeaderboardScore(true, 'online');
    }, 20_000);
    return () => window.clearInterval(hb);
  }, [state.status, accountSession?.email, playMode, isNetworkOnline, publishMyLeaderboardScore]);

  // Ensure VIP clock speed reverts if isPremium is revoked
  useEffect(() => {
    if (!isPremium && clockSpeed === 'vip') {
      setClockSpeed('normal');
    }
  }, [isPremium, clockSpeed]);

  // Remote state recovery on load if authenticated & newer than localStorage
  useEffect(() => {
    if (!accountSession?.playerId) return;
    const params =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : null;
    if (params?.get('fresh') === '1' || params?.get('autostart') === '1') {
      return;
    }
    let cancelled = false;
    void (async () => {
      const remote = await fetchRemotePlayerState(
        accountSession.playerId,
        accountSession.googleUid
      );
      if (!cancelled && remote) {
        setIsPremium(Boolean(remote.isPremium));
      }
      if (
        !cancelled &&
        remote &&
        remote.gameState &&
        (remote.gameState.status === 'playing' || remote.gameState.status === 'paused') &&
        remote.updatedAt > localUpdatedAtRef.current
      ) {
        localUpdatedAtRef.current = remote.updatedAt;
        const withGov = ensureGovernanceDefaults(remote.gameState);
        const normalizedRemote =
          withGov.status === 'paused'
            ? { ...withGov, status: 'playing' as const }
            : withGov;
        setState(applyLiveGameConfigToState(normalizedRemote, liveConfig));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [accountSession?.playerId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live Daily In-Game Clock (0.5x = 2000ms, 1.5x = 650ms, VIP 3.0x = 250ms; NO pause)
  useEffect(() => {
    if (
      state.status !== 'playing' ||
      liveConfig.maintenanceMode ||
      banInfo.isBanned
    ) {
      return;
    }

    const delayMs =
      clockSpeed === 'vip' && isPremium
        ? 250
        : clockSpeed === 'fast'
          ? 650
          : 2000;
    const interval = window.setInterval(() => {
      setState((prev) => {
        if (prev.status !== 'playing') return prev;
        return tickLiveBankClock(prev, 1);
      });
    }, delayMs);

    return () => window.clearInterval(interval);
  }, [
    state.status,
    clockSpeed,
    isPremium,
    liveConfig.maintenanceMode,
    banInfo.isBanned,
  ]);

  // Save state to localStorage immediately on every update (scoped by account email or test mode)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (state.status === 'title') return;

    const now = Date.now();
    localUpdatedAtRef.current = now;
    try {
      const envelope: LocalSavedEnvelope = {
        updatedAt: now,
        lastLoginAt,
        accountEmail: accountSession?.email,
        gameState: state,
      };
      window.localStorage.setItem(LS_SAVED_GAME_KEY, JSON.stringify(envelope));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [state, lastLoginAt, accountSession?.email]);

  // Sync meaningful gameplay progress (including Governance Board & HR) to Firebase RTDB for authenticated accounts
  const governanceProgressSig = (state.governanceSlots ?? [])
    .map((s) => `${s.slotId}:${s.assignee?.id ?? '-'}`)
    .join(',');
  const meaningfulProgressKey = `${state.status}|${state.day ?? state.month}|${Math.round(state.cash)}|${Math.round(state.totalProfit)}|${Math.round(state.depositPool)}|${(state.openedBranches ?? []).length}|${state.rating}|${state.satisfaction}|${state.nationalFoundation}|${state.ikaComplianceScore}|${(state.requests ?? []).filter((r) => r.resolved).length}|${(state.auditCases ?? []).filter((c) => c.status === 'bekliyor').length}|${(state.lawsuits ?? []).length}|${(state.properties ?? []).length}|${(state.tradeInventory ?? []).length}|${(state.staff ?? []).length}|${(state.jobOffers ?? []).length}|${governanceProgressSig}|${accountSession?.email ?? ''}`;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (stateRef.current.status === 'title' || !accountSession?.email) return;

    const timer = window.setTimeout(() => {
      void syncPlayerProgressToRtdb(
        playerCode,
        stateRef.current,
        lastLoginAt,
        accountSession.email
      );
    }, 450);

    return () => window.clearTimeout(timer);
  }, [meaningfulProgressKey, playerCode, lastLoginAt, accountSession?.email]);

  useEffect(() => {
    const flushProgress = () => {
      const curr = stateRef.current;
      if (curr.status === 'title') return;
      try {
        window.localStorage.setItem(
          LS_SAVED_GAME_KEY,
          JSON.stringify({
            updatedAt: Date.now(),
            lastLoginAt,
            accountEmail: accountSession?.email,
            gameState: curr,
          } satisfies LocalSavedEnvelope)
        );
      } catch {
        // Ignore storage quota errors
      }
      if (accountSession?.email) {
        void syncPlayerProgressToRtdb(
          playerCode,
          curr,
          lastLoginAt,
          accountSession.email
        );
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushProgress();
      }
    };
    window.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flushProgress);
    window.addEventListener('beforeunload', flushProgress);
    return () => {
      window.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flushProgress);
      window.removeEventListener('beforeunload', flushProgress);
    };
  }, [playerCode, lastLoginAt, accountSession?.email]);

  // Maps API config fallback
  useEffect(() => {
    if (mapsApiKey) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/maps-config');
        if (!res.ok) return;
        const data = (await res.json()) as { apiKey?: string };
        if (!cancelled && data.apiKey) {
          setMapsApiKey(data.apiKey);
        }
      } catch {
        // Offline/test environments handle empty key gracefully
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mapsApiKey]);

  // Separate Live WebSocket Partnership Server Lifecycle
  useEffect(() => {
    if (!serverEnabled) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setWsStatus('disconnected');
      setActiveRoom(null);
      setServerError(null);
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const currentCode = playerCodeRef.current;
    const wsUrl = `${protocol}//${window.location.host}/ws/bank-server?code=${encodeURIComponent(currentCode)}`;
    setWsStatus('connecting');
    setServerError(null);

    let disposed = false;
    const socket = new WebSocket(wsUrl);
    wsRef.current = socket;

    socket.addEventListener('open', () => {
      if (disposed) {
        socket.close();
        return;
      }
      setWsStatus('connected');
      const curr = stateRef.current;
      socket.send(
        JSON.stringify({
          type: 'player:register',
          preferredCode: playerCodeRef.current,
          bankName: curr.bankName,
          founderName: curr.founderName,
          rating: curr.rating,
        })
      );
    });

    socket.addEventListener('message', (event) => {
      if (disposed) return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(event.data)) as Record<string, unknown>;
      } catch {
        return;
      }
      if (msg.type === 'player:registered' && typeof msg.playerCode === 'string') {
        if (msg.playerCode !== playerCodeRef.current) {
          playerCodeRef.current = msg.playerCode;
          setPlayerCode(msg.playerCode);
          try {
            window.localStorage.setItem(LS_PLAYER_CODE_KEY, msg.playerCode);
          } catch {
            // Ignore storage error
          }
        }
      } else if (msg.type === 'server:stats') {
        setServerStats({
          onlinePlayersCount: Number(msg.onlinePlayersCount ?? 0),
          activeRoomsCount: Number(msg.activeRoomsCount ?? 0),
          roomsSummary: Array.isArray(msg.roomsSummary)
            ? (msg.roomsSummary as ServerStatsSummary['roomsSummary'])
            : [],
        });
      } else if (msg.type === 'room:state' && msg.room) {
        setActiveRoom(msg.room as PartnershipRoom);
        setServerError(null);
      } else if (msg.type === 'room:payout') {
        const amt = Math.round(Number(msg.amount ?? 0));
        const dealTitle =
          typeof msg.dealTitle === 'string' ? msg.dealTitle : 'Konsorsiyum Projesi';
        const returnPct = Number(msg.returnPct ?? 20);
        if (amt > 0) {
          setState((prev) =>
            applyConsortiumCashResult(
              prev,
              amt,
              `Online Konsorsiyum Temettüsü (${dealTitle} · +%${returnPct}): +${formatTRY(amt)}`
            )
          );
          soundFX.playCoin();
        }
      } else if (msg.type === 'room:left') {
        setActiveRoom(null);
      } else if (msg.type === 'server:error' && typeof msg.message === 'string') {
        setServerError(msg.message);
      }
    });

    socket.addEventListener('close', () => {
      if (wsRef.current === socket) {
        wsRef.current = null;
      }
      if (!disposed) {
        setWsStatus('disconnected');
      }
    });

    socket.addEventListener('error', () => {
      if (!disposed) {
        setServerError('Canlı sunucu bağlantısı kurulamadı. Lütfen tekrar deneyin.');
        setWsStatus('disconnected');
      }
    });

    return () => {
      disposed = true;
      if (socket.readyState === WebSocket.OPEN) {
        socket.close();
      }
      if (wsRef.current === socket) {
        wsRef.current = null;
      }
    };
  }, [serverEnabled]);

  // Sync bank profile metadata when bankName/founderName/rating updates while connected
  useEffect(() => {
    const socket = wsRef.current;
    if (!serverEnabled || wsStatus !== 'connected' || !socket || socket.readyState !== WebSocket.OPEN) {
      return;
    }
    socket.send(
      JSON.stringify({
        type: 'player:register',
        preferredCode: playerCode,
        bankName: state.bankName,
        founderName: state.founderName,
        rating: state.rating,
      })
    );
  }, [serverEnabled, wsStatus, playerCode, state.bankName, state.founderName, state.rating]);

  const fetchLiveMarket = useCallback(async () => {
    setIsLiveLoading(true);
    try {
      const res = await fetch('/api/market-quotes');
      if (!res.ok) return;
      const data = (await res.json()) as {
        source?: 'live' | 'fallback';
        updatedAt?: string;
        quotes?: Record<string, LiveMarketQuote>;
      };
      if (data.quotes && Object.keys(data.quotes).length > 0) {
        const snapshot: CachedMarketSnapshot = {
          source: data.source ?? 'live',
          updatedAt: data.updatedAt,
          quotes: data.quotes,
        };
        try {
          window.localStorage.setItem(LS_MARKET_CACHE_KEY, JSON.stringify(snapshot));
        } catch {
          // Ignore storage quota errors
        }
        setState((prev) =>
          applyLiveMarketQuotes(
            prev,
            snapshot.quotes,
            snapshot.source,
            snapshot.updatedAt
          )
        );
      }
    } catch {
      // Offline fallback: apply cached real quotes if available
      const cached = loadCachedMarketSnapshot();
      if (cached) {
        setState((prev) =>
          applyLiveMarketQuotes(prev, cached.quotes, cached.source, cached.updatedAt)
        );
      }
    } finally {
      setIsLiveLoading(false);
    }
  }, []);

  // Hydrate cached borsa quotes immediately, then fetch live whenever connected
  useEffect(() => {
    const cached = loadCachedMarketSnapshot();
    if (cached) {
      setState((prev) =>
        applyLiveMarketQuotes(prev, cached.quotes, cached.source, cached.updatedAt)
      );
    }
    if (typeof navigator === 'undefined' || navigator.onLine) {
      void fetchLiveMarket();
    }
  }, [fetchLiveMarket]);

  // Listen to device network connect/disconnect:
  // - Offline Mode: fetches latest live borsa quotes every time internet connects
  // - Online Mode: immediately fetches borsa + syncs real leaderboard & progress
  useEffect(() => {
    const handleOnline = () => {
      setIsNetworkOnline(true);
      isNetworkOnlineRef.current = true;
      void fetchLiveMarket();
      if (playModeRef.current === 'online' && accountSessionRef.current?.email) {
        publishMyLeaderboardScore(true, 'online');
        void syncPlayerProgressToRtdb(
          playerCodeRef.current,
          stateRef.current,
          lastLoginAt,
          accountSessionRef.current.email
        );
      }
    };
    const handleOffline = () => {
      setIsNetworkOnline(false);
      isNetworkOnlineRef.current = false;
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [fetchLiveMarket, publishMyLeaderboardScore, lastLoginAt]);

  // Online Mode: continuous real-time borsa polling every 30s while visible
  useEffect(() => {
    if (playMode !== 'online' || !isNetworkOnline) return;
    const poll = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchLiveMarket();
      }
    }, 30_000);
    return () => window.clearInterval(poll);
  }, [playMode, isNetworkOnline, fetchLiveMarket]);

  const handleTogglePartner = (partnerId: string) => {
    setPartnerIds((prev) =>
      prev.includes(partnerId)
        ? prev.filter((id) => id !== partnerId)
        : [...prev, partnerId]
    );
  };

  const handleStepOpeningCycle = () => {
    setOpeningCycle((prev) => {
      const next = normalizeOpeningCycle(prev + 1);
      try {
        window.localStorage.setItem(LS_CYCLE_KEY, String(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const handleStart = useCallback(
    (initialTab: DeskTab = 'customers') => {
      if (liveConfig.maintenanceMode || banInfo.isBanned) return;
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      soundFX.playTurn();
      setActiveTab(initialTab);
      const initial = applyLiveGameConfigToState(
        createInitialState(
          true,
          bankNameInput,
          founderNameInput,
          partnerIds,
          openingCycle
        ),
        liveConfig
      );
      setState(initial);

      const nextCycle = normalizeOpeningCycle(openingCycle + 1);
      setOpeningCycle(nextCycle);
      try {
        window.localStorage.setItem(LS_CYCLE_KEY, String(nextCycle));
      } catch {
        // Ignore storage error
      }
      void fetchLiveMarket();
    },
    [
      bankNameInput,
      founderNameInput,
      partnerIds,
      openingCycle,
      liveConfig,
      banInfo.isBanned,
      fetchLiveMarket,
    ]
  );

  const handleSubmitAuthAndStart = useCallback(async () => {
    if (liveConfig.maintenanceMode || banInfo.isBanned || authLoading) return;
    setAuthError(null);
    setAuthNotice(null);

    if (accountSession || isStandaloneOfflineHtml()) {
      handleStart('customers');
      return;
    }

    setAuthLoading(true);
    if (authMode === 'login') {
      const res = await loginEmailAccount({
        email: emailInput,
        password: passwordInput,
      });
      setAuthLoading(false);
      if (!res.ok) {
        setAuthError(res.error);
        return;
      }

      const remoteIsVip = Boolean(
        res.session.isPremium || res.remotePlayer?.isPremium
      );
      setIsPremium(remoteIsVip);
      setAccountSession({ ...res.session, isPremium: remoteIsVip });
      setPlayerCode(res.session.playerId);
      setLastLoginAt(res.session.loggedInAt);
      setPasswordInput('');
      try {
        window.localStorage.setItem(
          LS_AUTH_SESSION_KEY,
          JSON.stringify(res.session)
        );
        window.localStorage.setItem(LS_PLAYER_CODE_KEY, res.session.playerId);
      } catch {
        // Ignore storage errors
      }

      if (res.remotePlayer?.gameState) {
        const restored = applyLiveGameConfigToState(
          ensureGovernanceDefaults({
            ...res.remotePlayer.gameState,
            status: 'playing',
          }),
          liveConfig
        );
        localUpdatedAtRef.current = res.remotePlayer.updatedAt || Date.now();
        soundFX.playTurn();
        setActiveTab('customers');
        setState(restored);
        void fetchLiveMarket();
        return;
      }

      setBankNameInput(res.session.bankName);
      setFounderNameInput(res.session.founderName);
      const freshState = applyLiveGameConfigToState(
        createInitialState(
          true,
          res.session.bankName,
          res.session.founderName,
          partnerIds,
          openingCycle
        ),
        liveConfig
      );
      soundFX.playTurn();
      setActiveTab('customers');
      setState(freshState);
      void syncPlayerProgressToRtdb(
        res.session.playerId,
        freshState,
        res.session.loggedInAt,
        res.session.email
      );
      void fetchLiveMarket();
      return;
    }

    // Registration mode: require explicit consent before creating account + bank
    if (!consentAccepted) {
      setAuthLoading(false);
      setAuthError(
        'Hesap oluşturmak için e-posta, şifre doğrulaması ve cihaz bilgisi kayıt onayını işaretlemelisiniz.'
      );
      return;
    }

    const initialBank = applyLiveGameConfigToState(
      createInitialState(
        true,
        bankNameInput,
        founderNameInput,
        partnerIds,
        openingCycle
      ),
      liveConfig
    );

    const res = await registerEmailAccount({
      email: emailInput,
      password: passwordInput,
      preferredPlayerId: playerCode,
      consentAccepted,
      initialState: initialBank,
    });
    setAuthLoading(false);
    if (!res.ok) {
      setAuthError(res.error);
      return;
    }

    setIsPremium(false);
    setAccountSession(res.session);
    setPlayerCode(res.session.playerId);
    setLastLoginAt(res.session.loggedInAt);
    setPasswordInput('');
    try {
      window.localStorage.setItem(
        LS_AUTH_SESSION_KEY,
        JSON.stringify(res.session)
      );
      window.localStorage.setItem(LS_PLAYER_CODE_KEY, res.session.playerId);
    } catch {
      // Ignore storage errors
    }

    soundFX.playTurn();
    setActiveTab('customers');
    setState(res.gameState);
    const nextCycle = normalizeOpeningCycle(openingCycle + 1);
    setOpeningCycle(nextCycle);
    try {
      window.localStorage.setItem(LS_CYCLE_KEY, String(nextCycle));
    } catch {
      // Ignore storage error
    }
    void fetchLiveMarket();
  }, [
    liveConfig,
    banInfo.isBanned,
    authLoading,
    accountSession,
    authMode,
    emailInput,
    passwordInput,
    bankNameInput,
    founderNameInput,
    partnerIds,
    openingCycle,
    playerCode,
    consentAccepted,
    handleStart,
    fetchLiveMarket,
  ]);

  const handleForgotPassword = useCallback(async () => {
    if (resetLoading || authLoading) return;
    setAuthError(null);
    setAuthNotice(null);
    setResetLoading(true);
    const res = await requestPasswordResetEmail(emailInput);
    setResetLoading(false);
    if (!res.ok) {
      setAuthError(res.error);
      return;
    }
    setAuthNotice(res.message);
  }, [resetLoading, authLoading, emailInput]);

  const handleChangePassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string
    ): Promise<{ ok: boolean; message: string }> => {
      if (
        !accountSession ||
        accountSession.authProvider === 'google' ||
        accountSession.authProvider === 'apple'
      ) {
        return {
          ok: false,
          message:
            accountSession?.authProvider === 'apple'
              ? 'Apple / iCloud ile giriş yapılan hesaplarda şifre Apple ID üzerinden değiştirilir.'
              : 'Google ile giriş yapılan hesaplarda şifre Google hesabı üzerinden değiştirilir.',
        };
      }
      const res = await changeAccountPassword({
        email: accountSession.email,
        playerId: accountSession.playerId,
        currentPassword,
        newPassword,
      });
      return res.ok ? { ok: true, message: res.message } : { ok: false, message: res.error };
    },
    [accountSession]
  );

  const handleGoogleLogin = useCallback(async () => {
    if (liveConfig.maintenanceMode || banInfo.isBanned || authLoading || googleLoading) {
      return;
    }
    setAuthError(null);
    setAuthNotice(null);
    setGoogleLoading(true);

    const initialBank = applyLiveGameConfigToState(
      createInitialState(
        true,
        bankNameInput,
        founderNameInput,
        partnerIds,
        openingCycle
      ),
      liveConfig
    );

    const res = await loginWithGoogleAccount({ initialState: initialBank });
    setGoogleLoading(false);
    if (!res.ok) {
      setAuthError(res.error);
      return;
    }

    const remoteIsVip = Boolean(
      res.session.isPremium || res.remotePlayer?.isPremium
    );
    const updatedSession: AuthAccountSession = {
      ...res.session,
      isPremium: remoteIsVip,
    };
    setIsPremium(remoteIsVip);
    setAccountSession(updatedSession);
    setPlayerCode(res.session.playerId);
    setLastLoginAt(res.session.loggedInAt);
    setEmailInput('');
    setPasswordInput('');
    try {
      window.localStorage.setItem(
        LS_AUTH_SESSION_KEY,
        JSON.stringify(updatedSession)
      );
      window.localStorage.setItem(LS_PLAYER_CODE_KEY, res.session.playerId);
    } catch {
      // Ignore storage errors
    }

    if (res.remotePlayer?.gameState) {
      const restored = applyLiveGameConfigToState(
        ensureGovernanceDefaults({
          ...res.remotePlayer.gameState,
          status: 'playing',
        }),
        liveConfig
      );
      localUpdatedAtRef.current = res.remotePlayer.updatedAt || Date.now();
      soundFX.playTurn();
      setActiveTab('customers');
      setState(restored);
      void fetchLiveMarket();
      return;
    }

    setBankNameInput(res.session.bankName);
    setFounderNameInput(res.session.founderName);
    const nextState: GameState =
      res.session.founderName !== initialBank.founderName
        ? { ...initialBank, founderName: res.session.founderName }
        : initialBank;
    soundFX.playTurn();
    setActiveTab('customers');
    setState(nextState);
    if (res.isNewAccount) {
      const nextCycle = normalizeOpeningCycle(openingCycle + 1);
      setOpeningCycle(nextCycle);
      try {
        window.localStorage.setItem(LS_CYCLE_KEY, String(nextCycle));
      } catch {
        // Ignore storage error
      }
    } else {
      void syncPlayerProgressToRtdb(
        res.session.playerId,
        nextState,
        res.session.loggedInAt,
        res.session.email
      );
    }
    void fetchLiveMarket();
  }, [
    liveConfig,
    banInfo.isBanned,
    authLoading,
    googleLoading,
    bankNameInput,
    founderNameInput,
    partnerIds,
    openingCycle,
    fetchLiveMarket,
  ]);

  const handleAppleLogin = useCallback(async () => {
    if (
      liveConfig.maintenanceMode ||
      banInfo.isBanned ||
      authLoading ||
      googleLoading ||
      appleLoading
    ) {
      return;
    }
    setAuthError(null);
    setAuthNotice(null);
    setAppleLoading(true);

    const initialBank = applyLiveGameConfigToState(
      createInitialState(
        true,
        bankNameInput,
        founderNameInput,
        partnerIds,
        openingCycle
      ),
      liveConfig
    );

    const res = await loginWithAppleAccount({ initialState: initialBank });
    setAppleLoading(false);
    if (!res.ok) {
      setAuthError(res.error);
      return;
    }

    const remoteIsVip = Boolean(
      res.session.isPremium || res.remotePlayer?.isPremium
    );
    const updatedSession: AuthAccountSession = {
      ...res.session,
      isPremium: remoteIsVip,
    };
    setIsPremium(remoteIsVip);
    setAccountSession(updatedSession);
    setPlayerCode(res.session.playerId);
    setLastLoginAt(res.session.loggedInAt);
    setEmailInput('');
    setPasswordInput('');
    try {
      window.localStorage.setItem(
        LS_AUTH_SESSION_KEY,
        JSON.stringify(updatedSession)
      );
      window.localStorage.setItem(LS_PLAYER_CODE_KEY, res.session.playerId);
    } catch {
      // Ignore storage errors
    }

    if (res.remotePlayer?.gameState) {
      const restored = applyLiveGameConfigToState(
        ensureGovernanceDefaults({
          ...res.remotePlayer.gameState,
          status: 'playing',
        }),
        liveConfig
      );
      localUpdatedAtRef.current = res.remotePlayer.updatedAt || Date.now();
      soundFX.playTurn();
      setActiveTab('customers');
      setState(restored);
      void fetchLiveMarket();
      return;
    }

    setBankNameInput(res.session.bankName);
    setFounderNameInput(res.session.founderName);
    const nextState: GameState =
      res.session.founderName !== initialBank.founderName
        ? { ...initialBank, founderName: res.session.founderName }
        : initialBank;
    soundFX.playTurn();
    setActiveTab('customers');
    setState(nextState);
    if (res.isNewAccount) {
      const nextCycle = normalizeOpeningCycle(openingCycle + 1);
      setOpeningCycle(nextCycle);
      try {
        window.localStorage.setItem(LS_CYCLE_KEY, String(nextCycle));
      } catch {
        // Ignore storage error
      }
    } else {
      void syncPlayerProgressToRtdb(
        res.session.playerId,
        nextState,
        res.session.loggedInAt,
        res.session.email
      );
    }
    void fetchLiveMarket();
  }, [
    liveConfig,
    banInfo.isBanned,
    authLoading,
    googleLoading,
    appleLoading,
    bankNameInput,
    founderNameInput,
    partnerIds,
    openingCycle,
    fetchLiveMarket,
  ]);

  const handleLogoutAccount = useCallback(() => {
    void logoutFirebaseAuth();
    setAccountSession(null);
    setIsPremium(false);
    setClockSpeed('normal');
    setVipModalFeature(null);
    pendingVipActionRef.current = null;
    setPlayerCode('OYN-KAYIT');
    setEmailInput('');
    setPasswordInput('');
    setAuthError(null);
    try {
      window.localStorage.removeItem(LS_AUTH_SESSION_KEY);
      window.localStorage.removeItem(LS_SAVED_GAME_KEY);
      window.localStorage.removeItem(LS_PLAYER_CODE_KEY);
    } catch {
      // Ignore storage errors
    }
    setState(
      createInitialState(
        false,
        bankNameInput,
        founderNameInput,
        partnerIds,
        openingCycle
      )
    );
  }, [bankNameInput, founderNameInput, partnerIds, openingCycle]);

  const handleReturnToTitle = useCallback(() => {
    try {
      window.localStorage.removeItem(LS_SAVED_GAME_KEY);
    } catch {
      // Ignore storage error
    }
    setState(
      createInitialState(
        false,
        bankNameInput,
        founderNameInput,
        partnerIds,
        openingCycle
      )
    );
  }, [bankNameInput, founderNameInput, partnerIds, openingCycle]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFX.muted = next;
      return next;
    });
  }, []);

  const handleToggleReducedMotion = useCallback(() => {
    setReducedMotion((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(LS_REDUCED_MOTION_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleToggleFeedbackStrip = useCallback(() => {
    setShowFeedbackStrip((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(LS_SHOW_FEEDBACK_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleDeleteAccount = useCallback(async (): Promise<{
    ok: boolean;
    warning?: string;
  }> => {
    const res = await deletePlayerAccount({
      playerId: playerCodeRef.current,
      accountEmail: accountSessionRef.current?.email,
    });
    handleLogoutAccount();
    if (res.warning) {
      setAuthError(res.warning);
    }
    return { ok: true, warning: res.warning };
  }, [handleLogoutAccount]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (liveConfig.maintenanceMode || banInfo.isBanned) return;

      const targetTag = (e.target as HTMLElement | null)?.tagName;
      const isTyping =
        targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT';

      if (vipModalFeature && e.key === 'Escape') {
        pendingVipActionRef.current = null;
        setVipModalFeature(null);
        return;
      }

      if (showGovernanceModal && e.key === 'Escape') {
        setShowGovernanceModal(false);
        return;
      }

      if (showFeedbackModal && e.key === 'Escape') {
        setShowFeedbackModal(false);
        return;
      }

      if (showTour && e.key === 'Escape') {
        setShowTour(false);
        return;
      }

      if (showGuide && e.key === 'Escape') {
        setShowGuide(false);
        return;
      }

      if (state.status === 'title') {
        if (
          e.key === 'Enter' &&
          !showTour &&
          !showGuide &&
          !showFeedbackModal &&
          !vipModalFeature &&
          !isTyping
        ) {
          e.preventDefault();
          void handleSubmitAuthAndStart();
        } else if (
          e.key === ' ' &&
          !isTyping &&
          !showTour &&
          !showGuide &&
          !showFeedbackModal &&
          !vipModalFeature &&
          Boolean(accountSession)
        ) {
          e.preventDefault();
          handleStart('customers');
        }
        return;
      }

      if (isTyping || showFeedbackModal || showGovernanceModal || vipModalFeature) return;

      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
        return;
      }

      if (state.status === 'playing') {
        if (e.key === '1') navigateToTab('customers');
        if (e.key === '2') navigateToTab('trade');
        if (e.key === '3') navigateToTab('map');
        if (e.key === '4') navigateToTab('hr');
        if (e.key === '5') navigateToTab('audit');
        if (e.key === '6') navigateToTab('awards');
        if (e.key === '7') navigateToTab('court');
        if (e.key === '8') navigateToTab('online');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    state.status,
    showGuide,
    showTour,
    showGovernanceModal,
    showFeedbackModal,
    vipModalFeature,
    accountSession,
    liveConfig.maintenanceMode,
    banInfo.isBanned,
    handleStart,
    handleSubmitAuthAndStart,
    handleToggleMute,
  ]);

  const handleDecideRequest = (
    requestId: string,
    decision: 'approve_fair' | 'approve_greedy' | 'reject'
  ) => {
    setState((prev) => {
      const next = processCustomerRequest(prev, requestId, decision);
      if (next.penalties.length > prev.penalties.length) {
        soundFX.playPenalty();
      } else if (next.lawsuits.length > prev.lawsuits.length) {
        soundFX.playGavel();
      } else {
        soundFX.playStamp();
      }
      return next;
    });
  };

  const handleDistributePool = (mode: PoolShareMode) => {
    setState((prev) => {
      const next = distributePoolProfit(prev, mode);
      if (next.lawsuits.length > prev.lawsuits.length) {
        soundFX.playGavel();
      } else {
        soundFX.playCoin();
      }
      return next;
    });
  };

  const handleResolveEvent = (choiceId: string) => {
    setState((prev) => {
      const next = resolveMonthlyEvent(prev, choiceId);
      if (next.lawsuits.length > prev.lawsuits.length) {
        soundFX.playGavel();
      } else {
        soundFX.playStamp();
      }
      return next;
    });
  };

  const handleAnswerAcademy = (questionId: string, selectedIdx: number) => {
    setState((prev) => {
      const next = answerAcademyQuestion(prev, questionId, selectedIdx);
      if (next.cash > prev.cash) {
        soundFX.playCoin();
      } else {
        soundFX.playStamp();
      }
      return next;
    });
  };

  const handleSubmitBid = (tenderId: string, bidAmount: number) => {
    setState((prev) => {
      const next = submitTenderBid(prev, tenderId, bidAmount);
      if (next.penalties.length > prev.penalties.length) {
        soundFX.playPenalty();
      } else if (next.properties.length > prev.properties.length) {
        soundFX.playTenderWin();
      } else {
        soundFX.playStamp();
      }
      return next;
    });
  };

  const handleSubmitCustomerOffer = (
    tenderId: string,
    input: CustomerTenderOfferInput
  ): { ok: boolean; error?: string; createdApplicantId?: string } => {
    const prevTender = stateRef.current.tenders.find((t) => t.id === tenderId);
    const prevIds = new Set((prevTender?.customerApplicants ?? []).map((a) => a.id));
    const checkNext = submitCustomerTenderOffer(stateRef.current, tenderId, input);
    const nextTender = checkNext.tenders.find((t) => t.id === tenderId);
    const created = (nextTender?.customerApplicants ?? []).find(
      (a) => !prevIds.has(a.id)
    );
    if (!created) {
      setState(checkNext);
      soundFX.playPenalty();
      return {
        ok: false,
        error: checkNext.lastFeedback?.detail ?? 'Teklif kaydedilemedi.',
      };
    }
    setState((prev) => submitCustomerTenderOffer(prev, tenderId, input));
    soundFX.playStamp();
    return { ok: true, createdApplicantId: created.id };
  };

  const handleStartCustomerPartnership = (
    tenderId: string,
    applicantId: string,
    selectedModel: PartnershipModel,
    customBankSharePct?: number
  ) => {
    setState((prev) => {
      const next = executeCustomerTenderPartnership(
        prev,
        tenderId,
        applicantId,
        selectedModel,
        customBankSharePct
      );
      if (next.penalties.length > prev.penalties.length) {
        soundFX.playPenalty();
      } else {
        soundFX.playTenderWin();
      }
      return next;
    });
  };

  const handleSettleVenture = (ventureId: string) => {
    setState((prev) => {
      const next = settlePartnershipVenture(prev, ventureId);
      soundFX.playCoin();
      return next;
    });
  };

  const handleAccelerateVenture = (ventureId: string) => {
    setState((prev) => {
      const next = acceleratePartnershipVenture(prev, ventureId);
      soundFX.playStamp();
      return next;
    });
  };

  const handleStartPropertyPartnership = (
    propertyId: string,
    model: 'ortaklik_musareke' | 'kar_zarar_mudarebe'
  ) => {
    setState((prev) => {
      const next = startPropertyPartnership(prev, propertyId, model);
      soundFX.playTenderWin();
      return next;
    });
  };

  const handleDevelopLand = (propertyId: string, design: DevelopmentDesign) => {
    setState((prev) => {
      const next = developLandToBuilding(prev, propertyId, design);
      if (next.lawsuits.length > prev.lawsuits.length) {
        soundFX.playGavel();
      } else {
        soundFX.playStamp();
      }
      return next;
    });
  };

  const handleAccelerateConstruction = (propertyId: string) => {
    setState((prev) => {
      const next = accelerateConstruction(prev, propertyId);
      soundFX.playTenderWin();
      return next;
    });
  };

  const handleLeaseProperty = (propertyId: string) => {
    setState((prev) => {
      const next = leaseProperty(prev, propertyId);
      soundFX.playCoin();
      return next;
    });
  };

  const handleRespondToBuyer = (
    propertyId: string,
    buyerId: string,
    action: 'accept' | 'counter_markup' | 'decline'
  ) => {
    setState((prev) => {
      const next = respondToBuyerOffer(prev, propertyId, buyerId, action);
      if (next.lawsuits.length > prev.lawsuits.length) {
        soundFX.playGavel();
      } else if (next.propertiesSold > prev.propertiesSold) {
        soundFX.playCoin();
      } else {
        soundFX.playStamp();
      }
      return next;
    });
  };

  const handleTradeMarketAsset = (
    assetId: string,
    side: 'buy' | 'sell',
    qty: number
  ) => {
    setState((prev) => {
      const next = tradeMarketAsset(prev, assetId, side, qty);
      soundFX.playCoin();
      return next;
    });
  };

  const handleOpenDistrictBranch = (provinceId: string, districtId: string) => {
    setState((prev) => {
      const next = openDistrictBranch(prev, provinceId, districtId);
      if (next.openedBranches.length > prev.openedBranches.length) {
        soundFX.playTenderWin();
      } else {
        soundFX.playStamp();
      }
      return next;
    });
  };

  const handleHireUniversity = (candidateId: string) => {
    setState((prev) => {
      const next = hireUniversityCandidate(prev, candidateId);
      soundFX.playStamp();
      return next;
    });
  };

  const handlePoachRival = (candidateId: string) => {
    setState((prev) => {
      const next = poachRivalStaff(prev, candidateId);
      soundFX.playTenderWin();
      return next;
    });
  };

  const handleAssignManager = (
    staffId: string,
    branchId: string,
    profitSharePct: number
  ) => {
    setState((prev) => {
      const next = assignManagerToBranch(prev, staffId, branchId, profitSharePct);
      soundFX.playStamp();
      return next;
    });
  };

  const handleRefreshUniversityOffers = () => {
    setState((prev) => {
      const next = refreshUniversityCandidates(prev);
      soundFX.playStamp();
      return next;
    });
  };

  const handleAssignGovernanceSeat = (slotId: string, candidateId: string) => {
    setState((prev) => {
      const next = assignGovernanceSeat(prev, slotId, candidateId);
      soundFX.playStamp();
      return next;
    });
  };

  const handleUnassignGovernanceSeat = (slotId: string) => {
    setState((prev) => {
      const next = unassignGovernanceSeat(prev, slotId);
      soundFX.playStamp();
      return next;
    });
  };

  const handleAutoFillGovernanceSeats = () => {
    setState((prev) => {
      const next = autoFillEmptyGovernanceSeats(prev);
      soundFX.playTenderWin();
      return next;
    });
  };

  const handleResolveLawsuit = (
    lawsuitId: string,
    strategy: 'settle' | 'defend' | 'delay'
  ) => {
    setState((prev) => {
      const next = resolveLawsuit(prev, lawsuitId, strategy);
      if (next.lawsuitsLost > prev.lawsuitsLost) {
        soundFX.playPenalty();
      } else {
        soundFX.playGavel();
      }
      return next;
    });
  };

  const handleBuyTradeLot = (templateId: string) => {
    setState((prev) => {
      const next = buyTradeLot(prev, templateId);
      if (next.tradeInventory.length > prev.tradeInventory.length) {
        soundFX.playTenderWin();
      } else {
        soundFX.playStamp();
      }
      return next;
    });
  };

  const handleLeaseTradeAsset = (assetId: string) => {
    setState((prev) => {
      const next = leaseTradeAsset(prev, assetId);
      soundFX.playCoin();
      return next;
    });
  };

  const handleSellTradeAsset = (assetId: string) => {
    setState((prev) => {
      const next = sellTradeAsset(prev, assetId);
      soundFX.playCoin();
      return next;
    });
  };

  // 17:00 Kasa Kapanışı & İKA Denetim Handlers
  const handleCloseRegister = (branchId: string) => {
    setState((prev) => {
      const next = closeBranchRegister(prev, branchId);
      soundFX.playStamp();
      return next;
    });
  };

  const handleCloseAllRegisters = () => {
    setState((prev) => {
      const next = closeAllRegistersBefore17(prev);
      soundFX.playCoin();
      return next;
    });
  };

  const handleAuditCase = (
    caseId: string,
    action: 'ika_denetim' | 'ceza_kes'
  ) => {
    setState((prev) => {
      const next = auditBranchDeficit(prev, caseId, action);
      if (action === 'ceza_kes') {
        soundFX.playCoin();
      } else {
        soundFX.playStamp();
      }
      return next;
    });
  };

  // Live Online Partnership WebSocket Handlers
  const sendWs = (payload: Record<string, unknown>) => {
    const socket = wsRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      setServerError('Önce Canlı Sunucuyu açıp bağlantının kurulmasını bekleyin.');
      return false;
    }
    socket.send(JSON.stringify(payload));
    return true;
  };

  const handleCreateRoom = (roomName: string) => {
    sendWs({ type: 'room:create', roomName });
  };

  const handleJoinByCode = (targetCode: string) => {
    sendWs({ type: 'room:join', targetCode });
  };

  const handleContributeCapital = (amount: number) => {
    if (state.cash < amount) {
      setState((prev) =>
        applyConsortiumCashResult(
          prev,
          -amount,
          `Ortaklık havuzu aktarımı için yetersiz bakiye`
        )
      );
      return;
    }
    if (!sendWs({ type: 'room:contribute', amount })) return;
    setState((prev) =>
      applyConsortiumCashResult(
        prev,
        -amount,
        `Online Ortaklık havuzuna ${formatTRY(amount)} sermaye aktarıldı.`
      )
    );
    soundFX.playCoin();
  };

  const handleLaunchDeal = (
    title: string,
    targetCapital: number,
    expectedReturnPct: number
  ) => {
    sendWs({
      type: 'room:launch_deal',
      title,
      targetCapital,
      expectedReturnPct,
    });
  };

  const handleSendChat = (text: string) => {
    sendWs({ type: 'room:chat', text });
  };

  const handleLeaveRoom = () => {
    sendWs({ type: 'room:leave' });
  };

  const handleSubmitFeedback = async (
    category: 'hata' | 'oneri' | 'diger',
    message: string
  ) => {
    return submitPlayerFeedback({
      playerId: playerCode,
      bankName: state.bankName,
      category,
      message,
    });
  };

  const requireVipFeature = useCallback(
    (featureTitle: string, action: () => void) => {
      if (isPremiumRef.current) {
        action();
        return;
      }
      pendingVipActionRef.current = action;
      setVipModalFeature(featureTitle);
    },
    []
  );

  const handleSubmitVipPaymentRequest = useCallback(
    async (
      input: VipPaymentRequestInput
    ): Promise<{ ok: true; requestId: string } | { ok: false; error: string }> => {
      const res = await submitVipPaymentRequest(input);
      if (res.ok) {
        soundFX.playStamp();
      }
      return res;
    },
    []
  );

  const handleVipAccelerateConstruction = (propertyId: string) => {
    requireVipFeature('Şantiye VIP Hızlı Tamamlama', () => {
      setState((prev) => {
        const next = vipCompleteConstruction(prev, propertyId);
        soundFX.playTenderWin();
        return next;
      });
    });
  };

  const handleVipEliteRefresh = () => {
    requireVipFeature('VIP Yıldız Kadro Seçkisi', () => {
      setState((prev) => {
        const next = refreshVipEliteUniversityCandidates(prev);
        soundFX.playTenderWin();
        return next;
      });
    });
  };

  if (state.status === 'title') {
    return (
      <>
        <AnnouncementBanner
          announcements={announcements}
          dismissedIds={dismissedAnnouncementIds}
          onDismiss={(id) =>
            setDismissedAnnouncementIds((prev) => [...prev, id])
          }
        />
        <TitleScreen
          bankName={bankNameInput}
          founderName={founderNameInput}
          partnerIds={partnerIds}
          openingCycle={openingCycle}
          playerCode={
            accountSession?.playerId ||
            (validateAccountCredentials(emailInput, '123456').ok
              ? emailToPlayerId(emailInput)
              : 'OYN-KAYIT')
          }
          serverEnabled={serverEnabled}
          liveOnlineCount={liveOnlineCount}
          accountSession={accountSession}
          isPremium={isPremium}
          authMode={authMode}
          emailInput={emailInput}
          passwordInput={passwordInput}
          authLoading={authLoading}
          googleLoading={googleLoading}
          appleLoading={appleLoading}
          resetLoading={resetLoading}
          consentAccepted={consentAccepted}
          authError={authError}
          authNotice={authNotice}
          onConsentChange={(accepted) => {
            setAuthError(null);
            setConsentAccepted(accepted);
          }}
          onForgotPassword={() => void handleForgotPassword()}
          onChangePassword={handleChangePassword}
          onAuthModeChange={(mode) => {
            setAuthError(null);
            setAuthNotice(null);
            setAuthMode(mode);
          }}
          onEmailChange={(email) => {
            setAuthNotice(null);
            setEmailInput(email);
          }}
          onPasswordChange={setPasswordInput}
          onBankNameChange={setBankNameInput}
          onFounderNameChange={setFounderNameInput}
          onTogglePartner={handleTogglePartner}
          onStepOpeningCycle={handleStepOpeningCycle}
          onToggleServer={() => setServerEnabled((prev) => !prev)}
          onSubmitAuthAndStart={() => void handleSubmitAuthAndStart()}
          onGoogleLogin={() => void handleGoogleLogin()}
          onAppleLogin={() => void handleAppleLogin()}
          onLogoutAccount={handleLogoutAccount}
          onOpenGuide={() => setShowGuide(true)}
          onOpenTour={() => setShowTour(true)}
          onOpenFeedback={() => setShowFeedbackModal(true)}
          playMode={playMode}
          onPlayModeChange={handlePlayModeChange}
        />
        {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}
        {resetOobCode && (
          <ResetPasswordModal
            oobCode={resetOobCode}
            onClose={(prefillEmail) => {
              setResetOobCode(null);
              if (prefillEmail) {
                setEmailInput(prefillEmail);
                setAuthMode('login');
                setAuthNotice(
                  'Şifreniz yenilendi. Şimdi yeni şifrenizle giriş yapabilirsiniz.'
                );
              }
              try {
                const url = new URL(window.location.href);
                url.searchParams.delete('mode');
                url.searchParams.delete('oobCode');
                url.searchParams.delete('apiKey');
                url.searchParams.delete('lang');
                window.history.replaceState({}, '', url.pathname + url.search + url.hash);
              } catch {
                // Ignore history errors
              }
            }}
          />
        )}
        {showTour && (
          <OnboardingGuide
            isFromTitle
            onClose={() => setShowTour(false)}
            onSelectTab={(tab) => {
              if (!accountSession) {
                setShowTour(false);
                setAuthError(
                  'Oyuna başlamadan önce e-posta ve şifre ile yeni hesap açın veya giriş yapın.'
                );
                return;
              }
              handleStart(tab);
            }}
          />
        )}
        {showFeedbackModal && (
          <FeedbackModal
            playerId={
              accountSession?.playerId ||
              (validateAccountCredentials(emailInput, '123456').ok
                ? emailToPlayerId(emailInput)
                : 'OYN-MISAFIR')
            }
            bankName={bankNameInput || DEFAULT_BANK_NAME}
            onClose={() => setShowFeedbackModal(false)}
            onSubmit={handleSubmitFeedback}
          />
        )}
        <MaintenanceOverlay config={liveConfig} />
        <BannedOverlay playerId={playerCode} banInfo={banInfo} />
      </>
    );
  }

  const pendingRequests = state.requests.filter((r) => !r.resolved).length;
  const openTenders = state.tenders.filter((t) => t.status === 'open').length;
  const activeProperties = state.properties.filter((p) => !p.sold).length;
  const activeLawsuits = state.lawsuits.filter((l) => l.status === 'active').length;
  const unlockedAwards = state.awards.filter((a) => a.unlocked).length;
  const pendingIkaAudits = state.auditCases.filter((c) => c.status === 'bekliyor').length;
  const combinedTradeCount = openTenders + activeProperties + state.tradeInventory.length;
  const playerWorldRank = getPlayerWorldRank(state, playerCode, isPremium, worldLeaderboard, {
    playMode,
    isNetworkOnline,
    directoryEntries: registeredDirectory,
  });

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-[#090E1C]">
      {gmpQuotaExceeded && (
        <div className="bg-amber-500/20 border-b border-amber-400/40 text-amber-100 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-200 hover:text-white"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <AnnouncementBanner
        announcements={announcements}
        dismissedIds={dismissedAnnouncementIds}
        onDismiss={(id) =>
          setDismissedAnnouncementIds((prev) => [...prev, id])
        }
      />

      <TopHud
        state={state}
        muted={muted}
        clockSpeed={clockSpeed}
        isPremium={isPremium}
        serverEnabled={serverEnabled}
        wsStatus={wsStatus}
        playerCode={playerCode}
        liveOnlineCount={liveOnlineCount}
        difficultyMultiplier={liveConfig.difficultyMultiplier}
        rewardMultiplier={liveConfig.rewardMultiplier}
        playMode={playMode}
        isNetworkOnline={isNetworkOnline}
        onTogglePlayMode={() =>
          handlePlayModeChange(playMode === 'online' ? 'offline' : 'online')
        }
        onToggleMute={handleToggleMute}
        onCycleClockSpeed={() =>
          setClockSpeed((prev) => (prev === 'fast' ? 'normal' : 'fast'))
        }
        onSelectVipSpeed={() =>
          requireVipFeature('3.0x Turbo Canlı Saat Hızı', () =>
            setClockSpeed((prev) => (prev === 'vip' ? 'normal' : 'vip'))
          )
        }
        onOpenVipModal={() => {
          pendingVipActionRef.current = null;
          setVipModalFeature('MİZAN VIP Bankacılık Paketi');
        }}
        onOpenGuide={() => setShowGuide(true)}
        onOpenTour={() => setShowTour(true)}
        onJumpToCourt={() => setActiveTab('court')}
        onJumpToAudit={() => setActiveTab('audit')}
        onOpenOnlineServer={() => setActiveTab('online')}
        onOpenFeedback={() => setShowFeedbackModal(true)}
        onOpenGovernance={() => setShowGovernanceModal(true)}
      />

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row lg:overflow-hidden">
        <main className="flex-1 min-w-0 flex flex-col bg-[#090E1C] text-[#F8FAFC] min-h-0">
          <nav
            aria-label="Banka Masaları"
            className="hidden sm:flex shrink-0 bg-[#0D1528] border-b border-white/10 px-3 lg:px-4 py-2 items-center gap-2 overflow-x-auto"
          >
            <button
              type="button"
              data-testid="nav-tab-customers"
              onClick={() => navigateToTab('customers')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                activeTab === 'customers'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow-sm'
                  : 'text-slate-200 bg-[#141F38] hover:bg-[#1B294A] hover:text-white'
              }`}
            >
              Müşteri · {pendingRequests}
            </button>

            <button
              type="button"
              data-testid="nav-tab-trade"
              onClick={() => navigateToTab('trade')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                activeTab === 'trade'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow-sm'
                  : 'text-slate-200 bg-[#141F38] hover:bg-[#1B294A] hover:text-white'
              }`}
            >
              Ticaret · {combinedTradeCount}
            </button>

            <button
              type="button"
              data-testid="nav-tab-map"
              onClick={() => navigateToTab('map')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                activeTab === 'map'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow-sm'
                  : 'text-slate-200 bg-[#141F38] hover:bg-[#1B294A] hover:text-white'
              }`}
            >
              Harita · {state.openedBranches.length}
            </button>

            <button
              type="button"
              data-testid="nav-tab-hr"
              onClick={() => navigateToTab('hr')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                activeTab === 'hr'
                  ? 'bg-gradient-to-r from-sky-400 to-cyan-300 text-slate-950 shadow-sm'
                  : 'text-slate-200 bg-[#141F38] hover:bg-[#1B294A] hover:text-white'
              }`}
            >
              Yönetim · {state.staff.length}
            </button>

            <button
              type="button"
              data-testid="nav-tab-audit"
              onClick={() => navigateToTab('audit')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                activeTab === 'audit'
                  ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-sm'
                  : pendingIkaAudits > 0
                    ? 'bg-amber-500/20 border border-amber-400/45 text-amber-200 hover:bg-amber-500/30'
                    : 'text-slate-200 bg-[#141F38] hover:bg-[#1B294A] hover:text-white'
              }`}
            >
              Kasa 17:00{pendingIkaAudits > 0 ? ` · ${pendingIkaAudits}` : ''}
            </button>

            <button
              type="button"
              data-testid="nav-tab-awards"
              onClick={() => navigateToTab('awards')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                activeTab === 'awards'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 shadow-sm'
                  : 'text-slate-200 bg-[#141F38] hover:bg-[#1B294A] hover:text-white'
              }`}
            >
              Bilanço · {unlockedAwards}
            </button>

            <button
              type="button"
              data-testid="nav-tab-leaderboard"
              onClick={() => setShowLeaderboardSheet(true)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-all flex items-center gap-1.5 ${
                activeTab === 'leaderboard' || showLeaderboardSheet
                  ? 'bg-gradient-to-r from-amber-400 to-orange-300 text-slate-950 shadow-sm'
                  : 'bg-amber-500/15 border border-amber-400/35 text-amber-200 hover:bg-amber-500/25'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              <span>Dünya Sıralaması · #{playerWorldRank}</span>
            </button>

            <button
              type="button"
              data-testid="nav-tab-court"
              onClick={() => navigateToTab('court')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                activeTab === 'court'
                  ? 'bg-gradient-to-r from-rose-500 to-pink-500 text-white shadow-sm'
                  : activeLawsuits > 0
                    ? 'bg-rose-500/20 border border-rose-400/50 text-rose-200 hover:bg-rose-500/30'
                    : 'text-slate-200 bg-[#141F38] hover:bg-[#1B294A] hover:text-white'
              }`}
            >
              Mahkeme · {activeLawsuits}
            </button>

            <button
              type="button"
              data-testid="nav-tab-online"
              onClick={() => navigateToTab('online')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                activeTab === 'online'
                  ? 'bg-gradient-to-r from-emerald-500 to-sky-400 text-slate-950 shadow-sm'
                  : serverEnabled && wsStatus === 'connected'
                    ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/30'
                    : 'text-slate-200 bg-[#141F38] hover:bg-[#1B294A] hover:text-white'
              }`}
            >
              Canlı
            </button>

            <button
              type="button"
              data-testid="nav-tab-settings"
              onClick={() => navigateToTab('settings')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-all inline-flex items-center gap-1.5 ${
                activeTab === 'settings'
                  ? 'bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950 shadow-sm'
                  : 'text-slate-200 bg-[#141F38] hover:bg-[#1B294A] hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5 shrink-0" />
              <span>Ayarlar</span>
            </button>
          </nav>

          {showFeedbackStrip && (
            <MobileFeedbackStrip
              feedback={state.lastFeedback}
              onOpenLedger={() => setShowMobileLedger(true)}
            />
          )}

          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-6 pb-24 lg:pb-6">
            <GoalBanner state={state} onSelectTab={navigateToTab} />
            <div key={activeTab} className="animate-tab-enter">
              {activeTab === 'customers' && (
                <CustomerDesk
                  state={state}
                  onDecideRequest={handleDecideRequest}
                  onDistributePool={handleDistributePool}
                  onResolveEvent={handleResolveEvent}
                  onAnswerAcademy={handleAnswerAcademy}
                />
              )}
              {activeTab === 'trade' && (
                <TradeHub
                  state={state}
                  activeSubTab={tradeSubTab}
                  isPremium={isPremium}
                  isLiveLoading={isLiveLoading}
                  onSelectSubTab={setTradeSubTab}
                  onBuyTradeLot={handleBuyTradeLot}
                  onLeaseTradeAsset={handleLeaseTradeAsset}
                  onSellTradeAsset={handleSellTradeAsset}
                  onRespondToBuyer={handleRespondToBuyer}
                  onDevelopLand={handleDevelopLand}
                  onLeaseProperty={handleLeaseProperty}
                  onAccelerateConstruction={handleAccelerateConstruction}
                  onVipAccelerateConstruction={handleVipAccelerateConstruction}
                  onStartPropertyPartnership={handleStartPropertyPartnership}
                  onSubmitBid={handleSubmitBid}
                  onSubmitCustomerOffer={handleSubmitCustomerOffer}
                  onStartCustomerPartnership={handleStartCustomerPartnership}
                  onSettleVenture={handleSettleVenture}
                  onAccelerateVenture={handleAccelerateVenture}
                  onRefreshLiveMarket={fetchLiveMarket}
                  onTradeAsset={handleTradeMarketAsset}
                  onRequestVipFeature={requireVipFeature}
                />
              )}
              {activeTab === 'map' && (
                <TurkeyMapBranches
                  state={state}
                  mapsApiKey={mapsApiKey}
                  onOpenDistrictBranch={handleOpenDistrictBranch}
                />
              )}
              {activeTab === 'hr' && (
                <HumanResources
                  state={state}
                  isPremium={isPremium}
                  onHireUniversity={handleHireUniversity}
                  onPoachRival={handlePoachRival}
                  onAssignManager={handleAssignManager}
                  onRefreshUniversityOffers={handleRefreshUniversityOffers}
                  onVipEliteRefresh={handleVipEliteRefresh}
                  onOpenGovernance={() => setShowGovernanceModal(true)}
                />
              )}
              {activeTab === 'awards' && <BalanceAwards state={state} />}
              {activeTab === 'leaderboard' && (
                <WorldLeaderboardPanel
                  state={state}
                  playerId={playerCode}
                  isPremium={isPremium}
                  playMode={playMode}
                  isNetworkOnline={isNetworkOnline}
                  liveEntries={worldLeaderboard}
                  directoryEntries={registeredDirectory}
                  recruitmentOffers={recruitmentOffers}
                  onRefreshSync={() => {
                    void fetchLiveMarket();
                    publishMyLeaderboardScore();
                  }}
                  onSaveGovernanceRules={handleSaveGovernanceRules}
                  onSignAgreement={handleSignAgreement}
                  onTerminateAgreement={handleTerminateAgreement}
                  onSendOffer={handleSendRecruitmentOffer}
                  onRespondOffer={handleRespondRecruitmentOffer}
                />
              )}
              {activeTab === 'court' && (
                <CourtAudit
                  state={state}
                  onResolveLawsuit={handleResolveLawsuit}
                />
              )}
              {activeTab === 'audit' && (
                <CashRegisterAuditDesk
                  state={state}
                  onCloseRegister={handleCloseRegister}
                  onCloseAllRegisters={handleCloseAllRegisters}
                  onAuditCase={handleAuditCase}
                />
              )}
              {activeTab === 'online' && (
                <OnlineServerDesk
                  state={state}
                  serverEnabled={serverEnabled}
                  wsStatus={wsStatus}
                  playerCode={playerCode}
                  liveOnlineCount={liveOnlineCount}
                  serverStats={serverStats}
                  activeRoom={activeRoom}
                  serverError={serverError}
                  onToggleServer={() => setServerEnabled((prev) => !prev)}
                  onCreateRoom={handleCreateRoom}
                  onJoinByCode={handleJoinByCode}
                  onContributeCapital={handleContributeCapital}
                  onLaunchDeal={handleLaunchDeal}
                  onSendChat={handleSendChat}
                  onLeaveRoom={handleLeaveRoom}
                />
              )}
              {activeTab === 'settings' && (
                <SettingsDesk
                  state={state}
                  accountSession={accountSession}
                  playerCode={playerCode}
                  isPremium={isPremium}
                  playMode={playMode}
                  isNetworkOnline={isNetworkOnline}
                  muted={muted}
                  reducedMotion={reducedMotion}
                  showFeedbackStrip={showFeedbackStrip}
                  onToggleMute={handleToggleMute}
                  onChangePlayMode={handlePlayModeChange}
                  onToggleReducedMotion={handleToggleReducedMotion}
                  onToggleFeedbackStrip={handleToggleFeedbackStrip}
                  onSyncNow={() => {
                    void fetchLiveMarket();
                    publishMyLeaderboardScore();
                  }}
                  onOpenGovernance={() => setShowGovernanceModal(true)}
                  onOpenGuide={() => setShowGuide(true)}
                  onOpenFeedback={() => setShowFeedbackModal(true)}
                  onLogout={handleLogoutAccount}
                  onDeleteAccount={handleDeleteAccount}
                />
              )}
            </div>
          </div>
        </main>

        <div className="hidden lg:flex min-h-0">
          <LedgerSidebar
            state={state}
            onJumpToAudit={() => navigateToTab('audit')}
          />
        </div>
      </div>

      <MobileGameNav
        state={state}
        activeTab={activeTab}
        serverEnabled={serverEnabled}
        wsStatus={wsStatus}
        showDesksSheet={showMobileDesks}
        showLedgerSheet={showMobileLedger}
        playerWorldRank={playerWorldRank}
        onSelectTab={navigateToTab}
        onOpenDesksSheet={() => setShowMobileDesks(true)}
        onCloseDesksSheet={() => setShowMobileDesks(false)}
        onOpenLedgerSheet={() => setShowMobileLedger(true)}
        onCloseLedgerSheet={() => setShowMobileLedger(false)}
        onOpenLeaderboardSheet={() => setShowLeaderboardSheet(true)}
      />

      {/* Persistent Bottom Dünya Sıralaması Drawer Button (Desktop) */}
      <button
        type="button"
        data-testid="desktop-leaderboard-bottom-btn"
        onClick={() => setShowLeaderboardSheet(true)}
        className="hidden lg:flex fixed bottom-3 left-1/2 -translate-x-1/2 z-30 items-center gap-2 px-4 py-2 rounded-t-xl rounded-b-lg border border-amber-400/50 bg-[#10192E]/95 backdrop-blur-md text-amber-200 hover:bg-[#1A2644] hover:text-white shadow-[0_6px_24px_rgba(2,6,23,0.75)] text-xs font-extrabold cursor-pointer transition-colors"
      >
        <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
        <span>Dünya Sıralaması</span>
        <span className="font-mono text-amber-300 tabular-nums">#{playerWorldRank}</span>
      </button>

      {state.status === 'gameover' && (
        <GameOverModal
          state={state}
          onRestart={() => handleStart('customers')}
          onTitle={handleReturnToTitle}
        />
      )}

      {showGuide && <GuideModal onClose={() => setShowGuide(false)} />}

      {showTour && (
        <OnboardingGuide
          onClose={() => setShowTour(false)}
          onSelectTab={navigateToTab}
        />
      )}

      {showGovernanceModal && (
        <BankGovernanceModal
          state={state}
          isPremium={isPremium}
          onClose={() => setShowGovernanceModal(false)}
          onAssignSeat={handleAssignGovernanceSeat}
          onUnassignSeat={handleUnassignGovernanceSeat}
          onAutoFillSeats={() =>
            requireVipFeature(
              'Yönetim Kurulu Tek Tık Otomatik Atama',
              handleAutoFillGovernanceSeats
            )
          }
          onOpenFullTour={() => {
            setShowGovernanceModal(false);
            setShowTour(true);
          }}
          onJumpToHr={() => {
            setShowGovernanceModal(false);
            navigateToTab('hr');
          }}
          onOpenLeaderboard={() => setShowLeaderboardSheet(true)}
          onSignAgreement={handleSignAgreement}
          onTerminateAgreement={handleTerminateAgreement}
        />
      )}

      {showLeaderboardSheet && (
        <WorldLeaderboardSheet
          state={state}
          playerId={playerCode}
          isPremium={isPremium}
          playMode={playMode}
          isNetworkOnline={isNetworkOnline}
          liveEntries={worldLeaderboard}
          directoryEntries={registeredDirectory}
          recruitmentOffers={recruitmentOffers}
          onClose={() => setShowLeaderboardSheet(false)}
          onRefreshSync={() => {
            void fetchLiveMarket();
            publishMyLeaderboardScore();
          }}
          onSaveGovernanceRules={handleSaveGovernanceRules}
          onSignAgreement={handleSignAgreement}
          onTerminateAgreement={handleTerminateAgreement}
          onSendOffer={handleSendRecruitmentOffer}
          onRespondOffer={handleRespondRecruitmentOffer}
        />
      )}

      {showFeedbackModal && (
        <FeedbackModal
          playerId={playerCode}
          bankName={state.bankName}
          onClose={() => setShowFeedbackModal(false)}
          onSubmit={handleSubmitFeedback}
        />
      )}

      {vipModalFeature && (
        <VipUpgradeModal
          featureName={vipModalFeature}
          playerId={playerCode}
          accountEmail={accountSession?.email}
          bankName={state.bankName}
          vipPayment={liveConfig.vipPayment}
          onClose={() => {
            pendingVipActionRef.current = null;
            setVipModalFeature(null);
          }}
          onSubmitPaymentRequest={handleSubmitVipPaymentRequest}
        />
      )}

      <MaintenanceOverlay config={liveConfig} />
      <BannedOverlay playerId={playerCode} banInfo={banInfo} />
      <OfflineIndicator />
    </div>
  );
}
