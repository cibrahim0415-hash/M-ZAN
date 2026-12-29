import { formatBankDate, formatTRY, getMarketLeaderboard, getRatingLabel } from '../game/rules';
import type { GameState } from '../game/types';

export function GameOverModal({
  state,
  onRestart,
  onTitle,
}: {
  state: GameState;
  onRestart: () => void;
  onTitle: () => void;
}) {
  const isVictory = state.endReason === 'victory';
  const leaderboard = getMarketLeaderboard(state);
  const rank = leaderboard.findIndex((c) => c.isPlayer) + 1;
  const currentDay = state.day ?? state.month;

  let headline = 'Bankacılık Dönemi Tamamlandı';
  let subtitle = `${state.bankName} (Kurucu: ${state.founderName}), ${formatBankDate(currentDay)} tarihinde ticari faaliyetlerini tamamladı.`;

  if (state.endReason === 'license_revoked') {
    headline = 'Bankacılık Lisansı İptal Edildi';
    subtitle =
      'Ulusal Temel puanınız sıfırlandı. BDDK ve denetim kurulları faaliyet izninizi sonlandırdı.';
  } else if (state.endReason === 'bankrupt') {
    headline = 'Likidite İflası';
    subtitle =
      'Kasa açığı kritik sınırı aştı ve banka yükümlülüklerini yerine getiremedi.';
  } else if (state.endReason === 'satisfaction_collapse') {
    headline = 'Müşteri Güveni Çöktü';
    subtitle =
      'Yoğun memnuniyetsizlik ve davalar nedeniyle mevduat sahipleri bankadan tamamen çekildi.';
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={headline}
      className="fixed inset-0 z-50 bg-[#050814]/80 flex items-center justify-center p-4"
    >
      <div className="game-panel w-full max-w-lg rounded-2xl border-sky-400/35 bg-[#10192E] text-white p-6 sm:p-8 shadow-2xl">
        <div
          className={`text-xs font-bold mb-1 ${
            isVictory ? 'text-emerald-300' : 'text-rose-400'
          }`}
        >
          {isVictory ? 'Dönem Zaferi' : 'Görev Sona Erdi'} · Sektör #{rank}
        </div>
        <h2
          className="text-2xl sm:text-3xl font-extrabold mb-2 text-white"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {headline}
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed mb-6">
          {subtitle}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3">
            <div className="text-[11px] text-slate-400">Net Birikimli Kâr</div>
            <div className="font-mono font-bold text-base text-emerald-300 tabular-nums mt-0.5 whitespace-nowrap">
              {formatTRY(state.totalProfit)}
            </div>
          </div>
          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3">
            <div className="text-[11px] text-slate-400">Banka Derecesi</div>
            <div className="font-mono font-bold text-base text-amber-300 mt-0.5">
              {state.rating} · {getRatingLabel(state.rating)}
            </div>
          </div>
          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3">
            <div className="text-[11px] text-slate-400">Şube / Sektör Sırası</div>
            <div className="font-mono font-bold text-base text-white tabular-nums mt-0.5">
              {state.openedBranches.length} Şube · #{rank}
            </div>
          </div>
          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3">
            <div className="text-[11px] text-slate-400">Memnuniyet / Temel</div>
            <div className="font-mono font-bold text-base text-sky-300 tabular-nums mt-0.5">
              %{state.satisfaction} / %{state.nationalFoundation}
            </div>
          </div>
          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3">
            <div className="text-[11px] text-slate-400">Teslim Edilen Birim</div>
            <div className="font-mono font-bold text-base text-white tabular-nums mt-0.5">
              {state.unitsDelivered} Daire/Villa
            </div>
          </div>
          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3">
            <div className="text-[11px] text-slate-400">Dava Sicili</div>
            <div className="font-mono font-bold text-base text-white tabular-nums mt-0.5">
              {state.lawsuitsWonOrSettled} Çözüldü · {state.lawsuitsLost} Kayıp
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="game-btn-3d flex-1 py-3 px-5 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 text-slate-950 font-extrabold text-sm hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
          >
            Yeniden Başla
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="game-btn-3d py-3 px-5 rounded-xl border border-white/15 bg-[#172340] text-slate-200 font-bold text-sm hover:bg-[#1E2E52] cursor-pointer whitespace-nowrap"
          >
            Ana Menü
          </button>
        </div>
      </div>
    </div>
  );
}

