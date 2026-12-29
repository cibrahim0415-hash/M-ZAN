import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  verifyPasswordResetCode,
  type Auth,
} from 'firebase/auth';
import {
  get,
  getDatabase,
  onDisconnect,
  onValue,
  push,
  ref,
  remove,
  serverTimestamp,
  set,
  update,
  type Database,
} from 'firebase/database';
import type { GameState } from '../game/types';
import {
  isStarterAiPartnerBank,
  normalizeGovernanceRules,
  normalizePublicBoardMembers,
  normalizeRecruitmentOffers,
  validateRecruitmentOfferInput,
  type BankGovernanceRules,
  type PublicBoardMember,
  type RecruitmentOffer,
  type RecruitmentOfferInput,
} from '../game/worldSocial';

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyC3RDhTXQY0TPurAm_bxGVfwls4rdbokSg',
  authDomain: 'simulations-game-mizan.firebaseapp.com',
  databaseURL:
    'https://simulations-game-mizan-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'simulations-game-mizan',
  storageBucket: 'simulations-game-mizan.firebasestorage.app',
} as const;

export interface VipPaymentConfig {
  monthlyPriceTry: number;
  lifetimePriceTry: number;
  iban: string;
  ibanOwner: string;
  bankNameLabel: string;
  checkoutUrl: string;
}

export interface VipPaymentRequestInput {
  playerId: string;
  accountEmail?: string;
  bankName: string;
  plan: 'monthly' | 'lifetime';
  amountTry: number;
  paymentMethod: 'iban' | 'online_card' | 'google_play';
  senderNote?: string;
}

export interface WorldLeaderboardEntry {
  playerId: string;
  bankName: string;
  founderName: string;
  rating: string;
  branchesCount: number;
  assetScore: number;
  isPremium: boolean;
  online?: boolean;
  gameMode?: 'online' | 'offline';
  updatedAt: number;
  boardMembers?: PublicBoardMember[];
  governanceRules?: BankGovernanceRules;
}

function readPublicEnv(key: string): string {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, unknown> })?.env;
    if (metaEnv && typeof metaEnv[key] === 'string') {
      return (metaEnv[key] as string).trim();
    }
  } catch {
    // Safe fallback outside Vite bundler (e.g. Node unit tests)
  }
  return '';
}

export function isSafeCheckoutUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return true;
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export const DEFAULT_VIP_PAYMENT_CONFIG: VipPaymentConfig = {
  monthlyPriceTry: 149,
  lifetimePriceTry: 499,
  iban: readPublicEnv('VITE_VIP_IBAN'),
  ibanOwner: readPublicEnv('VITE_VIP_IBAN_OWNER'),
  bankNameLabel: readPublicEnv('VITE_VIP_BANK_LABEL') || 'Havale / EFT / FAST',
  checkoutUrl: isSafeCheckoutUrl(readPublicEnv('VITE_VIP_CHECKOUT_URL'))
    ? readPublicEnv('VITE_VIP_CHECKOUT_URL')
    : '',
};

export interface LiveGameConfig {
  difficultyMultiplier: number;
  rewardMultiplier: number;
  maintenanceMode: boolean;
  maintenanceMessage?: string;
  forceLogoutAt?: number;
  resetAllAt?: number;
  requireEmailAuth?: boolean;
  difficultyLabel?: string;
  vipPayment?: VipPaymentConfig;
}

export const DEFAULT_LIVE_CONFIG: LiveGameConfig = {
  difficultyMultiplier: 1,
  rewardMultiplier: 1,
  maintenanceMode: false,
  maintenanceMessage: '',
  forceLogoutAt: 0,
  resetAllAt: 0,
  requireEmailAuth: true,
  vipPayment: { ...DEFAULT_VIP_PAYMENT_CONFIG },
};

export interface AdminAnnouncement {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'urgent';
  active: boolean;
  createdAt?: string | number;
}

export interface PlayerBanInfo {
  isBanned: boolean;
  banReason?: string;
}

export interface GovernanceSummaryPayload {
  gmName: string;
  gmAssigned: boolean;
  gmyCount: number;
  boardCount: number;
  totalFilled: number;
  totalSeats: number;
}

export interface SetupInfoPayload {
  email: string;
  playerId: string;
  bankName: string;
  founderName: string;
  openingCycle: number;
  partnerIds: string[];
  partnerNames: string[];
  partnerEquityPct: number;
  founderEquityPct: number;
  startingCapital: number;
  headquarters: string;
  createdAtIso: string;
}

export interface DeviceInfoPayload {
  deviceType: 'Mobil' | 'Tablet' | 'Masaüstü';
  platform: string;
  browser: string;
  screenSize: string;
  viewportSize: string;
  language: string;
  timeZone: string;
  touchPoints: number;
  isStandalonePwa: boolean;
  online: boolean;
  userAgent: string;
  collectedAtIso: string;
}

export interface PlayerSavedPayload {
  playerId: string;
  email?: string;
  accountEmail?: string;
  score: number;
  level: number;
  rating: string;
  bankName: string;
  founderName: string;
  governanceSummary?: GovernanceSummaryPayload;
  setupInfo?: SetupInfoPayload;
  deviceInfo?: DeviceInfoPayload;
  lastDeviceSummary?: string;
  consentAccepted?: boolean;
  consentAcceptedAt?: number;
  resources: {
    cash: number;
    depositPool: number;
    branches: number;
    satisfaction: number;
    nationalFoundation: number;
    ikaComplianceScore: number;
  };
  gameState?: GameState;
  accountCreatedAt?: number;
  lastLoginAt: number;
  updatedAt: number;
  isBanned?: boolean;
  banReason?: string;
  isPremium?: boolean;
  premiumActivatedAt?: number;
  premiumSource?: string;
  authProvider?: 'email' | 'google' | 'apple';
  googleUid?: string;
  appleUid?: string;
}

export interface AuthAccountSession {
  email: string;
  playerId: string;
  bankName: string;
  founderName: string;
  loggedInAt: number;
  isPremium?: boolean;
  authProvider?: 'email' | 'google' | 'apple';
  googleUid?: string;
  appleUid?: string;
}

export interface FeedbackSubmission {
  playerId: string;
  bankName: string;
  category: 'hata' | 'oneri' | 'diger';
  message: string;
}

let cachedDb: Database | null = null;
let cachedAuth: Auth | null = null;

function getFirebaseAppInstance(): FirebaseApp | null {
  try {
    return getApps().length > 0 ? getApp() : initializeApp(FIREBASE_CONFIG);
  } catch {
    return null;
  }
}

function getRtdb(): Database | null {
  try {
    const app = getFirebaseAppInstance();
    if (!app) return null;
    if (!cachedDb) {
      cachedDb = getDatabase(app);
    }
    return cachedDb;
  } catch {
    return null;
  }
}

function getFirebaseAuthInstance(): Auth | null {
  try {
    const app = getFirebaseAppInstance();
    if (!app) return null;
    if (!cachedAuth) {
      cachedAuth = getAuth(app);
    }
    return cachedAuth;
  } catch {
    return null;
  }
}

export function sanitizePlayerId(rawId: string): string {
  const clean = rawId.trim().replace(/[^A-Za-z0-9_-]/g, '');
  return clean || 'OYN-LOCAL';
}

function clampMultiplier(raw: unknown, min: number, max: number, fallback: number): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.max(min, Math.min(max, Number(num.toFixed(2))));
}

function mapDifficultyString(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  const key = raw.trim().toLowerCase();
  if (key === 'easy' || key === 'kolay') return 0.8;
  if (key === 'normal' || key === 'orta') return 1;
  if (key === 'hard' || key === 'zor') return 1.35;
  if (key === 'expert' || key === 'uzman') return 1.6;
  return null;
}

export function normalizeGameConfig(raw: unknown): LiveGameConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_LIVE_CONFIG };
  }
  const obj = raw as Record<string, unknown>;
  const mappedDiff = mapDifficultyString(obj.difficulty);
  const difficultyMultiplier =
    obj.difficultyMultiplier !== undefined
      ? clampMultiplier(obj.difficultyMultiplier, 0.5, 3, 1)
      : mappedDiff !== null
        ? mappedDiff
        : clampMultiplier(obj.difficulty ?? obj.zorlukKatsayisi, 0.5, 3, 1);
  const rewardMultiplier = clampMultiplier(
    obj.rewardMultiplier ?? obj.reward ?? obj.odulCarpani,
    0.5,
    5,
    1
  );
  const maintenanceMode = Boolean(
    obj.maintenanceMode ?? obj.maintenance ?? obj.bakimModu ?? false
  );
  const maintenanceMessage =
    typeof obj.maintenanceMessage === 'string'
      ? obj.maintenanceMessage.trim().slice(0, 240)
      : typeof obj.bakimMesaji === 'string'
        ? obj.bakimMesaji.trim().slice(0, 240)
        : '';
  const forceLogoutAt = Number(obj.forceLogoutAt) > 0 ? Number(obj.forceLogoutAt) : 0;
  const resetAllAt = Number(obj.resetAllAt) > 0 ? Number(obj.resetAllAt) : 0;
  const requireEmailAuth =
    obj.requireEmailAuth === undefined ? true : Boolean(obj.requireEmailAuth);
  const difficultyLabel = typeof obj.difficulty === 'string' ? obj.difficulty : undefined;

  const rawPay =
    obj.vipPayment && typeof obj.vipPayment === 'object'
      ? (obj.vipPayment as Record<string, unknown>)
      : {};
  const monthlyNum = Number(rawPay.monthlyPriceTry ?? rawPay.monthlyPrice);
  const lifetimeNum = Number(rawPay.lifetimePriceTry ?? rawPay.lifetimePrice);
  const rawCheckoutUrl =
    typeof rawPay.checkoutUrl === 'string' ? rawPay.checkoutUrl.trim() : '';
  const vipPayment: VipPaymentConfig = {
    monthlyPriceTry:
      Number.isFinite(monthlyNum) && monthlyNum >= 10 && monthlyNum <= 50_000
        ? Math.round(monthlyNum)
        : DEFAULT_VIP_PAYMENT_CONFIG.monthlyPriceTry,
    lifetimePriceTry:
      Number.isFinite(lifetimeNum) && lifetimeNum >= 10 && lifetimeNum <= 100_000
        ? Math.round(lifetimeNum)
        : DEFAULT_VIP_PAYMENT_CONFIG.lifetimePriceTry,
    iban:
      typeof rawPay.iban === 'string'
        ? rawPay.iban.trim().slice(0, 42)
        : DEFAULT_VIP_PAYMENT_CONFIG.iban,
    ibanOwner:
      typeof rawPay.ibanOwner === 'string'
        ? rawPay.ibanOwner.trim().slice(0, 80)
        : DEFAULT_VIP_PAYMENT_CONFIG.ibanOwner,
    bankNameLabel:
      typeof rawPay.bankNameLabel === 'string' && rawPay.bankNameLabel.trim()
        ? rawPay.bankNameLabel.trim().slice(0, 64)
        : DEFAULT_VIP_PAYMENT_CONFIG.bankNameLabel,
    checkoutUrl: isSafeCheckoutUrl(rawCheckoutUrl)
      ? rawCheckoutUrl
      : DEFAULT_VIP_PAYMENT_CONFIG.checkoutUrl,
  };

  return {
    difficultyMultiplier,
    rewardMultiplier,
    maintenanceMode,
    maintenanceMessage,
    forceLogoutAt,
    resetAllAt,
    requireEmailAuth,
    difficultyLabel,
    vipPayment,
  };
}

