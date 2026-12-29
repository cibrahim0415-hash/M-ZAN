import { useState } from 'react';
import { Crown, Lock } from 'lucide-react';
import {
  ACCELERATE_SHIFT_COST,
  formatTRY,
  getDesignCostAndOutput,
} from '../game/rules';
import type {
  AssetVisualType,
  BuildingDesignType,
  DevelopmentDesign,
  GameState,
  MaterialQuality,
  PropertyAsset,
} from '../game/types';

interface PropertyMarketProps {
  state: GameState;
  isPremium?: boolean;
  onRespondToBuyer: (
    propertyId: string,
    buyerId: string,
    action: 'accept' | 'counter_markup' | 'decline'
  ) => void;
  onDevelopLand: (propertyId: string, design: DevelopmentDesign) => void;
  onLeaseProperty: (propertyId: string) => void;
  onAccelerateConstruction: (propertyId: string) => void;
  onVipAccelerateConstruction?: (propertyId: string) => void;
  onStartPropertyPartnership?: (
    propertyId: string,
    model: 'ortaklik_musareke' | 'kar_zarar_mudarebe'
  ) => void;
}

const ASSET_IMG_MAP: Record<AssetVisualType, string> = {
  land: '/src/assets/images/asset_land_parcel_1795528256554.jpg',
  residential: '/src/assets/images/asset_building_residential_1795528256393.jpg',
  commercial: '/src/assets/images/asset_building_commercial_1795528256852.jpg',
  villa: '/src/assets/images/asset_villa_site_1795530062683.jpg',
};

function getConstructionImage(progressPct: number): string {
  if (progressPct < 45) {
    return '/src/assets/images/construction_foundation_1795530939941.jpg';
  }
  if (progressPct < 74) {
    return '/src/assets/images/construction_framing_1795530939416.jpg';
  }
  return '/src/assets/images/construction_finishing_1795530940158.jpg';
}

function PropertyImage({
  prop,
}: {
  prop: PropertyAsset;
}) {
  const [imgErr, setImgErr] = useState(false);
  const src =
    prop.turnsRemaining > 0
      ? getConstructionImage(prop.constructionProgressPct)
      : ASSET_IMG_MAP[prop.assetType];

  if (imgErr) {
    return (
      <div className="h-full w-full bg-[#0B1222] flex items-center justify-center text-xs font-semibold text-slate-300 p-3 text-center">
        {prop.name}
      </div>
    );
  }
  return (
    <div className="relative h-full w-full">
      <img
        src={src}
        alt={prop.name}
        referrerPolicy="no-referrer"
        onError={() => setImgErr(true)}
        className="h-full w-full object-cover"
      />
      {prop.turnsRemaining > 0 && (
        <div className="absolute bottom-2 left-2 right-2 rounded-lg bg-[#090E1C]/90 border border-amber-400/40 px-2.5 py-1.5 text-[11px] text-white flex items-center justify-between gap-2">
          <span className="font-bold text-amber-300 truncate">Şantiye Aktif</span>
          <span className="font-mono font-bold text-amber-200 tabular-nums">
            %{prop.constructionProgressPct}
          </span>
        </div>
      )}
    </div>
  );
}

