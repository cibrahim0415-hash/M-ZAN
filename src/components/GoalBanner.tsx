import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Target,
  Trophy,
} from 'lucide-react';
import { evaluateBankMission, formatTRY } from '../game/rules';
import type { DeskTab, GameState } from '../game/types';

interface GoalBannerProps {
  state: GameState;
  onSelectTab: (tab: DeskTab) => void;
}

export function GoalBanner({ state, onSelectTab }: GoalBannerProps) {
  const [expanded, setExpanded] = useState(false);
  const [thumbErr, setThumbErr] = useState(false);
  const mission = evaluateBankMission(state);
  const active = mission.activeStage;

  return (
    <section
      aria-label="Banka Amacı ve Hedef Yolu"
      data-testid="goal-banner"
      className="game-panel rounded-2xl border-emerald-400/30 bg-gradient-to-br from-[#121D35] via-[#152442] to-[#0E182D] px-3.5 py-3 sm:px-4 sm:py-3.5 mb-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="hidden sm:block h-14 w-20 rounded-xl overflow-hidden border border-amber-400/35 bg-[#1B2A4A] shrink-0">
            {!thumbErr ? (
              <img
                src="/src/assets/images/game_desk_vault_awards_1795795292075.jpg"
                alt="MİZAN Banka Amacı ve Hazine Kasası"
                referrerPolicy="no-referrer"
                onError={() => setThumbErr(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-amber-300">
                <Trophy className="w-6 h-6" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 text-emerald-300 uppercase tracking-wide">
                <Target className="w-3.5 h-3.5 shrink-0" />
                <span>Banka Amacı</span>
              </span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="font-mono text-sky-300" data-testid="goal-stage-counter">
                {mission.allCompleted
                  ? 'Tüm Hedefler Tamamlandı (4/4)'
                  : `Aşama ${active.order}/${mission.totalCount}`}
              </span>
              <span className="font-mono text-amber-300 bg-amber-500/15 border border-amber-400/30 px-1.5 py-0.5 rounded-md">
                +{formatTRY(active.rewardCash)} Ödül
              </span>
            </div>

            <h2
              className="text-sm sm:text-base font-extrabold text-white mt-0.5 truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {active.title}
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-300 leading-snug">
              {active.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <div className="flex flex-col sm:items-end min-w-[120px]">
            <div className="flex items-center justify-between sm:justify-end gap-2 text-[11px] font-mono font-bold text-sky-200 tabular-nums">
              <span>Genel İlerleme</span>
              <span className="text-emerald-300">%{mission.overallProgressPct}</span>
            </div>
            <div className="relative mt-1 h-2 w-28 sm:w-36 rounded-full bg-slate-800 border border-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 via-teal-300 to-sky-400 transition-all duration-300"
                style={{ width: `${mission.overallProgressPct}%` }}
              />
              <div
                aria-hidden="true"
                className="animate-shimmer absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-white/35 to-transparent"
              />
            </div>
          </div>

          <button
            type="button"
            data-testid="goal-toggle-roadmap-btn"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="px-2.5 py-1.5 rounded-lg border border-sky-400/30 bg-[#182644] hover:bg-[#1F3157] text-[11px] font-bold text-sky-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <span>{expanded ? 'Gizle' : 'Hedefler'}</span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Active Stage Interactive Checklist */}
      <div
        className={`mt-2.5 pt-2.5 border-t border-white/10 grid grid-cols-1 gap-2 ${
          active.checks.length === 3
            ? 'sm:grid-cols-3'
            : 'sm:grid-cols-2 xl:grid-cols-4'
        }`}
      >
        {active.checks.map((chk) => (
          <button
            key={chk.id}
            type="button"
            onClick={() => onSelectTab(chk.actionTab)}
            className={`game-card-lift text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 cursor-pointer ${
              chk.met
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100'
                : 'border-white/10 bg-[#0D1629] text-slate-200 hover:border-sky-400/50 hover:bg-[#15223D]'
            }`}
          >
            <span className="flex items-center gap-1.5 min-w-0">
              {chk.met ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Circle className="w-3.5 h-3.5 text-sky-400/70 shrink-0" />
              )}
              <span className="font-semibold truncate">{chk.label}</span>
            </span>
            <span className="font-mono text-[11px] font-bold shrink-0 tabular-nums text-amber-300">
              {chk.currentText}
            </span>
          </button>
        ))}
      </div>

      {/* Full 4-Stage Roadmap Drawer */}
      {expanded && (
        <div
          data-testid="goal-roadmap-panel"
          className="mt-3 pt-3 border-t border-white/10 space-y-2.5 animate-tab-enter"
        >
          <div className="rounded-xl bg-sky-500/15 border border-sky-400/30 px-3 py-2 text-xs text-sky-100">
            <strong className="text-sky-300">Büyük Banka Amacı:</strong> {mission.mainPurpose}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {mission.stages.map((st) => (
              <div
                key={st.id}
                className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                  st.completed
                    ? 'border-emerald-400/50 bg-emerald-500/10'
                    : st.id === active.id
                      ? 'border-sky-400/50 bg-[#16233F]'
                      : 'border-white/10 bg-[#0D1528]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white">{st.title}</span>
                  <span
                    className={`font-mono font-bold text-[11px] whitespace-nowrap ${
                      st.completed ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {st.completed ? 'Tamamlandı' : `+${formatTRY(st.rewardCash)}`}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300">{st.subtitle}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {st.checks.map((c) => (
                    <span
                      key={c.id}
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                        c.met
                          ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/10 bg-[#090F1E] text-slate-400'
                      }`}
                    >
                      {c.met ? '✓ ' : ''}
                      {c.label}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