export function normalizeAnnouncements(raw: unknown): AdminAnnouncement[] {
  if (!raw || typeof raw !== 'object') return [];
  const obj = raw as Record<string, unknown>;

  // Support either a single flat announcement object or a map of id -> announcement
  if (typeof obj.message === 'string' || typeof obj.title === 'string') {
    const active = obj.active !== false && obj.aktif !== false;
    if (!active) return [];
    const sev: AdminAnnouncement['severity'] =
      obj.severity === 'urgent'
        ? 'urgent'
        : obj.severity === 'warning'
          ? 'warning'
          : 'info';
    const rootItem: AdminAnnouncement = {
      id: 'ann-root',
      title:
        typeof obj.title === 'string' && obj.title.trim()
          ? obj.title.trim().slice(0, 80)
          : 'Yönetici Duyurusu',
      message:
        typeof obj.message === 'string'
          ? obj.message.trim().slice(0, 320)
          : '',
      severity: sev,
      active: true,
      createdAt:
        typeof obj.createdAt === 'string' || typeof obj.createdAt === 'number'
          ? obj.createdAt
          : undefined,
    };
    return rootItem.message.length > 0 ? [rootItem] : [];
  }

  const list: AdminAnnouncement[] = [];
  for (const [key, val] of Object.entries(obj)) {
    if (!val || typeof val !== 'object') continue;
    const item = val as Record<string, unknown>;
    const active = item.active !== false && item.aktif !== false;
    const msg =
      typeof item.message === 'string'
        ? item.message.trim().slice(0, 320)
        : typeof item.mesaj === 'string'
          ? item.mesaj.trim().slice(0, 320)
          : '';
    if (!active || !msg) continue;
    const title =
      typeof item.title === 'string' && item.title.trim()
        ? item.title.trim().slice(0, 80)
        : typeof item.baslik === 'string' && item.baslik.trim()
          ? item.baslik.trim().slice(0, 80)
          : 'Yönetici Duyurusu';
    list.push({
      id: key,
      title,
      message: msg,
      severity:
        item.severity === 'urgent' || item.severity === 'warning'
          ? item.severity
          : 'info',
      active: true,
      createdAt:
        typeof item.createdAt === 'string' || typeof item.createdAt === 'number'
          ? item.createdAt
          : undefined,
    });
  }
  return list;
}

export function subscribeGameConfig(
  onConfig: (config: LiveGameConfig) => void,
  onStatus?: (connected: boolean) => void
): () => void {
  const db = getRtdb();
  if (!db) {
    onStatus?.(false);
    return () => {};
  }
  try {
    const configRef = ref(db, 'game_config');
    return onValue(
      configRef,
      (snap) => {
        onStatus?.(true);
        onConfig(normalizeGameConfig(snap.val()));
      },
      () => {
        onStatus?.(false);
      }
    );
  } catch {
    onStatus?.(false);
    return () => {};
  }
}

export function subscribeAnnouncements(
  onAnnouncements: (items: AdminAnnouncement[]) => void
): () => void {
  const db = getRtdb();
  if (!db) return () => {};
  try {
    const annRef = ref(db, 'announcements');
    return onValue(
      annRef,
      (snap) => {
        onAnnouncements(normalizeAnnouncements(snap.val()));
      },
      () => {}
    );
  } catch {
    return () => {};
  }
}

export function normalizePremiumStatus(
  playerRecord?: Record<string, unknown> | null,
  userRecord?: Record<string, unknown> | null
): boolean {
  return Boolean(playerRecord?.isPremium === true || userRecord?.isPremium === true);
}

export function subscribePlayerRecord(
  playerId: string,
  onBanStatus: (ban: PlayerBanInfo) => void,
  onRemoteState?: (payload: PlayerSavedPayload) => void,
  onPremiumStatus?: (isPremium: boolean) => void,
  googleUid?: string
): () => void {
  const db = getRtdb();
  if (!db) return () => {};
  const safeId = sanitizePlayerId(playerId);
  const safeGoogleUid = googleUid ? sanitizePlayerId(googleUid) : '';
  let playerPremium = false;
  let userPremium = false;
  let googleUserPremium = false;
  const emitPremium = () => {
    onPremiumStatus?.(playerPremium || userPremium || googleUserPremium);
  };

  let unsubPlayer = () => {};
  let unsubUser = () => {};
  let unsubGoogleUser = () => {};
  try {
    const playerRef = ref(db, `players/${safeId}`);
    unsubPlayer = onValue(
      playerRef,
      (snap) => {
        const val = snap.val() as Record<string, unknown> | null;
        if (!val) {
          onBanStatus({ isBanned: false });
          playerPremium = false;
          emitPremium();
          return;
        }
        const isBanned = Boolean(val.isBanned === true);
        const banReason =
          typeof val.banReason === 'string'
            ? val.banReason.trim().slice(0, 240)
            : undefined;
        onBanStatus({ isBanned, banReason });
        playerPremium = val.isPremium === true;
        emitPremium();
        if (onRemoteState && val.gameState && typeof val.gameState === 'object') {
          onRemoteState(val as unknown as PlayerSavedPayload);
        }
      },
      () => {}
    );

    // Best-effort listener on users/{uid} (if RTDB rules allow reading users/{uid})
    const userRef = ref(db, `users/${safeId}`);
    unsubUser = onValue(
      userRef,
      (snap) => {
        const val = snap.val() as Record<string, unknown> | null;
        userPremium = Boolean(val && val.isPremium === true);
        emitPremium();
      },
      () => {
        // Ignore permission errors on /users if rules restrict it
      }
    );

    if (safeGoogleUid && safeGoogleUid !== safeId) {
      const googleUserRef = ref(db, `users/${safeGoogleUid}`);
      unsubGoogleUser = onValue(
        googleUserRef,
        (snap) => {
          const val = snap.val() as Record<string, unknown> | null;
          googleUserPremium = Boolean(val && val.isPremium === true);
          emitPremium();
        },
        () => {
          // Ignore permission errors on /users if rules restrict it
        }
      );
    }
  } catch {
    return () => {
      unsubPlayer();
      unsubUser();
      unsubGoogleUser();
    };
  }
  return () => {
    unsubPlayer();
    unsubUser();
    unsubGoogleUser();
  };
}

export async function fetchRemotePlayerState(
  playerId: string,
  googleUid?: string
): Promise<PlayerSavedPayload | null> {
  const db = getRtdb();
  if (!db) return null;
  const safeId = sanitizePlayerId(playerId);
  const safeGoogleUid = googleUid ? sanitizePlayerId(googleUid) : '';
  try {
    const snap = await get(ref(db, `players/${safeId}`));
    if (!snap.exists()) return null;
    const val = snap.val() as Record<string, unknown> | null;
    if (!val) return null;

    let userVal: Record<string, unknown> | null = null;
    try {
      const userSnap = await get(ref(db, `users/${safeId}`));
      if (userSnap.exists()) {
        userVal = userSnap.val() as Record<string, unknown> | null;
      }
    } catch {
      // Ignore if /users is restricted by RTDB rules
    }

    let googleUserVal: Record<string, unknown> | null = null;
    if (safeGoogleUid && safeGoogleUid !== safeId) {
      try {
        const gSnap = await get(ref(db, `users/${safeGoogleUid}`));
        if (gSnap.exists()) {
          googleUserVal = gSnap.val() as Record<string, unknown> | null;
        }
      } catch {
        // Ignore if /users is restricted by RTDB rules
      }
    }

    return {
      ...(val as unknown as PlayerSavedPayload),
      isPremium:
        normalizePremiumStatus(val, userVal) ||
        normalizePremiumStatus(null, googleUserVal),
    };
  } catch {
    return null;
  }
}

export function normalizeEmail(rawEmail: string): string {
  return rawEmail.trim().toLowerCase();
}

export function validateAccountCredentials(
  rawEmail: string,
  password: string
): { ok: true; email: string } | { ok: false; error: string } {
  const email = normalizeEmail(rawEmail);
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(email) || email.length > 120) {
    return {
      ok: false,
      error: 'Geçerli bir e-posta adresi girin (örn: adiniz@ornek.com).',
    };
  }
  if (!password || password.length < 6) {
    return {
      ok: false,
      error: 'Şifre en az 6 karakter olmalıdır.',
    };
  }
  if (password.length > 128) {
    return {
      ok: false,
      error: 'Şifre en fazla 128 karakter olabilir.',
    };
  }
  return { ok: true, email };
}

export function emailToRtdbKey(rawEmail: string): string {
  const normalized = normalizeEmail(rawEmail);
  // Deterministic dual 32-bit FNV-1a hash + readable safe prefix (free of ., #, $, [, ], /)
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < normalized.length; i++) {
    const c = normalized.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= c + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  const safePrefix = normalized
    .split('@')[0]
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 16);
  const hashHex = `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
  return `acc_${safePrefix || 'user'}_${hashHex}`;
}

export function emailToPlayerId(rawEmail: string): string {
  const normalized = normalizeEmail(rawEmail);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < normalized.length; i++) {
    const c = normalized.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= c + ((i * 7) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  const code = `${h1.toString(16).padStart(8, '0').slice(0, 4)}${h2
    .toString(16)
    .padStart(8, '0')
    .slice(0, 4)}`.toUpperCase();
  return `OYN-${code}`;
}

function generateRandomSalt(): string {
  try {
    if (typeof globalThis.crypto?.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      globalThis.crypto.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fallback below
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 14)}`;
}

function fallbackDigestHex(input: string): string {
  let a = 0x6a09e667;
  let b = 0xbb67ae85;
  let c = 0x3c6ef372;
  let d = 0xa54ff53a;
  for (let round = 0; round < 64; round++) {
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i) + round;
      a = Math.imul(a ^ ch, 0x01000193) >>> 0;
      b = Math.imul(b ^ (a >>> 3), 0x85ebca6b) >>> 0;
      c = Math.imul(c ^ (b >>> 5), 0xc2b2ae35) >>> 0;
      d = (d + ((a ^ c) >>> 1)) >>> 0;
    }
  }
  return [a, b, c, d].map((n) => n.toString(16).padStart(8, '0')).join('');
}

