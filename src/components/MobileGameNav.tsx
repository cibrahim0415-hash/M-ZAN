import {
  Award,
  Briefcase,
  Building2,
  Clock,
  FileSpreadsheet,
  Globe,
  LayoutGrid,
  Radio,
  Scale,
  Settings,
  Store,
  Trophy,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import {
  BANK_CLOSING_MINUTES,
  formatBankClock,
  formatBankDate,
} from '../game/rules';
import type { DeskTab, GameState } from '../game/types';
import { LedgerSidebar } from './LedgerSidebar';

interface MobileGameNavProps {
  state: GameState;
  activeTab: DeskTab;
  serverEnabled: boolean;
  wsStatus: 'disconnected' | 'connecting' | 'connected';
  showDesksSheet: boolean;
  showLedgerSheet: boolean;
  playerWorldRank?: number;
  onSelectTab: (tab: DeskTab) => void;
  onOpenDesksSheet: () => void;
  onCloseDesksSheet: () => void;
  onOpenLedgerSheet: () => void;
  onCloseLedgerSheet: () => void;
  onOpenLeaderboardSheet: () => void;
}

interface DeskNavItem {
  id: DeskTab;
  num: string;
  label: string;
  badge?: string;
  alert?: boolean;
  highlight?: boolean;
  icon: ReactNode;
}

export function MobileFeedbackStrip({
  feedback,
  onOpenLedger,
}: {
  feedback: GameState['lastFeedback'];
  onOpenLedger: () => void;
}) {
  if (!feedback) return null;

  const toneClasses =
    feedback.tone === 'positive'
      ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
      : feedback.tone === 'negative'
        ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
        : feedback.tone === 'warning'
          ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
          : 'bg-[#111A2E] border-white/15 text-slate-200';

  return (
    <div
      className={`lg:hidden mx-3 mt-2.5 rounded-xl border px-3 py-2 text-xs flex items-center justify-between gap-2 shadow-sm ${toneClasses}`}
      data-testid="mobile-feedback-strip"
    >
      <div className="min-w-0">
        <div className="font-bold truncate">{feedback.title}</div>
        <div className="text-[11px] opacity-90 line-clamp-2 leading-snug">
          {feedback.detail}
        </div>
      </div>
      <button
        type="button"
        onClick={onOpenLedger}
        className="px-2.5 py-1.5 rounded-lg border border-white/20 bg-[#090E1C]/80 text-white text-[11px] font-bold shrink-0 cursor-pointer"
      >
        Defter
      </button>
    </div>
  );
}

export function MobileGameNav({
  state,
  activeTab,
  serverEnabled,
  wsStatus,
  showDesksSheet,
  showLedgerSheet,
  playerWorldRank = 4,
  onSelectTab,
  onOpenDesksSheet,
  onCloseDesksSheet,
  onOpenLedgerSheet,
  onCloseLedgerSheet,
  onOpenLeaderboardSheet,
}: MobileGameNavProps) {
  const currentDay = state.day ?? state.month;
  const pendingRequests = state.requests.filter((r) => !r.resolved).length;
  const openTenders = state.tenders.filter((t) => t.status === 'open').length;
  const activeProperties = state.properties.filter((p) => !p.sold).length;
  const activeLawsuits = state.lawsuits.filter((l) => l.status === 'active').length;
  const unlockedAwards = state.awards.filter((a) => a.unlocked).length;
  const pendingIkaAudits = state.auditCases.filter((c) => c.status === 'bekliyor').length;
  const openRegisters = state.openedBranches.filter((b) => b.registerStatus === 'acik').length;
  const isPast17 = state.bankClockMinutes > BANK_CLOSING_MINUTES;

  const tradeCombinedCount = openTenders + activeProperties + state.tradeInventory.length;

  const deskItems: DeskNavItem[] = [
    {
      id: 'customers',
      num: '1',
      label: 'Müşteri',
      badge: `${pendingRequests} talep`,
      icon: <Briefcase className="w-4 h-4" />,
    },
    {
      id: 'trade',
      num: '2',
      label: 'Ticaret',
      badge: 'Oto · Petrol · İnşaat · Fon',
      icon: <Store className="w-4 h-4" />,
    },
    {
      id: 'map',
      num: '3',
      label: 'Harita (81 İl)',
      badge: `${state.openedBranches.length} şube`,
      icon: <Globe className="w-4 h-4" />,
    },
    {
      id: 'hr',
      num: '4',
      label: 'Yönetim & Kadro',
      badge: `${state.staff.length} uzman`,
      icon: <Building2 className="w-4 h-4" />,
    },
    {
      id: 'audit',
      num: '5',
      label: 'Kasa 17:00',
      badge: pendingIkaAudits > 0 ? `${pendingIkaAudits} İKA` : `${openRegisters} açık`,
      alert: isPast17 || pendingIkaAudits > 0,
      icon: <Clock className="w-4 h-4" />,
    },
    {
      id: 'awards',
      num: '6',
      label: 'Bilanço & Ödül',
      badge: `${unlockedAwards} ödül`,
      icon: <Award className="w-4 h-4" />,
    },
    {
      id: 'leaderboard',
      num: '7',
      label: 'Dünya Sıralaması',
      badge: `Sıra #${playerWorldRank}`,
      highlight: true,
      icon: <Trophy className="w-4 h-4" />,
    },
    {
      id: 'court',
      num: '8',
      label: 'Mahkeme',
      badge: `${activeLawsuits} dava`,
      alert: activeLawsuits > 0,
      icon: <Scale className="w-4 h-4" />,
    },
    {
      id: 'online',
      num: '8',
      label: 'Canlı Sunucu',
      badge: serverEnabled && wsStatus === 'connected' ? 'Çevrimiçi' : 'Yerel',
      highlight: serverEnabled && wsStatus === 'connected',
      icon: <Radio className="w-4 h-4" />,
    },
    {
      id: 'settings',
      num: '9',
      label: 'Ayarlar',
      badge: 'Ses · Hesap · Sil',
      icon: <Settings className="w-4 h-4" />,
    },
  ];

  const activeDesk = deskItems.find((d) => d.id === activeTab) ?? deskItems[0];

  return (
    <>
      {/* Fixed Thumb-Friendly Mobile Bottom Bar */}
      <nav
        aria-label="Mobil Hızlı Erişim"
        data-testid="mobile-bottom-nav"
        className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-[#0B1224]/95 backdrop-blur-md border-t border-sky-400/25 shadow-[0_-6px_24px_rgba(2,6,23,0.75)] pb-safe"
      >
        <div className="grid grid-cols-5 gap-1 px-2 pt-1.5 pb-1">
          <button
            type="button"
            data-testid="mobile-nav-desks-btn"
            onClick={onOpenDesksSheet}
            className="min-h-[48px] rounded-xl border border-white/15 bg-[#121D36] px-1 py-1 flex flex-col items-center justify-center gap-0.5 text-white active:scale-[0.98] cursor-pointer"
          >
            <LayoutGrid className="w-4 h-4 text-sky-400" />
            <span className="text-[10px] font-bold leading-none truncate max-w-full">
              Masalar
            </span>
            <span className="text-[9px] text-slate-400 leading-none truncate max-w-full">
              {activeDesk.label.split(' ')[0]}
            </span>
          </button>

          <button
            type="button"
            data-testid="mobile-nav-trade-btn"
            onClick={() => onSelectTab('trade')}
            className={`min-h-[48px] rounded-xl border px-1 py-1 flex flex-col items-center justify-center gap-0.5 active:scale-[0.98] cursor-pointer ${
              activeTab === 'trade'
                ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                : 'border-white/15 bg-[#121D36] text-white'
            }`}
          >
            <Store className={`w-4 h-4 ${activeTab === 'trade' ? 'text-slate-950' : 'text-emerald-400'}`} />
            <span className="text-[10px] font-bold leading-none">Ticaret</span>
            <span className="text-[9px] font-mono leading-none opacity-85 tabular-nums">
              {tradeCombinedCount}
            </span>
          </button>

          <button
            type="button"
            data-testid="mobile-nav-leaderboard-btn"
            onClick={onOpenLeaderboardSheet}
            className="min-h-[48px] rounded-xl border border-amber-400/50 bg-amber-500/15 px-1 py-1 flex flex-col items-center justify-center gap-0.5 text-amber-200 active:scale-[0.98] cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-amber-300" />
            <span className="text-[10px] font-bold leading-none truncate max-w-full">
              Sıralama
            </span>
            <span className="text-[9px] font-mono font-bold leading-none text-amber-300 tabular-nums">
              #{playerWorldRank}
            </span>
          </button>

          <button
            type="button"
            data-testid="mobile-nav-audit-btn"
            onClick={() => onSelectTab('audit')}
            className={`min-h-[48px] rounded-xl border px-1 py-1 flex flex-col items-center justify-center gap-0.5 active:scale-[0.98] cursor-pointer ${
              activeTab === 'audit'
                ? 'border-amber-400 bg-amber-400 text-slate-950'
                : isPast17 || pendingIkaAudits > 0
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                  : 'border-white/15 bg-[#121D36] text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span className="text-[10px] font-bold leading-none font-mono tabular-nums">
              {formatBankClock(state.bankClockMinutes)}
            </span>
            <span className="text-[9px] leading-none opacity-85 truncate max-w-full">
              {pendingIkaAudits > 0 ? `${pendingIkaAudits} İKA` : 'Kasa'}
            </span>
          </button>

          <button
            type="button"
            data-testid="mobile-nav-map-btn"
            onClick={() => onSelectTab('map')}
            className={`min-h-[48px] rounded-xl border px-1 py-1 flex flex-col items-center justify-center gap-0.5 active:scale-[0.98] cursor-pointer ${
              activeTab === 'map'
                ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                : 'border-white/15 bg-[#121D36] text-white'
            }`}
          >
            <Globe className={`w-4 h-4 ${activeTab === 'map' ? 'text-slate-950' : 'text-emerald-400'}`} />
            <span className="text-[10px] font-bold leading-none">Harita</span>
            <span className="text-[9px] font-mono leading-none opacity-85 tabular-nums">
              {state.openedBranches.length} şube
            </span>
          </button>
        </div>
      </nav>

      {/* All 11 Desks Drawer Sheet */}
      {showDesksSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tüm Banka Masaları"
          data-testid="mobile-desks-sheet"
          className="fixed inset-0 z-50 lg:hidden bg-[#050814]/80 flex items-end"
          onClick={onCloseDesksSheet}
        >
          <div
            className="w-full max-h-[84vh] rounded-t-2xl bg-[#10192E] border-t border-sky-400/30 shadow-2xl flex flex-col overflow-hidden pb-safe text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-white/10 bg-[#0B1222] flex items-center justify-between">
              <div>
                <h2
                  className="text-base font-extrabold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Banka Masaları
                </h2>
                <p className="text-[11px] text-slate-400">
                  {formatBankDate(currentDay)} · Canlı Saat {formatBankClock(state.bankClockMinutes)}
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseDesksSheet}
                aria-label="Masalar menüsünü kapat"
                className="h-9 w-9 rounded-xl border border-white/15 bg-[#172340] flex items-center justify-center text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 overflow-y-auto grid grid-cols-2 gap-2">
              {deskItems.map((item) => {
                const isSelected = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      onCloseDesksSheet();
                    }}
                    className={`min-h-[58px] rounded-xl border p-3 text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
                      item.id === 'trade' ? 'col-span-2' : ''
                    } ${
                      isSelected
                        ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                        : item.alert
                          ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                          : item.highlight
                            ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                            : 'bg-[#0B1222] border-white/10 text-white hover:border-sky-400/40'
                    }`}
                  >
                    <div
                      className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-slate-950/15 text-slate-950'
                          : 'bg-[#172340] border border-white/10 text-sky-300'
                      }`}
                    >
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold truncate">
                        {item.label}
                      </div>
                      {item.badge && (
                        <div
                          className={`text-[11px] font-mono truncate ${
                            isSelected ? 'text-slate-900 font-bold' : 'text-slate-400'
                          }`}
                        >
                          {item.badge}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  onCloseDesksSheet();
                  onOpenLedgerSheet();
                }}
                className="min-h-[58px] col-span-2 rounded-xl border border-sky-400/30 bg-[#0B1222] p-3 text-left flex items-center gap-2.5 cursor-pointer text-sky-200 hover:bg-[#15223E]"
              >
                <div className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0 bg-[#172340] border border-white/10 text-sky-300">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">Hızlı Defter &amp; Amaç Yolu</div>
                  <div className="text-[11px] text-slate-400 truncate">Son işlemler ve hedefler</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Ledger & Balance Sheet Drawer */}
      {showLedgerSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hızlı Bilanço ve İşlem Defteri"
          data-testid="mobile-ledger-sheet"
          className="fixed inset-0 z-50 lg:hidden bg-[#050814]/80 flex items-end"
          onClick={onCloseLedgerSheet}
        >
          <div
            className="w-full h-[86vh] rounded-t-2xl bg-[#0D1528] border-t border-sky-400/30 shadow-2xl flex flex-col overflow-hidden pb-safe text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-white/10 bg-[#090E1C] flex items-center justify-between shrink-0">
              <div>
                <h2
                  className="text-base font-extrabold text-white"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Hızlı Bilanço &amp; İşlem Defteri
                </h2>
                <p className="text-[11px] text-slate-400">
                  {formatBankDate(currentDay)} · {state.bankName}
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseLedgerSheet}
                aria-label="Bilanço penceresini kapat"
                className="h-9 w-9 rounded-xl border border-white/15 bg-[#172340] flex items-center justify-center text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              <LedgerSidebar
                state={state}
                onJumpToAudit={() => {
                  onSelectTab('audit');
                  onCloseLedgerSheet();
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
