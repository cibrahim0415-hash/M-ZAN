import { useState } from 'react';
import { ACADEMY_QUIZ } from '../game/data';
import {
  calculateRequestRiskPct,
  formatBankDate,
  formatTRY,
  getBankRiskMetrics,
} from '../game/rules';
import type {
  GameState,
  PoolShareMode,
  RequestCategory,
  TradeRequest,
} from '../game/types';

interface CustomerDeskProps {
  state: GameState;
  onDecideRequest: (
    requestId: string,
    decision: 'approve_fair' | 'approve_greedy' | 'reject'
  ) => void;
  onDistributePool: (mode: PoolShareMode) => void;
  onResolveEvent: (choiceId: string) => void;
  onAnswerAcademy: (questionId: string, selectedIdx: number) => void;
}

function getCategoryLabel(cat: TradeRequest['category']): string {
  switch (cat) {
    case 'murabaha':
      return 'Murabaha Ticaret Finansmanı';
    case 'icare':
      return 'İcare Finansal Kiralama';
    case 'katilma':
      return 'Mudarebe Katılma Fonu';
    case 'istisna':
      return 'İstisna Üretim Sözleşmesi';
    case 'trap':
      return 'Şüpheli / Özel Finansman Talebi';
  }
}

export function CustomerDesk({
  state,
  onDecideRequest,
  onDistributePool,
  onResolveEvent,
  onAnswerAcademy,
}: CustomerDeskProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | RequestCategory>('all');
  const [bannerErr, setBannerErr] = useState(false);
  const pendingCount = state.requests.filter((r) => !r.resolved).length;
  const nextQuestion =
    ACADEMY_QUIZ.find((q) => !state.answeredQuizIds.includes(q.id)) ?? null;
  const riskMetrics = getBankRiskMetrics(state);
  const magnitudePct = Math.round((riskMetrics.riskMagnitudeScore / 60) * 100);

  const visibleRequests =
    categoryFilter === 'all'
      ? state.requests
      : state.requests.filter((r) => r.category === categoryFilter);

  return (
    <div className="space-y-6">
      {/* Reel Ticaret & Murabaha Vitrini */}
      <section className="game-panel rounded-2xl border-emerald-400/30 overflow-hidden grid grid-cols-1 md:grid-cols-[230px_1fr]">
        <div className="relative h-32 md:h-auto bg-[#0B1222]">
          {!bannerErr ? (
            <img
              src="/src/assets/images/asset_industrial_factory_1795530941285.jpg"
              alt="Reel sanayi üretimi ve Murabaha finansmanı"
              referrerPolicy="no-referrer"
              onError={() => setBannerErr(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xs font-semibold text-emerald-300">
              Murabaha Finansman Masası
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#090E1C]/20 via-transparent to-[#111A2E]/60 pointer-events-none" />
        </div>
        <div className="p-4 sm:p-5 flex flex-col justify-center">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            Faizsiz Bankacılık Masası · Reel Varlık Temelli Ticaret
          </div>
          <h2
            className="text-lg sm:text-xl font-extrabold text-white mt-0.5"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Müşteri Finansman Dosyaları &amp; Katılma Havuzu
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
            Bankanız paraya faiz işletmez; malı veya makineyi peşin alıp müşteriye vadeli satar (Murabaha). Her işlemdeki risk oranını (%) inceleyip hayali fatura tuzaklarını reddedin.
          </p>
        </div>
      </section>

      {/* Dynamic Şantiye & Piyasa Event */}
      {state.activeEvent && (
        <section className="game-panel rounded-2xl border-amber-400/45 bg-gradient-to-br from-[#23190B] via-[#171B2E] to-[#111A2E] p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300 font-bold mb-1">
            <span>{state.activeEvent.category}</span>
            <span aria-hidden="true">·</span>
            <span>{formatBankDate(state.day ?? state.month)} Gündemi</span>
          </div>
          <h2
            className="text-lg font-extrabold text-white mb-1.5"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {state.activeEvent.title}
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed mb-4">
            {state.activeEvent.description}
          </p>

          {state.activeEvent.resolved ? (
            <div className="text-xs font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded-xl px-3.5 py-2 inline-block">
              Karar Uygulandı: {state.activeEvent.chosenSummary}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              {state.activeEvent.choices.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onResolveEvent(ch.id)}
                  className="game-btn-3d px-4 py-2 rounded-xl border border-amber-400/50 border-b-4 border-b-amber-600/80 bg-[#1A243B] text-amber-100 text-xs font-bold hover:bg-amber-500/20 cursor-pointer"
                >
                  {ch.label}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Mudarebe Katılma Havuzu & 4-Kolon Banka Risk Paneli */}
      <section className="game-panel rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2
              className="text-lg font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Katılma Havuzu Kâr Paylaşımı (Mudarebe)
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Mevcut Havuz:{' '}
              <span className="font-mono font-bold text-emerald-300 tabular-nums whitespace-nowrap">
                {formatTRY(state.depositPool)}
              </span>{' '}
              · Piyasa İklimi:{' '}
              <span className="font-semibold text-sky-300">{state.marketClimate}</span>
              {' '}· Uyarı Sınırı:{' '}
              <span className="font-mono font-semibold text-amber-300 tabular-nums">
                {state.greedWarnings}/3
              </span>
            </p>
          </div>

          {state.poolDistributedThisMonth ? (
            <div className="text-xs font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/35 px-3.5 py-2 rounded-xl sm:whitespace-nowrap">
              Bu dönemin kâr payı dağıtıldı
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onDistributePool('generous')}
                className="game-btn-3d px-3.5 py-2 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer sm:whitespace-nowrap text-center"
              >
                Cömert Paylaşım (85/15)
              </button>
              <button
                type="button"
                onClick={() => onDistributePool('balanced')}
                className="game-btn-3d px-3.5 py-2 rounded-xl border border-sky-400/35 border-b-4 border-b-sky-600/60 bg-[#16223D] text-sky-100 text-xs font-bold hover:bg-[#1E2E52] cursor-pointer sm:whitespace-nowrap text-center"
              >
                Dengeli (75/25)
              </button>
              <button
                type="button"
                onClick={() => onDistributePool('skim')}
                className="game-btn-3d px-3.5 py-2 rounded-xl border border-rose-400/45 border-b-4 border-b-rose-700/70 bg-rose-950/60 text-rose-200 text-xs font-bold hover:bg-rose-900/70 cursor-pointer sm:whitespace-nowrap text-center"
              >
                Payı Kıs (45/55 · Uyarı Riskli)
              </button>
            </div>
          )}
        </div>

        {/* 4 Crisp Percentage Risk Gauges */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-white/10">
          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Memnuniyetsizlik</span>
              <strong className="font-mono text-white tabular-nums">
                %{riskMetrics.dissatisfactionPct}
              </strong>
            </div>
            <div className="mt-2 h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  riskMetrics.dissatisfactionPct >= 45 ? 'bg-rose-500' : 'bg-emerald-400'
                }`}
                style={{ width: `${riskMetrics.dissatisfactionPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>İşlem Risk Oranı</span>
              <strong className="font-mono text-sky-300 tabular-nums">
                %{magnitudePct}
              </strong>
            </div>
            <div className="mt-2 h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  magnitudePct >= 60 ? 'bg-amber-400' : 'bg-sky-400'
                }`}
                style={{ width: `${magnitudePct}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Dava Eşiği Baskısı</span>
              <strong
                className={`font-mono tabular-nums ${
                  riskMetrics.lawsuitPressurePct >= 60 ? 'text-rose-400' : 'text-amber-300'
                }`}
              >
                %{riskMetrics.lawsuitPressurePct} / %75
              </strong>
            </div>
            <div className="mt-2 h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  riskMetrics.lawsuitPressurePct >= 60 ? 'bg-rose-500' : 'bg-amber-400'
                }`}
                style={{ width: `${Math.min(100, riskMetrics.lawsuitPressurePct)}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Banka Genel Riski</span>
              <strong className="font-mono text-emerald-300 tabular-nums">
                %{riskMetrics.overallRiskPct} · {riskMetrics.riskLevelLabel.split(' ')[0]}
              </strong>
            </div>
            <div className="mt-2 h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  riskMetrics.overallRiskPct >= 68
                    ? 'bg-rose-500'
                    : riskMetrics.overallRiskPct >= 45
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                }`}
                style={{ width: `${riskMetrics.overallRiskPct}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Incoming Customer Trade Requests with Category Filters */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              className="text-xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Müşteri Finansman Talepleri
            </h2>
            <span className="text-xs text-slate-400 tabular-nums">
              {pendingCount} bekleyen dosya · Yüzde risk değerlendirmeli ticaret onayları
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B1222] border border-white/10 rounded-xl">
            {(
              [
                ['all', 'Tümü'],
                ['murabaha', 'Murabaha'],
                ['icare', 'İcare'],
                ['katilma', 'Katılma'],
                ['trap', 'Şüpheli'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategoryFilter(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  categoryFilter === key
                    ? 'bg-sky-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {visibleRequests.map((req) => {
            const isKatilma = req.category === 'katilma';
            const riskPct = isKatilma
              ? 4
              : calculateRequestRiskPct(req, state.initialCapital);
            const fairMarginPct = isKatilma
              ? 0
              : Math.round((req.fairProfit / Math.max(1, req.amount)) * 100);
            const greedyMarginPct = isKatilma
              ? 0
              : Math.round((req.greedyProfit / Math.max(1, req.amount)) * 100);

            return (
              <article
                key={req.id}
                className={`game-panel rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 ${
                  req.resolved
                    ? 'opacity-70 border-white/10'
                    : 'game-card-lift border-sky-400/25 hover:border-emerald-400/45'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-emerald-400">
                        {getCategoryLabel(req.category)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-300">{req.sector}</span>
                    </div>
                    <span
                      className={`font-mono font-bold tabular-nums px-2 py-0.5 rounded-md border ${
                        riskPct >= 28
                          ? 'bg-rose-500/15 border-rose-400/35 text-rose-300'
                          : riskPct >= 18
                            ? 'bg-amber-500/15 border-amber-400/35 text-amber-300'
                            : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                      }`}
                    >
                      İşlem Riski: %{riskPct}
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold text-white mb-1">
                    {req.title}
                  </h3>
                  <p className="text-xs font-medium text-sky-300/90 mb-2">
                    Başvuran: {req.customerName} · Konu: {req.assetSubject}
                  </p>

                  <p className="text-sm text-slate-300 leading-relaxed mb-3">
                    {req.description}
                  </p>

                  {/* Principle & Audit Notes Side-by-Side on Larger Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
                    <div className="text-xs rounded-xl px-3 py-2.5 bg-sky-500/10 border border-sky-400/25 text-sky-200">
                      <strong className="text-sky-300">Katılım İlkesi:</strong> {req.principleLesson}
                    </div>

                    <div
                      className={`text-xs rounded-xl px-3 py-2.5 border ${
                        req.isTrap
                          ? 'bg-amber-500/10 border-amber-400/35 text-amber-200'
                          : 'bg-[#0B1222] border-white/10 text-slate-300'
                      }`}
                    >
                      <strong className={req.isTrap ? 'text-amber-300' : 'text-white'}>
                        Denetim Notu:
                      </strong>{' '}
                      {req.clueText}
                    </div>
                  </div>

                  {/* 4-Column Financial & Percentage Risk Matrix */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 border-t border-b border-white/10 py-3 text-xs">
                    <div>
                      <div className="text-slate-400">
                        {isKatilma ? 'Fon Girişi' : 'Finansman'}
                      </div>
                      <div className="font-mono font-bold text-sm text-white tabular-nums whitespace-nowrap">
                        {formatTRY(req.amount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Adil Kâr</div>
                      <div className="font-mono font-bold text-sm text-emerald-300 tabular-nums whitespace-nowrap">
                        {isKatilma ? 'Havuz Payı' : `+${formatTRY(req.fairProfit)}`}
                      </div>
                      {!isKatilma && (
                        <div className="text-[10px] font-mono text-emerald-400">
                          +%{fairMarginPct} Marj
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="text-slate-400">Yüksek Marj</div>
                      <div className="font-mono font-bold text-sm text-amber-300 tabular-nums whitespace-nowrap">
                        {isKatilma ? '—' : `+${formatTRY(req.greedyProfit)}`}
                      </div>
                      {!isKatilma && (
                        <div className="text-[10px] font-mono text-amber-400">
                          +%{greedyMarginPct} Marj
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="text-slate-400">Risk Oranı</div>
                      <div
                        className={`font-mono font-bold text-sm tabular-nums whitespace-nowrap ${
                          riskPct >= 28
                            ? 'text-rose-400'
                            : riskPct >= 18
                              ? 'text-amber-300'
                              : 'text-emerald-300'
                        }`}
                      >
                        %{riskPct} Risk
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full ${
                            riskPct >= 28
                              ? 'bg-rose-500'
                              : riskPct >= 18
                                ? 'bg-amber-400'
                                : 'bg-emerald-400'
                          }`}
                          style={{ width: `${Math.min(100, riskPct * 2)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {req.resolved ? (
                  <div className="text-xs font-semibold text-emerald-300 bg-[#0B1222] border border-white/10 rounded-xl px-3 py-2">
                    Sonuç: {req.outcomeText}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onDecideRequest(req.id, 'approve_fair')}
                      className="game-btn-3d px-4 py-2 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer sm:whitespace-nowrap text-center"
                    >
                      {isKatilma ? 'Katılma Hesabı Aç' : 'Adil Kârla Onayla'}
                    </button>

                    {!isKatilma && (
                      <button
                        type="button"
                        onClick={() => onDecideRequest(req.id, 'approve_greedy')}
                        className="game-btn-3d px-3.5 py-2 rounded-xl border border-amber-400/50 border-b-4 border-b-amber-700/70 bg-amber-950/50 text-amber-200 text-xs font-bold hover:bg-amber-900/60 cursor-pointer sm:whitespace-nowrap text-center"
                      >
                        Yüksek Marjla Onayla (%{riskPct} Risk)
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDecideRequest(req.id, 'reject')}
                      className="game-btn-3d px-3.5 py-2 rounded-xl border border-white/15 border-b-4 border-b-slate-900 bg-[#172340] text-slate-200 text-xs font-semibold hover:bg-[#1E2E52] cursor-pointer sm:whitespace-nowrap text-center"
                    >
                      Reddet
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Katılım Bankacılığı İlkeleri Akademisi Mini Quiz */}
      <section className="game-panel rounded-2xl border-sky-400/35 bg-gradient-to-br from-[#0F1E3A] via-[#121D36] to-[#111A2E] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h2
            className="text-lg font-extrabold text-sky-300"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Katılım Bankacılığı Akademisi
          </h2>
          <span className="text-xs font-mono font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded-lg px-2.5 py-1 tabular-nums">
            {state.answeredQuizIds.length} / {ACADEMY_QUIZ.length} Tamamlandı
          </span>
        </div>

        {nextQuestion ? (
          <div>
            <div className="text-xs font-bold text-amber-300 mb-1">
              Konu: {nextQuestion.topic} · Doğru Yanıt Ödülü: +₺65.000 Teşvik
            </div>
            <p className="text-sm font-bold text-white mb-3">
              {nextQuestion.question}
            </p>
            <div className="space-y-2">
              {nextQuestion.options.map((opt, idx) => (
                <button
                  key={`${nextQuestion.id}-${idx}`}
                  type="button"
                  onClick={() => onAnswerAcademy(nextQuestion.id, idx)}
                  className="game-btn-3d w-full text-left px-4 py-2.5 rounded-xl border border-sky-400/25 border-b-2 bg-[#0B1222] text-xs sm:text-sm font-medium text-slate-100 hover:border-sky-400 hover:bg-[#172546] cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-xs sm:text-sm text-sky-200">
            Tüm Katılım Bankacılığı ilkeleri sorularını tamamladınız! Rehber penceresinden kuralları dilediğiniz zaman inceleyebilirsiniz.
          </p>
        )}
      </section>
    </div>
  );
}