export async function hashPasswordWithSalt(
  password: string,
  salt: string
): Promise<string> {
  const payload = `mizan_v1:${salt}:${password}`;
  try {
    const subtle = globalThis.crypto?.subtle;
    if (subtle) {
      let bytes = new TextEncoder().encode(payload);
      // Key-stretch via iterated SHA-256 rounds
      for (let i = 0; i < 64; i++) {
        const buf = await subtle.digest('SHA-256', bytes);
        bytes = new Uint8Array(buf);
      }
      return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fallback below if Web Crypto subtle is unavailable
  }
  return fallbackDigestHex(payload);
}

export function buildGovernanceSummary(state: GameState): GovernanceSummaryPayload {
  const slots = state.governanceSlots ?? [];
  const gmSlot = slots.find((s) => s.role === 'genel_mudur');
  const gmyCount = slots.filter((s) => s.role === 'gmy' && Boolean(s.assignee)).length;
  const boardCount = slots.filter(
    (s) => s.role === 'yonetim_kurulu' && Boolean(s.assignee)
  ).length;
  const gmAssigned = Boolean(gmSlot?.assignee);
  return {
    gmName: gmSlot?.assignee?.name ?? state.founderName,
    gmAssigned,
    gmyCount,
    boardCount,
    totalFilled: (gmAssigned ? 1 : 0) + gmyCount + boardCount,
    totalSeats: slots.length || 16,
  };
}

export function buildSetupInfoPayload(
  email: string,
  playerId: string,
  state: GameState,
  createdAtMs: number
): SetupInfoPayload {
  const partners = state.partners ?? [];
  const partnerEquityPct = partners.reduce((sum, p) => sum + p.equityPct, 0);
  const hq = state.openedBranches[0];
  return {
    email: normalizeEmail(email),
    playerId: sanitizePlayerId(playerId),
    bankName: state.bankName,
    founderName: state.founderName,
    openingCycle: state.openingCycle ?? 1,
    partnerIds: partners.map((p) => p.id),
    partnerNames: partners.map((p) => `${p.name} (%${p.equityPct})`),
    partnerEquityPct,
    founderEquityPct: Math.max(0, 100 - partnerEquityPct),
    startingCapital: Math.round(state.initialCapital),
    headquarters: hq ? `${hq.provinceName} / ${hq.districtName}` : 'İstanbul / Fatih',
    createdAtIso: new Date(createdAtMs).toISOString(),
  };
}

export function collectDeviceInfoPayload(): DeviceInfoPayload {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      deviceType: 'Masaüstü',
      platform: 'Bilinmiyor',
      browser: 'Bilinmiyor',
      screenSize: '0x0',
      viewportSize: '0x0',
      language: 'tr',
      timeZone: 'UTC',
      touchPoints: 0,
      isStandalonePwa: false,
      online: true,
      userAgent: 'server',
      collectedAtIso: new Date().toISOString(),
    };
  }

  const ua = navigator.userAgent || '';
  const uaLower = ua.toLowerCase();
  const screenW = window.screen?.width ?? window.innerWidth;
  const screenH = window.screen?.height ?? window.innerHeight;
  const touchPoints = navigator.maxTouchPoints ?? 0;

  const isTablet = /ipad|tablet|(android(?!.*mobile))/i.test(ua);
  const isMobile =
    !isTablet && /iphone|ipod|android.*mobile|windows phone|mobile/i.test(ua);
  const deviceType: DeviceInfoPayload['deviceType'] = isTablet
    ? 'Tablet'
    : isMobile
      ? 'Mobil'
      : 'Masaüstü';

  let platform = 'Bilinmiyor';
  if (/android/i.test(ua)) platform = 'Android';
  else if (/iphone|ipad|ipod/i.test(ua)) platform = 'iOS';
  else if (/win/i.test(ua)) platform = 'Windows';
  else if (/mac/i.test(ua)) platform = 'macOS';
  else if (/linux/i.test(ua)) platform = 'Linux';
  else if (navigator.platform) platform = navigator.platform.slice(0, 32);

  let browser = 'Tarayıcı';
  if (uaLower.includes('edg/')) browser = 'Edge';
  else if (uaLower.includes('opr/') || uaLower.includes('opera')) browser = 'Opera';
  else if (uaLower.includes('samsungbrowser')) browser = 'Samsung Internet';
  else if (uaLower.includes('firefox')) browser = 'Firefox';
  else if (uaLower.includes('chrome') && !uaLower.includes('chromium')) browser = 'Chrome';
  else if (uaLower.includes('safari')) browser = 'Safari';

  let timeZone = 'UTC';
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    timeZone = 'UTC';
  }

  const isStandalonePwa =
    Boolean(window.matchMedia?.('(display-mode: standalone)').matches) ||
    (navigator as unknown as { standalone?: boolean }).standalone === true;

  return {
    deviceType,
    platform,
    browser,
    screenSize: `${screenW}x${screenH}`,
    viewportSize: `${window.innerWidth}x${window.innerHeight}`,
    language: (navigator.language || 'tr').slice(0, 16),
    timeZone: timeZone.slice(0, 48),
    touchPoints,
    isStandalonePwa,
    online: navigator.onLine,
    userAgent: ua.slice(0, 220),
    collectedAtIso: new Date().toISOString(),
  };
}

export function formatDeviceSummary(device: DeviceInfoPayload): string {
  const mode = device.isStandalonePwa ? ' (Uygulama/PWA)' : '';
  return `${device.deviceType} · ${device.platform} · ${device.browser} · ${device.screenSize}${mode}`;
}

export function buildPlayerSyncPayload(
  playerId: string,
  state: GameState,
  lastLoginAt: number,
  accountEmail?: string
): Omit<PlayerSavedPayload, 'isBanned' | 'banReason'> {
  const safeId = sanitizePlayerId(playerId);
  const cleanEmail = accountEmail ? normalizeEmail(accountEmail) : '';
  const deviceInfo = collectDeviceInfoPayload();
  const payload: Omit<PlayerSavedPayload, 'isBanned' | 'banReason'> = {
    playerId: safeId,
    score: Math.round(state.totalProfit),
    level: state.day ?? state.month,
    rating: state.rating,
    bankName: state.bankName,
    founderName: state.founderName,
    governanceSummary: buildGovernanceSummary(state),
    deviceInfo,
    lastDeviceSummary: formatDeviceSummary(deviceInfo),
    resources: {
      cash: Math.round(state.cash),
      depositPool: Math.round(state.depositPool),
      branches: state.openedBranches.length,
      satisfaction: state.satisfaction,
      nationalFoundation: state.nationalFoundation,
      ikaComplianceScore: state.ikaComplianceScore,
    },
    gameState: state,
    lastLoginAt,
    updatedAt: Date.now(),
  };
  if (cleanEmail) {
    payload.email = cleanEmail;
    payload.accountEmail = cleanEmail;
  }
  return payload;
}

export async function syncPlayerProgressToRtdb(
  playerId: string,
  state: GameState,
  lastLoginAt: number,
  accountEmail?: string
): Promise<boolean> {
  const cleanEmail = accountEmail ? normalizeEmail(accountEmail) : '';
  if (!cleanEmail) {
    // Only sync authenticated account sessions so anonymous/preview boots never create orphan DB rows
    return false;
  }
  const db = getRtdb();
  if (!db) return false;
  const safeId = sanitizePlayerId(playerId);
  try {
    const payload = buildPlayerSyncPayload(safeId, state, lastLoginAt, cleanEmail);
    // Use update so admin-only fields (isBanned, setupInfo, auth) are preserved
    await update(ref(db, `players/${safeId}`), payload);
    // Best-effort device info mirror under users/{uid}
    try {
      await update(ref(db, `users/${safeId}`), {
        email: cleanEmail,
        playerId: safeId,
        deviceInfo: payload.deviceInfo,
        lastDeviceSummary: payload.lastDeviceSummary,
        updatedAt: payload.updatedAt,
      });
    } catch {
      // Ignore if /users is restricted by RTDB rules
    }
    return true;
  } catch {
    return false;
  }
}

export async function registerEmailAccount(params: {
  email: string;
  password: string;
  preferredPlayerId?: string;
  consentAccepted?: boolean;
  initialState: GameState;
}): Promise<
  | { ok: true; session: AuthAccountSession; gameState: GameState }
  | { ok: false; error: string }
> {
  const validated = validateAccountCredentials(params.email, params.password);
  if (!validated.ok) return validated;

  if (params.consentAccepted === false) {
    return {
      ok: false,
      error:
        'Hesap oluşturmak için e-posta ve cihaz bilgisi kayıt onayını işaretlemelisiniz.',
    };
  }

  const db = getRtdb();
  if (!db) {
    return {
      ok: false,
      error: 'Firebase veritabanına bağlanılamadı. Lütfen internet bağlantınızı kontrol edin.',
    };
  }

  const safePlayerId = emailToPlayerId(validated.email);
  const playerRef = ref(db, `players/${safePlayerId}`);
  try {
    const existing = await get(playerRef);
    if (existing.exists()) {
      const existingVal = existing.val() as Record<string, unknown> | null;
      const existingAuth =
        existingVal?.auth && typeof existingVal.auth === 'object'
          ? (existingVal.auth as Record<string, unknown>)
          : null;
      if (existingAuth?.passwordHash || existingVal?.passwordHash) {
        return {
          ok: false,
          error:
            'Bu e-posta adresiyle zaten bir hesap açılmış. "Giriş Yap" sekmesinden şifrenizle giriş yapın veya "Şifremi Unuttum" ile yenileyin.',
        };
      }
    }

    // Best-effort Firebase Authentication registration so official sendPasswordResetEmail works
    let firebaseAuthLinked = false;
    const auth = getFirebaseAuthInstance();
    if (auth) {
      try {
        await createUserWithEmailAndPassword(auth, validated.email, params.password);
        firebaseAuthLinked = true;
      } catch (err) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code ?? '')
            : '';
        if (code === 'auth/email-already-in-use') {
          firebaseAuthLinked = true;
        }
      }
    }

    const salt = generateRandomSalt();
    const passwordHash = await hashPasswordWithSalt(params.password, salt);
    const now = Date.now();
    const setupInfo = buildSetupInfoPayload(
      validated.email,
      safePlayerId,
      params.initialState,
      now
    );
    const playerPayload = buildPlayerSyncPayload(
      safePlayerId,
      params.initialState,
      now,
      validated.email
    );

    await set(playerRef, {
      ...playerPayload,
      setupInfo,
      consentAccepted: true,
      consentAcceptedAt: now,
      accountCreatedAt: now,
      isBanned: false,
      isPremium: false,
      authProvider: 'email',
      auth: {
        passwordSalt: salt,
        passwordHash,
        firebaseAuthLinked,
        authVersion: 2,
        createdAt: now,
      },
    });

    // Best-effort sync of users/{uid} with default isPremium: false & deviceInfo
    try {
      await update(ref(db, `users/${safePlayerId}`), {
        playerId: safePlayerId,
        email: validated.email,
        bankName: params.initialState.bankName,
        founderName: params.initialState.founderName,
        deviceInfo: playerPayload.deviceInfo,
        lastDeviceSummary: playerPayload.lastDeviceSummary,
        consentAccepted: true,
        consentAcceptedAt: now,
        isPremium: false,
        authProvider: 'email',
        accountCreatedAt: now,
        updatedAt: now,
      });
    } catch {
      // Ignore if /users is restricted by RTDB rules
    }

    return {
      ok: true,
      session: {
        email: validated.email,
        playerId: safePlayerId,
        bankName: params.initialState.bankName,
        founderName: params.initialState.founderName,
        loggedInAt: now,
        isPremium: false,
        authProvider: 'email',
      },
      gameState: params.initialState,
    };
  } catch {
    return {
      ok: false,
      error: 'Hesap oluşturulurken bağlantı hatası oluştu. Lütfen tekrar deneyin.',
    };
  }
}

export async function loginEmailAccount(params: {
  email: string;
  password: string;
}): Promise<
  | {
      ok: true;
      session: AuthAccountSession;
      remotePlayer: PlayerSavedPayload | null;
    }
  | { ok: false; error: string }
