import { useState } from 'react';
import { COMMERCE_CATALOG } from '../game/data';
import { formatTRY, getTradeResalePrice } from '../game/rules';
import type { CommerceCategory, GameState } from '../game/types';

interface CommerceDeskProps {
  state: GameState;
  onBuyTradeLot: (templateId: string) => void;
  onLeaseTradeAsset: (assetId: string) => void;
  onSellTradeAsset: (assetId: string) => void;
}

const CATEGORY_LABEL: Record<CommerceCategory, string> = {
  otomobil: 'Otomobil & Filo',
  petrol: 'Petrol & Akaryakıt',
  enerji_tarim: 'GES Enerji & Tarım',
};

export function CommerceDesk({
  state,
  onBuyTradeLot,
  onLeaseTradeAsset,
  onSellTradeAsset,
}: CommerceDeskProps) {
  const [filter, setFilter] = useState<'all' | CommerceCategory>('all');
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});

  const hasAutoHub = state.openedBranches.some(
    (b) => b.provinceId === 'bursa' || b.provinceId === 'kocaeli'
  );
  const hasPortHub = state.openedBranches.some(
    (b) =>
      b.provinceId === 'izmir' ||
      b.provinceId === 'mersin' ||
      b.provinceId === 'kocaeli'
  );

  const visibleCatalog =
    filter === 'all'
      ? COMMERCE_CATALOG
      : COMMERCE_CATALOG.filter((c) => c.category === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
        <div>
          <h2
            className="text-xl font-extrabold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Otomobil, Petrol, GES &amp; Tarım Ticareti
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
            Sıfır araç filoları, rafine motorin/bunker petrol kargoları, çatı güneş santralleri ve traktör lotları alıp talep yükseldiğinde kârla satın veya İcare filo kirası bağlayın.
          </p>
        </div>
        <span className="text-xs font-mono font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 rounded-lg px-2.5 py-1 tabular-nums whitespace-nowrap">
          Stoktaki Varlık: {state.tradeInventory.length} Lot
        </span>
      </div>

      {/* Live Sector Demand Multipliers */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="game-panel rounded-2xl border-sky-400/25 p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Otomobil &amp; Filo Talebi
          </div>
          <div className="flex items-baseline justify-between mt-1.5 gap-2">
            <span className="font-mono font-extrabold text-xl text-sky-300 tabular-nums">
              %{Math.round(state.autoDemandIndex * 100)}
            </span>
            <span className="text-[11px] font-semibold text-emerald-300 text-right">
              {hasAutoHub
                ? 'Bursa/Kocaeli -%8 Alış İndirimi Aktif'
                : 'Bursa/Kocaeli şubesi -%8 indirim sağlar'}
            </span>
          </div>
        </div>

        <div className="game-panel rounded-2xl border-amber-400/25 p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Petrol &amp; Akaryakıt Endeksi
          </div>
          <div className="flex items-baseline justify-between mt-1.5 gap-2">
            <span className="font-mono font-extrabold text-xl text-amber-300 tabular-nums">
              %{Math.round(state.oilDemandIndex * 100)}
            </span>
            <span className="text-[11px] font-semibold text-sky-300 text-right">
              {hasPortHub
                ? 'Liman Şubesi +%12 Satış Primi Aktif'
                : 'İzmir/Mersin/Kocaeli +%12 liman primi'}
            </span>
          </div>
        </div>

        <div className="game-panel rounded-2xl border-emerald-400/25 p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            GES Enerji &amp; Tarım Endeksi
          </div>
          <div className="flex items-baseline justify-between mt-1.5 gap-2">
            <span className="font-mono font-extrabold text-xl text-emerald-300 tabular-nums">
              %{Math.round(state.energyDemandIndex * 100)}
            </span>
            <span className="text-[11px] font-semibold text-emerald-300 text-right">
              Her alımda +4 Ulusal Temel Desteği
            </span>
          </div>
        </div>
      </div>

      {/* Owned Inventory */}
      {state.tradeInventory.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-base font-extrabold text-emerald-300">
            Banka Envanterindeki Ticari Varlıklar
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {state.tradeInventory.map((item) => {
              const liveResale = getTradeResalePrice(state, item);
              const expectedProfit = liveResale - item.costBasis;

              return (
                <article
                  key={item.id}
                  className="game-panel rounded-2xl border-emerald-400/40 bg-gradient-to-br from-[#0F2425] via-[#111D34] to-[#111A2E] overflow-hidden grid grid-cols-1 sm:grid-cols-[155px_1fr]"
                >
                  <div className="h-32 sm:h-auto bg-[#0B1222]">
                    {!failedImgs[item.id] ? (
                      <img
                        src={item.imagePath}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImgs((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-xs font-semibold text-emerald-300 p-2 text-center">
                        {CATEGORY_LABEL[item.category]}
                      </div>
                    )}
                  </div>

                  <div className="p-3.5 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-emerald-400">
                        <span>{CATEGORY_LABEL[item.category]}</span>
                        <span className="text-slate-300">{item.quantityLabel}</span>
                      </div>
                      <h4 className="text-sm font-extrabold text-white mt-0.5">
                        {item.title}
                      </h4>
                      <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums mt-2">
                        <span className="text-slate-300">
                          Maliyet: <strong className="text-white">{formatTRY(item.costBasis)}</strong>
                        </span>
                        <span className="text-emerald-300">
                          Güncel Satış: <strong>{formatTRY(liveResale)}</strong>
                        </span>
                        <span
                          className={
                            expectedProfit >= 0
                              ? 'text-emerald-400 font-bold'
                              : 'text-rose-400 font-bold'
                          }
                        >
                          ({expectedProfit >= 0 ? '+' : ''}
                          {formatTRY(expectedProfit)})
                        </span>
                      </div>
                      {item.isLeased && (
                        <div className="text-xs font-bold text-emerald-300 mt-1">
                          İcare Kirada: Her ay +{formatTRY(item.monthlyLeaseIncome)} pasif gelir
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {item.canLease && !item.isLeased && (
                        <button
                          type="button"
                          onClick={() => onLeaseTradeAsset(item.id)}
                          className="game-btn-3d px-3 py-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/15 text-emerald-200 text-xs font-bold hover:bg-emerald-500/25 cursor-pointer sm:whitespace-nowrap text-center"
                        >
                          İcare Kiraya Ver (+{formatTRY(item.monthlyLeaseIncome)}/ay)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSellTradeAsset(item.id)}
                        className="game-btn-3d px-3 py-1.5 rounded-xl bg-emerald-500 border-b-2 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer sm:whitespace-nowrap text-center"
                      >
                        Piyasa Fiyatından Sat ({formatTRY(liveResale)})
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0B1222] border border-white/10 rounded-xl w-full sm:w-fit">
        {(
          [
            ['all', 'Tüm Ticaret Fırsatları'],
            ['otomobil', 'Otomobil & Filo'],
            ['petrol', 'Petrol & Akaryakıt'],
            ['enerji_tarim', 'GES Enerji & Tarım'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
              filter === key
                ? 'bg-sky-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Purchase Catalog */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {visibleCatalog.map((tpl) => {
          const effectiveCost =
            tpl.category === 'otomobil' && hasAutoHub
              ? Math.round((tpl.buyCost * 0.92) / 1000) * 1000
              : tpl.buyCost;
          const currentResale = getTradeResalePrice(state, {
            category: tpl.category,
            baseResaleValue: tpl.baseResaleValue,
          });
          const marginPct = Math.round(
            ((currentResale - effectiveCost) / effectiveCost) * 100
          );

          return (
            <article
              key={tpl.id}
              className="game-panel game-card-lift rounded-2xl border-sky-400/20 hover:border-emerald-400/45 overflow-hidden grid grid-cols-1 sm:grid-cols-[180px_1fr]"
            >
              <div className="h-44 sm:h-auto bg-[#0B1222]">
                {!failedImgs[tpl.id] ? (
                  <img
                    src={tpl.imagePath}
                    alt={tpl.title}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImgs((prev) => ({ ...prev, [tpl.id]: true }))
                    }
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-xs text-slate-300">
                    {tpl.title}
                  </div>
                )}
              </div>

              <div className="p-4 flex flex-col justify-between gap-3 min-w-0">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-sky-300 font-bold mb-1">
                    <span>{CATEGORY_LABEL[tpl.category]}</span>
                    <span className="font-mono text-slate-400 whitespace-nowrap">{tpl.quantityLabel}</span>
                  </div>
                  <h3 className="text-base font-extrabold text-white mb-1">
                    {tpl.title}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed mb-3">
                    {tpl.description}
                  </p>

                  <div className="grid grid-cols-3 gap-3 border-t border-b border-white/10 py-2.5 text-xs">
                    <div className="min-w-0">
                      <div className="text-slate-400">Alış Bedeli</div>
                      <div className="font-mono font-bold text-white tabular-nums whitespace-nowrap">
                        {formatTRY(effectiveCost)}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-slate-400">Anlık Satış</div>
                      <div className="font-mono font-bold text-emerald-300 tabular-nums whitespace-nowrap">
                        {formatTRY(currentResale)}
                      </div>
                      <div className="font-mono text-[10px] font-bold text-emerald-400 tabular-nums">
                        ({marginPct >= 0 ? '+' : ''}%{marginPct} Marj)
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-slate-400">
                        {tpl.canLease ? 'Aylık Kira' : 'Risk Oranı'}
                      </div>
                      <div className="font-mono font-bold text-sky-300 tabular-nums whitespace-nowrap">
                        {tpl.canLease
                          ? `+${formatTRY(tpl.monthlyLeaseIncome)}`
                          : `%${tpl.riskPct} Risk`}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={state.cash < effectiveCost}
                  onClick={() => onBuyTradeLot(tpl.id)}
                  className="game-btn-3d w-full px-4 py-2.5 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer sm:whitespace-nowrap text-center"
                >
                  {state.cash < effectiveCost
                    ? `Yetersiz Bütçe (${formatTRY(effectiveCost)})`
                    : `Satın Al ve Stoka Ekle (${formatTRY(effectiveCost)})`}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
