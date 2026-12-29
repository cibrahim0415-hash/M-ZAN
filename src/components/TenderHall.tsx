import { useMemo, useState } from 'react';
import {
  computeModelScenarioComparison,
  computePartnershipSettlementPreview,
  formatTRY,
  getPartnershipModelLabel,
  previewPartnershipTerms,
} from '../game/rules';
import type {
  AssetVisualType,
  CustomerTenderOfferInput,
  GameState,
  PartnershipModel,
  PartnershipVenture,
  Tender,
} from '../game/types';

interface TenderHallProps {
  state: GameState;
  onSubmitBid: (tenderId: string, bidAmount: number) => void;
  onSubmitCustomerOffer: (
    tenderId: string,
    input: CustomerTenderOfferInput
  ) => { ok: boolean; error?: string; createdApplicantId?: string };
  onStartCustomerPartnership: (
    tenderId: string,
    applicantId: string,
    selectedModel: PartnershipModel,
    customBankSharePct?: number
  ) => void;
  onSettleVenture: (ventureId: string) => void;
  onAccelerateVenture: (ventureId: string) => void;
}

type TenderFilter = 'all' | 'land' | 'building' | 'ortaklik_musareke' | 'kar_zarar_mudarebe';
type BidSortMode = 'highest_offer' | 'lowest_risk';

const ASSET_IMG_MAP: Record<AssetVisualType, string> = {
  land: '/src/assets/images/asset_land_parcel_1795528256554.jpg',
  residential: '/src/assets/images/asset_building_residential_1795528256393.jpg',
  commercial: '/src/assets/images/asset_building_commercial_1795528256852.jpg',
  villa: '/src/assets/images/asset_villa_site_1795530062683.jpg',
};

const PARTNERSHIP_MODELS: Array<{
  id: PartnershipModel;
  shortLabel: string;
}> = [
  { id: 'ortaklik_musareke', shortLabel: 'Müşareke (Ortaklık)' },
  { id: 'kar_zarar_mudarebe', shortLabel: 'Mudarebe (Kâr-Zarar)' },
  { id: 'ticari_murabaha', shortLabel: 'Murabaha (Mal Devri)' },
];

const TENDER_FILTERS: Array<{ id: TenderFilter; label: string }> = [
  { id: 'all', label: 'Tümü' },
  { id: 'land', label: 'Arsalar' },
  { id: 'building', label: 'Binalar & Projeler' },
  { id: 'ortaklik_musareke', label: 'Müşareke' },
  { id: 'kar_zarar_mudarebe', label: 'Mudarebe' },
];