> {
  const validated = validateAccountCredentials(params.email, params.password);
  if (!validated.ok) return validated;

  const db = getRtdb();
  if (!db) {
    return {
      ok: false,
      error: 'Firebase veritabanına bağlanılamadı. Lütfen internet bağlantınızı kontrol edin.',
    };
  }

  const safePlayerId = emailToPlayerId(validated.email);
  const playerRef = ref(db, `players/${safePlayerId}`);
  try {
    const snap = await get(playerRef);
    if (!snap.exists()) {
      return {
        ok: false,
        error:
          'Bu e-posta adresine kayıtlı hesap bulunamadı. "Yeni Hesap Aç" ile kayıt olabilirsiniz.',
      };
    }

    const record = snap.val() as Record<string, unknown>;
    const authObj =
      record.auth && typeof record.auth === 'object'
        ? (record.auth as Record<string, unknown>)
        : record;
    const storedSalt =
      typeof authObj.passwordSalt === 'string' ? authObj.passwordSalt : '';
    const storedHash =
      typeof authObj.passwordHash === 'string' ? authObj.passwordHash : '';
    if (!storedHash && record.authProvider === 'google') {
      return {
        ok: false,
        error:
          'Bu hesap Google ile oluşturulmuş. Lütfen aşağıdaki "Google ile Giriş Yap" butonunu kullanarak Google şifrenizle giriş yapın.',
      };
    }
    if (!storedHash && record.authProvider === 'apple') {
      return {
        ok: false,
        error:
          'Bu hesap Apple / iCloud ile oluşturulmuş. Lütfen aşağıdaki "iCloud / Apple ile Giriş Yap" butonunu kullanın.',
      };
    }
    if (!storedHash && record.authProvider === 'apple') {
      return {
        ok: false,
        error:
          'Bu hesap Apple / iCloud ile oluşturulmuş. Lütfen aşağıdaki "iCloud / Apple ile Giriş Yap" butonunu kullanın.',
      };
    }

    // 1) Try Firebase Auth sign-in first so users who reset their password via Firebase email link get right in
    const auth = getFirebaseAuthInstance();
    let authenticatedViaFirebase = false;
    let firebaseAuthErrorCode = '';
    if (auth) {
      try {
        await signInWithEmailAndPassword(auth, validated.email, params.password);
        authenticatedViaFirebase = true;
      } catch (err) {
        firebaseAuthErrorCode =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code ?? '')
            : '';
      }
    }

    // 2) Fallback to salted RTDB hash for legacy accounts not yet created in Firebase Auth
    let authenticatedViaLegacyHash = false;
    let legacyMigratedToFirebase = false;
    if (!authenticatedViaFirebase) {
      const canFallbackToLegacy =
        !auth ||
        firebaseAuthErrorCode === 'auth/user-not-found' ||
        firebaseAuthErrorCode === 'auth/operation-not-allowed' ||
        firebaseAuthErrorCode === 'auth/invalid-credential';
      if (canFallbackToLegacy && storedHash) {
        const candidateHash = await hashPasswordWithSalt(params.password, storedSalt);
        if (candidateHash === storedHash) {
          authenticatedViaLegacyHash = true;
          // Migrate legacy account into Firebase Auth (handles both user-not-found and enumeration-protected invalid-credential)
          if (
            auth &&
            authObj.firebaseAuthLinked !== true &&
            (firebaseAuthErrorCode === 'auth/user-not-found' ||
              firebaseAuthErrorCode === 'auth/invalid-credential')
          ) {
            try {
              await createUserWithEmailAndPassword(auth, validated.email, params.password);
              legacyMigratedToFirebase = true;
            } catch {
              // Ignore migration failure (e.g., already exists in Auth with a different password)
            }
          }
        }
      }
    }

    if (!authenticatedViaFirebase && !authenticatedViaLegacyHash) {
      return {
        ok: false,
        error:
          'E-posta veya şifre hatalı. Şifrenizi unuttuysanız "Şifremi Unuttum" bağlantısını kullanabilirsiniz.',
      };
    }

    const now = Date.now();
    const deviceInfo = collectDeviceInfoPayload();
    const lastDeviceSummary = formatDeviceSummary(deviceInfo);

    const updatePayload: Record<string, unknown> = {
      email: validated.email,
      accountEmail: validated.email,
      authProvider: 'email',
      deviceInfo,
      lastDeviceSummary,
      lastLoginAt: now,
      updatedAt: now,
    };

    // Keep salted RTDB hash synced after a Firebase Auth login or legacy migration
    if (authenticatedViaFirebase) {
      const newSalt = generateRandomSalt();
      const newHash = await hashPasswordWithSalt(params.password, newSalt);
      updatePayload.auth = {
        ...authObj,
        passwordSalt: newSalt,
        passwordHash: newHash,
        firebaseAuthLinked: true,
        authVersion: 2,
        updatedAt: now,
      };
    } else if (legacyMigratedToFirebase) {
      updatePayload.auth = {
        ...authObj,
        firebaseAuthLinked: true,
        authVersion: 2,
        updatedAt: now,
      };
    }

    await update(playerRef, updatePayload);

    let userVal: Record<string, unknown> | null = null;
    try {
      await update(ref(db, `users/${safePlayerId}`), {
        playerId: safePlayerId,
        email: validated.email,
        deviceInfo,
        lastDeviceSummary,
        lastLoginAt: now,
        updatedAt: now,
      });
      const userSnap = await get(ref(db, `users/${safePlayerId}`));
      if (userSnap.exists()) {
        userVal = userSnap.val() as Record<string, unknown> | null;
      }
    } catch {
      // Ignore if /users is restricted by RTDB rules
    }

    const isPremium = normalizePremiumStatus(record, userVal);
    const remotePlayer: PlayerSavedPayload = {
      ...(record as unknown as PlayerSavedPayload),
      deviceInfo,
      lastDeviceSummary,
      isPremium,
    };
    const bankName =
      typeof record.bankName === 'string' && record.bankName
        ? record.bankName
        : 'MİZAN Katılım Bankası';
    const founderName =
      typeof record.founderName === 'string' && record.founderName
        ? record.founderName
        : 'Kurucu Genel Müdür';

    return {
      ok: true,
      session: {
        email: validated.email,
        playerId: safePlayerId,
        bankName,
        founderName,
        loggedInAt: now,
        isPremium,
        authProvider: 'email',
      },
      remotePlayer,
    };
  } catch {
    return {
      ok: false,
      error: 'Giriş yapılırken bağlantı hatası oluştu. Lütfen tekrar deneyin.',
    };
  }
}

function generateEphemeralPassword(): string {
  const bytes = new Uint8Array(32);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
    return `Mz#${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}!9`;
  }
  throw new Error('Secure random generator unavailable');
}

function getSecondaryAuthForReset(): Auth | null {
  try {
    const existing = getApps().find((a) => a.name === 'mizan-reset-helper');
    const helperApp = existing || initializeApp(FIREBASE_CONFIG, 'mizan-reset-helper');
    return getAuth(helperApp);
  } catch {
    return null;
  }
}

const FIREBASE_AUTHORIZED_RESET_DOMAINS = new Set([
  'localhost',
  '127.0.0.1',
  'simulations-game-mizan.firebaseapp.com',
  'simulations-game-mizan.web.app',
  'mizan-katilim-bankacilik.vercel.app',
]);

export function isAuthorizedResetDomain(hostname: string): boolean {
  const clean = hostname.trim().toLowerCase();
  return FIREBASE_AUTHORIZED_RESET_DOMAINS.has(clean);
}

export function parseResetParamsFromSearch(search: string): {
  oobCode: string | null;
  authTab: 'login' | null;
} {
  const params = new URLSearchParams(search || '');
  const mode = params.get('mode');
  const rawCode = params.get('oobCode')?.trim() ?? '';
  const oobCode =
    mode === 'resetPassword' && rawCode.length >= 4 && rawCode.length <= 512
      ? rawCode
      : null;
  const authTab = params.get('authTab') === 'login' ? 'login' : null;
  return { oobCode, authTab };
}

function getResetActionCodeSettings():
  | { url: string; handleCodeInApp: boolean }
  | undefined {
  if (typeof window === 'undefined') return undefined;
  if (!isAuthorizedResetDomain(window.location.hostname)) return undefined;
  return {
    url: `${window.location.origin}/?authTab=login`,
    handleCodeInApp: false,
  };
}

export async function requestPasswordResetEmail(
  rawEmail: string
): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const email = normalizeEmail(rawEmail);
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(email) || email.length > 120) {
    return {
      ok: false,
      error: 'Şifre sıfırlama bağlantısı göndermek için geçerli bir e-posta adresi girin.',
    };
  }

  const db = getRtdb();
  const auth = getFirebaseAuthInstance();
  if (!auth) {
    return {
      ok: false,
      error: 'Firebase kimlik doğrulama servisine ulaşılamadı.',
    };
  }

  // Check RTDB first so legacy RTDB-only accounts get provisioned in Firebase Auth
  // (otherwise Firebase Email Enumeration Protection silently drops the email while returning 200 OK!)
  let needsLegacyProvision = false;
  if (db) {
    try {
      const safePlayerId = emailToPlayerId(email);
      const snap = await get(ref(db, `players/${safePlayerId}`));
      if (!snap.exists()) {
        return {
          ok: false,
          error:
            'Bu e-posta adresine kayıtlı bir hesap bulunamadı. Yazımı kontrol edin veya "Yeni Hesap Aç" sekmesinden kayıt olun.',
        };
      }
      const record = snap.val() as Record<string, unknown>;
      const authObj =
        record.auth && typeof record.auth === 'object'
          ? (record.auth as Record<string, unknown>)
          : record;
      const hasPasswordHash =
        typeof authObj.passwordHash === 'string' && authObj.passwordHash.length > 0;
      if (record.authProvider === 'google' && !hasPasswordHash) {
        return {
          ok: false,
          error:
            'Bu hesap Google ile oluşturulmuş. Şifre sıfırlama yerine "Google ile Giriş Yap" butonunu kullanın.',
        };
      }
      if (record.authProvider === 'apple' && !hasPasswordHash) {
        return {
          ok: false,
          error:
            'Bu hesap Apple / iCloud ile oluşturulmuş. Şifre sıfırlama yerine "iCloud / Apple ile Giriş Yap" butonunu kullanın.',
        };
      }
      if (record.authProvider === 'apple' && !hasPasswordHash) {
        return {
          ok: false,
          error:
            'Bu hesap Apple / iCloud ile oluşturulmuş. Şifre sıfırlama yerine "iCloud / Apple ile Giriş Yap" butonunu kullanın.',
        };
      }
      if (authObj.firebaseAuthLinked !== true) {
        needsLegacyProvision = true;
      }
    } catch {
      // If RTDB check fails due to rules/network, continue to sendPasswordResetEmail
    }
  }

  // For legacy RTDB-only accounts, create a Firebase Auth entry with an unusable CSPRNG password
  // (immediately discarded, never stored/logged/returned) on an isolated Auth instance so active sessions aren't disturbed.
  let linkedDuringReset = false;
  if (needsLegacyProvision) {
    const helperAuth = getSecondaryAuthForReset();
    if (!helperAuth) {
      return {
        ok: false,
        error: 'Eski hesap Firebase Auth servisine bağlanamadı. Sayfayı yenileyip tekrar deneyin.',
      };
    }
    try {
      const ephemeralPassword = generateEphemeralPassword();
      await createUserWithEmailAndPassword(helperAuth, email, ephemeralPassword);
      linkedDuringReset = true;
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';
      if (code === 'auth/email-already-in-use') {
        linkedDuringReset = true;
      } else if (code === 'auth/operation-not-allowed') {
        return {
          ok: false,
          error:
            'Firebase Console > Authentication > Sign-in method bölümünde "Email/Password" sağlayıcısı henüz açık değil.',
        };
      } else if (code === 'auth/too-many-requests') {
        return {
          ok: false,
          error:
            'Çok fazla işlem denendi. Lütfen birkaç dakika bekleyip tekrar deneyin.',
        };
      } else {
        return {
          ok: false,
          error: `Eski hesap Firebase sistemine bağlanamadı (${code || 'bilinmeyen hata'}). İnternet bağlantınızı kontrol edip tekrar deneyin.`,
        };
      }
    } finally {
      try {
        await signOut(helperAuth);
      } catch {
        // Ignore signOut cleanup error
      }
    }
  }

  try {
    auth.languageCode = 'tr';
    const actionSettings = getResetActionCodeSettings();
    try {
      if (actionSettings) {
        await sendPasswordResetEmail(auth, email, actionSettings);
      } else {
        await sendPasswordResetEmail(auth, email);
      }
    } catch (innerErr) {
      const innerCode =
        typeof innerErr === 'object' && innerErr !== null && 'code' in innerErr
          ? String((innerErr as { code?: unknown }).code ?? '')
          : '';
      if (
        actionSettings &&
        (innerCode === 'auth/unauthorized-continue-uri' ||
          innerCode === 'auth/invalid-continue-uri')
      ) {
        await sendPasswordResetEmail(auth, email);
      } else {
        throw innerErr;
      }
    }
    if (db) {
      try {
        const now = Date.now();
        const safePlayerId = emailToPlayerId(email);
        await update(ref(db, `players/${safePlayerId}`), {
          passwordResetRequestedAt: now,
          updatedAt: now,
        });
        if (linkedDuringReset) {
          await update(ref(db, `players/${safePlayerId}/auth`), {
            firebaseAuthLinked: true,
            authVersion: 2,
            updatedAt: now,
          });
        }
      } catch {
        // Non-fatal metadata update
      }
    }
    return {
      ok: true,
      message: `${email} adresine Firebase şifre sıfırlama bağlantısı gönderildi. Gelen kutunuzu ve Spam / Gereksiz / Tanıtımlar klasörlerini kontrol edip yeni şifrenizi belirleyin.`,
    };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    if (code === 'auth/operation-not-allowed') {
      return {
        ok: false,
        error:
          'Firebase Console > Authentication > Sign-in method bölümünde "Email/Password" sağlayıcısı henüz açık değil.',
      };
    }
    if (code === 'auth/invalid-email') {
      return {
        ok: false,
        error: 'Geçerli bir e-posta adresi girin.',
      };
    }
    if (code === 'auth/too-many-requests') {
      return {
        ok: false,
        error: 'Çok fazla sıfırlama isteği gönderildi. Lütfen birkaç dakika sonra tekrar deneyin.',
      };
    }
    return {
      ok: false,
      error: `Şifre sıfırlama e-postası gönderilemedi (${code || 'bağlantı hatası'}). İnternet bağlantınızı ve e-posta adresinizi kontrol edin.`,
    };
  }
}

