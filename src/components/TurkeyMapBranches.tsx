import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import type { MapMouseEvent } from '@vis.gl/react-google-maps';
import { MapPin, Navigation, Search } from 'lucide-react';
import { normalizeTrSlug } from '../game/data';
import { formatTRY, getProvinceLeader } from '../game/rules';
import type { DistrictNode, GameState, ProvinceNode } from '../game/types';

interface TurkeyMapBranchesProps {
  state: GameState;
  mapsApiKey: string;
  onOpenDistrictBranch: (provinceId: string, districtId: string) => void;
}

interface LatLng {
  lat: number;
  lng: number;
}

interface ActivePinSelection {
  key: string;
  provinceId: string;
  districtId: string | null;
  title: string;
  subtitle: string;
  position: LatLng;
}

const DEV_LEVEL_LABEL: Record<number, string> = {
  5: '5/5 Metropol Finans Merkezi',
  4: '4/5 Büyük Sanayi & Ticaret İli',
  3: '3/5 Bölgesel Büyüme İli',
  2: '2/5 Gelişen Anadolu İli',
  1: '1/5 Yerel Esnaf & Tarım İli',
};

function cleanGeoLabel(raw: string | null | undefined): string {
  if (!raw) return '';
  return normalizeTrSlug(
    raw
      .replace(/province/gi, '')
      .replace(/ilçesi/gi, '')
      .replace(/ili/gi, '')
      .trim()
  );
}

function matchProvinceAndDistrict(
  provinces: ProvinceNode[],
  rawProvince: string | null,
  rawDistrict: string | null
): { province: ProvinceNode | null; district: DistrictNode | null } {
  const provSlug = cleanGeoLabel(rawProvince);
  const distSlug = cleanGeoLabel(rawDistrict);

  let matchedProvince: ProvinceNode | null = null;
  if (provSlug) {
    matchedProvince =
      provinces.find((p) => {
        const pSlug = normalizeTrSlug(p.name);
        return (
          pSlug === provSlug ||
          provSlug.includes(pSlug) ||
          pSlug.includes(provSlug)
        );
      }) ?? null;
  }

  let matchedDistrict: DistrictNode | null = null;
  if (matchedProvince && distSlug) {
    matchedDistrict =
      matchedProvince.districts.find((d) => {
        const dSlug = normalizeTrSlug(d.name.replace('(Genel Merkez)', '').trim());
        return (
          dSlug === distSlug ||
          distSlug.includes(dSlug) ||
          dSlug.includes(distSlug)
        );
      }) ?? null;
  }

  if (!matchedProvince && distSlug) {
    for (const p of provinces) {
      const hit = p.districts.find((d) => {
        const dSlug = normalizeTrSlug(d.name.replace('(Genel Merkez)', '').trim());
        return dSlug === distSlug;
      });
      if (hit) {
        matchedProvince = p;
        matchedDistrict = hit;
        break;
      }
    }
  }

  return { province: matchedProvince, district: matchedDistrict };
}

interface MapInnerProps {
  state: GameState;
  selectedPin: ActivePinSelection | null;
  branchCoords: Record<string, LatLng>;
  pendingLocateQuery: { query: string; zoom: number; key: string; provinceId: string; districtId: string | null; title: string; subtitle: string } | null;
  onMapCoordinateClick: (
    latLng: LatLng,
    resolvedProvinceName: string | null,
    resolvedDistrictName: string | null
  ) => void;
  onLocateComplete: (pin: ActivePinSelection, zoom: number) => void;
  onSelectBranchMarker: (branchId: string) => void;
  onClearPin: () => void;
  onOpenDistrictBranch: (provinceId: string, districtId: string) => void;
}

