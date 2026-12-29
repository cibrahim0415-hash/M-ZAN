import { Building2, Hammer, Landmark, TrendingUp, Truck } from 'lucide-react';
import {
  formatTRY,
  getPortfolioMarketValue,
  getTradeResalePrice,
} from '../game/rules';
import type {
  CustomerTenderOfferInput,
  DevelopmentDesign,
  GameState,
  PartnershipModel,
  TradeSubTab,
} from '../game/types';
import { CommerceDesk } from './CommerceDesk';
import { ExchangeMarket } from './ExchangeMarket';
import { PropertyMarket } from './PropertyMarket';
import { TenderHall } from './TenderHall';

interface TradeHubProps {
  state: GameState;
  activeSubTab: TradeSubTab;
  isPremium: boolean;
  isLiveLoading: boolean;
  onSelectSubTab: (subTab: TradeSubTab) => void;
  // CommerceDesk handlers
  onBuyTradeLot: (templateId: string) => void;
  onLeaseTradeAsset: (assetId: string) => void;
  onSellTradeAsset: (assetId: string) => void;
  // PropertyMarket handlers
  onRespondToBuyer: (
    propertyId: string,
    buyerId: string,
    action: 'accept' | 'counter_markup' | 'decline'
  ) => void;
  onDevelopLand: (propertyId: string, design: DevelopmentDesign) => void;
  onLeaseProperty: (propertyId: string) => void;
  onAccelerateConstruction: (propertyId: string) => void;
  onVipAccelerateConstruction: (propertyId: string) => void;
  onStartPropertyPartnership: (
    propertyId: string,
    model: 'ortaklik_musareke' | 'kar_zarar_mudarebe'
  ) => void;
  // TenderHall handlers
  onSubmitBid: (tenderId: string, bidAmount: number) => void;
  onSubmitCustomerOffer: (
    tenderId: string,
    input: CustomerTenderOfferInput
  ) => { ok: boolean; error?: string; createdApplicantId?: string };
  onStartCustomerPartnership: (
    tenderId: string,
    applicantId: string,
    model: PartnershipModel,
    customBankCapPct?: number
  ) => void;
  onSettleVenture: (ventureId: string) => void;
  onAccelerateVenture: (ventureId: string) => void;
  // ExchangeMarket handlers
  onRefreshLiveMarket: () => void;
  onTradeAsset: (assetId: string, side: 'buy' | 'sell', qty: number) => void;
  onRequestVipFeature: (featureName: string, action: () => void) => void;
}

