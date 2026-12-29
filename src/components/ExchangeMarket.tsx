import { useState } from 'react';
import { Crown, Lock, RefreshCw } from 'lucide-react';
import { formatTRY, getPortfolioMarketValue } from '../game/rules';
import type { GameState, MarketAsset, MarketAssetGroup } from '../game/types';

interface ExchangeMarketProps {
  state: GameState;
  isPremium?: boolean;
  isLiveLoading?: boolean;
  onRefreshLiveMarket?: () => void;
  onTradeAsset: (assetId: string, side: 'buy' | 'sell', qty: number) => void;
  onRequestVipFeature?: (featureTitle: string, action: () => void) => void;
}

function ZigzagChart({ history, isUp }: { history: number[]; isUp: boolean }) {
  const safeHist = history.length >= 2 ? history : [1, 1];
  const min = Math.min(...safeHist);
  const max = Math.max(...safeHist);
  const span = Math.max(0.01, max - min);
  const width = 220;
  const height = 74;
  const padX = 8;
  const padY = 10;

  const coords = safeHist.map((val, idx) => {
    const x = padX + (idx / Math.max(1, safeHist.length - 1)) * (width - padX * 2);
    const y = height - padY - ((val - min) / span) * (height - padY * 2);
    return { x, y, val };
  });

  const polylinePoints = coords
    .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(' ');
  const areaPoints = `${padX},${height - padY} ${polylinePoints} ${
    width - padX
  },${height - padY}`;

  const firstY = coords[0].y;
  const strokeColor = isUp ? '#34D399' : '#FB7185';
  const fillColor = isUp ? '#10B981' : '#F43F5E';

  return (
    <div className="rounded-xl border border-white/10 bg-[#0A1120] p-2.5">
      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 tabular-nums mb-1">
        <span>
          Dip: {min.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ₺
        </span>
        <span>
          Zirve: {max.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ₺
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[74px]"
        aria-hidden="true"
      >
        {/* Horizontal dashed open-price reference */}
        <line
          x1={padX}
          y1={firstY}
          x2={width - padX}
          y2={firstY}
          stroke="#475569"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        {/* Area tint under zigzag */}
        <polygon points={areaPoints} fill={fillColor} fillOpacity="0.18" />
        {/* Main zigzag line */}
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polylinePoints}
        />
        {/* Vertex points showing peaks & troughs */}
        {coords.map((c, i) => (
          <circle
            key={i}
            cx={c.x}
            cy={c.y}
            r={i === coords.length - 1 ? 3.8 : 2}
            fill={i === coords.length - 1 ? strokeColor : '#0A1120'}
            stroke={strokeColor}
            strokeWidth="1.6"
          />
        ))}
      </svg>
    </div>
  );
}

function getDefaultQty(asset: MarketAsset): number {
  if (asset.group === 'Döviz') return 1000;
  if (asset.id === 'gold-gr') return 10;
  if (asset.group === 'Altın') return 2;
  if (asset.price < 100) return 500;
  return 50;
}

function getVipTechnicalSignal(asset: MarketAsset): {
  label: string;
  toneClass: string;
} {
  const hist = asset.history.length >= 2 ? asset.history : [asset.prevPrice, asset.price];
  const avg = hist.reduce((s, v) => s + v, 0) / hist.length;
  const ratio = avg > 0 ? (asset.price - avg) / avg : 0;
  if (ratio <= -0.012) {
    return {
      label: 'VIP Sinyal: Dip Alım Fırsatı',
      toneClass: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300',
    };
  }
  if (ratio >= 0.015) {
    return {
      label: 'VIP Sinyal: Kâr Realizasyonu',
      toneClass: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
    };
  }
  return {
    label: 'VIP Sinyal: Dengeli Birikim',
    toneClass: 'bg-sky-500/15 border-sky-400/40 text-sky-300',
  };
}

function AssetCard({
  asset,
  cash,
  showVipSignals,
  onTradeAsset,
}: {
  asset: MarketAsset;
  cash: number;
  showVipSignals: boolean;
  onTradeAsset: (assetId: string, side: 'buy' | 'sell', qty: number) => void;
}) {
  const [qty, setQty] = useState<number>(() => getDefaultQty(asset));

  const deltaPct =
    asset.prevPrice > 0
      ? ((asset.price - asset.prevPrice) / asset.prevPrice) * 100
      : 0;
  const isUp = deltaPct >= 0;
  const orderCost = Math.round(asset.price * qty);
  const positionValue = Math.round(asset.heldQty * asset.price);
  const unrealized =
    asset.heldQty > 0 ? Math.round((asset.price - asset.avgCost) * asset.heldQty) : 0;

  const maxAffordable = Math.max(1, Math.floor(cash / Math.max(1, asset.price)));

  return (
    <article className="game-panel game-card-lift rounded-2xl border-sky-400/20 hover:border-sky-400/45 p-4 flex flex-col justify-between gap-3">
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
              {asset.group}
            </div>
            <h3 className="text-base font-extrabold text-white">{asset.symbol}</h3>
            <div className="text-xs text-slate-400">{asset.name}</div>
          </div>

          <div className="text-right">
            <div className="font-mono font-bold text-base text-white tabular-nums whitespace-nowrap">
              {asset.price.toLocaleString('tr-TR', {
                minimumFractionDigits: asset.price < 100 ? 2 : 0,
                maximumFractionDigits: 2,
              })}{' '}
              ₺
            </div>
            <div
              className={`font-mono font-bold text-xs tabular-nums ${
                isUp ? 'text-emerald-300' : 'text-rose-400'
              }`}
            >
              {isUp ? '+' : ''}
              {deltaPct.toFixed(2)}%
            </div>
          </div>
        </div>

        <ZigzagChart history={asset.history} isUp={isUp} />

        {showVipSignals && (() => {
          const sig = getVipTechnicalSignal(asset);
          return (
            <div
              data-testid={`vip-signal-${asset.id}`}
              className={`mt-2.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1.5 ${sig.toneClass}`}
            >
              <Crown className="w-3 h-3 shrink-0" />
              <span>{sig.label}</span>
            </div>
          );
        })()}

        <div className="flex items-center justify-between text-xs text-slate-300 mt-2.5 pt-2 border-t border-white/10">
          <span>
            Eldeki:{' '}
            <strong className="font-mono text-white tabular-nums">
              {asset.heldQty.toLocaleString('tr-TR')} {asset.unitLabel}
            </strong>
          </span>
          {asset.heldQty > 0 && (
            <span className="font-mono tabular-nums whitespace-nowrap text-slate-200">
              {formatTRY(positionValue)}{' '}
              <span className={unrealized >= 0 ? 'text-emerald-300' : 'text-rose-400'}>
                ({unrealized >= 0 ? '+' : ''}
                {formatTRY(unrealized)})
              </span>
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <label
              htmlFor={`qty-${asset.id}`}
              className="text-xs font-medium text-slate-300 shrink-0"
            >
              Adet:
            </label>
            <input
              id={`qty-${asset.id}`}
              type="number"
              min={1}
              step={getDefaultQty(asset) >= 100 ? 50 : 1}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
              className="w-20 rounded-lg border border-white/15 bg-[#0B1222] px-2 py-1 font-mono text-xs font-bold text-white tabular-nums"
            />
          </div>
          <div className="flex items-center gap-1 text-[11px]">
            <button
              type="button"
              onClick={() => setQty(getDefaultQty(asset))}
              className="px-2 py-1 rounded-lg border border-white/15 bg-[#172340] hover:bg-[#1E2E52] text-slate-200 font-semibold cursor-pointer"
            >
              Varsayılan
            </button>
            <button
              type="button"
              onClick={() =>
                setQty(Math.max(1, Math.min(maxAffordable, getDefaultQty(asset) * 3)))
              }
              className="px-2 py-1 rounded-lg border border-white/15 bg-[#172340] hover:bg-[#1E2E52] text-sky-300 font-bold cursor-pointer"
            >
              x3
            </button>
          </div>
        </div>

        <div className="text-[11px] font-mono text-slate-400 tabular-nums">
          İşlem Tutarı: <strong className="text-white">{formatTRY(orderCost)}</strong>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={cash < orderCost}
            onClick={() => onTradeAsset(asset.id, 'buy', qty)}
            className="game-btn-3d px-3 py-2 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            Al ({qty} {asset.unitLabel})
          </button>
          <button
            type="button"
            disabled={asset.heldQty < qty}
            onClick={() => onTradeAsset(asset.id, 'sell', qty)}
            className="game-btn-3d px-3 py-2 rounded-xl border border-rose-400/35 border-b-4 border-b-rose-700/70 bg-rose-950/50 text-rose-200 text-xs font-bold hover:bg-rose-900/60 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            Sat ({qty} {asset.unitLabel})
          </button>
        </div>
      </div>
    </article>
  );
}

export function ExchangeMarket({
  state,
  isPremium = false,
  isLiveLoading = false,
  onRefreshLiveMarket,
  onTradeAsset,
  onRequestVipFeature,
}: ExchangeMarketProps) {
  const [groupFilter, setGroupFilter] = useState<'Tümü' | MarketAssetGroup>('Tümü');
  const [bannerErr, setBannerErr] = useState(false);
  const [showVipSignals, setShowVipSignals] = useState(false);
  const portfolioTotal = getPortfolioMarketValue(state);

  const visibleAssets =
    groupFilter === 'Tümü'
      ? state.marketAssets
      : state.marketAssets.filter((a) => a.group === groupFilter);

  const handleToggleVipSignals = () => {
    if (onRequestVipFeature) {
      onRequestVipFeature('Canlı Borsa VIP Sinyal Analizi', () =>
        setShowVipSignals((prev) => !prev)
      );
      return;
    }
    if (isPremium) {
      setShowVipSignals((prev) => !prev);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2
            className="text-xl font-extrabold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Online Borsa İstanbul, Döviz &amp; Altın Hazinesi
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
            Gerçek piyasa kurları ve zikzaklı BIST verileriyle işlem yapın; inşaat ve döviz talebiniz piyasayı hareketlendirir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="exchange-vip-signals-btn"
            onClick={handleToggleVipSignals}
            className={`game-btn-3d px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              isPremium && showVipSignals
                ? 'border-amber-400 bg-amber-400 text-slate-950'
                : 'border-amber-400/45 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
            }`}
          >
            {isPremium ? (
              <Crown className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            <span>
              {isPremium && showVipSignals
                ? 'VIP Sinyal Açık'
                : 'VIP Sinyal Analizi'}
            </span>
          </button>

          {onRefreshLiveMarket && (
            <button
              type="button"
              disabled={isLiveLoading}
              onClick={onRefreshLiveMarket}
              className="game-btn-3d px-3.5 py-2 rounded-xl border border-sky-400/35 bg-[#16233E] text-sky-200 text-xs font-bold hover:bg-[#1E2E52] disabled:opacity-50 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLiveLoading ? 'animate-spin' : ''}`}
              />
              <span>
                {isLiveLoading ? 'Fiyatlar Çekiliyor...' : 'Canlı Piyasa Yenile'}
              </span>
            </button>
          )}

          <div className="rounded-xl border border-emerald-400/30 bg-[#0B1222] px-4 py-2 text-right">
            <div className="text-[11px] font-medium text-slate-400">
              Toplam Portföy
            </div>
            <div className="font-mono font-bold text-sm sm:text-base text-emerald-300 tabular-nums whitespace-nowrap">
              {formatTRY(portfolioTotal)}
            </div>
          </div>
        </div>
      </div>

      {/* Gold Treasury & Online Quote Visual Strip */}
      <div className="game-panel rounded-2xl border-amber-400/30 overflow-hidden grid grid-cols-1 md:grid-cols-[210px_1fr]">
        <div className="h-28 md:h-auto bg-[#0B1222]">
          {!bannerErr ? (
            <img
              src="/src/assets/images/asset_gold_treasury_1795530940718.jpg"
              alt="Külçe altın ve hazine masası"
              referrerPolicy="no-referrer"
              onError={() => setBannerErr(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xs font-bold text-amber-300">
              Hazine Kasası
            </div>
          )}
        </div>
        <div className="p-3.5 sm:p-4 flex flex-col justify-center gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-amber-300">
              {state.isLiveMarketSynced
                ? 'Online Borsa & TCMB Kur Bağlantısı Aktif'
                : 'Hazine & Borsa İşlem Masası'}
            </span>
            <span className="font-mono text-[11px] font-bold text-emerald-300">
              {state.lastMarketSyncLabel ?? 'Gerçek bedel senkronizasyonu hazır'}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-200">
            <strong className="text-sky-300">Piyasa Nabzı:</strong> {state.marketSummaryNote}
          </p>
        </div>
      </div>

      {/* Interactive segmented filter */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#0B1222] border border-white/10 rounded-xl w-full sm:w-fit">
        {(['Tümü', 'Döviz', 'Altın', 'Petrol & Emtia', 'Borsa Hissesi'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setGroupFilter(tab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
              groupFilter === tab
                ? 'bg-sky-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {visibleAssets.map((asset) => (
          <AssetCard
            key={asset.id}
            asset={asset}
            cash={state.cash}
            showVipSignals={Boolean(isPremium && showVipSignals)}
            onTradeAsset={onTradeAsset}
          />
        ))}
      </div>
    </div>
  );
}
