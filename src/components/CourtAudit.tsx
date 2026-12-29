import { useState } from 'react';
import { formatBankDate, formatTRY, LEGAL_DEFENSE_FEE } from '../game/rules';
import type { GameState } from '../game/types';

interface CourtAuditProps {
  state: GameState;
  onResolveLawsuit: (
    lawsuitId: string,
    strategy: 'settle' | 'defend' | 'delay'
  ) => void;
}

export function CourtAudit({ state, onResolveLawsuit }: CourtAuditProps) {
  const [bannerErr, setBannerErr] = useState(false);
  const activeLawsuits = state.lawsuits.filter((l) => l.status === 'active');
  const closedLawsuits = state.lawsuits.filter((l) => l.status !== 'active');

  return (
    <div className="space-y-6">
      {/* Courtroom & Audit Banner */}
      <section className="game-panel rounded-2xl border-rose-400/35 overflow-hidden grid grid-cols-1 md:grid-cols-[240px_1fr]">
        <div className="relative h-32 sm:h-40 md:h-auto bg-[#0B1222]">
          {!bannerErr ? (
            <img
              src="/src/assets/images/game_desk_court_gavel_1795795291378.jpg"
              alt="Ticaret mahkemesi ve hukuk denetimi"
              referrerPolicy="no-referrer"
              onError={() => setBannerErr(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xs font-bold text-rose-300">
              Mahkeme &amp; Hukuk Masası
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#111A2E]/65 pointer-events-none" />
        </div>

        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
              Ticaret Mahkemesi · BDDK &amp; Müşteri Hakları
            </div>
            <h2
              className="text-lg sm:text-xl font-extrabold text-white mt-0.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Müşteri Davaları &amp; Mahkeme Masası
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Tekrarlayan fahiş vade farkı, kâr payı kısıntısı veya ayıplı malzeme durumlarında müşteriler bankaya dava açar.
            </p>
          </div>
          <span
            className={`text-xs font-mono font-bold px-3 py-1.5 rounded-xl border tabular-nums whitespace-nowrap shrink-0 self-start sm:self-auto ${
              activeLawsuits.length > 0
                ? 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
            }`}
          >
            {activeLawsuits.length} aktif dava
          </span>
        </div>
      </section>

      {/* Active Customer Lawsuits */}
      <section>
        {activeLawsuits.length === 0 ? (
          <div className="game-panel rounded-2xl border-emerald-400/35 bg-gradient-to-br from-[#0F2424] to-[#111A2E] p-6 text-center">
            <p className="text-sm font-bold text-emerald-300">
              Şu anda bankanız aleyhine açılmış aktif bir müşteri davası bulunmuyor.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {activeLawsuits.map((law) => {
              const settlementCost = Math.round(law.claimAmount * 0.6);
              return (
                <article
                  key={law.id}
                  className="game-panel rounded-2xl border-rose-400/45 bg-gradient-to-br from-[#23101B] via-[#15182B] to-[#111A2E] p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-rose-300 mb-1">
                    <span className="font-bold">{law.reason}</span>
                    <span className="font-mono font-bold tabular-nums bg-rose-500/15 border border-rose-400/30 rounded-lg px-2 py-0.5">
                      Kalan Süre: {law.turnsLeft} Dönem
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold text-white mb-1">
                    Davacı: {law.plaintiffName}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed mb-4">
                    {law.summary}
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 border-t border-b border-white/10 py-3 mb-4 text-xs">
                    <div className="rounded-xl bg-[#0B1222] border border-white/10 p-2.5">
                      <div className="text-slate-400">Talep Edilen Tazminat</div>
                      <div className="font-mono font-bold text-sm text-rose-400 tabular-nums whitespace-nowrap mt-0.5">
                        {formatTRY(law.claimAmount)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#0B1222] border border-white/10 p-2.5">
                      <div className="text-slate-400">Uzlaşma Bedeli (%60)</div>
                      <div className="font-mono font-bold text-sm text-emerald-300 tabular-nums whitespace-nowrap mt-0.5">
                        {formatTRY(settlementCost)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#0B1222] border border-white/10 p-2.5">
                      <div className="text-slate-400">Savunma Vekalet Ücreti</div>
                      <div className="font-mono font-bold text-sm text-sky-300 tabular-nums whitespace-nowrap mt-0.5">
                        {formatTRY(LEGAL_DEFENSE_FEE)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onResolveLawsuit(law.id, 'settle')}
                      className="game-btn-3d px-4 py-2 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer sm:whitespace-nowrap text-center"
                    >
                      Uzlaş ve Tazminat Öde ({formatTRY(settlementCost)})
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveLawsuit(law.id, 'defend')}
                      className="game-btn-3d px-3.5 py-2 rounded-xl border border-sky-400/35 border-b-4 border-b-sky-700/60 bg-[#172340] text-sky-100 text-xs font-bold hover:bg-[#1E2E52] cursor-pointer sm:whitespace-nowrap text-center"
                    >
                      Mahkemede Savun ({formatTRY(LEGAL_DEFENSE_FEE)})
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveLawsuit(law.id, 'delay')}
                      className="game-btn-3d px-3.5 py-2 rounded-xl border border-rose-400/45 border-b-4 border-b-rose-700/70 bg-rose-950/50 text-rose-200 text-xs font-bold hover:bg-rose-900/60 cursor-pointer sm:whitespace-nowrap text-center"
                    >
                      İtiraz / Ertele (+1 Gün)
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* National Foundation Penalties */}
      <section>
        <h2
          className="text-xl font-extrabold text-white mb-2.5"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Ulusal Temel Cezaları &amp; BDDK Denetim Kayıtları
        </h2>

        {state.penalties.length === 0 ? (
          <div className="game-panel rounded-2xl p-5 text-xs sm:text-sm text-slate-300">
            Henüz Ulusal Temel ihlali veya düzenleyici kurum cezası kaydı bulunmuyor. İlkelere bağlı kalın.
          </div>
        ) : (
          <div className="game-panel rounded-2xl border-rose-400/35 divide-y divide-white/10">
            {state.penalties.map((pen) => (
              <div
                key={pen.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-bold text-rose-300">
                    {formatBankDate(pen.month)} · {pen.authority}
                  </div>
                  <div className="text-sm font-semibold text-white mt-0.5">
                    {pen.reason}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono font-bold text-sm text-rose-400 tabular-nums whitespace-nowrap">
                    -{formatTRY(pen.fineAmount)}
                  </div>
                  <div className="font-mono text-xs text-amber-300 tabular-nums">
                    Ulusal Temel {pen.nationalImpact}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Closed Lawsuits Archive */}
      {closedLawsuits.length > 0 && (
        <section>
          <h3 className="text-sm font-bold text-slate-300 mb-2">
            Sonuçlanan Davalar
          </h3>
          <div className="game-panel rounded-2xl divide-y divide-white/10">
            {closedLawsuits.map((cl) => (
              <div
                key={cl.id}
                className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs"
              >
                <span className="text-slate-200">
                  {cl.plaintiffName} · {cl.reason}
                </span>
                <span
                  className={`font-bold ${
                    cl.status === 'won' || cl.status === 'settled'
                      ? 'text-emerald-300'
                      : 'text-rose-400'
                  }`}
                >
                  {cl.status === 'won'
                    ? 'Kazanıldı'
                    : cl.status === 'settled'
                      ? 'Uzlaşıldı'
                      : 'Kaybedildi'}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
