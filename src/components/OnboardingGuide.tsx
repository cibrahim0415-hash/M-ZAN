import { useState } from 'react';
import { X, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { DeskTab } from '../game/types';

interface OnboardingGuideProps {
  onClose: () => void;
  onSelectTab?: (tab: DeskTab) => void;
  isFromTitle?: boolean;
}

interface GuideOption {
  tab: DeskTab;
  stepNo: string;
  title: string;
  shortLabel: string;
  whatItDoes: string;
  imageSrc: string;
  imageAlt: string;
  bullets: string[];
  proTip: string;
}

const GUIDE_OPTIONS: GuideOption[] = [
  {
    tab: 'customers',
    stepNo: '01',
    title: 'Müşteri Masası & Murabaha İlkeleri',
    shortLabel: 'Müşteri & Murabaha',
    whatItDoes:
      'Faizsiz bankacılığın kalbidir. Gerçek ticaret ve mal alım-satım taleplerini (Murabaha, İcare, İstisna, Katılma) onaylayarak kâr elde edersiniz.',
    imageSrc: '/src/assets/images/asset_industrial_factory_1795530941285.jpg',
    imageAlt: 'Reel üretim tesisi ve sanayi finansmanı',
    bullets: [
      'Usulsüz nakit kredi / hayali fatura tuzaklarını mutlaka Reddet butonuyla eleyin.',
      'Her ay Katılma Havuzu (Mudarebe) kâr payını dağıtarak mevduat tabanını büyütün.',
      'Sayfanın altındaki Katılım Akademisi sorularını çözerek +₺65.000 teşvik kazanın.',
    ],
    proTip:
      'Yüksek marjlı onay ilk seferde dava açmaz; ancak 3 uyarı sınırı, müşteri memnuniyetsizlik yüzdesi (%) ve işlemin risk büyüklüğü birleşerek Banka Genel Riskini ve Dava Eşiğini (%75) yükseltir.',
  },
  {
    tab: 'tenders',
    stepNo: '02',
    title: 'İhale Salonu (Arsa, Fabrika & Toplu Konut)',
    shortLabel: 'İhale Salonu',
    whatItDoes:
      'Kamu ve özel sektör gayrimenkul ihalelerine rakip konsorsiyumlara karşı teklif vererek portföyünüze arsa ve projeler katarsınız.',
    imageSrc: '/src/assets/images/asset_land_parcel_1795528256554.jpg',
    imageAlt: 'İhale ile alınan ticari ve imarlı arsa',
    bullets: [
      'Her ihalenin arsa m² alanı, beklenen kâr oranı, risk yüzdesi ve ulusal temel etkisi açıkça yazar.',
      'Kıyı veya tarım alanı tahribatı gibi zararlı ihalelere girerseniz BDDK & Çevre Kurulu ceza keser.',
      'Ankara şubesi ve Proje Uzmanı işe alımı ihale maliyetini %11’e kadar düşürür.',
    ],
    proTip:
      'Kâr oranı yüksek imarlı arsaları alıp 3. masada villa sitesi veya plazaya dönüştürmek en yüksek getiriyi sağlar.',
  },
  {
    tab: 'properties',
    stepNo: '03',
    title: 'Müteahhitlik & Şantiye Yönetimi',
    shortLabel: 'Şantiye & Müteahhit',
    whatItDoes:
      'Satın aldığınız arsaların üzerine kat sayısı, daire/villa adedi ve malzeme kalitesini seçerek bizzat inşaat yaptırır, aşamaları canlı izlersiniz.',
    imageSrc: '/src/assets/images/construction_framing_1795530939416.jpg',
    imageAlt: 'Kule vinç ile yükselen betonarme inşaat şantiyesi',
    bullets: [
      'İnşaat sürerken şantiye kesitinde yükselen katları, kule vinci ve kalan ay sayısını anlık takip edin.',
      'Aceleniz varsa "Ek Vardiya ile Hızlandır" (-₺120.000) ile inşaatı 1 ay erken bitirin.',
      '1. Sınıf Deprem Güvenli malzeme seçimi hem Ulusal Temel puanını artırır hem Özel Ödül kazandırır.',
    ],
    proTip:
      'İnşaat bitince gelen taliplere peşin/Murabaha satabilir ya da İcare modeliyle aylık kira bağlayabilirsiniz.',
  },
  {
    tab: 'exchange',
    stepNo: '04',
    title: 'Online Borsa İstanbul, Döviz & Altın',
    shortLabel: 'Online Borsa & Altın',
    whatItDoes:
      'Gerçek dünya piyasa verileriyle senkronize çalışan zikzaklı grafikler üzerinden Dolar, Euro, Sterlin, Gram/Tam/Ata Altın ve BIST hisseleri alıp satarsınız.',
    imageSrc: '/src/assets/images/asset_gold_treasury_1795530940718.jpg',
    imageAlt: 'Altın külçe ve hazine yatırım masası',
    bullets: [
      'Üstteki "Canlı Piyasa Yenile" butonuyla gerçek kur, altın ve BIST fiyatlarını çekebilirsiniz.',
      'Sizin inşaat harcamalarınız EKGYO & EREGL hisselerini, yüklü döviz alımlarınız ise kurları hareketlendirir.',
      'Zikzak grafiklerdeki dip seviyelerden alıp tepe noktalarında satarak nakdinizi katlayın.',
    ],
    proTip:
      'Kasayı zorunlu karşılık (%15) altına düşürecek kadar tüm nakdi tek hisseye bağlamamaya dikkat edin.',
  },
  {
    tab: 'map',
    stepNo: '05',
    title: '81 İl Türkiye Haritası & Tüm İlçeler',
    shortLabel: '81 İl Haritası',
    whatItDoes:
      'İstanbul’un 39 ilçesi dahil Türkiye’nin 81 ilindeki tüm resmi ilçelerde şube açabilir, şehir liderliğini rakip bankalardan alabilirsiniz.',
    imageSrc: '/src/assets/images/game_hero_city_tycoon_1795795289702.jpg',
    imageAlt: 'Türkiye genelindeki modern banka şube ağı',
    bullets: [
      'Harita üzerinden dilediğiniz ile tıklayın ve o ilin tüm ilçelerini anında listeleyin.',
      'Gelişmişlik seviyesine göre büyükşehir ilçeleri daha maliyetli ama aylık getirisi ve mevduatı çok yüksektir.',
      'Parası yeten her ilçede şube açabilir; İzmir, Ankara, Antalya şubeleri özel banka çarpanları kazandırır.',
    ],
    proTip:
      'Başlangıçta sermaye verimliliği için gelişmekte olan Anadolu illerinden düşük maliyetli şubelerle düzenli nakit akışı kurun.',
  },
  {
    tab: 'hr',
    stepNo: '06',
    title: 'Üniversite Kadrosu & Şube Müdürleri',
    shortLabel: 'Kadro & Müdürler',
    whatItDoes:
      'Türkiye’nin önde gelen üniversitelerinden mezun adayları işe alır veya rakip bankaların yıldız yöneticilerini transfer edip şubelere kâr payı (%) ile atarsınız.',
    imageSrc: '/src/assets/images/game_desk_hr_campus_1795795290991.jpg',
    imageAlt: 'Kurumsal yönetim ve üniversite kariyer kampüsü',
    bullets: [
      'Her ay üniversite kariyer merkezlerinden yeni iş teklifi başvuruları gelir (transfer ücreti yoktur).',
      'İsterseniz Bereket veya Anadolu Bankası’nın deneyimli yöneticilerini bonservis ödeyerek transfer edin.',
      'Atadığınız müdürleri sonradan başka bir şehrin şubesine % kâr payı değiştirerek kaydırabilirsiniz.',
    ],
    proTip:
      'Yüksek kâr getiren metropol şubelere yetenek puanı yüksek müdürler atamak aylık net geliri hızla artırır.',
  },
  {
    tab: 'awards',
    stepNo: '07',
    title: 'Bilanço, Ödül Rafı & Sektör Sıralaması',
    shortLabel: 'Bilanço & Ödüller',
    whatItDoes:
      'Bankanızın varlık-yükümlülük bilançosunu, rakip bankalar arasındaki genel sıralamasını ve raf raf kazanılan ödüllerin tarihsel karnesini incelersiniz.',
    imageSrc: '/src/assets/images/game_desk_vault_awards_1795795292075.jpg',
    imageAlt: 'Banka hazinesi ve prestij ödül vitrini',
    bullets: [
      'Aktif toplamı, katılma havuzu, ortak sermayesi ve zorunlu karşılık oranını tek bakışta görün.',
      'Açılan ödül kupalarının üzerine tıklayarak kazanıldığı tarihteki kâr/zarar, % kâr ve % risk raporunu inceleyin.',
      'Üstteki Banka Amacı yolundaki 4 aşamayı tamamlayarak Türkiye’nin lider AAA Katılım Bankası olun.',
    ],
    proTip:
      'Ödülleri erken aylarda açmak bilançonuzun büyüme hızını belgelemek için harika bir göstergedir.',
  },
  {
    tab: 'court',
    stepNo: '08',
    title: 'Hukuk Servisi & Ulusal Temel Denetimi',
    shortLabel: 'Mahkeme & Denetim',
    whatItDoes:
      'Müşterilerin açtığı davaları yöneteceğiniz (Uzlaşma, Savunma, Erteleme) ve BDDK ceza kayıtlarını takip edeceğiniz denetim merkezidir.',
    imageSrc: '/src/assets/images/game_desk_court_gavel_1795795291378.jpg',
    imageAlt: 'Ticaret mahkemesi ve hukuk denetimi',
    bullets: [
      'Tek hatada hemen dava açılmaz; tekrarlanan fahiş marj veya kötü malzeme sonrası dava gelir.',
      'Süresi dolan davalar gıyabınızda ağır tazminatla kaybedilir, bu yüzden aktif davaları bekletmeyin.',
      'Ulusal Temel puanınız %0’a inerse bankacılık lisansınız iptal edilir.',
    ],
    proTip:
      'Haklı değilseniz Savunma yerine Uzlaşma (Sulh) seçmek tazminat yükünü %40 azaltır ve memnuniyeti korur.',
  },
  {
    tab: 'commerce',
    stepNo: '09',
    title: 'Otomobil, Petrol, GES & Tarım Ticareti',
    shortLabel: 'Oto, Petrol & Ticaret',
    whatItDoes:
      'Sıfır otomobil filoları, motorin/bunker petrol sevkiyatları, güneş enerjisi santralleri ve tarım makineleri alıp piyasa endeksi yükseldiğinde kârla satarsınız.',
    imageSrc: '/src/assets/images/trade_cars_fleet_1795531531633.jpg',
    imageAlt: 'Otomobil filosu ve reel emtia ticareti',
    bullets: [
      'Otomobil ve GES/Tarım filolarını İcare ile kiraya vererek her ay düzenli pasif gelir elde edin.',
      'Bursa/Kocaeli şubesi otomobil alışlarında %8 indirim, İzmir/Mersin şubesi petrol satışında +%12 prim kazandırır.',
      'Petrol endeksi dalgalı (zikzaklı) hareket eder; düşükken alıp zirvede satarak yüksek kâr yakalayın.',
    ],
    proTip:
      'Aylık filo kirası gelirleri şube masraflarını dengelemek için harika bir sabit nakit akışıdır.',
  },
  {
    tab: 'audit',
    stepNo: '10',
    title: '17:00 Kasa Kapanışı & İKA İç Kontrol',
    shortLabel: '17:00 Kasa & İKA',
    whatItDoes:
      'Her banka şubesi saat 17:00’a kadar gün sonu kasa mutabakatını kapatmalıdır. Geç kalan veya açık veren şubelere İKA (İç Kontrol) denetimi açıp ceza kesebilirsiniz.',
    imageSrc: '/src/assets/images/game_desk_audit_clock_1795795292108.jpg',
    imageAlt: 'İKA iç kontrol ve 17:00 şube kasa denetimi',
    bullets: [
      'Saat 17:00 olmadan kendi şube kasalarınızı tek tıkla eksiksiz kapatın.',
      'Açık veren veya 17:00’ı aşan şubelere önce "İKA Denetimi Yap" ardından "Ceza Kes & Tahsil Et" uygulayın.',
      'Kapatılmadan dönem atlanırsa sistem otomatik İKA idari cezası uygular.',
    ],
    proTip:
      'İKA uyum puanınızı %90 üzerinde tutmak banka derecenizi ve müşteri güvenini doğrudan korur.',
  },
  {
    tab: 'online',
    stepNo: '11',
    title: 'Canlı Sunucu, Online Ortaklık & Oyuncu Kodu',
    shortLabel: 'Canlı Sunucu & Kod',
    whatItDoes:
      'İsteğe bağlı açılan ayrı WebSocket sunucusuyla benzersiz Oyuncu Kodunuz (OYN-XXXX) üzerinden diğer bankacılarla canlı konsorsiyum kurup sermaye birleştirirsiniz.',
    imageSrc: '/src/assets/images/game_hero_city_tycoon_1795795289702.jpg',
    imageAlt: 'Canlı sunucu ve online bankacılık konsorsiyumu',
    bullets: [
      'Sunucu varsayılan olarak kapalıdır; "Sunucuyu Aç" düğmesiyle dilediğiniz anda canlıya geçebilirsiniz.',
      'Oda Kodu (ORT-XXXX) veya ortağınızın Oyuncu Kodu (OYN-XXXX) ile doğrudan ortaklık odasına bağlanın.',
      'Konsorsiyum projeleri %100 fonlandığında payınız oranında otomatik kâr temettüsü kasaya döner.',
    ],
    proTip:
      'Oyuncu kodunuz kurulum ekranında da görünür ve Firebase bulut kayıt sisteminde ilerlemenizi saklar.',
  },
];

export function OnboardingGuide({
  onClose,
  onSelectTab,
  isFromTitle = false,
}: OnboardingGuideProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = GUIDE_OPTIONS[selectedIdx];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050814]/80 flex items-center justify-center p-2.5 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Oyun Tanıtımı ve Masa Rehberi"
    >
      <div className="game-panel rounded-2xl border-sky-400/35 max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/10 bg-[#0B1222] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
              Seçenekli Banka Yönetimi Tanıtımı
            </div>
            <h2
              className="text-base sm:text-xl font-extrabold text-white leading-snug"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Hangi Masa Ne İşe Yarar? (Adım Adım Keşfet)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tanıtımı kapat"
            className="h-9 w-9 rounded-xl border border-white/15 bg-[#172340] hover:bg-[#1E2E52] flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Top/Left Option Selector + Visual Detail */}
        <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-[240px_1fr] overflow-hidden">
          {/* Option List */}
          <div className="shrink-0 border-b md:border-b-0 md:border-r border-white/10 bg-[#0B1222] p-2.5 sm:p-3 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto">
            {GUIDE_OPTIONS.map((opt, idx) => {
              const active = idx === selectedIdx;
              return (
                <button
                  key={opt.tab}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`text-left px-3 py-2 sm:py-2.5 rounded-xl border text-xs transition-colors cursor-pointer shrink-0 md:shrink flex items-center gap-2 ${
                    active
                      ? 'bg-emerald-500 border-emerald-400 text-slate-950 font-extrabold'
                      : 'bg-[#111A2E] border-white/10 text-slate-200 hover:border-sky-400/40'
                  }`}
                >
                  <span
                    className={`font-mono font-bold text-[11px] px-1.5 py-0.5 rounded ${
                      active ? 'bg-slate-950/15 text-slate-950' : 'bg-[#172340] text-sky-300'
                    }`}
                  >
                    {opt.stepNo}
                  </span>
                  <span className="whitespace-nowrap md:whitespace-normal">{opt.shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Selected Option Showcase */}
          <div className="flex-1 min-h-0 p-4 sm:p-6 overflow-y-auto space-y-3.5 sm:space-y-4">
            <div className="rounded-2xl overflow-hidden border border-white/15 h-36 sm:h-52 bg-[#0B1222] relative">
              <img
                src={current.imageSrc}
                alt={current.imageAlt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090E1C]/90 via-[#090E1C]/25 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <div className="text-[11px] font-mono font-bold text-emerald-300">
                  MODÜL {current.stepNo} / {String(GUIDE_OPTIONS.length).padStart(2, '0')}
                </div>
                <h3
                  className="text-base sm:text-xl font-extrabold leading-snug"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {current.title}
                </h3>
              </div>
            </div>

            <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 p-3.5 text-xs sm:text-sm text-sky-100 leading-relaxed">
              <strong className="block text-xs uppercase tracking-wide text-sky-300 mb-1">
                Bu Ne İşe Yarar?
              </strong>
              {current.whatItDoes}
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-2">
                Nasıl Kullanılır?
              </h4>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-200">
                {current.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-sm bg-emerald-400 shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-3 text-xs sm:text-sm text-amber-100 leading-relaxed">
              <strong className="font-extrabold text-amber-300">Yönetici İpucu:</strong>{' '}
              <span>{current.proTip}</span>
            </div>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="px-4 sm:px-5 py-3 border-t border-white/10 bg-[#0B1222] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={selectedIdx === 0}
              onClick={() => setSelectedIdx((i) => Math.max(0, i - 1))}
              className="game-btn-3d flex-1 sm:flex-none px-3 py-2 rounded-xl border border-white/15 bg-[#172340] text-xs font-bold text-slate-200 hover:bg-[#1E2E52] disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Önceki
            </button>
            <button
              type="button"
              disabled={selectedIdx === GUIDE_OPTIONS.length - 1}
              onClick={() =>
                setSelectedIdx((i) => Math.min(GUIDE_OPTIONS.length - 1, i + 1))
              }
              className="game-btn-3d flex-1 sm:flex-none px-3 py-2 rounded-xl border border-white/15 bg-[#172340] text-xs font-bold text-slate-200 hover:bg-[#1E2E52] disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1"
            >
              Sonraki
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onSelectTab && (
              <button
                type="button"
                onClick={() => {
                  onSelectTab(current.tab);
                  onClose();
                }}
                className="game-btn-3d flex-1 sm:flex-none px-4 py-2 rounded-xl bg-emerald-500 border-b-2 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>{isFromTitle ? 'Oyuna Başla ve Bu Masaya Git' : 'Bu Masaya Git'}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="game-btn-3d px-4 py-2 rounded-xl bg-sky-400 border-b-2 border-sky-600 text-slate-950 text-xs font-extrabold hover:bg-sky-300 cursor-pointer whitespace-nowrap"
            >
              {isFromTitle ? 'Kuruluma Dön' : 'Masaya Dön'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