export function GuideModal({ onClose }: { onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Katılım Bankacılığı İlkeleri"
      className="fixed inset-0 z-50 bg-[#050814]/80 flex items-center justify-center p-4"
    >
      <div className="game-panel w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border-sky-400/35 bg-[#10192E] text-white p-6 sm:p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4 mb-4">
          <h2
            className="text-2xl font-extrabold text-sky-300"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Faizsiz Katılım Bankacılığı Nasıl İşler?
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="game-btn-3d px-3.5 py-1.5 rounded-xl border border-white/15 bg-[#172340] text-xs font-bold text-slate-200 hover:bg-[#1E2E52] cursor-pointer"
          >
            Kapat
          </button>
        </div>

        <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3.5">
            <h3 className="font-extrabold text-emerald-300 mb-1">1. Murabaha (Ticaret &amp; Mal Alım Satımı)</h3>
            <p>
              Katılım bankaları para satıp faiz almaz; müşterinin ihtiyaç duyduğu makine, hammadde veya konutu satıcıdan bizzat peşin alır ve önceden belirlenen şeffaf kâr payıyla vadeli satar. Arkasında gerçek fatura ve mal teslimi yoksa işlem faiz sayılır.
            </p>
          </div>
          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3.5">
            <h3 className="font-extrabold text-emerald-300 mb-1">2. Mudarebe (Kâr ve Zarar Ortaklığı Havuzu)</h3>
            <p>
              Tasarruf sahipleri paralarını Katılma Hesabına yatırır. Banka bu fonu reel ticaret ve inşaat projelerinde işletir; dönem sonunda oluşan gerçek kârı önceden anlaşılan oranda (ör. %75–%85) müşterilerle paylaşır.
            </p>
          </div>
          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3.5">
            <h3 className="font-extrabold text-emerald-300 mb-1">3. İcare &amp; İstisna (Kiralama ve Müteahhitlik)</h3>
            <p>
              Banka inşa ettiği konut/plazaları veya makineleri İcare sözleşmesiyle kiraya vererek düzenli kira geliri elde edebilir. İstisna sözleşmesi ise üretilecek tesis veya binaların aşamalı inşaat finansmanıdır.
            </p>
          </div>
          <div className="rounded-xl bg-[#0B1222] border border-white/10 p-3.5">
            <h3 className="font-extrabold text-sky-300 mb-1">4. Borsa, Türkiye Haritası ve Uzman Kadro</h3>
            <p>
              Döviz, Altın ve reel şirket hisselerinden (THYAO, ASELS, EKGYO, EREGL vb.) oluşan hazine portföyü, inşaat ve döviz harcamalarınıza göre tepki verir. Türkiye haritasında şehirlerin gelişmişlik seviyesine göre ilçe şubeleri açıp üniversite mezunlarını veya rakip banka müdürlerini kâr payıyla şubelere atayabilirsiniz.
            </p>
          </div>
          <div className="rounded-xl bg-rose-500/10 border border-rose-400/35 p-3.5">
            <h3 className="font-extrabold text-rose-300 mb-1">5. Ulusal Temel ve Hukuki Sorumluluk</h3>
            <p>
              Mal alımsız nakit çevrimi, gıda stokçuluğu, kaçak kıyı/tarım imarı veya %15 zorunlu karşılık ihlali Ulusal Temel cezalarına yol açar. Tekrarlanan fahiş vade farkları ve ekonomik/kusurlu malzeme kullanımı ise müşteri davası doğurur.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
