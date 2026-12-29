import { useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  Check,
  Crown,
  Globe2,
  Inbox,
  Medal,
  MessageSquare,
  RefreshCw,
  Search,
  Sparkles,
  Trophy,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { formatTRY, getMarketLeaderboard } from '../game/rules';
import type { GameState, PlayMode } from '../game/types';
import {
  buildPublicBoardSnapshot,
  DEFAULT_GOVERNANCE_RULES,
  formatRelativeTimeTr,
  getAssetSharePct,
  getRatingTheme,
  isStarterAiPartnerBank,
  normalizeGovernanceRules,
  type AgreementScope,
  type BankGovernanceRules,
  type BankPartnershipAgreement,
  type PublicBoardMember,
  type RecruitmentOffer,
  type RecruitmentOfferInput,
} from '../game/worldSocial';
import type { WorldLeaderboardEntry } from '../services/firebaseRtdb';
import { BankBoardInspectModal } from './BankBoardInspectModal';

export const ONLINE_FRESH_TTL_MS = 90_000;

export interface MergedLeaderboardRow {
  id: string;
  rank?: number;
  name: string;
  founderName: string;
  rating: string;
  branchesCount: number;
  assetScore: number;
  isPlayer: boolean;
  isPremium: boolean;
  isOnlineNow: boolean;
  gameMode: PlayMode;
  updatedAt: number;
  boardMembers?: PublicBoardMember[];
  governanceRules?: BankGovernanceRules;
}

interface WorldLeaderboardProps {
  state: GameState;
  playerId: string;
  isPremium: boolean;
  playMode?: PlayMode;
  isNetworkOnline?: boolean;
  liveEntries: WorldLeaderboardEntry[];
  directoryEntries?: WorldLeaderboardEntry[];
  recruitmentOffers?: RecruitmentOffer[];
  onRefreshSync?: () => void;
  onSaveGovernanceRules?: (rules: BankGovernanceRules) => void;
  onSignAgreement?: (payload: {
    partnerId: string;
    partnerName: string;
    isAiStarter: boolean;
    scope: AgreementScope;
    signatureDataUrl?: string;
    customNote?: string;
  }) => void;
  onTerminateAgreement?: (agreementId: string, reason: string) => void;
  onSendOffer?: (
    input: RecruitmentOfferInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onRespondOffer?: (
    offer: RecruitmentOffer,
    status: 'accepted' | 'declined'
  ) => Promise<{ ok: boolean; error?: string }>;
  compact?: boolean;
}

export function buildRealWorldLeaderboard(
  state: GameState,
  playerId: string,
  isPremium: boolean,
  liveEntries: WorldLeaderboardEntry[],
  options?: {
    playMode?: PlayMode;
    isNetworkOnline?: boolean;
    nowMs?: number;
    directoryEntries?: WorldLeaderboardEntry[];
  }
): MergedLeaderboardRow[] {
  const nowMs = options?.nowMs ?? Date.now();
  const playMode = options?.playMode ?? 'online';
  const isNetworkOnline = options?.isNetworkOnline ?? true;
  const sectorRows = getMarketLeaderboard(state);
  const playerSector = sectorRows.find((r) => r.isPlayer);
  const myScore = playerSector?.assetScore ?? Math.max(0, state.cash);
  const myOnlineNow = playMode === 'online' && isNetworkOnline;
  const myBoard = buildPublicBoardSnapshot(state);
  const myRules = state.governanceRules
    ? normalizeGovernanceRules(state.governanceRules)
    : DEFAULT_GOVERNANCE_RULES;

  const byId = new Map<string, MergedLeaderboardRow>();

  // 1) Merge registered directory entries first (so ALL registered users appear, even offline/older)
  for (const dirEntry of options?.directoryEntries ?? []) {
    if (!dirEntry.bankName || isStarterAiPartnerBank(dirEntry.bankName)) continue;
    const isMe = Boolean(playerId && dirEntry.playerId === playerId);
    byId.set(dirEntry.playerId, {
      id: dirEntry.playerId,
      name: isMe ? state.bankName : dirEntry.bankName,
      founderName: isMe ? state.founderName : dirEntry.founderName,
      rating: isMe ? state.rating : dirEntry.rating,
      branchesCount: isMe ? state.openedBranches.length : dirEntry.branchesCount,
      assetScore: isMe ? Math.max(myScore, dirEntry.assetScore) : dirEntry.assetScore,
      isPlayer: isMe,
      isPremium: isMe ? isPremium : dirEntry.isPremium,
      isOnlineNow: isMe ? myOnlineNow : false,
      gameMode: isMe ? playMode : 'online',
      updatedAt: isMe ? nowMs : dirEntry.updatedAt,
      boardMembers: isMe ? myBoard : dirEntry.boardMembers,
      governanceRules: isMe ? myRules : dirEntry.governanceRules,
    });
  }

  // 2) Overlay live world_leaderboard entries (fresh online status, exact assetScore, latest board & rules)
  for (const entry of liveEntries) {
    if (!entry.bankName || isStarterAiPartnerBank(entry.bankName)) continue;
    const isMe = Boolean(playerId && entry.playerId === playerId);
    const freshOnline =
      entry.online === true &&
      entry.gameMode !== 'offline' &&
      entry.updatedAt > 0 &&
      nowMs - entry.updatedAt <= ONLINE_FRESH_TTL_MS;
    const prev = byId.get(entry.playerId);

    byId.set(entry.playerId, {
      id: entry.playerId,
      name: isMe ? state.bankName : entry.bankName,
      founderName: isMe ? state.founderName : entry.founderName,
      rating: isMe ? state.rating : entry.rating,
      branchesCount: isMe ? state.openedBranches.length : entry.branchesCount,
      assetScore: isMe ? Math.max(myScore, entry.assetScore) : entry.assetScore,
      isPlayer: isMe,
      isPremium: isMe ? isPremium : entry.isPremium || Boolean(prev?.isPremium),
      isOnlineNow: isMe ? myOnlineNow : freshOnline,
      gameMode: isMe ? playMode : entry.gameMode === 'offline' ? 'offline' : 'online',
      updatedAt: isMe ? nowMs : Math.max(entry.updatedAt, prev?.updatedAt ?? 0),
      boardMembers: isMe
        ? myBoard
        : entry.boardMembers && entry.boardMembers.length > 0
          ? entry.boardMembers
          : prev?.boardMembers,
      governanceRules: isMe ? myRules : entry.governanceRules ?? prev?.governanceRules,
    });
  }

  // 3) Always include current real user
  if (!Array.from(byId.values()).some((row) => row.isPlayer)) {
    byId.set(`me:${playerId || 'local'}`, {
      id: playerId || 'local',
      name: state.bankName,
      founderName: state.founderName,
      rating: state.rating,
      branchesCount: state.openedBranches.length,
      assetScore: myScore,
      isPlayer: true,
      isPremium,
      isOnlineNow: myOnlineNow,
      gameMode: playMode,
      updatedAt: myOnlineNow ? nowMs : 0,
      boardMembers: myBoard,
      governanceRules: myRules,
    });
  }

  return Array.from(byId.values())
    .sort((a, b) => b.assetScore - a.assetScore)
    .map((row, index) => ({ ...row, rank: index + 1 }));
}

export function getPlayerWorldRank(
  state: GameState,
  playerId: string,
  isPremium: boolean,
  liveEntries: WorldLeaderboardEntry[],
  options?: {
    playMode?: PlayMode;
    isNetworkOnline?: boolean;
    directoryEntries?: WorldLeaderboardEntry[];
  }
): number {
  const rows = buildRealWorldLeaderboard(state, playerId, isPremium, liveEntries, options);
  const idx = rows.findIndex((r) => r.isPlayer);
  return idx >= 0 ? idx + 1 : rows.length;
}

function getMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'BK';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function WorldLeaderboardPanel({
  state,
  playerId,
  isPremium,
  playMode = 'online',
  isNetworkOnline = true,
  liveEntries,
  directoryEntries = [],
  recruitmentOffers = [],
  onRefreshSync,
  onSaveGovernanceRules,
  onSignAgreement,
  onTerminateAgreement,
  onSendOffer,
  onRespondOffer,
  compact = false,
}: WorldLeaderboardProps) {
  const [sectionView, setSectionView] = useState<'rankings' | 'offers'>('rankings');
  const [filterMode, setFilterMode] = useState<'all' | 'online' | 'vip'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [inspectedBankId, setInspectedBankId] = useState<string | null>(null);
  const [respondingOfferId, setRespondingOfferId] = useState<string | null>(null);

  const allRows = useMemo(
    () =>
      buildRealWorldLeaderboard(state, playerId, isPremium, liveEntries, {
        playMode,
        isNetworkOnline,
        directoryEntries,
      }),
    [state, playerId, isPremium, liveEntries, directoryEntries, playMode, isNetworkOnline]
  );

  const maxScore = useMemo(
    () => Math.max(1, ...allRows.map((r) => r.assetScore)),
    [allRows]
  );
  const totalPoolAsset = useMemo(
    () => allRows.reduce((sum, r) => sum + r.assetScore, 0),
    [allRows]
  );
  const onlineNowCount = allRows.filter((r) => r.isOnlineNow).length;
  const vipCount = allRows.filter((r) => r.isPremium).length;

  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRows.filter((row) => {
      if (filterMode === 'online' && !row.isOnlineNow) return false;
      if (filterMode === 'vip' && !row.isPremium) return false;
      if (q) {
        const hit =
          row.name.toLowerCase().includes(q) || row.founderName.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [allRows, filterMode, searchQuery]);

  const top3 = allRows.slice(0, 3);
  const playerRow = allRows.find((r) => r.isPlayer) ?? null;
  const inspectedBank = inspectedBankId
    ? allRows.find((r) => r.id === inspectedBankId) ?? null
    : null;

  const myIncomingOffers = useMemo(
    () => recruitmentOffers.filter((o) => Boolean(playerId) && o.toPlayerId === playerId),
    [recruitmentOffers, playerId]
  );
  const mySentOffers = useMemo(
    () => recruitmentOffers.filter((o) => Boolean(playerId) && o.fromPlayerId === playerId),
    [recruitmentOffers, playerId]
  );
  const pendingIncomingCount = myIncomingOffers.filter((o) => o.status === 'pending').length;

  const ownRules: BankGovernanceRules = state.governanceRules
    ? normalizeGovernanceRules(state.governanceRules)
    : DEFAULT_GOVERNANCE_RULES;

  const handleRefresh = () => {
    if (!onRefreshSync) return;
    setRefreshing(true);
    onRefreshSync();
    window.setTimeout(() => setRefreshing(false), 700);
  };

  const handleRespond = async (offer: RecruitmentOffer, status: 'accepted' | 'declined') => {
    if (!onRespondOffer) return;
    setRespondingOfferId(offer.id);
    await onRespondOffer(offer, status);
    setRespondingOfferId(null);
  };

  const podiumStyles = [
    {
      ring: 'border-amber-400/70 bg-gradient-to-br from-[#35260A] via-[#1C1B33] to-[#0E1930]',
      badge: 'bg-gradient-to-r from-amber-300 to-yellow-500 text-slate-950',
      bar: 'from-amber-400 to-yellow-300',
      avatar: 'from-amber-300 via-amber-500 to-orange-600',
      label: 'Lider',
    },
    {
      ring: 'border-sky-300/55 bg-gradient-to-br from-[#122645] via-[#131F38] to-[#0E182D]',
      badge: 'bg-gradient-to-r from-slate-200 to-sky-300 text-slate-950',
      bar: 'from-sky-400 to-cyan-300',
      avatar: 'from-slate-200 via-sky-300 to-indigo-400',
      label: '2. Sıra',
    },
    {
      ring: 'border-orange-400/55 bg-gradient-to-br from-[#2B1A12] via-[#1A1A32] to-[#0F182D]',
      badge: 'bg-gradient-to-r from-orange-300 to-amber-500 text-slate-950',
      bar: 'from-orange-400 to-amber-400',
      avatar: 'from-orange-300 via-amber-500 to-rose-500',
      label: '3. Sıra',
    },
  ];

  return (
    <div className={compact ? 'space-y-3.5' : 'space-y-4'} data-testid="world-leaderboard-panel">
      {/* Vibrant Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-amber-400/45 bg-[radial-gradient(circle_at_90%_10%,rgba(251,191,36,0.22),transparent_42%),radial-gradient(circle_at_8%_95%,rgba(16,185,129,0.2),transparent_44%),linear-gradient(120deg,#1A244D_0%,#152A4A_55%,#0F3138_100%)] p-4 shadow-[0_12px_36px_rgba(2,6,23,0.65)]">

        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-500 to-orange-500 text-slate-950 flex items-center justify-center shadow-lg shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-200">
                <Globe2 className="w-3.5 h-3.5 shrink-0" />
                <span>Canlı Dünya Sıralaması · Tüm Kayıtlı Gerçek Bankalar</span>
              </div>
              <div
                className="text-base sm:text-lg font-extrabold text-white truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {playerRow ? `#${playerRow.rank} · ${playerRow.name}` : state.bankName}
              </div>
              <div className="text-[11px] text-slate-200 font-mono tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="whitespace-nowrap">
                  Varlık: <strong className="text-emerald-300">{formatTRY(playerRow?.assetScore ?? state.cash)}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">
                  Şube: <strong className="text-sky-300">{state.openedBranches.length}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="whitespace-nowrap">
                  Derece: <strong className="text-amber-300">{state.rating}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="leaderboard-view-rankings-btn"
              onClick={() => setSectionView('rankings')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                sectionView === 'rankings'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-[#0B1428]/80 border border-white/15 text-slate-200 hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Sıralama</span>
            </button>
            <button
              type="button"
              data-testid="leaderboard-view-offers-btn"
              onClick={() => setSectionView('offers')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                sectionView === 'offers'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-[#0B1428]/80 border border-white/15 text-slate-200 hover:text-white'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Teklifler</span>
              {pendingIncomingCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] leading-none font-mono">
                  {pendingIncomingCount}
                </span>
              )}
            </button>
            {onRefreshSync && (
              <button
                type="button"
                onClick={handleRefresh}
                aria-label="Sıralamayı yenile"
                className="h-8 w-8 rounded-xl border border-white/20 bg-[#0B1428]/80 hover:bg-[#17284A] text-slate-100 flex items-center justify-center cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Colorful KPI Strip */}
        <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3.5 text-xs">
          <div className="rounded-xl bg-[#0A1326]/75 border border-sky-400/25 px-3 py-2">
            <div className="text-[10px] text-sky-300 font-semibold">Kayıtlı Banka</div>
            <div className="font-mono font-extrabold text-sm sm:text-base text-white tabular-nums">
              {allRows.length}
            </div>
          </div>
          <div className="rounded-xl bg-[#0A1326]/75 border border-emerald-400/25 px-3 py-2">
            <div className="text-[10px] text-emerald-300 font-semibold">Canlı Çevrimiçi</div>
            <div className="font-mono font-extrabold text-sm sm:text-base text-emerald-300 tabular-nums">
              {onlineNowCount}
            </div>
          </div>
          <div className="rounded-xl bg-[#0A1326]/75 border border-amber-400/25 px-3 py-2">
            <div className="text-[10px] text-amber-300 font-semibold">Toplam Varlık Havuzu</div>
            <div className="font-mono font-extrabold text-sm sm:text-base text-amber-200 tabular-nums truncate">
              {formatTRY(totalPoolAsset)}
            </div>
          </div>
          <div className="rounded-xl bg-[#0A1326]/75 border border-violet-400/25 px-3 py-2">
            <div className="text-[10px] text-violet-300 font-semibold">Sizin Sıranız</div>
            <div className="font-mono font-extrabold text-sm sm:text-base text-white tabular-nums">
              #{playerRow?.rank ?? 1} / {allRows.length}
            </div>
          </div>
        </div>
      </div>

      {/* Mode Notice */}
      {playMode === 'offline' && (
        <div
          data-testid="leaderboard-offline-banner"
          className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2 text-[11px] text-amber-200 flex items-center gap-2"
        >
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>
            <strong>Offline Mod</strong> aktif. Skorunuz canlı sıralamaya otomatik gönderilmez; Online Moda geçtiğinizde anlık senkronize edilir.
          </span>
        </div>
      )}

      {sectionView === 'rankings' ? (
        <div className="space-y-3.5">
          {/* Top 3 Graphic Podium */}
          {top3.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" data-testid="leaderboard-podium">
              {top3.map((row, idx) => {
                const style = podiumStyles[idx] ?? podiumStyles[2];
                const share = getAssetSharePct(row.assetScore, maxScore);
                const rTheme = getRatingTheme(row.rating);
                return (
                  <button
                    key={row.id}
                    type="button"
                    data-testid={`podium-card-${idx + 1}`}
                    onClick={() => setInspectedBankId(row.id)}
                    className={`text-left rounded-2xl border p-3.5 cursor-pointer transition-transform hover:-translate-y-0.5 shadow-lg ${style.ring}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black inline-flex items-center gap-1 ${style.badge}`}>
                        <Medal className="w-3 h-3" />
                        <span>#{idx + 1} · {style.label}</span>
                      </span>
                      {row.isOnlineNow ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                          <Wifi className="w-3 h-3" />
                          <span>Çevrimiçi</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">
                          {formatRelativeTimeTr(row.updatedAt)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 mt-3">
                      <div
                        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${style.avatar} text-slate-950 font-black text-xs flex items-center justify-center shrink-0 shadow`}
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {getMonogram(row.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="text-sm font-extrabold text-white truncate">
                            {row.name}
                          </span>
                          {row.isPremium && (
                            <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] text-slate-300 truncate">
                          {row.founderName} {row.isPlayer ? '· (Siz)' : ''}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono text-sm font-extrabold text-emerald-300 tabular-nums whitespace-nowrap">
                          {formatTRY(row.assetScore)}
                        </span>
                        <span className={`font-mono text-[10px] font-bold ${rTheme.text}`}>
                          {row.rating} · {row.branchesCount} şube
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-black/35 overflow-hidden">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${style.bar}`}
                          style={{ width: `${share}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-bold text-sky-300">
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3 h-3" />
                        <span>Yönetim Kurulunu Gör</span>
                      </span>
                      <span>→</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Filter & Search Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#0B1222] p-1 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors whitespace-nowrap ${
                  filterMode === 'all'
                    ? 'bg-sky-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Tümü ({allRows.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('online')}
                className={`px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors flex items-center gap-1 whitespace-nowrap ${
                  filterMode === 'online'
                    ? 'bg-emerald-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Users className="w-3 h-3" />
                <span>Çevrimiçi ({onlineNowCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('vip')}
                className={`px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors flex items-center gap-1 whitespace-nowrap ${
                  filterMode === 'vip'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Crown className="w-3 h-3" />
                <span>VIP ({vipCount})</span>
              </button>
            </div>

            <label className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Banka veya kurucu ara..."
                aria-label="Banka veya kurucu ara"
                className="w-full rounded-xl border border-white/15 bg-[#0B1222] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500"
              />
            </label>
          </div>

          {/* All Registered Players List with Strength Bars */}
          <div className="rounded-2xl border border-white/10 bg-[#0D1528] overflow-hidden shadow-inner">
            <div className="divide-y divide-white/10">
              {visibleRows.map((row) => {
                const rank = row.rank ?? 1;
                const rTheme = getRatingTheme(row.rating);
                const share = getAssetSharePct(row.assetScore, maxScore);
                const rankBadgeClass =
                  rank === 1
                    ? 'bg-amber-400 text-slate-950'
                    : rank === 2
                      ? 'bg-sky-300 text-slate-950'
                      : rank === 3
                        ? 'bg-orange-400 text-slate-950'
                        : 'bg-[#172340] text-slate-200';

                return (
                  <button
                    key={row.id}
                    type="button"
                    data-testid={row.isPlayer ? 'leaderboard-player-row' : 'leaderboard-real-row'}
                    onClick={() => setInspectedBankId(row.id)}
                    className={`w-full text-left px-3.5 py-3 flex items-center gap-3 cursor-pointer transition-colors ${
                      row.isPlayer
                        ? 'bg-gradient-to-r from-emerald-500/20 via-teal-500/10 to-transparent hover:from-emerald-500/25'
                        : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl font-mono text-xs font-black flex items-center justify-center shrink-0 tabular-nums ${rankBadgeClass}`}
                    >
                      #{rank}
                    </span>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs sm:text-sm font-extrabold text-white truncate max-w-[170px] sm:max-w-[260px]">
                            {row.name}
                          </span>
                          {row.isPremium && (
                            <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-label="VIP Banka" />
                          )}
                          {row.isPlayer && (
                            <span className="text-[10px] font-bold text-emerald-300 whitespace-nowrap shrink-0">
                              (Siz)
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-xs sm:text-sm font-extrabold text-emerald-300 tabular-nums whitespace-nowrap">
                          {formatTRY(row.assetScore)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-[#090F1E] overflow-hidden border border-white/5">
                          <div
                            className={`h-full rounded-full bg-gradient-to-r ${rTheme.barFrom} ${rTheme.barTo}`}
                            style={{ width: `${share}%` }}
                          />
                        </div>
                        <span className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded border whitespace-nowrap shrink-0 ${rTheme.bg} ${rTheme.border} ${rTheme.text}`}>
                          {row.rating}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] text-slate-400">
                        <div className="flex flex-wrap items-center gap-x-1.5">
                          <span>{row.founderName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="whitespace-nowrap">{row.branchesCount} şube</span>
                          <span aria-hidden="true">·</span>
                          {row.isOnlineNow ? (
                            <span className="text-emerald-300 font-bold inline-flex items-center gap-1 whitespace-nowrap">
                              <Wifi className="w-3 h-3" />
                              Çevrimiçi
                            </span>
                          ) : (
                            <span className="whitespace-nowrap">
                              {formatRelativeTimeTr(row.updatedAt)}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-bold text-sky-300 whitespace-nowrap">
                          {row.isPlayer ? 'Kurallarım & Kurul →' : 'Kurul & Teklif →'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}

              {visibleRows.length === 0 && (
                <div className="py-8 px-4 text-center text-xs text-slate-400">
                  Aramanıza veya seçtiğiniz filtreye uygun kayıtlı banka bulunamadı.
                </div>
              )}
            </div>

            <div className="px-3.5 py-2.5 border-t border-white/10 bg-[#0B1222] text-[11px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
              <span>
                Yalnızca <strong>gerçek kayıtlı kullanıcı bankaları</strong> listelenir. Başlangıçtaki AI iş birliği kurumları sıralamaya dahil edilmez.
              </span>
              <span className="text-sky-300 font-semibold">
                İncelemek için bir bankaya tıklayın
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* Offers & Board Consultations Inbox */
        <div className="space-y-4" data-testid="leaderboard-offers-view">
          <div className="rounded-2xl border border-emerald-400/25 bg-[#0D1528] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-emerald-300 flex items-center gap-1.5">
                <Inbox className="w-4 h-4" />
                <span>Gelen İşçi Alımı Teklifleri &amp; Yönetim Görüşmeleri ({myIncomingOffers.length})</span>
              </h3>
            </div>
            {myIncomingOffers.length === 0 ? (
              <p className="text-xs text-slate-400 py-3">
                Henüz başka bir bankadan gelen işçi alımı teklifi veya yönetim görüşmesi yok.
              </p>
            ) : (
              <div className="space-y-2.5">
                {myIncomingOffers.map((offer) => (
                  <article
                    key={offer.id}
                    className="rounded-xl border border-white/10 bg-[#121D36] p-3.5 space-y-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-extrabold text-white flex items-center gap-1.5">
                        {offer.kind === 'transfer' ? (
                          <Briefcase className="w-3.5 h-3.5 text-emerald-300" />
                        ) : (
                          <MessageSquare className="w-3.5 h-3.5 text-sky-300" />
                        )}
                        <span>{offer.fromBankName}</span>
                        <span className="text-slate-400 font-normal">({offer.fromFounderName})</span>
                      </div>
                      <span
                        className={`font-bold ${
                          offer.status === 'accepted'
                            ? 'text-emerald-300'
                            : offer.status === 'declined'
                              ? 'text-rose-300'
                              : 'text-amber-300'
                        }`}
                      >
                        {offer.status === 'accepted'
                          ? 'Kabul Edildi'
                          : offer.status === 'declined'
                            ? 'Reddedildi'
                            : 'Yanıt Bekliyor'}
                      </span>
                    </div>

                    <div className="text-slate-300">
                      Hedef: <strong className="text-sky-300">{offer.targetMemberName}</strong> · {offer.targetRole}
                      {offer.kind === 'transfer' && (
                        <span className="font-mono text-emerald-300 ml-2">
                          Maaş {formatTRY(offer.monthlySalary)} · Bonservis {formatTRY(offer.transferBonus)}
                        </span>
                      )}
                    </div>

                    {offer.message && (
                      <p className="rounded-lg bg-[#0A1120] border border-white/10 px-3 py-2 text-slate-200">
                        {offer.message}
                      </p>
                    )}

                    {offer.status === 'pending' && onRespondOffer && (
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          disabled={respondingOfferId === offer.id}
                          onClick={() => void handleRespond(offer, 'declined')}
                          className="px-3 py-1.5 rounded-lg border border-rose-400/35 bg-rose-500/15 text-rose-200 font-bold cursor-pointer hover:bg-rose-500/25 disabled:opacity-50"
                        >
                          Reddet
                        </button>
                        <button
                          type="button"
                          disabled={respondingOfferId === offer.id}
                          onClick={() => void handleRespond(offer, 'accepted')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-extrabold cursor-pointer hover:bg-emerald-400 disabled:opacity-50 inline-flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            {offer.kind === 'transfer' ? 'Kabul Et & Bonservisi Al' : 'Görüşmeyi Onayla'}
                          </span>
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0D1528] p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-sky-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>Gönderdiğiniz Teklifler &amp; Mesajlar ({mySentOffers.length})</span>
            </h3>
            {mySentOffers.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">
                Sıralamadan herhangi bir gerçek bankaya tıklayarak yönetim kuralları hakkında görüşebilir veya işçi alımı teklifi gönderebilirsiniz.
              </p>
            ) : (
              <div className="space-y-2">
                {mySentOffers.map((offer) => (
                  <div
                    key={offer.id}
                    className="rounded-xl border border-white/10 bg-[#121D36] px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-white">{offer.toBankName}</span>
                      <span className="text-slate-400"> · {offer.targetMemberName} ({offer.targetRole})</span>
                      {offer.kind === 'transfer' && (
                        <div className="font-mono text-[11px] text-emerald-300">
                          Maaş {formatTRY(offer.monthlySalary)} · Bonservis {formatTRY(offer.transferBonus)}
                        </div>
                      )}
                    </div>
                    <span
                      className={`font-bold whitespace-nowrap ${
                        offer.status === 'accepted'
                          ? 'text-emerald-300'
                          : offer.status === 'declined'
                            ? 'text-rose-300'
                            : 'text-amber-300'
                      }`}
                    >
                      {offer.status === 'accepted'
                        ? 'Kabul Edildi'
                        : offer.status === 'declined'
                          ? 'Reddedildi'
                          : 'Bekliyor'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {inspectedBank && (
        <BankBoardInspectModal
          bank={inspectedBank}
          currentPlayerId={playerId}
          currentBankName={state.bankName}
          currentFounderName={state.founderName}
          currentCash={state.cash}
          currentMonth={state.month}
          currentOwnRules={ownRules}
          activeAgreement={
            ((state.signedAgreements ?? []) as BankPartnershipAgreement[]).find(
              (a) =>
                a.status === 'aktif' &&
                (a.partnerId === inspectedBank.id ||
                  a.partnerName === inspectedBank.name)
            ) ?? null
          }
          onClose={() => setInspectedBankId(null)}
          onSaveOwnRules={onSaveGovernanceRules}
          onSignAgreement={onSignAgreement}
          onTerminateAgreement={onTerminateAgreement}
          onSendOffer={
            onSendOffer ??
            (async () => ({
              ok: false,
              error: 'Teklif göndermek için çevrimiçi hesapla giriş yapın.',
            }))
          }
        />
      )}
    </div>
  );
}

interface WorldLeaderboardSheetProps {
  state: GameState;
  playerId: string;
  isPremium: boolean;
  playMode?: PlayMode;
  isNetworkOnline?: boolean;
  liveEntries: WorldLeaderboardEntry[];
  directoryEntries?: WorldLeaderboardEntry[];
  recruitmentOffers?: RecruitmentOffer[];
  onClose: () => void;
  onRefreshSync?: () => void;
  onSaveGovernanceRules?: (rules: BankGovernanceRules) => void;
  onSignAgreement?: (payload: {
    partnerId: string;
    partnerName: string;
    isAiStarter: boolean;
    scope: AgreementScope;
    signatureDataUrl?: string;
    customNote?: string;
  }) => void;
  onTerminateAgreement?: (agreementId: string, reason: string) => void;
  onSendOffer?: (
    input: RecruitmentOfferInput
  ) => Promise<{ ok: boolean; error?: string }>;
  onRespondOffer?: (
    offer: RecruitmentOffer,
    status: 'accepted' | 'declined'
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function WorldLeaderboardSheet({
  state,
  playerId,
  isPremium,
  playMode = 'online',
  isNetworkOnline = true,
  liveEntries,
  directoryEntries = [],
  recruitmentOffers = [],
  onClose,
  onRefreshSync,
  onSaveGovernanceRules,
  onSignAgreement,
  onTerminateAgreement,
  onSendOffer,
  onRespondOffer,
}: WorldLeaderboardSheetProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Dünya Sıralaması"
      data-testid="world-leaderboard-sheet"
      className="fixed inset-0 z-[70] bg-[#050814]/88 flex items-end justify-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[88dvh] rounded-t-3xl bg-[#0C1426] border-t border-x border-amber-400/45 shadow-[0_-16px_48px_rgba(2,6,23,0.9)] flex flex-col overflow-hidden pb-safe text-white animate-tab-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle & Header */}
        <div className="shrink-0 px-4 sm:px-6 pt-2.5 pb-3 border-b border-white/10 bg-[#0A1120]">
          <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mb-2.5" aria-hidden="true" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-400/45 flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <h2
                  className="text-base sm:text-lg font-extrabold text-white truncate"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Dünya Sıralaması
                </h2>
                <p className="text-[11px] text-slate-400 truncate">
                  Kayıtlı tüm gerçek bankalar · Yönetim kurulu inceleme &amp; transfer teklifleri
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Dünya sıralamasını kapat"
              data-testid="world-leaderboard-close-btn"
              className="h-9 w-9 rounded-xl border border-white/15 bg-[#172340] hover:bg-[#1E2E52] flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5">
          <WorldLeaderboardPanel
            state={state}
            playerId={playerId}
            isPremium={isPremium}
            playMode={playMode}
            isNetworkOnline={isNetworkOnline}
            liveEntries={liveEntries}
            directoryEntries={directoryEntries}
            recruitmentOffers={recruitmentOffers}
            onRefreshSync={onRefreshSync}
            onSaveGovernanceRules={onSaveGovernanceRules}
            onSignAgreement={onSignAgreement}
            onTerminateAgreement={onTerminateAgreement}
            onSendOffer={onSendOffer}
            onRespondOffer={onRespondOffer}
            compact
          />
        </div>
      </div>
    </div>
  );
}
