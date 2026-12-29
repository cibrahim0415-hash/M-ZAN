import { useState } from 'react';
import { Award } from 'lucide-react';
import {
  formatBankDate,
  formatTRY,
  getBalanceSheetSummary,
  getBankRiskMetrics,
  getMarketLeaderboard,
} from '../game/rules';
import type { AwardRecord, AwardShelf, GameState } from '../game/types';

interface BalanceAwardsProps {
  state: GameState;
}

const SHELVES: AwardShelf[] = [
  'Ticari Büyüme',
  'Müteahhitlik & Şehircilik',
  'İtibar & Şube Ağı',
];

export function BalanceAwards({ state }: BalanceAwardsProps) {
  const [selectedAward, setSelectedAward] = useState<AwardRecord | null>(null);
  const [bannerErr, setBannerErr] = useState(false);
  const balance = getBalanceSheetSummary(state);
  const leaderboard = getMarketLeaderboard(state);
  const riskMetrics = getBankRiskMetrics(state);

  const partnerEquity = state.partners.reduce((s, p) => s + p.equityPct, 0);
  const founderEquity = 100 - partnerEquity;

  return (
    <div className="space-y-6">
      {/* Vault & Trophy Hall Banner */}
      <section className="game-panel rounded-2xl border-amber-400/35 overflow-hidden grid grid-cols-1 md:grid-cols-[240px_1fr]">
        <div className="relative h-32 sm:h-40 md:h-auto bg-[#0B1222]">
          {!bannerErr ? (
            <img
              src="/src/assets/images/game_desk_vault_awards_1795795292075.jpg"
              alt="Banka hazinesi ve prestij ödül vitrini"
              referrerPolicy="no-referrer"
              onError={() => setBannerErr(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xs font-bold text-amber-300">
              Hazine &amp; Ödül Vitrini
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#111A2E]/65 pointer-events-none" />
        </div>
        <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Genel Merkez Bilançosu · Sektör Ligi &amp; Ödüller
            </div>
            <h2
              className="text-lg sm:text-xl font-extrabold text-white mt-0.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Şirket Bilançosu &amp; Ortaklık Yapısı
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Kurucu: <strong className="text-white">{state.founderName}</strong> (%{founderEquity} Hisse)
              {state.partners.length > 0 &&
                ` · Ortaklar: ${state.partners.map((p) => `${p.name} (%${p.equityPct})`).join(', ')}`}
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/35 rounded-xl px-3 py-1.5 tabular-nums whitespace-nowrap">
            Zorunlu Karşılık Oranı: %{balance.reserveRatioPct}
          </span>
        </div>
      </section>

      {/* 1. Şirket Bilançosu */}
      <section className="game-panel rounded-2xl p-4 sm:p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Aktifler (Varlıklar) */}
          <div className="rounded-xl border border-sky-400/25 bg-[#0B1222] p-4 space-y-2.5 text-xs">
            <h3 className="text-sm font-extrabold text-sky-300 pb-2 border-b border-white/10">
              Aktifler (Varlıklar)
            </h3>
            <div className="flex justify-between">
              <span className="text-slate-300">Kasa &amp; Nakit Likiditesi</span>
              <span className="font-mono font-bold text-white tabular-nums whitespace-nowrap">
                {formatTRY(balance.cash)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Borsa, Döviz &amp; Altın Portföyü</span>
              <span className="font-mono font-bold text-white tabular-nums whitespace-nowrap">
                {formatTRY(balance.marketPortfolio)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Gayrimenkul &amp; Şantiye Varlıkları</span>
              <span className="font-mono font-bold text-white tabular-nums whitespace-nowrap">
                {formatTRY(balance.propertyPortfolio)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Vadeli Murabaha Alacakları</span>
              <span className="font-mono font-bold text-white tabular-nums whitespace-nowrap">
                {formatTRY(balance.receivables)}
              </span>
            </div>
            <div className="flex justify-between pt-2.5 border-t border-white/15 font-extrabold text-sm text-sky-300">
              <span>Toplam Aktifler</span>
              <span className="font-mono tabular-nums whitespace-nowrap">
                {formatTRY(balance.totalAssets)}
              </span>
            </div>
          </div>

          {/* Pasifler (Yükümlülükler ve Özsermaye) */}
          <div className="rounded-xl border border-emerald-400/25 bg-[#0B1222] p-4 space-y-2.5 text-xs">
            <h3 className="text-sm font-extrabold text-emerald-300 pb-2 border-b border-white/10">
              Pasifler (Kaynaklar &amp; Özsermaye)
            </h3>
            <div className="flex justify-between">
              <span className="text-slate-300">Mudarebe Katılma Havuzu (Mevduat)</span>
              <span className="font-mono font-bold text-white tabular-nums whitespace-nowrap">
                {formatTRY(balance.depositPool)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Kuruluş &amp; Ortak Sermayesi</span>
              <span className="font-mono font-bold text-white tabular-nums whitespace-nowrap">
                {formatTRY(state.initialCapital)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Birikimli Net Dönem Kârı</span>
              <span
                className={`font-mono font-bold tabular-nums whitespace-nowrap ${
                  state.totalProfit >= 0 ? 'text-emerald-300' : 'text-rose-400'
                }`}
              >
                {formatTRY(state.totalProfit)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Aylık Personel Maaş Gideri</span>
              <span className="font-mono font-bold text-amber-300 tabular-nums whitespace-nowrap">
                -{formatTRY(balance.monthlySalaries)}/ay
              </span>
            </div>
            <div className="flex justify-between pt-2.5 border-t border-white/15 font-extrabold text-sm text-emerald-300">
              <span>Net Özsermaye</span>
              <span className="font-mono tabular-nums whitespace-nowrap">
                {formatTRY(balance.equity)}
              </span>
            </div>
          </div>
        </div>

        {/* Banka Genel Riski ve Dava Eşiği Dağılımı */}
        <div className="mt-4 rounded-xl border border-white/10 bg-[#0B1222] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-extrabold text-white">
              Banka Genel Riski &amp; Müşteri Dava Baskısı Analizi
            </h3>
            <span
              className={`font-mono text-xs font-bold tabular-nums whitespace-nowrap ${
                riskMetrics.overallRiskPct >= 68
                  ? 'text-rose-400'
                  : riskMetrics.overallRiskPct >= 45
                    ? 'text-amber-300'
                    : 'text-emerald-300'
              }`}
            >
              Genel Risk: %{riskMetrics.overallRiskPct} ({riskMetrics.riskLevelLabel})
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-white/10 bg-[#111A2E] p-3">
              <div className="text-slate-400">Müşteri Memnuniyetsizliği</div>
              <div className="font-mono font-bold text-sm text-white tabular-nums mt-0.5">
                %{riskMetrics.dissatisfactionPct}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#111A2E] p-3">
              <div className="text-slate-400">İşlem Risk Büyüklüğü</div>
              <div className="font-mono font-bold text-sm text-amber-300 tabular-nums mt-0.5">
                {riskMetrics.riskMagnitudeScore} / 60
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#111A2E] p-3">
              <div className="text-slate-400">Ulusal Temel Riski</div>
              <div className="font-mono font-bold text-sm text-sky-300 tabular-nums mt-0.5">
                %{riskMetrics.nationalRiskPct}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#111A2E] p-3">
              <div className="text-slate-400">Dava Eşiği ({state.greedWarnings}/3 Uyarı)</div>
              <div className="font-mono font-bold text-sm text-rose-400 tabular-nums mt-0.5">
                %{riskMetrics.lawsuitPressurePct} / %75
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Başlangıç İş Birliği Karşılaştırması */}
      <section className="game-panel rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <h2
            className="text-lg font-extrabold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Başlangıç İş Birliği Karşılaştırması
          </h2>
          <span className="text-[11px] text-slate-400">
            AI işaretli kurumlar başlangıç iş birliği içindir · Gerçek sıralama için Dünya Sıralaması
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/15 text-xs text-slate-400">
                <th className="py-2 pr-3 font-bold">Sıra</th>
                <th className="py-2 pr-3 font-bold">Banka Adı</th>
                <th className="py-2 pr-3 font-bold">Şube</th>
                <th className="py-2 pr-3 font-bold">Derece</th>
                <th className="py-2 text-right font-bold">Varlık Gücü</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {leaderboard.map((entry, idx) => (
                <tr
                  key={entry.name}
                  className={
                    entry.isPlayer
                      ? 'bg-emerald-500/15 font-bold text-emerald-200'
                      : 'text-slate-200'
                  }
                >
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-amber-300">
                    #{idx + 1}
                  </td>
                  <td className="py-2.5 pr-3 text-white">
                    <span className="inline-flex items-center gap-1.5">
                      <span>{entry.name}</span>
                      {entry.isPlayer ? (
                        <span className="text-emerald-300 text-xs">(Sizin Bankanız)</span>
                      ) : (
                        <span
                          title="Başlangıç iş birliği için yapay zeka kurum"
                          className="px-1 py-0.5 rounded border border-white/15 bg-white/[0.04] text-[9px] font-medium text-slate-400 leading-none"
                        >
                          AI
                        </span>
                      )}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums">
                    {entry.branchesCount}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-sky-300">{entry.rating}</td>
                  <td className="py-2.5 text-right font-mono font-bold text-emerald-300 tabular-nums whitespace-nowrap">
                    {formatTRY(entry.assetScore)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Raf Raf Ödül Vitrini */}
      <section className="space-y-4">
        <div>
          <h2
            className="text-xl font-extrabold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Ödül Vitrini (Raflar)
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
            Kazanılan ödüllere tıklayarak o yılki kâr/zarar, kazanç, müşteri kazanımı, risk ve kâr yüzdesini inceleyebilirsiniz.
          </p>
        </div>

        <div className="space-y-4">
          {SHELVES.map((shelfName) => {
            const shelfAwards = state.awards.filter((a) => a.shelf === shelfName);
            return (
              <div
                key={shelfName}
                className="game-panel rounded-2xl p-4"
              >
                <div className="text-xs font-extrabold uppercase tracking-wider text-sky-300 mb-3 pb-2 border-b border-white/10">
                  Raf: {shelfName}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {shelfAwards.map((aw) => (
                    <button
                      key={aw.id}
                      type="button"
                      onClick={() => setSelectedAward(aw)}
                      className={`game-btn-3d text-left rounded-2xl border p-3.5 flex items-start gap-3 cursor-pointer ${
                        aw.unlocked
                          ? 'border-amber-400/60 bg-gradient-to-br from-amber-500/20 to-[#141D35] hover:border-amber-300'
                          : 'border-white/10 bg-[#0B1222] opacity-75 hover:opacity-100'
                      }`}
                    >
                      <div
                        className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                          aw.unlocked
                            ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        <Award className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-white">
                          {aw.title}
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5">
                          {aw.description}
                        </p>
                        <div className="text-[11px] font-bold mt-1.5 text-emerald-300">
                          {aw.unlocked && aw.snapshot
                            ? `Kazanıldı (${aw.snapshot.unlockedYear} · Ay ${aw.snapshot.unlockedMonth}) — Detay için tıklayın`
                            : 'Henüz Kazanılmadı'}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Award Snapshot Detail Modal */}
      {selectedAward && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedAward.title}
          className="fixed inset-0 z-50 bg-[#050814]/80 flex items-center justify-center p-4"
        >
          <div className="game-panel w-full max-w-md rounded-2xl border-amber-400/40 p-6 shadow-2xl">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">
              {selectedAward.shelf}
            </div>
            <h3
              className="text-xl font-extrabold text-white mb-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {selectedAward.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mb-4">
              {selectedAward.description}
            </p>

            {selectedAward.unlocked && selectedAward.snapshot ? (
              <div className="grid grid-cols-2 gap-3 mb-5 text-xs">
                <div className="rounded-xl border border-white/10 bg-[#0B1222] p-3">
                  <div className="text-slate-400">Kazanıldığı Tarih</div>
                  <div className="font-mono font-bold text-sm text-white tabular-nums mt-0.5">
                    {formatBankDate(selectedAward.snapshot.unlockedMonth)}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1222] p-3">
                  <div className="text-slate-400">Yıllık Kâr / Zarar</div>
                  <div className="font-mono font-bold text-sm text-emerald-300 tabular-nums mt-0.5 whitespace-nowrap">
                    {formatTRY(selectedAward.snapshot.netProfitLoss)}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1222] p-3">
                  <div className="text-slate-400">Toplam Kazanç (Hasılat)</div>
                  <div className="font-mono font-bold text-sm text-sky-300 tabular-nums mt-0.5 whitespace-nowrap">
                    {formatTRY(selectedAward.snapshot.totalRevenue)}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1222] p-3">
                  <div className="text-slate-400">Müşteri Kazanımı</div>
                  <div className="font-mono font-bold text-sm text-white tabular-nums mt-0.5">
                    {selectedAward.snapshot.customersGained} Müşteri/Proje
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1222] p-3">
                  <div className="text-slate-400">% Risk Oranı</div>
                  <div className="font-mono font-bold text-sm text-amber-300 tabular-nums mt-0.5">
                    %{selectedAward.snapshot.riskPct}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1222] p-3">
                  <div className="text-slate-400">% Kâr Oranı</div>
                  <div className="font-mono font-bold text-sm text-emerald-300 tabular-nums mt-0.5">
                    %{selectedAward.snapshot.profitPct}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-[#0B1222] p-4 text-xs text-slate-300 mb-5">
                Bu ödül henüz kazanılmadı. Hedef şartı sağlandığında o yılki tüm bilanço ve risk verileriyle vitrinde açılacaktır.
              </div>
            )}

            <button
              type="button"
              onClick={() => setSelectedAward(null)}
              className="game-btn-3d w-full py-2.5 rounded-xl bg-sky-400 border-b-4 border-sky-600 text-slate-950 text-xs font-extrabold hover:bg-sky-300 cursor-pointer"
            >
              Kapat
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