export async function verifyResetCode(
  rawCode: string
): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const oobCode = rawCode.trim();
  if (!oobCode || oobCode.length < 4) {
    return {
      ok: false,
      error: 'Şifre sıfırlama bağlantısı geçersiz görünüyor.',
    };
  }
  const auth = getFirebaseAuthInstance();
  if (!auth) {
    return {
      ok: false,
      error: 'Firebase kimlik doğrulama servisine ulaşılamadı.',
    };
  }
  try {
    const email = await verifyPasswordResetCode(auth, oobCode);
    return { ok: true, email: normalizeEmail(email) };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    if (code === 'auth/expired-action-code') {
      return {
        ok: false,
        error:
          'Bu şifre sıfırlama bağlantısının süresi dolmuş. Lütfen giriş ekranından yeni bir bağlantı isteyin.',
      };
    }
    return {
      ok: false,
      error:
        'Bu şifre sıfırlama bağlantısı geçersiz veya daha önce kullanılmış. Lütfen yeni bir bağlantı isteyin.',
    };
  }
}

export async function completePasswordResetWithCode(
  rawCode: string,
  newPassword: string,
  knownEmail?: string
): Promise<{ ok: true; message: string; email?: string } | { ok: false; error: string }> {
  const oobCode = rawCode.trim();
  if (!oobCode || oobCode.length < 4) {
    return { ok: false, error: 'Geçersiz şifre sıfırlama bağlantısı.' };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: 'Yeni şifre en az 6 karakter olmalıdır.' };
  }
  const auth = getFirebaseAuthInstance();
  if (!auth) {
    return {
      ok: false,
      error: 'Firebase kimlik doğrulama servisine ulaşılamadı.',
    };
  }

  try {
    const verifiedEmail = knownEmail
      ? normalizeEmail(knownEmail)
      : normalizeEmail(await verifyPasswordResetCode(auth, oobCode));
    await confirmPasswordReset(auth, oobCode, newPassword);

    const db = getRtdb();
    if (db && verifiedEmail) {
      try {
        const safePlayerId = emailToPlayerId(verifiedEmail);
        const now = Date.now();
        const newSalt = generateRandomSalt();
        const newHash = await hashPasswordWithSalt(newPassword, newSalt);
        await update(ref(db, `players/${safePlayerId}/auth`), {
          passwordSalt: newSalt,
          passwordHash: newHash,
          firebaseAuthLinked: true,
          authVersion: 2,
          passwordUpdatedAt: now,
          updatedAt: now,
        });
        await update(ref(db, `players/${safePlayerId}`), {
          authProvider: 'email',
          updatedAt: now,
        });
      } catch {
        // Non-fatal: Firebase Auth password is already updated and loginEmailAccount re-syncs RTDB hash
      }
    }

    return {
      ok: true,
      email: verifiedEmail || undefined,
      message: 'Şifreniz başarıyla yenilendi. Artık yeni şifrenizle giriş yapabilirsiniz.',
    };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    if (code === 'auth/expired-action-code') {
      return {
        ok: false,
        error:
          'Bu bağlantının süresi dolmuş. Lütfen giriş ekranından yeni bir şifre sıfırlama maili isteyin.',
      };
    }
    if (code === 'auth/weak-password') {
      return {
        ok: false,
        error: 'Yeni şifre çok zayıf. Lütfen daha güçlü (en az 6 karakter) bir şifre belirleyin.',
      };
    }
    return {
      ok: false,
      error:
        'Şifre yenilenemedi. Bağlantı geçersiz veya daha önce kullanılmış olabilir.',
    };
  }
}

export async function changeAccountPassword(params: {
  email: string;
  playerId: string;
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const email = normalizeEmail(params.email);
  const currentCheck = validateAccountCredentials(email, params.currentPassword);
  if (!currentCheck.ok) {
    return { ok: false, error: 'Mevcut şifre en az 6 karakter olmalıdır.' };
  }
  const newCheck = validateAccountCredentials(email, params.newPassword);
  if (!newCheck.ok) {
    return { ok: false, error: 'Yeni şifre en az 6 karakter olmalıdır.' };
  }
  if (params.currentPassword === params.newPassword) {
    return { ok: false, error: 'Yeni şifre mevcut şifreden farklı olmalıdır.' };
  }

  const db = getRtdb();
  const auth = getFirebaseAuthInstance();
  if (!db) {
    return {
      ok: false,
      error: 'Firebase veritabanına ulaşılamadı.',
    };
  }

  const safePlayerId = sanitizePlayerId(params.playerId);
  const playerRef = ref(db, `players/${safePlayerId}`);
  try {
    const snap = await get(playerRef);
    const record = snap.exists() ? (snap.val() as Record<string, unknown>) : {};
    const authObj =
      record.auth && typeof record.auth === 'object'
        ? (record.auth as Record<string, unknown>)
        : {};
    const storedSalt =
      typeof authObj.passwordSalt === 'string' ? authObj.passwordSalt : '';
    const storedHash =
      typeof authObj.passwordHash === 'string' ? authObj.passwordHash : '';

    let verified = false;
    let firebaseUserUpdated = false;

    if (auth?.currentUser && normalizeEmail(auth.currentUser.email || '') === email) {
      try {
        const cred = EmailAuthProvider.credential(email, params.currentPassword);
        await reauthenticateWithCredential(auth.currentUser, cred);
        await updatePassword(auth.currentUser, params.newPassword);
        verified = true;
        firebaseUserUpdated = true;
      } catch (err) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code ?? '')
            : '';
        if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
          return { ok: false, error: 'Mevcut şifreniz hatalı.' };
        }
      }
    }

    if (!verified && storedHash) {
      const candidateHash = await hashPasswordWithSalt(params.currentPassword, storedSalt);
      if (candidateHash !== storedHash) {
        return { ok: false, error: 'Mevcut şifreniz hatalı.' };
      }
      verified = true;
      if (auth) {
        try {
          const signInRes = await signInWithEmailAndPassword(
            auth,
            email,
            params.currentPassword
          );
          await updatePassword(signInRes.user, params.newPassword);
          firebaseUserUpdated = true;
        } catch {
          // If legacy account isn't yet in Firebase Auth, link it now with the new password
          try {
            await createUserWithEmailAndPassword(auth, email, params.newPassword);
            firebaseUserUpdated = true;
          } catch {
            // Ignore if already exists in Auth with a different password
          }
        }
      }
    }

    if (!verified) {
      return { ok: false, error: 'Mevcut şifreniz doğrulanamadı.' };
    }

    const now = Date.now();
    const newSalt = generateRandomSalt();
    const newHash = await hashPasswordWithSalt(params.newPassword, newSalt);
    await update(playerRef, {
      auth: {
        ...authObj,
        passwordSalt: newSalt,
        passwordHash: newHash,
        firebaseAuthLinked: firebaseUserUpdated || Boolean(authObj.firebaseAuthLinked),
        authVersion: 2,
        passwordUpdatedAt: now,
      },
      updatedAt: now,
    });

    return {
      ok: true,
      message: 'Şifreniz başarıyla güncellendi. Bir sonraki girişinizde yeni şifrenizi kullanabilirsiniz.',
    };
  } catch {
    return {
      ok: false,
      error: 'Şifre güncellenirken bir bağlantı hatası oluştu.',
    };
  }
}

function mapGoogleAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const host =
    typeof window !== 'undefined' ? window.location.hostname : 'bu alan adı';

  if (code === 'auth/popup-closed-by-user') {
    return 'Google giriş penceresi kapatıldı. Giriş yapmak için Google hesabınızı seçip Google şifrenizle onaylayın.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'Önceki Google giriş penceresi iptal edildi. Lütfen tekrar deneyin.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Tarayıcı açılır pencereyi engelledi. Lütfen açılır pencereye (popup) izin verip tekrar deneyin.';
  }
  if (code === 'auth/unauthorized-domain') {
    return `Bu alan adı (${host}) Firebase Google Auth yetkili alan adlarında kayıtlı değil. Firebase Console > Authentication > Settings > Authorized domains bölümüne "${host}" eklenmelidir.`;
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Firebase Authentication panelinde Google ile Giriş (Sign-in method > Google) henüz etkinleştirilmemiş. Lütfen Firebase Console üzerinden Google sağlayıcısını açın.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Google doğrulama sunucusuna bağlanılamadı. İnternet bağlantınızı kontrol edin.';
  }
  return 'Google ile giriş yapılırken bir hata oluştu. Lütfen tekrar deneyin.';
}

export async function loginWithGoogleAccount(params: {
  initialState: GameState;
}): Promise<
  | {
      ok: true;
      session: AuthAccountSession;
      remotePlayer: PlayerSavedPayload | null;
      isNewAccount: boolean;
    }
  | { ok: false; error: string }