function VentureCard({
  venture,
  state,
  onSettle,
  onAccelerate,
}: {
  venture: PartnershipVenture;
  state: GameState;
  onSettle: (ventureId: string) => void;
  onAccelerate: (ventureId: string) => void;
}) {
  const isReady = venture.turnsRemaining <= 0;
  const preview = computePartnershipSettlementPreview(state, venture);
  const modelLabel = getPartnershipModelLabel(venture.model);

  return (
    <article
      data-testid={`venture-card-${venture.id}`}
      className="game-panel rounded-2xl border-emerald-400/35 p-4 flex flex-col justify-between gap-3"
    >
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-emerald-300">{modelLabel}</span>
          <span className="font-mono font-bold text-amber-300 tabular-nums whitespace-nowrap">
            {isReady
              ? 'Sonuçlandırmaya Hazır'
              : `${venture.turnsRemaining} Dönem Kaldı`}
          </span>
        </div>

        <div>
          <h4 className="text-sm sm:text-base font-extrabold text-white">
            {venture.title}
          </h4>
          <p className="text-xs text-slate-300 mt-0.5">
            {venture.location} · {venture.areaSqm.toLocaleString('tr-TR')} m² · Talip:{' '}
            <strong className="text-sky-300">{venture.customerName}</strong> ({venture.customerSector})
          </p>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed bg-[#0B1222] border border-white/10 rounded-xl px-3 py-2">
          {venture.tradePlanSummary}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs border-t border-b border-white/10 py-2.5">
          <div>
            <div className="text-slate-400">Banka Sermayesi</div>
            <div className="font-mono font-bold text-white tabular-nums whitespace-nowrap">
              {formatTRY(venture.bankCapital)}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Müşteri Sermayesi</div>
            <div className="font-mono font-bold text-sky-300 tabular-nums whitespace-nowrap">
              {venture.customerCapital > 0
                ? formatTRY(venture.customerCapital)
                : 'Emek / İşletme'}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Kâr Paylaşımı</div>
            <div className="font-mono font-bold text-emerald-300 tabular-nums whitespace-nowrap">
              %{venture.bankProfitSharePct} / %{venture.customerProfitSharePct}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Proje Riski</div>
            <div
              className={`font-mono font-bold tabular-nums whitespace-nowrap ${
                venture.projectRiskPct >= 40
                  ? 'text-rose-400'
                  : venture.projectRiskPct >= 22
                    ? 'text-amber-300'
                    : 'text-emerald-300'
              }`}
            >
              %{venture.projectRiskPct}
            </div>
          </div>
        </div>

        <div
          className={`text-xs rounded-xl px-3 py-2 border ${
            preview.isProfit
              ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
              : 'bg-rose-500/10 border-rose-400/35 text-rose-200'
          }`}
        >
          <span className="font-bold">Güncel Piyasa Projeksiyonu ({state.marketClimate}): </span>
          {preview.isProfit ? (
            <span className="font-mono font-bold tabular-nums">
              +{formatTRY(preview.bankNetReturnDelta)} tahmini banka kâr payı (Toplam dönüş:{' '}
              {formatTRY(preview.bankPayout)})
            </span>
          ) : (
            <span className="font-mono font-bold tabular-nums">
              {formatTRY(preview.bankNetReturnDelta)} tahmini zarar riski (İade:{' '}
              {formatTRY(preview.bankPayout)})
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        {isReady ? (
          <button
            type="button"
            data-testid={`settle-venture-${venture.id}`}
            onClick={() => onSettle(venture.id)}
            className="game-btn-3d w-full sm:w-auto px-4 py-2 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
          >
            İhaleyi Sonuçlandır (Kâr-Zarar Dağıt)
          </button>
        ) : (
          <button
            type="button"
            data-testid={`accelerate-venture-${venture.id}`}
            disabled={state.cash < 90_000}
            onClick={() => onAccelerate(venture.id)}
            className="game-btn-3d w-full sm:w-auto px-4 py-2 rounded-xl bg-sky-400 border-b-4 border-sky-600 text-slate-950 text-xs font-extrabold hover:bg-sky-300 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            Ekspertizle Hızlandır (-₺90.000 · -1 Dönem)
          </button>
        )}
      </div>
    </article>
  );
}

function TenderCard({
  tender,
  state,
  bidSort,
  onSubmitBid,
  onSubmitCustomerOffer,
  onStartCustomerPartnership,
}: {
  tender: Tender;
  state: GameState;
  bidSort: BidSortMode;
  onSubmitBid: (tenderId: string, bidAmount: number) => void;
  onSubmitCustomerOffer: (
    tenderId: string,
    input: CustomerTenderOfferInput
  ) => { ok: boolean; error?: string; createdApplicantId?: string };
  onStartCustomerPartnership: (
    tenderId: string,
    applicantId: string,
    selectedModel: PartnershipModel,
    customBankSharePct?: number
  ) => void;
}) {
  const rawApplicants = tender.customerApplicants ?? [];
  const applicants = useMemo(() => {
    const copy = [...rawApplicants];
    copy.sort((a, b) => {
      if (bidSort === 'lowest_risk') {
        return a.riskFactorPct - b.riskFactorPct;
      }
      return (
        (b.proposedOfferAmount ?? tender.basePrice) -
        (a.proposedOfferAmount ?? tender.basePrice)
      );
    });
    return copy;
  }, [rawApplicants, bidSort, tender.basePrice]);

  const [bidMode, setBidMode] = useState<'partnership' | 'direct'>(
    applicants.length > 0 ? 'partnership' : 'direct'
  );
  const [selectedApplicantId, setSelectedApplicantId] = useState<string>(
    rawApplicants[0]?.id ?? ''
  );
  const selectedApplicant =
    applicants.find((a) => a.id === selectedApplicantId) ?? applicants[0];

  const [selectedModel, setSelectedModel] = useState<PartnershipModel>(
    selectedApplicant?.preferredModel ?? 'ortaklik_musareke'
  );
  const [bankSharePct, setBankSharePct] = useState<number>(65);
  const [bidAmount, setBidAmount] = useState<number>(
    Math.round((tender.basePrice * 1.1) / 10000) * 10000
  );
  const [imgErr, setImgErr] = useState(false);

  // Customer bid submission form state
  const [showOfferForm, setShowOfferForm] = useState(false);
  const [offerCustomerName, setOfferCustomerName] = useState('');
  const [offerSector, setOfferSector] = useState('İnşaat & Şehircilik');
  const [offerAmountInput, setOfferAmountInput] = useState<string>(
    String(Math.round((tender.basePrice * 1.08) / 10000) * 10000)
  );
  const [offerModel, setOfferModel] = useState<PartnershipModel>('ortaklik_musareke');
  const [offerCustomerSharePct, setOfferCustomerSharePct] = useState<string>('35');
  const [offerBankProfitPct, setOfferBankProfitPct] = useState<string>('60');
  const [offerError, setOfferError] = useState<string | null>(null);

  const isNegativeImpact = tender.nationalImpact < 0;
  const pricePerSqm = Math.round(tender.basePrice / Math.max(1, tender.areaSqm));
  const highestBid = applicants.reduce(
    (max, app) => Math.max(max, app.proposedOfferAmount ?? tender.basePrice),
    tender.basePrice
  );

  const handleSelectApplicant = (appId: string) => {
    setSelectedApplicantId(appId);
    const found = applicants.find((a) => a.id === appId);
    if (found) {
      setSelectedModel(found.preferredModel);
      if (found.customerSharePct > 0) {
        setBankSharePct(Math.max(40, Math.min(80, 100 - found.customerSharePct)));
      }
    }
  };

  const handleOfferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setOfferError(null);
    const numericOffer = Number(offerAmountInput);
    const numericBankProfit = Number(offerBankProfitPct);
    const numericCustomerShare =
      offerModel === 'ortaklik_musareke' ? Number(offerCustomerSharePct) : 0;

    if (offerCustomerName.trim().length < 2) {
      setOfferError('Müşteri veya kurum adı en az 2 karakter olmalıdır.');
      return;
    }
    if (offerSector.trim().length < 2) {
      setOfferError('Faaliyet sektörü en az 2 karakter olmalıdır.');
      return;
    }
    if (!Number.isFinite(numericOffer) || numericOffer < tender.basePrice) {
      setOfferError(
        `Teklif tutarı muhammen bedel olan ${formatTRY(tender.basePrice)} altında olamaz.`
      );
      return;
    }

    const res = onSubmitCustomerOffer(tender.id, {
      customerName: offerCustomerName,
      sector: offerSector,
      offerAmount: numericOffer,
      preferredModel: offerModel,
      customerSharePct: numericCustomerShare,
      proposedBankProfitSharePct: numericBankProfit,
    });

    if (!res.ok) {
      setOfferError(res.error ?? 'Teklif kaydedilemedi.');
      return;
    }

    if (res.createdApplicantId) {
      setBidMode('partnership');
      setSelectedApplicantId(res.createdApplicantId);
      setSelectedModel(offerModel);
      if (offerModel === 'ortaklik_musareke') {
        setBankSharePct(Math.max(40, Math.min(80, 100 - numericCustomerShare)));
      }
    }
    setOfferCustomerName('');
    setOfferError(null);
    setShowOfferForm(false);
  };

  const terms =
    selectedApplicant && bidMode === 'partnership'
      ? previewPartnershipTerms(
          state,
          tender,
          selectedApplicant,
          selectedModel,
          selectedModel === 'ortaklik_musareke' ? bankSharePct : undefined
        )
      : null;

  const scenarios =
    selectedApplicant && bidMode === 'partnership'
      ? computeModelScenarioComparison(
          state,
          tender,
          selectedApplicant,
          selectedModel,
          selectedModel === 'ortaklik_musareke' ? bankSharePct : undefined
        )
      : null;

  return (
    <article
      data-testid={`tender-card-${tender.id}`}
      className={`game-panel rounded-2xl overflow-hidden flex flex-col ${
        tender.status === 'open'
          ? 'game-card-lift border-sky-400/25 hover:border-amber-400/50'
          : 'border-white/10 opacity-75'
      }`}
    >
      <div className="relative h-32 w-full bg-[#0B1222] overflow-hidden">
        {!imgErr ? (
          <img
            src={ASSET_IMG_MAP[tender.assetType]}
            alt={tender.title}
            referrerPolicy="no-referrer"
            onError={() => setImgErr(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-xs font-semibold text-slate-300">
            {tender.location}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#090E1C]/85 via-transparent to-transparent pointer-events-none" />
        <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between gap-2 text-xs font-bold text-white drop-shadow">
          <span className="font-mono tabular-nums whitespace-nowrap">
            {tender.areaSqm.toLocaleString('tr-TR')} m²
          </span>
          <span className="font-mono tabular-nums text-emerald-300 whitespace-nowrap">
            +%{tender.expectedProfitPct} Kâr Potansiyeli
          </span>
        </div>
      </div>

      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400 mb-1">
            <span className="font-semibold text-sky-300">{tender.location}</span>
            <span aria-hidden="true">·</span>
            <span>
              {tender.buildTurns === 0
                ? 'Hemen Ticaret / Arsa Devri'
                : `${tender.buildTurns} Dönem Proje`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-amber-300 tabular-nums whitespace-nowrap">
              {applicants.length} teklif
            </span>
          </div>

          <h3 className="text-base font-extrabold text-white mb-1.5">
            {tender.title}
          </h3>

          <p className="text-xs text-slate-300 leading-relaxed mb-3">
            {tender.description}
          </p>

          <div
            className={`text-xs rounded-xl px-3 py-2 mb-3 border ${
              isNegativeImpact
                ? 'bg-rose-500/10 border-rose-400/35 text-rose-200'
                : 'bg-emerald-500/10 border-emerald-400/30 text-emerald-200'
            }`}
          >
            Ulusal Etki: {tender.nationalImpactNote}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs border-t border-b border-white/10 py-3">
            <div>
              <div className="text-slate-400">Muhammen Bedel</div>
              <div className="font-mono font-bold text-sm text-white tabular-nums whitespace-nowrap">
                {formatTRY(tender.basePrice)}
              </div>
              <div className="text-[11px] font-mono text-slate-400 tabular-nums whitespace-nowrap">
                {formatTRY(pricePerSqm)} / m²
              </div>
            </div>
            <div>
              <div className="text-slate-400">En Yüksek Teklif</div>
              <div className="font-mono font-bold text-sm text-amber-300 tabular-nums whitespace-nowrap">
                {formatTRY(highestBid)}
              </div>
              <div className="text-[11px] font-mono text-emerald-300 tabular-nums whitespace-nowrap">
                Tahmin: {formatTRY(tender.estimatedSaleValue)}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Rakip İhale Bandı</div>
              <div className="font-mono font-semibold text-xs text-amber-200 tabular-nums">
                {tender.rivalEstimateLabel}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Hukuki / İmar Riski</div>
              <div
                className={`font-mono font-bold text-sm tabular-nums ${
                  tender.riskPct >= 50
                    ? 'text-rose-400'
                    : tender.riskPct >= 20
                      ? 'text-amber-300'
                      : 'text-emerald-300'
                }`}
              >
                %{tender.riskPct} Risk
              </div>
            </div>
          </div>
        </div>

        {tender.status === 'open' ? (
          <div className="space-y-3">
            {applicants.length > 0 && (
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#0B1222] p-1 border border-white/10">
                <button
                  type="button"
                  onClick={() => setBidMode('partnership')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    bidMode === 'partnership'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Müşteri Teklifleri
                </button>
                <button
                  type="button"
                  onClick={() => setBidMode('direct')}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    bidMode === 'direct'
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Doğrudan Alım
                </button>
              </div>
            )}

            {bidMode === 'partnership' && selectedApplicant && terms && scenarios ? (
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[11px] font-bold text-slate-300 whitespace-nowrap">
                      Gelen Müşteri Teklifleri
                    </span>
                    <button
                      type="button"
                      data-testid={`toggle-offer-form-${tender.id}`}
                      onClick={() => {
                        setOfferError(null);
                        setShowOfferForm((v) => !v);
                      }}
                      className="text-[11px] font-bold text-sky-300 hover:text-sky-200 underline underline-offset-2 cursor-pointer whitespace-nowrap"
                    >
                      {showOfferForm ? 'Formu Kapat' : '+ Yeni Teklif Ver'}
                    </button>
                  </div>

                  {showOfferForm && (
                    <form
                      onSubmit={handleOfferSubmit}
                      data-testid={`offer-form-${tender.id}`}
                      className="mb-2.5 rounded-xl bg-[#0B1222] border border-sky-400/35 p-3 space-y-2 text-xs"
                    >
                      <div className="font-bold text-sky-200">
                        Müşteri Adına İhale Teklifi Oluştur
                      </div>
                      <div>
                        <label
                          htmlFor={`offer-name-${tender.id}`}
                          className="block text-[11px] text-slate-300 mb-1"
                        >
                          Müşteri / Kurum Adı
                        </label>
                        <input
                          id={`offer-name-${tender.id}`}
                          type="text"
                          value={offerCustomerName}
                          onChange={(e) => {
                            setOfferCustomerName(e.target.value);
                            if (offerError) setOfferError(null);
                          }}
                          placeholder="Örn. Özlem Yapı Kooperatifi"
                          className="w-full rounded-lg bg-[#111A2E] border border-white/15 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`offer-sector-${tender.id}`}
                          className="block text-[11px] text-slate-300 mb-1"
                        >
                          Faaliyet Sektörü
                        </label>
                        <input
                          id={`offer-sector-${tender.id}`}
                          type="text"
                          value={offerSector}
                          onChange={(e) => {
                            setOfferSector(e.target.value);
                            if (offerError) setOfferError(null);
                          }}
                          placeholder="Örn. Tarım & Lojistik"
                          className="w-full rounded-lg bg-[#111A2E] border border-white/15 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`offer-amount-${tender.id}`}
                          className="block text-[11px] text-slate-300 mb-1"
                        >
                          Teklif Tutarı (₺) · En az {formatTRY(tender.basePrice)}
                        </label>
                        <input
                          id={`offer-amount-${tender.id}`}
                          type="number"
                          min={tender.basePrice}
                          step={10000}
                          value={offerAmountInput}
                          onChange={(e) => {
                            setOfferAmountInput(e.target.value);
                            if (offerError) setOfferError(null);
                          }}
                          className="w-full rounded-lg bg-[#111A2E] border border-white/15 px-2.5 py-1.5 font-mono text-xs text-white tabular-nums focus:border-sky-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`offer-model-${tender.id}`}
                          className="block text-[11px] text-slate-300 mb-1"
                        >
                          Sözleşme Modeli
                        </label>
                        <select
                          id={`offer-model-${tender.id}`}
                          value={offerModel}
                          onChange={(e) =>
                            setOfferModel(e.target.value as PartnershipModel)
                          }
                          className="w-full rounded-lg bg-[#111A2E] border border-white/15 px-2.5 py-1.5 text-xs text-white focus:border-sky-400 focus:outline-none"
                        >
                          <option value="ortaklik_musareke">Müşareke (Ortaklık)</option>
                          <option value="kar_zarar_mudarebe">Mudarebe (Kâr-Zarar)</option>
                          <option value="ticari_murabaha">Murabaha (Mal Devri)</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {offerModel === 'ortaklik_musareke' && (
                          <div>
                            <label
                              htmlFor={`offer-cust-share-${tender.id}`}
                              className="block text-[11px] text-slate-300 mb-1"
                            >
                              Müşteri Payı (%)
                            </label>
                            <input
                              id={`offer-cust-share-${tender.id}`}
                              type="number"
                              min={15}
                              max={60}
                              value={offerCustomerSharePct}
                              onChange={(e) => setOfferCustomerSharePct(e.target.value)}
                              className="w-full rounded-lg bg-[#111A2E] border border-white/15 px-2.5 py-1.5 font-mono text-xs text-white tabular-nums focus:border-sky-400 focus:outline-none"
                            />
                          </div>
                        )}
                        <div className={offerModel === 'ortaklik_musareke' ? '' : 'col-span-2'}>
                          <label
                            htmlFor={`offer-bank-profit-${tender.id}`}
                            className="block text-[11px] text-slate-300 mb-1"
                          >
                            Banka Kâr Payı (%)
                          </label>
                          <input
                            id={`offer-bank-profit-${tender.id}`}
                            type="number"
                            min={40}
                            max={85}
                            value={offerBankProfitPct}
                            onChange={(e) => setOfferBankProfitPct(e.target.value)}
                            className="w-full rounded-lg bg-[#111A2E] border border-white/15 px-2.5 py-1.5 font-mono text-xs text-white tabular-nums focus:border-sky-400 focus:outline-none"
                          />
                        </div>
                      </div>

                      {offerError && (
                        <div
                          role="alert"
                          className="text-[11px] font-semibold text-rose-300 bg-rose-500/10 border border-rose-400/30 rounded-lg px-2.5 py-1.5"
                        >
                          {offerError}
                        </div>
                      )}

                      <button
                        type="submit"
                        data-testid={`submit-offer-${tender.id}`}
                        className="w-full rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-extrabold text-xs py-2 cursor-pointer transition-colors"
                      >
                        Teklifi Masaya Kaydet
                      </button>
                    </form>
                  )}

                  <div className="space-y-1.5">
                    {applicants.map((app) => {
                      const active = app.id === selectedApplicant.id;
                      const offerVal = app.proposedOfferAmount ?? tender.basePrice;
                      return (
                        <button
                          key={app.id}
                          type="button"
                          data-testid={`select-applicant-${app.id}`}
                          onClick={() => handleSelectApplicant(app.id)}
                          className={`w-full text-left rounded-xl px-3 py-2 border transition-colors cursor-pointer ${
                            active
                              ? 'border-emerald-400 bg-emerald-500/12'
                              : 'border-white/10 bg-[#0B1222] hover:border-white/25'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs font-bold">
                            <span className="text-white truncate">
                              {app.customerName}
                              {app.isCustomBid ? (
                                <span className="ml-1.5 text-[10px] font-semibold text-sky-300">
                                  · Yeni Teklif
                                </span>
                              ) : null}
                            </span>
                            <span className="font-mono font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                              {formatTRY(offerVal)}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-400 mt-0.5">
                            <span className="truncate">
                              {app.sector} · {getPartnershipModelLabel(app.preferredModel)}
                            </span>
                            <span
                              className={`font-mono whitespace-nowrap ${
                                app.riskFactorPct >= 45
                                  ? 'text-rose-300'
                                  : app.riskFactorPct >= 22
                                    ? 'text-amber-300'
                                    : 'text-emerald-300'
                              }`}
                            >
                              Güven {app.reliabilityScore} · %{app.riskFactorPct} Risk
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3 space-y-2.5 text-xs">
                  <div className="text-[11px] text-slate-300 leading-relaxed">
                    <strong className="text-sky-300">İlke &amp; İnceleme Notu: </strong>
                    {selectedApplicant.complianceClue}
                  </div>

                  <div>
                    <div className="text-[11px] font-bold text-slate-300 mb-1">
                      Ticari Sözleşme Modeli
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {PARTNERSHIP_MODELS.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          data-testid={`model-btn-${tender.id}-${m.id}`}
                          onClick={() => setSelectedModel(m.id)}
                          className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                            selectedModel === m.id
                              ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                              : 'border-white/10 bg-[#111A2E] text-slate-300 hover:text-white'
                          }`}
                        >
                          {m.shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>

                  {selectedModel === 'ortaklik_musareke' && (
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <label
                          htmlFor={`share-${tender.id}`}
                          className="font-semibold text-slate-300"
                        >
                          Banka Sermaye Payı
                        </label>
                        <span className="font-mono font-bold text-amber-300 tabular-nums">
                          %{terms.bankCapPct} Banka / %{terms.customerCapPct} Müşteri
                        </span>
                      </div>
                      <input
                        id={`share-${tender.id}`}
                        type="range"
                        min={45}
                        max={80}
                        step={5}
                        value={bankSharePct}
                        onChange={(e) => setBankSharePct(Number(e.target.value))}
                        className="w-full accent-emerald-400 cursor-pointer"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-2">
                    <div>
                      <div className="text-[11px] text-slate-400">Banka Kasasından</div>
                      <div className="font-mono font-bold text-white tabular-nums whitespace-nowrap">
                        {formatTRY(terms.bankCapital)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-400">
                        {selectedModel === 'ticari_murabaha'
                          ? 'Peşin + 4 Taksit'
                          : 'Kâr Payı (Banka/Müşteri)'}
                      </div>
                      <div className="font-mono font-bold text-emerald-300 tabular-nums whitespace-nowrap">
                        {selectedModel === 'ticari_murabaha'
                          ? `${formatTRY(terms.customerDownpayment)} + 4×${formatTRY(terms.monthlyInstallment)}`
                          : `%${terms.bankProfitSharePct} / %${terms.customerProfitSharePct}`}
                      </div>
                    </div>
                  </div>

                  <div
                    data-testid={`scenario-preview-${tender.id}`}
                    className="space-y-1.5 border-t border-white/10 pt-2 text-[11px]"
                  >
                    <div className="rounded-lg bg-emerald-500/10 border border-emerald-400/20 px-2.5 py-2 flex flex-col gap-0.5">
                      <span className="font-bold text-emerald-300">
                        {scenarios.profitScenario.label}
                      </span>
                      <div className="flex items-center justify-between gap-2 font-mono tabular-nums">
                        <span className="text-white font-bold whitespace-nowrap">
                          Banka +{formatTRY(scenarios.profitScenario.bankDelta)}
                        </span>
                        {!scenarios.isFixedTradeTransfer && (
                          <span className="text-slate-300 whitespace-nowrap">
                            Müşteri +{formatTRY(scenarios.profitScenario.customerDelta)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="rounded-lg bg-rose-500/10 border border-rose-400/20 px-2.5 py-2 flex flex-col gap-0.5">
                      <span className="font-bold text-rose-300">
                        {scenarios.lossScenario.label}
                      </span>
                      <div className="flex items-center justify-between gap-2 font-mono tabular-nums">
                        <span className="text-white font-bold whitespace-nowrap">
                          Banka{' '}
                          {scenarios.lossScenario.bankDelta >= 0
                            ? `+${formatTRY(scenarios.lossScenario.bankDelta)}`
                            : formatTRY(scenarios.lossScenario.bankDelta)}
                        </span>
                        {!scenarios.isFixedTradeTransfer && (
                          <span className="text-slate-300 whitespace-nowrap">
                            {selectedModel === 'kar_zarar_mudarebe'
                              ? 'Müşteri: Emek'
                              : `Müşteri ${formatTRY(scenarios.lossScenario.customerDelta)}`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-amber-200/90 leading-relaxed border-t border-white/10 pt-2">
                    {terms.lossRuleText}
                  </p>
                </div>

                <button
                  type="button"
                  data-testid={`start-partnership-${tender.id}`}
                  disabled={state.cash < terms.bankCapital}
                  onClick={() =>
                    onStartCustomerPartnership(
                      tender.id,
                      selectedApplicant.id,
                      selectedModel,
                      selectedModel === 'ortaklik_musareke' ? bankSharePct : undefined
                    )
                  }
                  className="game-btn-3d w-full px-4 py-2.5 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {state.cash < terms.bankCapital
                    ? `Yetersiz Kasa (${formatTRY(terms.bankCapital)})`
                    : `${terms.modelLabel} Başlat (${formatTRY(terms.bankCapital)})`}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`bid-${tender.id}`}
                    className="text-xs font-bold text-slate-300"
                  >
                    Doğrudan İhale Teklifiniz
                  </label>
                  <span className="font-mono text-sm font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                    {formatTRY(bidAmount)}
                  </span>
                </div>

                <input
                  id={`bid-${tender.id}`}
                  type="range"
                  min={tender.basePrice}
                  max={Math.round(tender.basePrice * 1.45)}
                  step={20000}
                  value={bidAmount}
                  onChange={(e) => setBidAmount(Number(e.target.value))}
                  className="w-full accent-emerald-400 cursor-pointer"
                />

                <button
                  type="button"
                  disabled={state.cash < bidAmount}
                  onClick={() => onSubmitBid(tender.id, bidAmount)}
                  className="game-btn-3d w-full px-4 py-2.5 rounded-xl bg-sky-400 border-b-4 border-sky-600 text-slate-950 text-xs font-extrabold hover:bg-sky-300 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  {state.cash < bidAmount
                    ? 'Yetersiz Kasa Bakiyesi'
                    : `Doğrudan Teklif Ver (${formatTRY(bidAmount)})`}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div
            className={`text-xs font-bold px-3.5 py-2.5 rounded-xl border ${
              tender.status === 'won'
                ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                : 'bg-[#0B1222] border-white/10 text-slate-400'
            }`}
          >
            {tender.status === 'won'
              ? 'İhale Sonuçlandı · Ortaklık veya Portföy masasına aktarıldı'
              : 'İhale Rakip Kuruma Kaldı'}
          </div>
        )}
      </div>
    </article>
  );
}

export function TenderHall({
  state,
  onSubmitBid,
  onSubmitCustomerOffer,
  onStartCustomerPartnership,
  onSettleVenture,
  onAccelerateVenture,
}: TenderHallProps) {
  const [filter, setFilter] = useState<TenderFilter>('all');
  const [bidSort, setBidSort] = useState<BidSortMode>('highest_offer');

  const ventures = state.partnershipVentures ?? [];
  const activeVentures = ventures.filter((v) => v.status === 'aktif');
  const settledVentures = ventures.filter((v) => v.status !== 'aktif');
  const openTendersCount = state.tenders.filter((t) => t.status === 'open').length;
  const totalBidsCount = state.tenders.reduce(
    (sum, t) => sum + (t.customerApplicants?.length ?? 0),
    0
  );

  const filteredTenders = useMemo(() => {
    return state.tenders.filter((tender) => {
      if (filter === 'all') return true;
      if (filter === 'land') return tender.assetType === 'land';
      if (filter === 'building') return tender.assetType !== 'land';
      return (tender.customerApplicants ?? []).some(
        (app) => app.preferredModel === filter
      );
    });
  }, [state.tenders, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
        <div>
          <h2
            className="text-xl font-extrabold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Ticaret Temelli Arsa &amp; Bina İhale Salonu
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
            Müşteriler banka aracılığıyla arsa ve binalara teklif verir; ihaleleri faizsiz Müşareke (ortaklık), Mudarebe (kâr-zarar) veya Murabaha ile sonuçlandırın.
          </p>
        </div>
        <div className="text-xs font-mono font-bold tabular-nums text-slate-300 whitespace-nowrap">
          <span className="text-amber-300">{openTendersCount} açık ihale</span>
          <span aria-hidden="true"> · </span>
          <span className="text-sky-300">{totalBidsCount} müşteri teklifi</span>
          <span aria-hidden="true"> · </span>
          <span className="text-emerald-300">{activeVentures.length} aktif ortaklık</span>
        </div>
      </div>

      {activeVentures.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm sm:text-base font-extrabold text-emerald-300">
              Aktif Ortaklık &amp; Kâr-Zarar Sonuçlandırma Masası
            </h3>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              {activeVentures.filter((v) => v.turnsRemaining <= 0).length} sonuçlandırmaya hazır
            </span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {activeVentures.map((venture) => (
              <VentureCard
                key={venture.id}
                venture={venture}
                state={state}
                onSettle={onSettleVenture}
                onAccelerate={onAccelerateVenture}
              />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <h3 className="text-sm sm:text-base font-extrabold text-white">
            Açık Arsa &amp; Bina İhaleleri (Müşteri Teklif Masası)
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="İhale filtreleri"
              className="flex flex-wrap items-center gap-1 rounded-xl bg-[#0B1222] p-1 border border-white/10"
            >
              {TENDER_FILTERS.map((item) => {
                const active = filter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`tender-filter-${item.id}`}
                    aria-pressed={active}
                    onClick={() => setFilter(item.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-emerald-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <label htmlFor="bid-sort-select" className="text-slate-400 whitespace-nowrap">
                Sırala:
              </label>
              <select
                id="bid-sort-select"
                value={bidSort}
                onChange={(e) => setBidSort(e.target.value as BidSortMode)}
                className="rounded-lg bg-[#0B1222] border border-white/15 px-2 py-1 text-xs font-semibold text-white focus:border-sky-400 focus:outline-none"
              >
                <option value="highest_offer">En Yüksek Teklif</option>
                <option value="lowest_risk">En Düşük Risk</option>
              </select>
            </div>
          </div>
        </div>

        {filteredTenders.length === 0 ? (
          <div className="game-panel rounded-2xl p-6 text-center text-xs text-slate-300">
            Bu filtreye uygun açık ihale bulunmuyor.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
            {filteredTenders.map((tender) => (
              <TenderCard
                key={tender.id}
                tender={tender}
                state={state}
                bidSort={bidSort}
                onSubmitBid={onSubmitBid}
                onSubmitCustomerOffer={onSubmitCustomerOffer}
                onStartCustomerPartnership={onStartCustomerPartnership}
              />
            ))}
          </div>
        )}
      </section>

      {settledVentures.length > 0 && (
        <section className="space-y-2.5 pt-1">
          <h3 className="text-sm font-bold text-slate-300">
            Sonuçlanan Ortaklık &amp; Kâr-Zarar İhaleleri
          </h3>
          <div className="game-panel rounded-2xl divide-y divide-white/10">
            {settledVentures.map((sv) => {
              const delta = sv.bankNetReturnDelta ?? 0;
              const isProfit = sv.status === 'kar_sonuclandi';
              return (
                <div
                  key={sv.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-white">
                      {sv.title} · {sv.customerName} ({getPartnershipModelLabel(sv.model)})
                    </div>
                    <div className="text-slate-400 mt-0.5">
                      {sv.settlementSummary}
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono tabular-nums whitespace-nowrap">
                    <div
                      className={`font-extrabold ${
                        isProfit ? 'text-emerald-300' : 'text-rose-400'
                      }`}
                    >
                      {delta >= 0 ? `+${formatTRY(delta)} Net Kâr` : `${formatTRY(delta)} Net Zarar`}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Banka Tahsilatı: {formatTRY(sv.realizedBankPayout ?? 0)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