export function TradeHub({
  state,
  activeSubTab,
  isPremium,
  isLiveLoading,
  onSelectSubTab,
  onBuyTradeLot,
  onLeaseTradeAsset,
  onSellTradeAsset,
  onRespondToBuyer,
  onDevelopLand,
  onLeaseProperty,
  onAccelerateConstruction,
  onVipAccelerateConstruction,
  onStartPropertyPartnership,
  onSubmitBid,
  onSubmitCustomerOffer,
  onStartCustomerPartnership,
  onSettleVenture,
  onAccelerateVenture,
  onRefreshLiveMarket,
  onTradeAsset,
  onRequestVipFeature,
}: TradeHubProps) {
  const tradeStockValue = state.tradeInventory.reduce(
    (acc, item) => acc + getTradeResalePrice(state, item),
    0
  );
  const portfolioValue = getPortfolioMarketValue(state);
  const activePropertiesCount = state.properties.filter((p) => !p.sold).length;
  const openTendersCount = state.tenders.filter((t) => t.status === 'open').length;
  const activeVenturesCount = (state.partnershipVentures ?? []).filter(
    (v) => v.status === 'aktif'
  ).length;

  const subTabs: Array<{
    id: TradeSubTab;
    label: string;
    shortMeta: string;
    icon: React.ReactNode;
    accent: 'emerald' | 'amber' | 'sky';
  }> = [
    {
      id: 'oto_petrol',
      label: 'Oto & Petrol',
      shortMeta: `${state.tradeInventory.length} lot`,
      icon: <Truck className="w-4 h-4 shrink-0" />,
      accent: 'emerald',
    },
    {
      id: 'insaat',
      label: 'İnşaat & Arsa',
      shortMeta: `${activePropertiesCount} mülk`,
      icon: <Hammer className="w-4 h-4 shrink-0" />,
      accent: 'amber',
    },
    {
      id: 'ihale',
      label: 'İhale & Ortaklık',
      shortMeta:
        activeVenturesCount > 0
          ? `${openTendersCount} açık · ${activeVenturesCount} ortak`
          : `${openTendersCount} açık`,
      icon: <Landmark className="w-4 h-4 shrink-0" />,
      accent: 'emerald',
    },
    {
      id: 'fon_borsa',
      label: 'Fon & Borsa',
      shortMeta: portfolioValue > 0 ? formatTRY(portfolioValue) : 'Canlı kur',
      icon: <TrendingUp className="w-4 h-4 shrink-0" />,
      accent: 'sky',
    },
  ];

  return (
    <div className="space-y-4" data-testid="trade-hub">
      {/* Unified Trade Header & Unboxed Summary Strip */}
      <section className="game-panel rounded-2xl p-3.5 sm:p-4 border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-white/10">
          <div className="min-w-0">
            <h1
              className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              <Building2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>Ticaret Merkezi</span>
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="whitespace-nowrap">Nakit {formatTRY(state.cash)}</span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="whitespace-nowrap">Emtia Stoku {formatTRY(tradeStockValue)}</span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="whitespace-nowrap">Borsa {formatTRY(portfolioValue)}</span>
            </p>
          </div>
        </div>

        {/* Clean 4-Way Segmented Sub-Tab Bar */}
        <div
          role="tablist"
          aria-label="Ticaret Bölümleri"
          className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-2"
        >
          {subTabs.map((tab) => {
            const active = activeSubTab === tab.id;
            const activeClass =
              tab.accent === 'sky'
                ? 'bg-sky-400 border-sky-300 text-slate-950 shadow-sm'
                : tab.accent === 'amber'
                  ? 'bg-amber-400 border-amber-300 text-slate-950 shadow-sm'
                  : 'bg-emerald-500 border-emerald-400 text-slate-950 shadow-sm';
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`trade-subtab-${tab.id}`}
                onClick={() => onSelectSubTab(tab.id)}
                className={`min-h-[46px] px-3 py-2 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition-all whitespace-nowrap overflow-hidden ${
                  active
                    ? activeClass
                    : 'bg-[#0C1427] border-white/10 text-slate-200 hover:bg-[#15223E] hover:border-white/25'
                }`}
              >
                <span className="shrink-0">{tab.icon}</span>
                <span className="flex flex-col leading-tight min-w-0">
                  <span className="text-xs font-extrabold truncate">
                    {tab.label}
                  </span>
                  <span
                    className={`text-[10px] font-mono tabular-nums truncate ${
                      active ? 'text-slate-900/80 font-bold' : 'text-slate-400'
                    }`}
                  >
                    {tab.shortMeta}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Sub-Desk Content */}
      <div key={activeSubTab} className="animate-tab-enter">
        {activeSubTab === 'oto_petrol' && (
          <CommerceDesk
            state={state}
            onBuyTradeLot={onBuyTradeLot}
            onLeaseTradeAsset={onLeaseTradeAsset}
            onSellTradeAsset={onSellTradeAsset}
          />
        )}
        {activeSubTab === 'insaat' && (
          <PropertyMarket
            state={state}
            isPremium={isPremium}
            onRespondToBuyer={onRespondToBuyer}
            onDevelopLand={onDevelopLand}
            onLeaseProperty={onLeaseProperty}
            onAccelerateConstruction={onAccelerateConstruction}
            onVipAccelerateConstruction={onVipAccelerateConstruction}
            onStartPropertyPartnership={onStartPropertyPartnership}
          />
        )}
        {activeSubTab === 'ihale' && (
          <TenderHall
            state={state}
            onSubmitBid={onSubmitBid}
            onSubmitCustomerOffer={onSubmitCustomerOffer}
            onStartCustomerPartnership={onStartCustomerPartnership}
            onSettleVenture={onSettleVenture}
            onAccelerateVenture={onAccelerateVenture}
          />
        )}
        {activeSubTab === 'fon_borsa' && (
          <ExchangeMarket
            state={state}
            isPremium={isPremium}
            isLiveLoading={isLiveLoading}
            onRefreshLiveMarket={onRefreshLiveMarket}
            onTradeAsset={onTradeAsset}
            onRequestVipFeature={onRequestVipFeature}
          />
        )}
      </div>
    </div>
  );
}
