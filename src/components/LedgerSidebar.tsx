import { Clock, Target } from 'lucide-react';
import {
  evaluateBankMission,
  formatBankClock,
  formatBankDate,
  formatTRY,
  getBalanceSheetSummary,
  getBankRiskMetrics,
  MIN_RESERVE_RATIO,
} from '../game/rules';
import type { GameState } from '../game/types';

interface LedgerSidebarProps {
  state: GameState;
  onJumpToAudit?: () => void;
}

export function LedgerSidebar({ state, onJumpToAudit }: LedgerSidebarProps) {
  const minReserve = Math.round(state.depositPool * MIN_RESERVE_RATIO);
  const monthlyContractInflow = state.contracts.reduce(
    (acc, c) => acc + c.monthlyInflow,
    0
  );
  const isReserveLow = state.cash < minReserve;
  const balance = getBalanceSheetSummary(state);
  const riskMetrics = getBankRiskMetrics(state);
  const mission = evaluateBankMission(state);
  const currentDay = state.day ?? state.month;
  const openRegisters = state.openedBranches.filter((b) => b.registerStatus === 'acik').length;
  const issueRegisters = state.openedBranches.filter(
    (b) => b.registerStatus === 'kasa_acigi' || b.registerStatus === 'gecikmis_17'
  ).length;
  const pendingIkaCases = state.auditCases.filter((c) => c.status === 'bekliyor').length;

  return (
    <aside className="w-full lg:w-[340px] xl:w-[370px] shrink-0 bg-[#0D1528] border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col h-full min-h-0">
      {/* Bilanço Özeti */}
      <div className="p-4 border-b border-white/10 space-y-3 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <h2
            className="text-base font-extrabold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Hızlı Bilanço &amp; Likidite
          </h2>
          <span className="text-[11px] font-mono font-bold text-sky-300 bg-sky-500/15 border border-sky-400/30 rounded-lg px-2 py-0.5 tabular-nums whitespace-nowrap">
            Karşılık: %{balance.reserveRatioPct}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
          <div className="rounded-xl bg-[#090E1C] border border-white/10 px-2.5 py-2">
            <div className="text-[11px] text-slate-400">Toplam Aktif Varlık</div>
            <div className="font-mono font-bold text-sm text-sky-300 tabular-nums whitespace-nowrap mt-0.5">
              {formatTRY(balance.totalAssets)}
            </div>
          </div>
          <div className="rounded-xl bg-[#090E1C] border border-white/10 px-2.5 py-2">
            <div className="text-[11px] text-slate-400">Zorunlu Karşılık (%15)</div>
            <div
              className={`font-mono font-bold text-sm tabular-nums whitespace-nowrap mt-0.5 ${
                isReserveLow ? 'text-rose-400' : 'text-white'
              }`}
            >
              {formatTRY(minReserve)}
            </div>
          </div>
          <div className="rounded-xl bg-[#090E1C] border border-white/10 px-2.5 py-2">
            <div className="text-[11px] text-slate-400">Aylık Taksit Alacağı</div>
            <div className="font-mono font-bold text-sm text-emerald-300 tabular-nums whitespace-nowrap mt-0.5">
              +{formatTRY(monthlyContractInflow)}
            </div>
          </div>
          <div className="rounded-xl bg-[#090E1C] border border-white/10 px-2.5 py-2">
            <div className="text-[11px] text-slate-400">Birikimli Net Kâr</div>
            <div
              className={`font-mono font-bold text-sm tabular-nums whitespace-nowrap mt-0.5 ${
                state.totalProfit >= 0 ? 'text-emerald-300' : 'text-rose-400'
              }`}
            >
              {formatTRY(state.totalProfit)}
            </div>
          </div>
          <div className="rounded-xl bg-[#090E1C] border border-white/10 px-2.5 py-2">
            <div className="text-[11px] text-slate-400">Banka Genel Riski</div>
            <div
              className={`font-mono font-bold text-xs tabular-nums whitespace-nowrap mt-0.5 ${
                riskMetrics.overallRiskPct >= 68
                  ? 'text-rose-400'
                  : riskMetrics.overallRiskPct >= 45
                    ? 'text-amber-300'
                    : 'text-emerald-300'
              }`}
            >
              %{riskMetrics.overallRiskPct} · {riskMetrics.riskLevelLabel}
            </div>
          </div>
          <div className="rounded-xl bg-[#090E1C] border border-white/10 px-2.5 py-2">
            <div className="text-[11px] text-slate-400">Memnuniyetsizlik / Baskı</div>
            <div className="font-mono font-bold text-sm text-slate-200 tabular-nums whitespace-nowrap mt-0.5">
              %{riskMetrics.dissatisfactionPct} / %{riskMetrics.lawsuitPressurePct}
            </div>
          </div>
        </div>

        {/* Banka Amacı Özet Çubuğu */}
        <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3 py-2.5 text-xs">
          <div className="flex items-center justify-between gap-2 text-emerald-300 font-bold">
            <span className="flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 shrink-0" />
              <span>Banka Amacı ({mission.completedCount}/{mission.totalCount})</span>
            </span>
            <span className="font-mono tabular-nums">%{mission.overallProgressPct}</span>
          </div>
          <div className="text-[11px] text-emerald-200/80 mt-0.5 truncate">
            {mission.activeStage.title}
          </div>
        </div>

        {(openRegisters > 0 || issueRegisters > 0 || pendingIkaCases > 0) && (
          <div className="text-xs rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 px-3 py-2.5 flex items-center justify-between gap-2">
            <span>
              <strong className="text-amber-300">17:00 Kasa:</strong> {openRegisters} açık · {issueRegisters + pendingIkaCases} İKA denetimi bekliyor.
            </span>
            {onJumpToAudit && (
              <button
                type="button"
                onClick={onJumpToAudit}
                className="game-btn-3d px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-extrabold hover:bg-amber-300 shrink-0 cursor-pointer"
              >
                Kasaya Git
              </button>
            )}
          </div>
        )}

        {isReserveLow && (
          <div className="text-xs rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 px-3 py-2.5">
            Likidite %15 zorunlu karşılığın altında! Nakit pozisyonunuzu güçlendirin.
          </div>
        )}
      </div>

      {/* Son İşlem Bildirimi */}
      {state.lastFeedback && (
        <div
          className={`mx-4 mt-3 rounded-xl border px-3 py-2.5 text-xs shrink-0 ${
            state.lastFeedback.tone === 'positive'
              ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
              : state.lastFeedback.tone === 'negative'
                ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                : state.lastFeedback.tone === 'warning'
                  ? 'bg-amber-500/15 border-amber-400/35 text-amber-200'
                  : 'bg-[#131E36] border-white/15 text-slate-200'
          }`}
        >
          <div className="font-extrabold">{state.lastFeedback.title}</div>
          <div className="mt-0.5 leading-snug opacity-90">{state.lastFeedback.detail}</div>
        </div>
      )}

      {/* Chronological Ledger */}
      <div className="flex-1 min-h-0 flex flex-col p-4 overflow-hidden">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 shrink-0">
          Günlük İşlem Defteri
        </h3>
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {state.ledger.map((entry) => (
            <div
              key={entry.id}
              className="border-b border-white/10 pb-2 text-xs flex items-start justify-between gap-2"
            >
              <div>
                <span className="font-mono text-[11px] text-sky-300/80 whitespace-nowrap">
                  {formatBankDate(entry.month)} ·{' '}
                </span>
                <span className="text-slate-200">{entry.text}</span>
              </div>
              {entry.amountDelta !== 0 && (
                <span
                  className={`font-mono font-bold tabular-nums shrink-0 whitespace-nowrap ${
                    entry.amountDelta > 0 ? 'text-emerald-300' : 'text-rose-400'
                  }`}
                >
                  {entry.amountDelta > 0
                    ? `+${formatTRY(entry.amountDelta)}`
                    : formatTRY(entry.amountDelta)}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Automatic Calendar Info Footer (No manual month/day skip) */}
      <div className="px-4 py-3 border-t border-white/10 bg-[#090E1C] shrink-0 text-xs text-slate-300 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Clock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="font-bold text-white truncate">
            {formatBankDate(currentDay)} · {formatBankClock(state.bankClockMinutes)}
          </span>
        </div>
        <span className="text-[11px] text-slate-400 whitespace-nowrap">
          20:00&apos;da otomatik devir
        </span>
      </div>
    </aside>
  );
}