> {
  const auth = getFirebaseAuthInstance();
  const db = getRtdb();
  if (!auth || !db) {
    return {
      ok: false,
      error: 'Firebase kimlik doğrulama servisine ulaşılamadı.',
    };
  }

  try {
    const provider = new GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');
    provider.setCustomParameters({ prompt: 'select_account' });

    const cred = await signInWithPopup(auth, provider);
    const rawEmail = cred.user.email ?? '';
    const email = normalizeEmail(rawEmail);
    if (!email || !email.includes('@')) {
      return {
        ok: false,
        error: 'Google hesabınızdan geçerli bir e-posta adresi alınamadı.',
      };
    }

    const safePlayerId = emailToPlayerId(email);
    const googleUid = sanitizePlayerId(cred.user.uid);
    const googleDisplayName = cred.user.displayName?.trim().slice(0, 32) || '';
    const now = Date.now();
    const deviceInfo = collectDeviceInfoPayload();
    const lastDeviceSummary = formatDeviceSummary(deviceInfo);
    const playerRef = ref(db, `players/${safePlayerId}`);
    const existingSnap = await get(playerRef);

    if (existingSnap.exists()) {
      const record = existingSnap.val() as Record<string, unknown>;
      await update(playerRef, {
        email,
        accountEmail: email,
        authProvider: 'google',
        googleUid,
        deviceInfo,
        lastDeviceSummary,
        lastLoginAt: now,
        updatedAt: now,
      });

      let userVal: Record<string, unknown> | null = null;
      try {
        await update(ref(db, `users/${safePlayerId}`), {
          playerId: safePlayerId,
          googleUid,
          email,
          deviceInfo,
          lastDeviceSummary,
          lastLoginAt: now,
          updatedAt: now,
        });
        const userSnap = await get(ref(db, `users/${safePlayerId}`));
        if (userSnap.exists()) {
          userVal = userSnap.val() as Record<string, unknown> | null;
        }
      } catch {
        // Ignore if /users is restricted by RTDB rules
      }

      let googleUserVal: Record<string, unknown> | null = null;
      if (googleUid && googleUid !== safePlayerId) {
        try {
          await update(ref(db, `users/${googleUid}`), {
            playerId: safePlayerId,
            googleUid,
            email,
            deviceInfo,
            lastDeviceSummary,
            lastLoginAt: now,
            updatedAt: now,
          });
          const gSnap = await get(ref(db, `users/${googleUid}`));
          if (gSnap.exists()) {
            googleUserVal = gSnap.val() as Record<string, unknown> | null;
          }
        } catch {
          // Ignore if /users is restricted by RTDB rules
        }
      }

      const isPremium =
        normalizePremiumStatus(record, userVal) ||
        normalizePremiumStatus(null, googleUserVal);
      const bankName =
        typeof record.bankName === 'string' && record.bankName
          ? record.bankName
          : params.initialState.bankName;
      const founderName =
        typeof record.founderName === 'string' && record.founderName
          ? record.founderName
          : googleDisplayName || params.initialState.founderName;

      return {
        ok: true,
        isNewAccount: false,
        session: {
          email,
          playerId: safePlayerId,
          bankName,
          founderName,
          loggedInAt: now,
          isPremium,
          authProvider: 'google',
          googleUid,
        },
        remotePlayer: {
          ...(record as unknown as PlayerSavedPayload),
          deviceInfo,
          lastDeviceSummary,
          isPremium,
          authProvider: 'google',
          googleUid,
        },
      };
    }

    const seededState: GameState =
      googleDisplayName &&
      params.initialState.founderName === 'Kurucu Genel Müdür'
        ? { ...params.initialState, founderName: googleDisplayName }
        : params.initialState;

    const setupInfo = buildSetupInfoPayload(email, safePlayerId, seededState, now);
    const playerPayload = buildPlayerSyncPayload(
      safePlayerId,
      seededState,
      now,
      email
    );

    await set(playerRef, {
      ...playerPayload,
      setupInfo,
      deviceInfo,
      lastDeviceSummary,
      consentAccepted: true,
      consentAcceptedAt: now,
      accountCreatedAt: now,
      isBanned: false,
      isPremium: false,
      authProvider: 'google',
      googleUid,
    });

    // Best-effort sync of users/{safePlayerId} & users/{googleUid}
    for (const targetUid of Array.from(new Set([safePlayerId, googleUid]))) {
      try {
        await update(ref(db, `users/${targetUid}`), {
          playerId: safePlayerId,
          googleUid,
          email,
          bankName: seededState.bankName,
          founderName: seededState.founderName,
          deviceInfo,
          lastDeviceSummary,
          consentAccepted: true,
          consentAcceptedAt: now,
          authProvider: 'google',
          isPremium: false,
          accountCreatedAt: now,
          updatedAt: now,
        });
      } catch {
        // Ignore if /users is restricted by RTDB rules
      }
    }

    return {
      ok: true,
      isNewAccount: true,
      session: {
        email,
        playerId: safePlayerId,
        bankName: seededState.bankName,
        founderName: seededState.founderName,
        loggedInAt: now,
        isPremium: false,
        authProvider: 'google',
        googleUid,
      },
      remotePlayer: null,
    };
  } catch (err) {
    return {
      ok: false,
      error: mapGoogleAuthError(err),
    };
  }
}

function mapAppleAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Apple / iCloud giriş penceresi kapatıldı. İsterseniz tekrar deneyebilirsiniz.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Tarayıcı açılır pencereyi engelledi. Lütfen açılır pencere izni verip tekrar deneyin.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Apple / iCloud ile giriş şu anda Firebase Console > Authentication > Sign-in method bölümünde etkinleştirilmemiş.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Bu alan adı Firebase Authentication yetkili alan adları listesinde ekli değil.';
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'Bu e-posta adresi farklı bir giriş yöntemiyle (Google veya E-posta/Şifre) zaten kayıtlı.';
  }
  if (code === 'auth/network-request-failed') {
    return 'İnternet bağlantısı kurulamadı. Lütfen bağlantınızı kontrol edin.';
  }
  return 'iCloud / Apple ile giriş yapılırken bir hata oluştu. Lütfen tekrar deneyin.';
}

export async function loginWithAppleAccount(params: {
  initialState: GameState;
}): Promise<
  | {
      ok: true;
      session: AuthAccountSession;
      remotePlayer: PlayerSavedPayload | null;
      isNewAccount: boolean;
    }
  | { ok: false; error: string }
> {
  const auth = getFirebaseAuthInstance();
  const db = getRtdb();
  if (!auth || !db) {
    return {
      ok: false,
      error: 'Firebase kimlik doğrulama servisine ulaşılamadı.',
    };
  }

  try {
    const provider = new OAuthProvider('apple.com');
    provider.addScope('email');
    provider.addScope('name');
    provider.setCustomParameters({ locale: 'tr' });

    const cred = await signInWithPopup(auth, provider);
    const appleUid = sanitizePlayerId(cred.user.uid);
    const rawEmail =
      cred.user.email ??
      cred.user.providerData?.find((p) => p?.email)?.email ??
      '';
    const normalized = normalizeEmail(rawEmail);
    const email =
      normalized && normalized.includes('@')
        ? normalized
        : `${appleUid.toLowerCase()}@privaterelay.appleid.local`;

    const safePlayerId = emailToPlayerId(email);
    const appleDisplayName = cred.user.displayName?.trim().slice(0, 32) || '';
    const now = Date.now();
    const deviceInfo = collectDeviceInfoPayload();
    const lastDeviceSummary = formatDeviceSummary(deviceInfo);
    const playerRef = ref(db, `players/${safePlayerId}`);
    const existingSnap = await get(playerRef);

    if (existingSnap.exists()) {
      const record = existingSnap.val() as Record<string, unknown>;
      await update(playerRef, {
        email,
        accountEmail: email,
        authProvider: 'apple',
        appleUid,
        deviceInfo,
        lastDeviceSummary,
        lastLoginAt: now,
        updatedAt: now,
      });

      let userVal: Record<string, unknown> | null = null;
      try {
        await update(ref(db, `users/${safePlayerId}`), {
          playerId: safePlayerId,
          appleUid,
          email,
          deviceInfo,
          lastDeviceSummary,
          lastLoginAt: now,
          updatedAt: now,
        });
        const userSnap = await get(ref(db, `users/${safePlayerId}`));
        if (userSnap.exists()) {
          userVal = userSnap.val() as Record<string, unknown> | null;
        }
      } catch {
        // Ignore if /users is restricted by RTDB rules
      }

      let appleUserVal: Record<string, unknown> | null = null;
      if (appleUid && appleUid !== safePlayerId) {
        try {
          await update(ref(db, `users/${appleUid}`), {
            playerId: safePlayerId,
            appleUid,
            email,
            deviceInfo,
            lastDeviceSummary,
            lastLoginAt: now,
            updatedAt: now,
          });
          const aSnap = await get(ref(db, `users/${appleUid}`));
          if (aSnap.exists()) {
            appleUserVal = aSnap.val() as Record<string, unknown> | null;
          }
        } catch {
          // Ignore if /users is restricted by RTDB rules
        }
      }

      const isPremium =
        normalizePremiumStatus(record, userVal) ||
        normalizePremiumStatus(null, appleUserVal);
      const bankName =
        typeof record.bankName === 'string' && record.bankName
          ? record.bankName
          : params.initialState.bankName;
      const founderName =
        typeof record.founderName === 'string' && record.founderName
          ? record.founderName
          : appleDisplayName || params.initialState.founderName;

      return {
        ok: true,
        isNewAccount: false,
        session: {
          email,
          playerId: safePlayerId,
          bankName,
          founderName,
          loggedInAt: now,
          isPremium,
          authProvider: 'apple',
          appleUid,
        },
        remotePlayer: {
          ...(record as unknown as PlayerSavedPayload),
          deviceInfo,
          lastDeviceSummary,
          isPremium,
          authProvider: 'apple',
          appleUid,
        },
      };
    }

    const seededState: GameState =
      appleDisplayName &&
      params.initialState.founderName === 'Kurucu Genel Müdür'
        ? { ...params.initialState, founderName: appleDisplayName }
        : params.initialState;

    const setupInfo = buildSetupInfoPayload(email, safePlayerId, seededState, now);
    const playerPayload = buildPlayerSyncPayload(
      safePlayerId,
      seededState,
      now,
      email
    );

    await set(playerRef, {
      ...playerPayload,
      setupInfo,
      deviceInfo,
      lastDeviceSummary,
      consentAccepted: true,
      consentAcceptedAt: now,
      accountCreatedAt: now,
      isBanned: false,
      isPremium: false,
      authProvider: 'apple',
      appleUid,
    });

    for (const targetUid of Array.from(new Set([safePlayerId, appleUid]))) {
      try {
        await update(ref(db, `users/${targetUid}`), {
          playerId: safePlayerId,
          appleUid,
          email,
          bankName: seededState.bankName,
          founderName: seededState.founderName,
          deviceInfo,
          lastDeviceSummary,
          consentAccepted: true,
          consentAcceptedAt: now,
          authProvider: 'apple',
          isPremium: false,
          accountCreatedAt: now,
          updatedAt: now,
        });
      } catch {
        // Ignore if /users is restricted by RTDB rules
      }
    }

    return {
      ok: true,
      isNewAccount: true,
      session: {
        email,
        playerId: safePlayerId,
        bankName: seededState.bankName,
        founderName: seededState.founderName,
        loggedInAt: now,
        isPremium: false,
        authProvider: 'apple',
        appleUid,
      },
      remotePlayer: null,
    };
  } catch (err) {
    return {
      ok: false,
      error: mapAppleAuthError(err),
    };
  }
}

export async function logoutFirebaseAuth(): Promise<void> {
  const auth = getFirebaseAuthInstance();
  if (!auth) return;
  try {
    await signOut(auth);
  } catch {
    // Ignore sign-out errors
  }
}