function ConstructionSiteVisual({
  prop,
  cash,
  isPremium,
  onAccelerate,
  onVipAccelerate,
}: {
  prop: PropertyAsset;
  cash: number;
  isPremium: boolean;
  onAccelerate: (propertyId: string) => void;
  onVipAccelerate?: (propertyId: string) => void;
}) {
  const displayFloors = Math.max(2, Math.min(8, prop.floors || 4));
  const completedFloors = Math.max(
    1,
    Math.round((prop.constructionProgressPct / 100) * displayFloors)
  );

  return (
    <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-br from-[#23190B] via-[#171B2E] to-[#0E1629] p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wide text-amber-300">
            Müteahhit Şantiye Takibi · {prop.constructionStageLabel}
          </div>
          <div className="text-xs text-slate-300 mt-0.5 font-mono tabular-nums">
            Kalan Süre: <strong className="text-white">{prop.turnsRemaining} Ay</strong> / Toplam{' '}
            {prop.totalBuildTurns} Ay · İlerleme:{' '}
            <strong className="text-emerald-300">%{prop.constructionProgressPct}</strong>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={cash < ACCELERATE_SHIFT_COST}
            onClick={() => onAccelerate(prop.id)}
            className="game-btn-3d px-3 py-1.5 rounded-xl bg-sky-400 border-b-2 border-sky-600 text-slate-950 text-xs font-extrabold hover:bg-sky-300 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer sm:whitespace-nowrap text-center"
          >
            Ek Vardiya (-{formatTRY(ACCELERATE_SHIFT_COST)} · -1 Ay)
          </button>

          {onVipAccelerate && (
            <button
              type="button"
              data-testid={`property-vip-fast-btn-${prop.id}`}
              onClick={() => onVipAccelerate(prop.id)}
              className={`game-btn-3d px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer flex items-center gap-1.5 sm:whitespace-nowrap ${
                isPremium
                  ? 'border-amber-400 bg-amber-400/20 text-amber-200 hover:bg-amber-400/30'
                  : 'border-amber-400/40 bg-[#1B1F34] text-amber-200 hover:bg-amber-500/20'
              }`}
            >
              {isPremium ? (
                <Crown className="w-3.5 h-3.5 text-amber-300" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-amber-300" />
              )}
              <span>VIP Hızlı Tamamla</span>
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
          style={{ width: `${prop.constructionProgressPct}%` }}
        />
      </div>

      {/* Animated SVG Construction Elevation & Tower Crane */}
      <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-3 items-center pt-1">
        <svg
          viewBox="0 0 220 118"
          className="w-full h-24 rounded-xl border border-sky-400/25 bg-[#091124]"
          role="img"
          aria-label={`${prop.name} kat yükselme şantiye çizimi`}
        >
          {/* Blueprint Grid Lines */}
          <line x1="0" y1="30" x2="220" y2="30" stroke="#1E3A5F" strokeWidth="0.6" strokeDasharray="3 3" />
          <line x1="0" y1="65" x2="220" y2="65" stroke="#1E3A5F" strokeWidth="0.6" strokeDasharray="3 3" />
          {/* Ground & Excavation Pad */}
          <rect x="0" y="102" width="220" height="16" fill="#F59E0B" opacity="0.2" />
          <rect x="34" y="97" width="108" height="7" rx="1" fill="#475569" />

          {/* Tower Crane */}
          <rect x="164" y="18" width="5" height="84" fill="#F59E0B" />
          <line x1="164" y1="26" x2="169" y2="34" stroke="#B45309" strokeWidth="1.2" />
          <line x1="164" y1="42" x2="169" y2="50" stroke="#B45309" strokeWidth="1.2" />
          <line x1="164" y1="58" x2="169" y2="66" stroke="#B45309" strokeWidth="1.2" />
          <rect x="76" y="15" width="122" height="4.5" rx="1" fill="#FBBF24" />
          <rect x="186" y="19.5" width="12" height="7" fill="#64748B" />
          <line x1="166" y1="8" x2="96" y2="16" stroke="#D97706" strokeWidth="1.2" />
          <line x1="166" y1="8" x2="194" y2="16" stroke="#D97706" strokeWidth="1.2" />
          {/* Animated Crane Cable & Hook */}
          <g className="animate-crane-sway">
            <line x1="104" y1="19.5" x2="104" y2="40" stroke="#94A3B8" strokeWidth="1.4" strokeDasharray="2 1" />
            <rect x="97" y="40" width="14" height="5" rx="1" fill="#38BDF8" />
          </g>

          {/* Rising Floors */}
          {Array.from({ length: displayFloors }).map((_, i) => {
            const floorH = Math.min(11, Math.floor(66 / displayFloors));
            const y = 97 - (i + 1) * floorH;
            const isBuilt = i < completedFloors;
            return (
              <g key={i}>
                <rect
                  x="44"
                  y={y}
                  width="88"
                  height={floorH - 1}
                  fill={isBuilt ? '#1E293B' : 'none'}
                  stroke={isBuilt ? '#38BDF8' : '#475569'}
                  strokeWidth={isBuilt ? 1.3 : 1}
                  strokeDasharray={isBuilt ? undefined : '3 2'}
                />
                {isBuilt && (
                  <>
                    <rect x="52" y={y + 2} width="12" height={Math.max(3, floorH - 5)} fill="#38BDF8" opacity="0.85" />
                    <rect x="72" y={y + 2} width="12" height={Math.max(3, floorH - 5)} fill="#38BDF8" opacity="0.85" />
                    <rect x="92" y={y + 2} width="12" height={Math.max(3, floorH - 5)} fill="#38BDF8" opacity="0.85" />
                    <rect x="112" y={y + 2} width="12" height={Math.max(3, floorH - 5)} fill="#FBBF24" opacity="0.8" />
                  </>
                )}
              </g>
            );
          })}
        </svg>

        <div className="space-y-1.5 text-xs text-slate-200">
          <div className="flex items-center gap-2 font-bold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span>
              {completedFloors} / {displayFloors} Kat Kaba &amp; Taşıyıcı Sistem Tamamlandı
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-300">
            Dönem ilerledikçe inşaat bir üst aşamaya geçer; tamamlandığında müşteriler teklif sunar veya İcare ile kiraya verebilirsiniz.
          </p>
        </div>
      </div>
    </div>
  );
}

function LandDevelopmentPanel({
  prop,
  cash,
  onDevelopLand,
}: {
  prop: PropertyAsset;
  cash: number;
  onDevelopLand: (propertyId: string, design: DevelopmentDesign) => void;
}) {
  const [buildingType, setBuildingType] = useState<BuildingDesignType>('site');
  const [floors, setFloors] = useState<number>(5);
  const [unitsCount, setUnitsCount] = useState<number>(16);
  const [materialQuality, setMaterialQuality] =
    useState<MaterialQuality>('standart');
  const [katKarsiligi, setKatKarsiligi] = useState(false);

  const handleBuildingTypeChange = (nextType: BuildingDesignType) => {
    setBuildingType(nextType);
    if (nextType === 'villa') {
      setFloors(2);
      setUnitsCount(6);
    } else if (nextType === 'site') {
      setFloors(6);
      setUnitsCount(24);
    } else if (nextType === 'bina') {
      setFloors(5);
      setUnitsCount(14);
    } else {
      setFloors(8);
      setUnitsCount(20);
    }
  };

  const design: DevelopmentDesign = {
    buildingType,
    floors,
    unitsCount,
    materialQuality,
    katKarsiligi,
  };
  const plan = getDesignCostAndOutput(prop.estimatedValue, prop.areaSqm, design);

  return (
    <div className="rounded-2xl border border-sky-400/35 bg-[#0C162B] p-4 mb-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-sky-300">
          Müteahhit Proje Tasarımı ({prop.areaSqm.toLocaleString('tr-TR')} m² Arsa)
        </span>
        <span className="text-xs font-mono font-bold text-emerald-300 tabular-nums whitespace-nowrap">
          Süre: {plan.buildTurns} Ay · Tahmini Değer: {formatTRY(plan.newEstimatedValue)}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div>
          <label
            htmlFor={`btype-${prop.id}`}
            className="block text-slate-300 font-semibold mb-1"
          >
            Yapı Tipi
          </label>
          <select
            id={`btype-${prop.id}`}
            value={buildingType}
            onChange={(e) =>
              handleBuildingTypeChange(e.target.value as BuildingDesignType)
            }
            className="w-full rounded-xl border border-white/15 bg-[#091021] px-2.5 py-2 text-xs font-semibold text-white"
          >
            <option value="villa" className="bg-[#0B1222] text-white">Müstakil Villa Sitesi</option>
            <option value="site" className="bg-[#0B1222] text-white">Apartman Sitesi</option>
            <option value="bina" className="bg-[#0B1222] text-white">Tek Blok Bina</option>
            <option value="plaza" className="bg-[#0B1222] text-white">Ticari Plaza / İş Merkezi</option>
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor={`floors-${prop.id}`} className="text-slate-300 font-semibold">
              Kat Sayısı
            </label>
            <span className="font-mono font-bold text-sky-300 tabular-nums">
              {floors} Kat
            </span>
          </div>
          <input
            id={`floors-${prop.id}`}
            type="range"
            min={buildingType === 'villa' ? 1 : 2}
            max={buildingType === 'villa' ? 3 : 14}
            value={floors}
            onChange={(e) => setFloors(Number(e.target.value))}
            className="w-full accent-sky-400 cursor-pointer mt-1.5"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor={`units-${prop.id}`} className="text-slate-300 font-semibold">
              {buildingType === 'villa'
                ? 'Villa Sayısı'
                : buildingType === 'plaza'
                  ? 'Ofis Sayısı'
                  : 'Daire Sayısı'}
            </label>
            <span className="font-mono font-bold text-sky-300 tabular-nums">
              {unitsCount} Birim
            </span>
          </div>
          <input
            id={`units-${prop.id}`}
            type="range"
            min={buildingType === 'villa' ? 2 : 4}
            max={buildingType === 'villa' ? 18 : 64}
            step={buildingType === 'villa' ? 1 : 2}
            value={unitsCount}
            onChange={(e) => setUnitsCount(Number(e.target.value))}
            className="w-full accent-sky-400 cursor-pointer mt-1.5"
          />
        </div>

        <div>
          <label
            htmlFor={`mqual-${prop.id}`}
            className="block text-slate-300 font-semibold mb-1"
          >
            Malzeme Kalitesi
          </label>
          <select
            id={`mqual-${prop.id}`}
            value={materialQuality}
            onChange={(e) => setMaterialQuality(e.target.value as MaterialQuality)}
            className="w-full rounded-xl border border-white/15 bg-[#091021] px-2.5 py-2 text-xs font-semibold text-white"
          >
            <option value="standart" className="bg-[#0B1222] text-white">Standart TSE (%14 Risk)</option>
            <option value="deprem_guvenli" className="bg-[#0B1222] text-white">1. Sınıf Deprem Güvenli (%8 Risk)</option>
            <option value="ekonomik" className="bg-[#0B1222] text-white">Ekonomik Malzeme (%42 Risk)</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
        <label className="flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={katKarsiligi}
            onChange={(e) => setKatKarsiligi(e.target.checked)}
            className="accent-emerald-400 w-4 h-4"
          />
          <span>Kat Karşılığı Anlaşması (-%35 Maliyet)</span>
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-mono text-slate-300 tabular-nums">
            Öngörü: {plan.labelSuffix} · %{plan.riskPct} Risk
          </span>
          <button
            type="button"
            disabled={cash < plan.cashCost}
            onClick={() => onDevelopLand(prop.id, design)}
            className="game-btn-3d w-full sm:w-auto px-4 py-2 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer sm:whitespace-nowrap text-center"
          >
            {cash < plan.cashCost
              ? `Yetersiz Sermaye (${formatTRY(plan.cashCost)})`
              : `İnşaatı Başlat (${formatTRY(plan.cashCost)})`}
          </button>
        </div>
      </div>
    </div>
  );
}

export function PropertyMarket({
  state,
  isPremium = false,
  onRespondToBuyer,
  onDevelopLand,
  onLeaseProperty,
  onAccelerateConstruction,
  onVipAccelerateConstruction,
  onStartPropertyPartnership,
}: PropertyMarketProps) {
  const activeProps = state.properties.filter((p) => !p.sold);
  const soldProps = state.properties.filter((p) => p.sold);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
        <div>
          <h2
            className="text-xl font-extrabold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Müteahhit Şantiyeleri, Binalar &amp; Arsalar
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
            Arsaların üzerine villa, site, bina veya plaza tasarlayın; inşaat sürecini aşama aşama takip edip ek vardiya ile hızlandırın.
          </p>
        </div>
        <span className="text-xs font-mono font-bold text-sky-300 bg-sky-500/10 border border-sky-400/25 rounded-lg px-2.5 py-1 tabular-nums whitespace-nowrap">
          {activeProps.length} portföy · {soldProps.length} satılan
        </span>
      </div>

      {activeProps.length === 0 ? (
        <div className="game-panel rounded-2xl border-dashed border-white/20 p-8 text-center">
          <p className="text-sm font-medium text-slate-300">
            Portföyünüzde satışa açık bina veya arsa kalmadı. İhale Salonu sekmesinden yeni ihalelere teklif verebilirsiniz.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {activeProps.map((prop) => {
            const pendingBuyers = prop.buyers.filter((b) => b.status === 'pending');

            return (
              <article
                key={prop.id}
                className="game-panel rounded-2xl border-sky-400/25 overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-[240px_1fr]">
                  <div className="h-44 md:h-auto bg-[#0B1222]">
                    <PropertyImage prop={prop} />
                  </div>

                  <div className="p-4 sm:p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span className="text-sky-300 font-semibold">{prop.location}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {prop.assetType === 'land'
                              ? 'Arsa'
                              : prop.assetType === 'villa'
                                ? 'Villa Sitesi'
                                : prop.assetType === 'residential'
                                  ? 'Konut Projesi'
                                  : 'Ticari Plaza'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono font-bold text-white tabular-nums">
                            {prop.areaSqm.toLocaleString('tr-TR')} m²
                          </span>
                          {prop.unitsCount > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-sky-300 tabular-nums">
                                {prop.floors} Kat / {prop.unitsCount} Birim
                              </span>
                            </>
                          )}
                        </div>

                        <span
                          className={`text-xs font-bold tabular-nums whitespace-nowrap ${
                            prop.turnsRemaining > 0 ? 'text-amber-300' : 'text-emerald-300'
                          }`}
                        >
                          {prop.turnsRemaining > 0
                            ? `Şantiye (%${prop.constructionProgressPct} · ${prop.turnsRemaining} Ay Kaldı)`
                            : prop.isLeased
                              ? `Kirada · +${formatTRY(prop.monthlyRent)}/ay`
                              : `Satışa Hazır · ${pendingBuyers.length} Talip`}
                        </span>
                      </div>

                      <h3 className="text-lg font-extrabold text-white mb-2">
                        {prop.name}
                      </h3>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-t border-b border-white/10 py-3 mb-4">
                        <div>
                          <div className="text-slate-400">Banka Maliyeti</div>
                          <div className="font-mono font-bold text-sm text-white tabular-nums whitespace-nowrap">
                            {formatTRY(prop.costBasis)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Ekspertiz Değeri</div>
                          <div className="font-mono font-bold text-sm text-emerald-300 tabular-nums whitespace-nowrap">
                            {formatTRY(prop.estimatedValue)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Yapı / Risk Oranı</div>
                          <div className="font-mono font-bold text-sm text-sky-300 tabular-nums">
                            %{prop.riskPct} Risk
                          </div>
                        </div>
                        {prop.turnsRemaining === 0 && !prop.isLeased && (
                          <div className="col-span-2 sm:col-span-1 flex flex-wrap items-center justify-start sm:justify-end gap-1.5">
                            {prop.assetType !== 'land' && (
                              <button
                                type="button"
                                onClick={() => onLeaseProperty(prop.id)}
                                className="game-btn-3d px-3 py-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/15 text-emerald-200 text-xs font-bold hover:bg-emerald-500/25 cursor-pointer whitespace-nowrap"
                              >
                                İcare Kiraya Ver
                              </button>
                            )}
                            {onStartPropertyPartnership && (
                              <>
                                <button
                                  type="button"
                                  data-testid={`prop-musareke-${prop.id}`}
                                  onClick={() =>
                                    onStartPropertyPartnership(prop.id, 'ortaklik_musareke')
                                  }
                                  className="game-btn-3d px-2.5 py-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 text-sky-200 text-xs font-bold hover:bg-sky-500/25 cursor-pointer whitespace-nowrap"
                                >
                                  Müşareke Ortaklığı
                                </button>
                                <button
                                  type="button"
                                  data-testid={`prop-mudarebe-${prop.id}`}
                                  onClick={() =>
                                    onStartPropertyPartnership(prop.id, 'kar_zarar_mudarebe')
                                  }
                                  className="game-btn-3d px-2.5 py-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-200 text-xs font-bold hover:bg-amber-500/25 cursor-pointer whitespace-nowrap"
                                >
                                  Mudarebe Kâr-Zarar
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {prop.canDevelopBuilding && prop.turnsRemaining === 0 && (
                        <LandDevelopmentPanel
                          prop={prop}
                          cash={state.cash}
                          onDevelopLand={onDevelopLand}
                        />
                      )}
                    </div>

                    {prop.turnsRemaining > 0 ? (
                      <ConstructionSiteVisual
                        prop={prop}
                        cash={state.cash}
                        isPremium={isPremium}
                        onAccelerate={onAccelerateConstruction}
                        onVipAccelerate={onVipAccelerateConstruction}
                      />
                    ) : (
                      <div className="space-y-2.5">
                        <div className="text-xs font-bold text-slate-300">
                          Gelen Müşteri Teklifleri (Talipler)
                        </div>
                        {pendingBuyers.length === 0 ? (
                          <div className="text-xs text-slate-400">
                            {prop.isLeased
                              ? 'Mülk şu anda İcare kiralamasında aylık düzenli kira getirisi üretiyor.'
                              : 'Bu dönem tüm teklifler değerlendirildi. Sonraki ay yeni talipler gelecektir.'}
                          </div>
                        ) : (
                          <div className="divide-y divide-white/10 border border-white/10 rounded-xl bg-[#0B1222]">
                            {pendingBuyers.map((buyer) => {
                              const expectedProfit = buyer.offerAmount - prop.costBasis;
                              return (
                                <div
                                  key={buyer.id}
                                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                  <div>
                                    <div className="flex items-center gap-2 text-sm font-bold text-white">
                                      <span>{buyer.buyerName}</span>
                                      <span aria-hidden="true" className="text-slate-600">·</span>
                                      <span className="text-xs font-semibold text-sky-300">
                                        {buyer.paymentModel}
                                      </span>
                                    </div>
                                    <div className="text-xs text-slate-300 mt-0.5">
                                      {buyer.buyerProfile} · Teklif:{' '}
                                      <span className="font-mono font-bold text-white tabular-nums whitespace-nowrap">
                                        {formatTRY(buyer.offerAmount)}
                                      </span>{' '}
                                      <span className="whitespace-nowrap">
                                        (Kâr:{' '}
                                        <span className="font-mono font-bold text-emerald-300 tabular-nums">
                                          +{formatTRY(expectedProfit)}
                                        </span>
                                        )
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onRespondToBuyer(prop.id, buyer.id, 'accept')
                                      }
                                      className="game-btn-3d px-3 py-1.5 rounded-xl bg-emerald-500 border-b-2 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
                                    >
                                      Teklifi Kabul Et
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onRespondToBuyer(prop.id, buyer.id, 'counter_markup')
                                      }
                                      className="game-btn-3d px-2.5 py-1.5 rounded-xl border border-amber-400/45 bg-amber-950/50 text-amber-200 text-xs font-bold hover:bg-amber-900/60 cursor-pointer whitespace-nowrap"
                                    >
                                      +%14 Vade Farkı İste
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onRespondToBuyer(prop.id, buyer.id, 'decline')
                                      }
                                      className="game-btn-3d px-2.5 py-1.5 rounded-xl border border-white/15 bg-[#172340] text-slate-200 text-xs font-medium hover:bg-[#1E2E52] cursor-pointer whitespace-nowrap"
                                    >
                                      Reddet
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {soldProps.length > 0 && (
        <section className="pt-2">
          <h3 className="text-sm font-bold text-slate-300 mb-2">
            Satışı Tamamlanan Varlıklar
          </h3>
          <div className="game-panel rounded-2xl divide-y divide-white/10">
            {soldProps.map((sp) => (
              <div
                key={sp.id}
                className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs"
              >
                <span className="font-medium text-white">
                  {sp.name} · {sp.location} · {sp.areaSqm.toLocaleString('tr-TR')} m²
                </span>
                <span className="font-mono font-bold text-emerald-300 tabular-nums whitespace-nowrap">
                  Satış: {formatTRY(sp.soldPrice ?? sp.estimatedValue)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