function TurkeyGoogleMapInner({
  state,
  selectedPin,
  branchCoords,
  pendingLocateQuery,
  onMapCoordinateClick,
  onLocateComplete,
  onSelectBranchMarker,
  onClearPin,
  onOpenDistrictBranch,
}: MapInnerProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const [clickStatus, setClickStatus] = useState<string>(
    'Haritada istediğiniz il veya ilçeye tıklayarak şube noktası seçin.'
  );

  // Locate a province or district cleanly via Places API (New) or server geocode fallback
  const resolveTextQuery = useCallback(
    async (query: string): Promise<LatLng | null> => {
      if (placesLib?.Place) {
        try {
          const { places } = await placesLib.Place.searchByText({
            textQuery: query,
            fields: ['location', 'displayName'],
            language: 'tr',
            region: 'tr',
            maxResultCount: 1,
          });
          const loc = places?.[0]?.location;
          if (loc) {
            return { lat: loc.lat(), lng: loc.lng() };
          }
        } catch (err) {
          const msg = String(err);
          if (msg.includes('OVER_QUERY_LIMIT') || msg.includes('RESOURCE_EXHAUSTED')) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
        }
      }

      try {
        const res = await fetch(
          `/api/maps/geocode?address=${encodeURIComponent(query)}`
        );
        if (res.status === 429) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return null;
        }
        if (res.ok) {
          const data = (await res.json()) as {
            location?: LatLng | null;
            error?: { status?: string };
          };
          if (data.error?.status === 'RESOURCE_EXHAUSTED') {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
            return null;
          }
          if (data.location) return data.location;
        }
      } catch {
        // Fallback handled silently
      }
      return null;
    },
    [placesLib]
  );

  useEffect(() => {
    if (!pendingLocateQuery) return;
    let cancelled = false;
    void (async () => {
      setClickStatus(`Konum yükleniyor: ${pendingLocateQuery.title}...`);
      const loc = await resolveTextQuery(pendingLocateQuery.query);
      if (cancelled) return;
      if (loc && map) {
        map.panTo(loc);
        map.setZoom(pendingLocateQuery.zoom);
        onLocateComplete(
          {
            key: pendingLocateQuery.key,
            provinceId: pendingLocateQuery.provinceId,
            districtId: pendingLocateQuery.districtId,
            title: pendingLocateQuery.title,
            subtitle: pendingLocateQuery.subtitle,
            position: loc,
          },
          pendingLocateQuery.zoom
        );
        setClickStatus(`Haritada gösteriliyor: ${pendingLocateQuery.title}`);
      } else {
        setClickStatus(
          `${pendingLocateQuery.title} seçildi (harita konumu bulunamadı).`
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pendingLocateQuery, map, resolveTextQuery, onLocateComplete]);

  const handleMapClick = useCallback(
    async (ev: MapMouseEvent) => {
      const latLng = ev.detail.latLng;
      if (!latLng) return;

      setClickStatus('Tıklanan il ve ilçe Google Maps üzerinden belirleniyor...');

      let provName: string | null = null;
      let distName: string | null = null;

      // Try placeId details first if user clicked a named city/district label on Google Maps
      if (ev.detail.placeId && placesLib?.Place) {
        try {
          const place = new placesLib.Place({ id: ev.detail.placeId });
          await place.fetchFields({
            fields: ['addressComponents', 'displayName'],
          });
          for (const comp of place.addressComponents ?? []) {
            if (
              !provName &&
              comp.types.includes('administrative_area_level_1')
            ) {
              provName = comp.longText ?? comp.shortText ?? null;
            }
            if (
              !distName &&
              comp.types.includes('administrative_area_level_2')
            ) {
              distName = comp.longText ?? comp.shortText ?? null;
            }
          }
        } catch (err) {
          const msg = String(err);
          if (
            msg.includes('OVER_QUERY_LIMIT') ||
            msg.includes('RESOURCE_EXHAUSTED')
          ) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          }
        }
      }

      // Reverse geocode coordinates via server proxy for any clicked point on the Turkey map
      if (!provName || !distName) {
        try {
          const res = await fetch(
            `/api/maps/geocode?lat=${latLng.lat}&lng=${latLng.lng}`
          );
          if (res.status === 429) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          } else if (res.ok) {
            const data = (await res.json()) as {
              provinceName?: string | null;
              districtName?: string | null;
              error?: { status?: string };
            };
            if (data.error?.status === 'RESOURCE_EXHAUSTED') {
              window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
            }
            provName = provName ?? data.provinceName ?? null;
            distName = distName ?? data.districtName ?? null;
          }
        } catch {
          // Graceful fallback
        }
      }

      if (provName || distName) {
        setClickStatus(
          `Seçilen Konum: ${provName ?? 'Türkiye'}${distName ? ` / ${distName}` : ''}`
        );
      } else {
        setClickStatus(
          'Türkiye sınırları içinde bir il veya ilçe noktasına tıklayın.'
        );
      }

      onMapCoordinateClick(latLng, provName, distName);
    },
    [placesLib, onMapCoordinateClick]
  );

  const selectedDistrict = useMemo(() => {
    if (!selectedPin?.districtId) return null;
    const prov = state.provinces.find((p) => p.id === selectedPin.provinceId);
    return prov?.districts.find((d) => d.id === selectedPin.districtId) ?? null;
  }, [selectedPin, state.provinces]);

  return (
    <div className="space-y-2">
      <div className="w-full h-[280px] sm:h-[400px] lg:h-[440px] rounded-2xl overflow-hidden border border-sky-400/30 bg-[#0B1222]">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={{ lat: 39.0, lng: 35.2 }}
          defaultZoom={6}
          gestureHandling="greedy"
          colorScheme="LIGHT"
          mapTypeControl={false}
          streetViewControl={false}
          fullscreenControl
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          onClick={handleMapClick}
          style={{ width: '100%', height: '100%' }}
        >
          {/* Opened Branch Pins */}
          {state.openedBranches.map((br) => {
            const coords = branchCoords[br.id];
            if (!coords) return null;
            return (
              <AdvancedMarker
                key={br.id}
                position={coords}
                title={`${br.provinceName} / ${br.districtName}`}
                onClick={() => onSelectBranchMarker(br.id)}
              >
                <Pin
                  background="#0F6E5D"
                  borderColor="#065F46"
                  glyphColor="#FFFFFF"
                />
              </AdvancedMarker>
            );
          })}

          {/* Currently Clicked / Selected Location Pin */}
          {selectedPin && (
            <AdvancedMarker
              position={selectedPin.position}
              title={selectedPin.title}
              onClick={() => {}}
            >
              <Pin
                background="#0B3B49"
                borderColor="#FFFFFF"
                glyphColor="#A7F3D0"
                scale={1.15}
              />
            </AdvancedMarker>
          )}

          {selectedPin && (
            <InfoWindow
              position={selectedPin.position}
              maxWidth={270}
              onCloseClick={onClearPin}
            >
              <div className="text-[#0F172A] space-y-1.5 p-0.5">
                <div className="text-xs font-bold">{selectedPin.title}</div>
                <div className="text-[11px] text-[#475569]">
                  {selectedPin.subtitle}
                </div>
                {selectedDistrict && !selectedDistrict.opened && (
                  <button
                    type="button"
                    disabled={state.cash < selectedDistrict.openCost}
                    onClick={() =>
                      onOpenDistrictBranch(
                        selectedPin.provinceId,
                        selectedDistrict.id
                      )
                    }
                    className="w-full mt-1 px-2.5 py-1.5 rounded-md bg-[#0B3B49] text-white text-[11px] font-semibold hover:bg-[#0E4C5E] disabled:opacity-45 cursor-pointer"
                  >
                    {state.cash < selectedDistrict.openCost
                      ? `Nakit Yetersiz (${formatTRY(selectedDistrict.openCost)})`
                      : `Burada Şube Aç (${formatTRY(selectedDistrict.openCost)})`}
                  </button>
                )}
                {selectedDistrict?.opened && (
                  <div className="text-[11px] font-bold text-[#0F6E5D]">
                    Aktif Şubeniz
                  </div>
                )}
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span className="flex items-center gap-1.5">
          <Navigation className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{clickStatus}</span>
        </span>
        <span className="text-[11px] text-slate-400">
          Yeşil Pin: Açık Şubeler · Koyu Pin: Seçili İl / İlçe
        </span>
      </div>
    </div>
  );
}

export function TurkeyMapBranches({
  state,
  mapsApiKey,
  onOpenDistrictBranch,
}: TurkeyMapBranchesProps) {
  const [selectedProvinceId, setSelectedProvinceId] = useState<string>('istanbul');
  const [highlightedDistrictId, setHighlightedDistrictId] = useState<string | null>(
    'ist-fatih'
  );
  const [provinceQuery, setProvinceQuery] = useState('');
  const [districtQuery, setDistrictQuery] = useState('');
  const [onlyMyBranches, setOnlyMyBranches] = useState(false);

  const [selectedPin, setSelectedPin] = useState<ActivePinSelection | null>(null);
  const [branchCoords, setBranchCoords] = useState<Record<string, LatLng>>({
    'ist-fatih': { lat: 41.0186, lng: 28.9497 },
  });
  const [pendingLocateQuery, setPendingLocateQuery] = useState<{
    query: string;
    zoom: number;
    key: string;
    provinceId: string;
    districtId: string | null;
    title: string;
    subtitle: string;
  } | null>(null);

  const selectedProvince =
    state.provinces.find((p) => p.id === selectedProvinceId) ?? state.provinces[0];

  const selectedLeader = getProvinceLeader(state, selectedProvince);

  const filteredProvinces = useMemo(() => {
    const q = provinceQuery.trim().toLowerCase();
    return state.provinces.filter((p) => {
      if (onlyMyBranches) {
        const hasAny = p.districts.some((d) => d.opened);
        if (!hasAny) return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        String(p.plateNumber).padStart(2, '0').includes(q)
      );
    });
  }, [state.provinces, provinceQuery, onlyMyBranches]);

  const filteredDistricts = useMemo(() => {
    const q = districtQuery.trim().toLowerCase();
    const list = selectedProvince.districts.filter((d) =>
      q ? d.name.toLowerCase().includes(q) || d.tier.toLowerCase().includes(q) : true
    );
    if (!highlightedDistrictId) return list;
    const pinned = list.find((d) => d.id === highlightedDistrictId);
    if (!pinned) return list;
    return [pinned, ...list.filter((d) => d.id !== highlightedDistrictId)];
  }, [selectedProvince.districts, districtQuery, highlightedDistrictId]);

  const handleSelectProvince = (prov: ProvinceNode) => {
    setSelectedProvinceId(prov.id);
    setHighlightedDistrictId(null);
    setDistrictQuery('');
    setPendingLocateQuery({
      query: `${prov.name}, Türkiye`,
      zoom: 9,
      key: `prov-${prov.id}`,
      provinceId: prov.id,
      districtId: null,
      title: `${String(prov.plateNumber).padStart(2, '0')} · ${prov.name}`,
      subtitle: `${prov.districts.length} ilçe · Gelişmişlik ${prov.developmentLevel}/5`,
    });
  };

  const handleFocusDistrictOnMap = (prov: ProvinceNode, dist: DistrictNode) => {
    setSelectedProvinceId(prov.id);
    setHighlightedDistrictId(dist.id);
    const cleanDistName = dist.name.replace('(Genel Merkez)', '').trim();
    setPendingLocateQuery({
      query: `${cleanDistName}, ${prov.name}, Türkiye`,
      zoom: 12,
      key: dist.id,
      provinceId: prov.id,
      districtId: dist.id,
      title: `${prov.name} / ${dist.name}`,
      subtitle: `${dist.tier} · Aylık +${formatTRY(dist.monthlyBaseRevenue)}`,
    });
  };

  const handleLocateComplete = useCallback(
    (pin: ActivePinSelection) => {
      setSelectedPin(pin);
      if (pin.districtId) {
        const isOpened = state.openedBranches.some((b) => b.id === pin.districtId);
        if (isOpened) {
          setBranchCoords((prev) => ({
            ...prev,
            [pin.districtId!]: pin.position,
          }));
        }
      }
    },
    [state.openedBranches]
  );

  const handleMapCoordinateClick = useCallback(
    (
      latLng: LatLng,
      resolvedProvinceName: string | null,
      resolvedDistrictName: string | null
    ) => {
      const { province, district } = matchProvinceAndDistrict(
        state.provinces,
        resolvedProvinceName,
        resolvedDistrictName
      );

      if (province) {
        setSelectedProvinceId(province.id);
        setDistrictQuery('');
        const targetDist = district ?? province.districts[0] ?? null;
        if (targetDist) {
          setHighlightedDistrictId(targetDist.id);
          setSelectedPin({
            key: targetDist.id,
            provinceId: province.id,
            districtId: targetDist.id,
            title: `${province.name} / ${targetDist.name}`,
            subtitle: `${targetDist.tier} · +${formatTRY(targetDist.monthlyBaseRevenue)}/ay`,
            position: latLng,
          });
        } else {
          setSelectedPin({
            key: `prov-${province.id}`,
            provinceId: province.id,
            districtId: null,
            title: `${province.name}`,
            subtitle: `${province.districts.length} ilçe`,
            position: latLng,
          });
        }
      }
    },
    [state.provinces]
  );

  const handleOpenWithCoord = (provinceId: string, districtId: string) => {
    if (
      selectedPin &&
      selectedPin.districtId === districtId &&
      selectedPin.position
    ) {
      setBranchCoords((prev) => ({
        ...prev,
        [districtId]: selectedPin.position,
      }));
    }
    onOpenDistrictBranch(provinceId, districtId);
  };

  const handleSelectBranchMarker = (branchId: string) => {
    const br = state.openedBranches.find((b) => b.id === branchId);
    const coords = branchCoords[branchId];
    if (!br || !coords) return;
    setSelectedProvinceId(br.provinceId);
    setHighlightedDistrictId(br.id);
    setSelectedPin({
      key: br.id,
      provinceId: br.provinceId,
      districtId: br.id,
      title: `${br.provinceName} / ${br.districtName}`,
      subtitle: `Aktif Şube · Son ay net: +${formatTRY(br.lastMonthNetProfit)}`,
      position: coords,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
        <div>
          <h2
            className="text-xl font-extrabold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Google Maps Gerçek Türkiye Haritası · 81 İl &amp; Tüm İlçeler
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
            Harita üzerinde istediğiniz il veya ilçeye tıklayarak şube açabilirsiniz. Türkiye genelinde 81 il ve {state.provinces.reduce((a, p) => a + p.districts.length, 0)} ilçe aktif durumdadır.
          </p>
        </div>
        <span className="text-xs font-mono font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 rounded-lg px-2.5 py-1 tabular-nums whitespace-nowrap">
          Açık Şube: {state.openedBranches.length} / {state.provinces.filter((p) => p.districts.some((d) => d.opened)).length} İl
        </span>
      </div>

      {/* Real Google Maps Section */}
      <section className="game-panel rounded-2xl border-sky-400/25 p-4 sm:p-5 space-y-4">
        {mapsApiKey ? (
          <APIProvider
            apiKey={mapsApiKey}
            libraries={['marker', 'places']}
            language="tr"
            region="TR"
          >
            <TurkeyGoogleMapInner
              state={state}
              selectedPin={selectedPin}
              branchCoords={branchCoords}
              pendingLocateQuery={pendingLocateQuery}
              onMapCoordinateClick={handleMapCoordinateClick}
              onLocateComplete={handleLocateComplete}
              onSelectBranchMarker={handleSelectBranchMarker}
              onClearPin={() => setSelectedPin(null)}
              onOpenDistrictBranch={handleOpenWithCoord}
            />
          </APIProvider>
        ) : (
          <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-5 text-xs sm:text-sm text-amber-200">
            Google Maps API anahtarı yükleniyor veya ortam değişkeninde tanımlanmadı. Aşağıdaki 81 İl ve tüm ilçeler listesinden şube açmaya devam edebilirsiniz.
          </div>
        )}

        {/* 81-Province Search & Quick Strip */}
        <div className="pt-3 border-t border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[210px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={provinceQuery}
                onChange={(e) => setProvinceQuery(e.target.value)}
                placeholder="81 İl Ara (Örn: Konya, 34, Trabzon)..."
                aria-label="81 İl Ara"
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-white/15 bg-[#0B1222] text-xs text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyMyBranches}
                onChange={(e) => setOnlyMyBranches(e.target.checked)}
                className="accent-emerald-400 w-4 h-4"
              />
              <span>Yalnızca Şubem Bulunan İller</span>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8 gap-1.5 max-h-44 overflow-y-auto pr-1">
            {filteredProvinces.map((prov) => {
              const info = getProvinceLeader(state, prov);
              const isSelected = prov.id === selectedProvince.id;
              const hasBranch = info.playerBranchesHere > 0;
              return (
                <button
                  key={prov.id}
                  type="button"
                  onClick={() => handleSelectProvince(prov)}
                  className={`text-left px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-sky-400 bg-sky-400 text-slate-950 font-bold'
                      : hasBranch
                        ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:border-emerald-300'
                        : 'border-white/10 bg-[#0B1222] text-slate-200 hover:border-sky-400/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold truncate">
                      {String(prov.plateNumber).padStart(2, '0')} {prov.name}
                    </span>
                  </div>
                  <div
                    className={`text-[10px] font-mono tabular-nums mt-0.5 ${
                      isSelected ? 'text-slate-900 font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {info.playerBranchesHere}/{prov.districts.length} ilçe · G{prov.developmentLevel}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Selected Province ALL Districts List (Only Provinces & Districts) */}
      <section className="game-panel rounded-2xl border-sky-400/25 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10 mb-4">
          <div>
            <div className="text-xs font-bold text-sky-300">
              Plaka {String(selectedProvince.plateNumber).padStart(2, '0')} · {selectedProvince.region} Bölgesi · {DEV_LEVEL_LABEL[selectedProvince.developmentLevel]}
            </div>
            <h3
              className="text-lg font-extrabold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {selectedProvince.name} İlçeleri ({selectedProvince.districts.length} İlçe)
            </h3>
          </div>

          <div className="text-xs text-slate-300">
            İl Lideri:{' '}
            <strong
              className={
                selectedLeader.isPlayerLeading ? 'text-emerald-300' : 'text-amber-300'
              }
            >
              {selectedLeader.leaderName}
            </strong>{' '}
            · Şubeleriniz:{' '}
            <strong className="font-mono text-white tabular-nums">
              {selectedLeader.playerBranchesHere}/{selectedProvince.districts.length}
            </strong>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={districtQuery}
                onChange={(e) => setDistrictQuery(e.target.value)}
                placeholder={`${selectedProvince.name} ilçelerinde ara (${selectedProvince.districts.length} ilçe)...`}
                aria-label="İlçe Ara"
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-white/15 bg-[#0B1222] text-xs text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
              />
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums whitespace-nowrap">
              {filteredDistricts.length} ilçe listeleniyor
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
            {filteredDistricts.map((dist) => {
              const isHighlighted = dist.id === highlightedDistrictId;
              return (
                <div
                  key={dist.id}
                  className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                    dist.opened
                      ? 'border-emerald-400/45 bg-emerald-500/15'
                      : isHighlighted
                        ? 'border-sky-400/60 bg-sky-500/15'
                        : 'border-white/10 bg-[#0B1222]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-extrabold text-white truncate">
                        {dist.name}
                      </h4>
                      {dist.opened ? (
                        <span className="text-[11px] font-bold text-emerald-300 whitespace-nowrap">
                          Şube Aktif
                        </span>
                      ) : isHighlighted ? (
                        <span className="text-[11px] font-bold text-sky-300 whitespace-nowrap">
                          Haritada Seçili
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{dist.tier}</div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300 mt-1.5 font-mono tabular-nums">
                      <span className="text-emerald-300">Gelir: +{formatTRY(dist.monthlyBaseRevenue)}/ay</span>
                      <span>·</span>
                      <span className="text-sky-300">Mevduat: +{formatTRY(dist.depositBonus)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleFocusDistrictOnMap(selectedProvince, dist)}
                      title="Google Maps üzerinde göster"
                      className="game-btn-3d px-2.5 py-1.5 rounded-xl border border-white/15 bg-[#172340] text-slate-200 text-xs font-bold hover:bg-[#1E2E52] cursor-pointer flex items-center gap-1 sm:whitespace-nowrap"
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-sky-300" />
                      <span>Haritada Gör</span>
                    </button>

                    {!dist.opened && (
                      <button
                        type="button"
                        disabled={state.cash < dist.openCost}
                        onClick={() => handleOpenWithCoord(selectedProvince.id, dist.id)}
                        className="game-btn-3d flex-1 min-w-[140px] px-3 py-1.5 rounded-xl bg-emerald-500 border-b-2 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer sm:whitespace-nowrap text-center"
                      >
                        {state.cash < dist.openCost
                          ? `Yetersiz (${formatTRY(dist.openCost)})`
                          : `Şube Aç (${formatTRY(dist.openCost)})`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