export async function deletePlayerAccount(params: {
  playerId: string;
  accountEmail?: string;
}): Promise<{ ok: boolean; authDeleted: boolean; dbDeleted: boolean; warning?: string }> {
  const cleanId = sanitizePlayerId(params.playerId);
  const cleanEmail = params.accountEmail ? normalizeEmail(params.accountEmail) : '';
  const db = getRtdb();
  let dbDeleted = false;

  if (db) {
    try {
      const removals: Array<Promise<unknown>> = [];
      if (cleanId && cleanId !== 'OYN-KAYIT' && cleanId !== 'OYN-LOCAL') {
        removals.push(remove(ref(db, `players/${cleanId}`)).catch(() => undefined));
        removals.push(remove(ref(db, `world_leaderboard/${cleanId}`)).catch(() => undefined));
        removals.push(remove(ref(db, `users/${cleanId}`)).catch(() => undefined));
      }
      if (cleanEmail && cleanEmail.includes('@')) {
        const emailKey = emailToRtdbKey(cleanEmail);
        removals.push(remove(ref(db, `accounts/${emailKey}`)).catch(() => undefined));
        removals.push(remove(ref(db, `email_accounts/${emailKey}`)).catch(() => undefined));
      }
      await Promise.all(removals);
      dbDeleted = true;
    } catch {
      dbDeleted = false;
    }
  }

  let authDeleted = false;
  let warning: string | undefined;
  const auth = getFirebaseAuthInstance();
  if (auth?.currentUser) {
    try {
      await deleteUser(auth.currentUser);
      authDeleted = true;
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/requires-recent-login') {
        warning =
          'Oyun verileriniz temizlendi. Güvenlik nedeniyle giriş hesabınızın tamamen kapanması için tekrar giriş yapıp silme işlemini onaylamanız gerekebilir.';
      }
      try {
        await signOut(auth);
      } catch {
        // Ignore sign-out fallback error
      }
    }
  }

  return { ok: true, authDeleted, dbDeleted, warning };
}

export async function activateVipInRtdb(
  playerId: string,
  accountEmail?: string,
  googleUid?: string
): Promise<{ ok: boolean; syncedToDb: boolean; error?: string }> {
  const db = getRtdb();
  const cleanEmail = accountEmail ? normalizeEmail(accountEmail) : '';
  const safeId = sanitizePlayerId(playerId);
  const safeGoogleUid = googleUid ? sanitizePlayerId(googleUid) : '';
  if (!db || !cleanEmail || safeId === 'OYN-KAYIT' || safeId === 'OYN-LOCAL') {
    return { ok: true, syncedToDb: false };
  }

  const now = Date.now();
  let playersUpdated = false;
  let usersUpdated = false;

  try {
    await update(ref(db, `players/${safeId}`), {
      isPremium: true,
      premiumActivatedAt: now,
      premiumSource: 'access_code',
      updatedAt: now,
    });
    playersUpdated = true;
  } catch {
    playersUpdated = false;
  }

  for (const targetUid of Array.from(
    new Set([safeId, safeGoogleUid].filter(Boolean))
  )) {
    try {
      await update(ref(db, `users/${targetUid}`), {
        isPremium: true,
        premiumActivatedAt: now,
        premiumSource: 'access_code',
        email: cleanEmail,
        updatedAt: now,
      });
      usersUpdated = true;
    } catch {
      // Ignore if /users is restricted by RTDB rules
    }
  }

  if (!playersUpdated && !usersUpdated) {
    return {
      ok: false,
      syncedToDb: false,
      error: 'VIP durumu veritabanına kaydedilemedi. Lütfen bağlantınızı kontrol edin.',
    };
  }
  return { ok: true, syncedToDb: true };
}

export async function verifyVipAccessCodeAndActivate(params: {
  code: string;
  playerId: string;
  accountEmail?: string;
  googleUid?: string;
}): Promise<{ ok: true; syncedToDb: boolean } | { ok: false; error: string }> {
  const cleanCode = params.code.trim();
  if (!cleanCode) {
    return { ok: false, error: 'Lütfen VIP erişim kodunu girin.' };
  }

  try {
    const res = await fetch('/api/vip/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: cleanCode,
        playerId: params.playerId,
      }),
    });
    const body = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !body.ok) {
      return {
        ok: false,
        error:
          body.error ??
          'Geçersiz erişim kodu. Admin onayı veya geçerli bir VIP kodu gereklidir.',
      };
    }
  } catch {
    return {
      ok: false,
      error: 'Doğrulama sunucusuna ulaşılamadı. Lütfen tekrar deneyin.',
    };
  }

  const dbRes = await activateVipInRtdb(
    params.playerId,
    params.accountEmail,
    params.googleUid
  );
  if (!dbRes.ok) {
    return { ok: false, error: dbRes.error ?? 'VIP kaydı veritabanına işlenemedi.' };
  }
  return { ok: true, syncedToDb: dbRes.syncedToDb };
}

export async function submitPlayerFeedback(
  submission: FeedbackSubmission
): Promise<{ ok: boolean; error?: string }> {
  const cleanMsg = submission.message.trim().slice(0, 1000);
  if (cleanMsg.length < 4) {
    return {
      ok: false,
      error: 'Lütfen en az 4 karakterlik bir geri bildirim yazın.',
    };
  }
  const db = getRtdb();
  if (!db) {
    return {
      ok: false,
      error: 'Firebase veritabanına şu anda ulaşılamıyor.',
    };
  }
  try {
    await push(ref(db, 'feedbacks'), {
      playerId: sanitizePlayerId(submission.playerId),
      bankName: submission.bankName.trim().slice(0, 48) || 'MİZAN Katılım Bankası',
      category: submission.category,
      message: cleanMsg,
      createdAt: serverTimestamp(),
      clientTimestamp: new Date().toISOString(),
    });
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Mesaj gönderilemedi. Bağlantınızı kontrol edip tekrar deneyin.',
    };
  }
}

export async function submitVipPaymentRequest(
  input: VipPaymentRequestInput
): Promise<{ ok: true; requestId: string } | { ok: false; error: string }> {
  const safePlayerId = sanitizePlayerId(input.playerId);
  const safePlan = input.plan === 'lifetime' ? 'lifetime' : 'monthly';
  const safeMethod: VipPaymentRequestInput['paymentMethod'] =
    input.paymentMethod === 'online_card'
      ? 'online_card'
      : input.paymentMethod === 'google_play'
        ? 'google_play'
        : 'iban';
  const safeAmount =
    Number.isFinite(input.amountTry) && input.amountTry > 0 && input.amountTry <= 100_000
      ? Math.round(input.amountTry)
      : safePlan === 'lifetime'
        ? DEFAULT_VIP_PAYMENT_CONFIG.lifetimePriceTry
        : DEFAULT_VIP_PAYMENT_CONFIG.monthlyPriceTry;
  const cleanNote = (input.senderNote ?? '').trim().slice(0, 160);
  const cleanBank = input.bankName.trim().slice(0, 48) || 'MİZAN Katılım Bankası';
  const cleanEmail = input.accountEmail ? normalizeEmail(input.accountEmail) : '';

  const db = getRtdb();
  if (!db) {
    return {
      ok: false,
      error: 'Ödeme bildirimi şu anda gönderilemedi. İnternet bağlantınızı kontrol edin.',
    };
  }

  try {
    const newRef = await push(ref(db, 'vip_requests'), {
      playerId: safePlayerId,
      ...(cleanEmail ? { email: cleanEmail } : {}),
      bankName: cleanBank,
      plan: safePlan,
      amountTry: safeAmount,
      paymentMethod: safeMethod,
      senderNote: cleanNote,
      status: 'pending',
      createdAt: serverTimestamp(),
      clientTimestamp: new Date().toISOString(),
    });
    return { ok: true, requestId: newRef.key ?? `REQ-${Date.now()}` };
  } catch {
    return {
      ok: false,
      error: 'Ödeme bildirimi kaydedilemedi. Lütfen biraz sonra tekrar deneyin.',
    };
  }
}

export function normalizeWorldLeaderboard(raw: unknown): WorldLeaderboardEntry[] {
  if (!raw || typeof raw !== 'object') return [];
  const entries: WorldLeaderboardEntry[] = [];
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const rec = value as Record<string, unknown>;
    const rawScore = Number(rec.assetScore ?? rec.score ?? rec.cash ?? 0);
    if (!Number.isFinite(rawScore) || rawScore < 0) continue;
    const rawBranches = Number(rec.branchesCount ?? rec.branches ?? 1);
    const rawUpdated = Number(rec.updatedAt ?? 0);
    const bankName =
      typeof rec.bankName === 'string' && rec.bankName.trim()
        ? rec.bankName.trim().slice(0, 48)
        : '';
    if (!bankName || isStarterAiPartnerBank(bankName)) continue;
    const founderName =
      typeof rec.founderName === 'string' && rec.founderName.trim()
        ? rec.founderName.trim().slice(0, 40)
        : 'Kurucu';
    const ratingRaw = typeof rec.rating === 'string' ? rec.rating.trim().toUpperCase() : 'BBB';
    const rating = ['AAA', 'AA', 'A', 'BBB', 'BB', 'C', 'D'].includes(ratingRaw)
      ? ratingRaw
      : 'BBB';
    const playerId =
      typeof rec.playerId === 'string' && rec.playerId.trim()
        ? sanitizePlayerId(rec.playerId)
        : sanitizePlayerId(key);
    const boardMembers = normalizePublicBoardMembers(rec.boardMembers);
    const governanceRules = rec.governanceRules
      ? normalizeGovernanceRules(rec.governanceRules)
      : undefined;
    entries.push({
      playerId,
      bankName,
      founderName,
      rating,
      branchesCount: Number.isFinite(rawBranches) && rawBranches >= 0 ? Math.min(200, Math.round(rawBranches)) : 1,
      assetScore: Math.round(rawScore),
      isPremium: rec.isPremium === true,
      online: rec.online === true,
      gameMode: rec.gameMode === 'offline' ? 'offline' : 'online',
      updatedAt: Number.isFinite(rawUpdated) && rawUpdated > 0 ? rawUpdated : 0,
      ...(boardMembers.length > 0 ? { boardMembers } : {}),
      ...(governanceRules ? { governanceRules } : {}),
    });
  }
  return entries.sort((a, b) => b.assetScore - a.assetScore).slice(0, 200);
}

export function normalizePlayersDirectory(raw: unknown): WorldLeaderboardEntry[] {
  if (!raw || typeof raw !== 'object') return [];
  const entries: WorldLeaderboardEntry[] = [];
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const rec = value as Record<string, unknown>;
    const bankName =
      typeof rec.bankName === 'string' && rec.bankName.trim()
        ? rec.bankName.trim().slice(0, 48)
        : '';
    if (!bankName || isStarterAiPartnerBank(bankName)) continue;

    // Strictly extract non-PII public summary fields only (never email, auth hash, or deviceInfo)
    const resources =
      rec.resources && typeof rec.resources === 'object'
        ? (rec.resources as Record<string, unknown>)
        : {};
    const cash = Number(resources.cash ?? rec.cash ?? 0);
    const score = Number(rec.score ?? 0);
    const branches = Number(resources.branches ?? 1);
    const gameState =
      rec.gameState && typeof rec.gameState === 'object'
        ? (rec.gameState as Record<string, unknown>)
        : null;
    const rawBoard = gameState && Array.isArray(gameState.governanceSlots)
      ? (gameState.governanceSlots as Array<Record<string, unknown>>)
          .filter((s) => s && s.assignee && typeof s.assignee === 'object')
          .map((s) => {
            const a = s.assignee as Record<string, unknown>;
            return {
              slotId: s.slotId,
              role: s.role,
              roleTitle: s.roleTitle,
              name: a.name,
              university: a.university,
              experienceYears: a.experienceYears,
              perkLabel: a.perkLabel,
            };
          })
      : [];
    const boardMembers = normalizePublicBoardMembers(rawBoard);
    const governanceRules =
      gameState && gameState.governanceRules
        ? normalizeGovernanceRules(gameState.governanceRules)
        : rec.governanceRules
          ? normalizeGovernanceRules(rec.governanceRules)
          : undefined;

    const estimatedAsset =
      Number.isFinite(cash) && cash >= 0
        ? cash + Math.max(0, Number.isFinite(branches) ? branches : 1) * 750_000 + Math.max(0, Number.isFinite(score) ? score * 0.25 : 0)
        : 0;

    const ratingRaw = typeof rec.rating === 'string' ? rec.rating.trim().toUpperCase() : 'BBB';
    const rating = ['AAA', 'AA', 'A', 'BBB', 'BB', 'C', 'D'].includes(ratingRaw)
      ? ratingRaw
      : 'BBB';
    const updatedAt = Number(rec.updatedAt ?? rec.lastLoginAt ?? 0);
    const playerId =
      typeof rec.playerId === 'string' && rec.playerId.trim()
        ? sanitizePlayerId(rec.playerId)
        : sanitizePlayerId(key);

    entries.push({
      playerId,
      bankName,
      founderName:
        typeof rec.founderName === 'string' && rec.founderName.trim()
          ? rec.founderName.trim().slice(0, 40)
          : 'Kurucu',
      rating,
      branchesCount:
        Number.isFinite(branches) && branches >= 0 ? Math.min(200, Math.round(branches)) : 1,
      assetScore: Math.max(0, Math.round(estimatedAsset)),
      isPremium: rec.isPremium === true,
      online: false,
      gameMode: 'online',
      updatedAt: Number.isFinite(updatedAt) && updatedAt > 0 ? updatedAt : 0,
      ...(boardMembers.length > 0 ? { boardMembers } : {}),
      ...(governanceRules ? { governanceRules } : {}),
    });
  }
  return entries.sort((a, b) => b.assetScore - a.assetScore).slice(0, 200);
}

export async function syncPlayerLeaderboardEntry(params: {
  playerId: string;
  bankName: string;
  founderName: string;
  rating: string;
  branchesCount: number;
  assetScore: number;
  isPremium: boolean;
  online?: boolean;
  gameMode?: 'online' | 'offline';
  accountEmail?: string;
  boardMembers?: PublicBoardMember[];
  governanceRules?: BankGovernanceRules;
}): Promise<boolean> {
  const cleanEmail = params.accountEmail ? normalizeEmail(params.accountEmail) : '';
  const safeId = sanitizePlayerId(params.playerId);
  if (!cleanEmail || safeId === 'OYN-KAYIT' || safeId === 'OYN-LOCAL') {
    return false;
  }
  const db = getRtdb();
  if (!db) return false;
  try {
    // Public non-PII leaderboard summary (no email, no deviceInfo, no auth hashes)
    await set(ref(db, `world_leaderboard/${safeId}`), {
      playerId: safeId,
      bankName: params.bankName.trim().slice(0, 48) || 'MİZAN Katılım Bankası',
      founderName: params.founderName.trim().slice(0, 40) || 'Kurucu',
      rating: params.rating,
      branchesCount: Math.max(0, Math.min(200, Math.round(params.branchesCount))),
      assetScore: Math.max(0, Math.round(params.assetScore)),
      isPremium: params.isPremium === true,
      online: params.online !== false,
      gameMode: params.gameMode === 'offline' ? 'offline' : 'online',
      updatedAt: Date.now(),
      ...(params.boardMembers && params.boardMembers.length > 0
        ? { boardMembers: params.boardMembers.slice(0, 16) }
        : {}),
      ...(params.governanceRules
        ? { governanceRules: normalizeGovernanceRules(params.governanceRules) }
        : {}),
    });
    return true;
  } catch {
    return false;
  }
}

export function subscribeWorldLeaderboard(
  onUpdate: (entries: WorldLeaderboardEntry[]) => void
): () => void {
  const db = getRtdb();
  if (!db) {
    onUpdate([]);
    return () => {};
  }
  try {
    const lbRef = ref(db, 'world_leaderboard');
    return onValue(
      lbRef,
      (snap) => {
        onUpdate(normalizeWorldLeaderboard(snap.val()));
      },
      () => {
        onUpdate([]);
      }
    );
  } catch {
    onUpdate([]);
    return () => {};
  }
}

export function subscribeRegisteredPlayersDirectory(
  onUpdate: (entries: WorldLeaderboardEntry[]) => void
): () => void {
  const db = getRtdb();
  if (!db) {
    onUpdate([]);
    return () => {};
  }
  try {
    const playersRef = ref(db, 'players');
    return onValue(
      playersRef,
      (snap) => {
        onUpdate(normalizePlayersDirectory(snap.val()));
      },
      () => {
        // Silently ignore if RTDB rules restrict listing /players
        onUpdate([]);
      }
    );
  } catch {
    onUpdate([]);
    return () => {};
  }
}

export function subscribeRecruitmentOffers(
  onUpdate: (offers: RecruitmentOffer[]) => void
): () => void {
  const db = getRtdb();
  if (!db) {
    onUpdate([]);
    return () => {};
  }
  try {
    const offersRef = ref(db, 'bank_offers');
    return onValue(
      offersRef,
      (snap) => {
        onUpdate(normalizeRecruitmentOffers(snap.val()));
      },
      () => {
        onUpdate([]);
      }
    );
  } catch {
    onUpdate([]);
    return () => {};
  }
}

export async function submitRecruitmentOffer(
  input: RecruitmentOfferInput
): Promise<{ ok: true; offer: RecruitmentOffer } | { ok: false; error: string }> {
  const validation = validateRecruitmentOfferInput(input);
  if (!validation.ok) return validation;

  const s = validation.sanitized;
  const now = Date.now();
  const db = getRtdb();
  if (!db) {
    return {
      ok: false,
      error: 'Bağlantı kurulamadı. Teklif gönderilemedi.',
    };
  }
  try {
    const record = {
      fromPlayerId: sanitizePlayerId(s.fromPlayerId),
      fromBankName: s.fromBankName,
      fromFounderName: s.fromFounderName,
      toPlayerId: sanitizePlayerId(s.toPlayerId),
      toBankName: s.toBankName,
      kind: s.kind,
      targetRole: s.targetRole,
      targetMemberName: s.targetMemberName,
      monthlySalary: s.monthlySalary,
      transferBonus: s.transferBonus,
      message: s.message,
      status: 'pending' as const,
      createdAt: now,
      updatedAt: now,
    };
    const pushed = await push(ref(db, 'bank_offers'), record);
    return {
      ok: true,
      offer: {
        id: pushed.key ?? `OFR-${now}`,
        ...record,
      },
    };
  } catch {
    return {
      ok: false,
      error: 'Teklif veritabanına kaydedilemedi. Lütfen tekrar deneyin.',
    };
  }
}

export async function respondToRecruitmentOffer(params: {
  offerId: string;
  status: 'accepted' | 'declined';
  replyMessage?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const cleanId = params.offerId.trim();
  if (!cleanId) return { ok: false, error: 'Geçersiz teklif kimliği.' };
  const db = getRtdb();
  if (!db) {
    return { ok: false, error: 'Bağlantı kurulamadı.' };
  }
  try {
    await update(ref(db, `bank_offers/${cleanId}`), {
      status: params.status,
      ...(params.replyMessage?.trim()
        ? { replyMessage: params.replyMessage.trim().slice(0, 240) }
        : {}),
      updatedAt: Date.now(),
    });
    return { ok: true };
  } catch {
    return { ok: false, error: 'Yanıt kaydedilemedi. Lütfen tekrar deneyin.' };
  }
}

export function computeMergedOnlineCount(
  serverCount: number,
  rtdbPresenceMap: unknown,
  nowMs = Date.now(),
  ttlMs = 60_000
): number {
  let rtdbCount = 0;
  if (rtdbPresenceMap && typeof rtdbPresenceMap === 'object') {
    const entries = Object.values(rtdbPresenceMap as Record<string, unknown>);
    for (const raw of entries) {
      if (!raw || typeof raw !== 'object') continue;
      const rec = raw as { updatedAt?: unknown };
      const ts = typeof rec.updatedAt === 'number' ? rec.updatedAt : Number(rec.updatedAt);
      if (Number.isFinite(ts) && nowMs - ts <= ttlMs) {
        rtdbCount += 1;
      }
    }
  }
  const cleanServer = Number.isFinite(serverCount) && serverCount > 0 ? Math.round(serverCount) : 0;
  return Math.max(1, cleanServer, rtdbCount);
}

export function subscribeLivePresence(
  clientId: string,
  playerCode: string,
  onCount: (count: number) => void
): () => void {
  const safeClientId = sanitizePlayerId(clientId);
  let latestServerCount = 1;
  let latestRtdbMap: unknown = null;
  let disposed = false;

  const emit = () => {
    if (!disposed) {
      onCount(computeMergedOnlineCount(latestServerCount, latestRtdbMap));
    }
  };

  const sendHeartbeat = async () => {
    try {
      const res = await fetch('/api/presence/heartbeat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: safeClientId,
          playerCode,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { liveOnlineCount?: number };
        if (typeof data.liveOnlineCount === 'number' && data.liveOnlineCount > 0) {
          latestServerCount = data.liveOnlineCount;
          emit();
        }
      }
    } catch {
      // Fallback safely to at least 1 active local player
      emit();
    }
  };

  void sendHeartbeat();
  const heartbeatInterval =
    typeof window !== 'undefined' ? window.setInterval(() => void sendHeartbeat(), 15_000) : null;

  // Best-effort Firebase RTDB presence sync (silently ignored if rules restrict /presence)
  let unsubRtdb = () => {};
  const db = getRtdb();
  let rtdbHeartbeatInterval: number | null = null;
  if (db) {
    try {
      const myPresenceRef = ref(db, `presence/${safeClientId}`);
      const allPresenceRef = ref(db, 'presence');
      void set(myPresenceRef, {
        playerCode: sanitizePlayerId(playerCode),
        updatedAt: Date.now(),
      }).catch(() => {});
      try {
        void onDisconnect(myPresenceRef).remove().catch(() => {});
      } catch {
        // Ignore onDisconnect if unavailable
      }

      unsubRtdb = onValue(
        allPresenceRef,
        (snap) => {
          latestRtdbMap = snap.val();
          emit();
        },
        () => {
          // Ignore permission errors on /presence
        }
      );

      if (typeof window !== 'undefined') {
        rtdbHeartbeatInterval = window.setInterval(() => {
          void set(myPresenceRef, {
            playerCode: sanitizePlayerId(playerCode),
            updatedAt: Date.now(),
          }).catch(() => {});
        }, 25_000);
      }
    } catch {
      // Ignore RTDB presence initialization errors
    }
  }

  const handleLeave = () => {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      try {
        const blob = new Blob([JSON.stringify({ clientId: safeClientId })], {
          type: 'application/json',
        });
        navigator.sendBeacon('/api/presence/leave', blob);
      } catch {
        // Ignore beacon errors
      }
    }
    if (db) {
      try {
        void remove(ref(db, `presence/${safeClientId}`)).catch(() => {});
      } catch {
        // Ignore
      }
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', handleLeave);
    window.addEventListener('beforeunload', handleLeave);
  }

  return () => {
    disposed = true;
    if (heartbeatInterval !== null && typeof window !== 'undefined') {
      window.clearInterval(heartbeatInterval);
    }
    if (rtdbHeartbeatInterval !== null && typeof window !== 'undefined') {
      window.clearInterval(rtdbHeartbeatInterval);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pagehide', handleLeave);
      window.removeEventListener('beforeunload', handleLeave);
    }
    unsubRtdb();
    handleLeave();
  };
}
