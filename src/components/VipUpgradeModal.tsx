import { useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Crown,
  ExternalLink,
  Lock,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import {
  DEFAULT_VIP_PAYMENT_CONFIG,
  isSafeCheckoutUrl,
  type VipPaymentConfig,
  type VipPaymentRequestInput,
} from '../services/firebaseRtdb';

interface VipUpgradeModalProps {
  featureName: string;
  playerId: string;
  accountEmail?: string;
  bankName: string;
  vipPayment?: VipPaymentConfig;
  onClose: () => void;
  onSubmitPaymentRequest: (
    input: VipPaymentRequestInput
  ) => Promise<{ ok: true; requestId: string } | { ok: false; error: string }>;
}

const VIP_PERKS = [
  '3.0x Turbo Canlı Saat Hızı ile günlük operasyonları hızlandırma',
  'Yönetim Kurulu 16 koltuğunu tek tıkla otomatik doldurma',
  'Borsa & Hazine ekranında canlı teknik VIP sinyal analizi',
  'Şantiyede indirimli VIP Ek Vardiya inşaat hızlandırma',
  'İnsan Kaynaklarında VIP Yıldız Kadro aday havuzu tarama',
];

type VipPlan = 'monthly' | 'lifetime';
type PaymentMethod = 'iban' | 'online_card' | 'google_play';

export function VipUpgradeModal({
  featureName,
  playerId,
  accountEmail,
  bankName,
  vipPayment,
  onClose,
  onSubmitPaymentRequest,
}: VipUpgradeModalProps) {
  const cfg = vipPayment ?? DEFAULT_VIP_PAYMENT_CONFIG;
  const hasCheckoutUrl = isSafeCheckoutUrl(cfg.checkoutUrl);

  const [selectedPlan, setSelectedPlan] = useState<VipPlan>('monthly');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('iban');
  const [senderNote, setSenderNote] = useState('');
  const [copiedField, setCopiedField] = useState<'iban' | 'ref' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const selectedPrice =
    selectedPlan === 'lifetime' ? cfg.lifetimePriceTry : cfg.monthlyPriceTry;

  const copyValue = (text: string, field: 'iban' | 'ref') => {
    if (!text) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    }
  };

  const handleSubmitNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    const res = await onSubmitPaymentRequest({
      playerId,
      accountEmail,
      bankName,
      plan: selectedPlan,
      amountTry: selectedPrice,
      paymentMethod,
      senderNote,
    });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    setSubmittedRef(res.requestId);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="MİZAN VIP Paket Satın Alma"
      data-testid="vip-modal"
      className="fixed inset-0 z-[90] bg-[#050814]/80 flex items-center justify-center p-2.5 sm:p-4"
    >
      <div className="game-panel max-w-xl w-full max-h-[92dvh] rounded-2xl border-amber-400/50 bg-[#10192E] shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#1A1308] via-[#1B223C] to-[#0D2E36] border-b border-amber-400/25 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/60 flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                <Lock className="w-3 h-3" />
                <span>MİZAN VIP Üyelik</span>
              </div>
              <h2
                className="text-base sm:text-lg font-extrabold text-white leading-snug"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                VIP Paket &amp; Ödeme
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="VIP penceresini kapat"
            data-testid="vip-modal-close-btn"
            className="h-8 w-8 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Locked Feature Banner */}
          <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="text-amber-200 font-medium truncate">
              Seçilen Özellik: <strong className="text-white">{featureName}</strong>
            </span>
            <span className="font-mono font-extrabold text-[10px] text-amber-300 whitespace-nowrap shrink-0">
              ÜCRETLİ VIP
            </span>
          </div>

          {submittedRef ? (
            <div
              data-testid="vip-payment-submitted"
              className="rounded-2xl border border-emerald-400/45 bg-emerald-500/10 p-5 text-center space-y-3"
            >
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <h3 className="text-base font-extrabold text-white">
                Ödeme Bildiriminiz Alındı
              </h3>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                <strong>
                  {selectedPlan === 'lifetime' ? 'Ömür Boyu VIP' : 'Aylık VIP'} (₺{selectedPrice})
                </strong>{' '}
                ödemeniz kontrol edilip onaylandıktan sonra VIP özellikler tüm cihazlarınızda otomatik olarak açılacaktır.
              </p>
              <div className="rounded-xl border border-white/10 bg-[#0B1222] px-3 py-2 text-[11px] font-mono text-slate-300">
                Takip No: <span className="text-emerald-300 font-bold">{submittedRef}</span>
                {' · '}Oyuncu: <span className="text-white font-bold">{playerId}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="game-btn-3d px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer"
              >
                Oyuna Dön
              </button>
            </div>
          ) : (
            <>
              {/* Plan Selection */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-200">1. VIP Paket Seçin</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-testid="vip-plan-monthly"
                    aria-pressed={selectedPlan === 'monthly'}
                    onClick={() => setSelectedPlan('monthly')}
                    className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      selectedPlan === 'monthly'
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-white/10 bg-[#0B1222] hover:border-amber-400/40'
                    }`}
                  >
                    <div className="text-[11px] font-bold text-amber-300">Aylık VIP</div>
                    <div className="text-lg font-extrabold font-mono text-white tabular-nums mt-0.5">
                      ₺{cfg.monthlyPriceTry}
                    </div>
                    <div className="text-[10px] text-slate-400">30 gün geçerli</div>
                  </button>

                  <button
                    type="button"
                    data-testid="vip-plan-lifetime"
                    aria-pressed={selectedPlan === 'lifetime'}
                    onClick={() => setSelectedPlan('lifetime')}
                    className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      selectedPlan === 'lifetime'
                        ? 'border-amber-400 bg-amber-500/15'
                        : 'border-white/10 bg-[#0B1222] hover:border-amber-400/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-emerald-300">Ömür Boyu VIP</span>
                      <span className="text-[9px] font-extrabold text-slate-950 bg-emerald-400 px-1.5 py-0.5 rounded">
                        AVANTAJ
                      </span>
                    </div>
                    <div className="text-lg font-extrabold font-mono text-white tabular-nums mt-0.5">
                      ₺{cfg.lifetimePriceTry}
                    </div>
                    <div className="text-[10px] text-slate-400">Tek seferlik ödeme</div>
                  </button>
                </div>
              </div>

              {/* Payment Method Tabs */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-200">2. Ödeme Yöntemi Seçin</div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    data-testid="vip-method-iban"
                    onClick={() => setPaymentMethod('iban')}
                    className={`rounded-xl border px-2 py-2.5 text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                      paymentMethod === 'iban'
                        ? 'border-sky-400 bg-sky-500/15 text-white'
                        : 'border-white/10 bg-[#0B1222] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <Building2 className="w-4 h-4 text-sky-300" />
                    <span className="text-[11px] font-bold leading-tight">Havale / EFT</span>
                  </button>

                  <button
                    type="button"
                    data-testid="vip-method-online_card"
                    onClick={() => setPaymentMethod('online_card')}
                    className={`rounded-xl border px-2 py-2.5 text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                      paymentMethod === 'online_card'
                        ? 'border-emerald-400 bg-emerald-500/15 text-white'
                        : 'border-white/10 bg-[#0B1222] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-emerald-300" />
                    <span className="text-[11px] font-bold leading-tight">Online Kart</span>
                  </button>

                  <button
                    type="button"
                    data-testid="vip-method-google_play"
                    onClick={() => setPaymentMethod('google_play')}
                    className={`rounded-xl border px-2 py-2.5 text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                      paymentMethod === 'google_play'
                        ? 'border-amber-400 bg-amber-500/15 text-white'
                        : 'border-white/10 bg-[#0B1222] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <Smartphone className="w-4 h-4 text-amber-300" />
                    <span className="text-[11px] font-bold leading-tight">Google Play</span>
                  </button>
                </div>
              </div>

              {/* Payment Method Details */}
              <div className="rounded-xl border border-white/10 bg-[#0B1222] p-3.5 space-y-2.5 text-xs">
                {paymentMethod === 'iban' && (
                  <>
                    <div className="font-bold text-sky-300">{cfg.bankNameLabel}</div>
                    {cfg.iban ? (
                      <div className="flex items-center justify-between gap-2 rounded-lg bg-[#111A2E] border border-white/10 px-3 py-2">
                        <div className="min-w-0">
                          <div className="text-[10px] text-slate-400">IBAN Numarası</div>
                          <div className="font-mono font-bold text-white text-xs truncate">
                            {cfg.iban}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyValue(cfg.iban, 'iban')}
                          className="px-2.5 py-1.5 rounded-lg bg-sky-500/20 text-sky-200 hover:bg-sky-500/30 font-bold text-[11px] shrink-0 cursor-pointer flex items-center gap-1"
                        >
                          {copiedField === 'iban' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedField === 'iban' ? 'Kopyalandı' : 'Kopyala'}</span>
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                        IBAN bilgisi yönetici tarafından henüz tanımlanmadı. Aşağıdan ödeme talebi bırakabilirsiniz.
                      </div>
                    )}

                    {cfg.ibanOwner && (
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Alıcı Adı</span>
                        <span className="font-bold text-white">{cfg.ibanOwner}</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 rounded-lg bg-[#111A2E] border border-white/10 px-3 py-2">
                      <div className="min-w-0">
                        <div className="text-[10px] text-slate-400">Açıklama Kodu (Zorunlu)</div>
                        <div className="font-mono font-bold text-amber-300 text-xs">{playerId}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyValue(playerId, 'ref')}
                        className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 font-bold text-[11px] shrink-0 cursor-pointer flex items-center gap-1"
                      >
                        {copiedField === 'ref' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedField === 'ref' ? 'Kopyalandı' : 'Kopyala'}</span>
                      </button>
                    </div>
                  </>
                )}

                {paymentMethod === 'online_card' && (
                  <div className="space-y-2.5">
                    <div className="font-bold text-emerald-300">
                      3D Secure Güvenli Online Kart Ödeme
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Kart numarası veya CVV bilginiz uygulama içinde <strong>asla istenmez</strong>; ödeme doğrudan güvenli ödeme sağlayıcısı (iyzico / PayTR / Shopier / Stripe) üzerinden alınır.
                    </p>
                    {hasCheckoutUrl ? (
                      <a
                        href={cfg.checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="vip-checkout-link"
                        className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Güvenli Ödeme Sayfasına Git (₺{selectedPrice})</span>
                      </a>
                    ) : (
                      <div className="rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                        Online ödeme bağlantısı yönetici tarafından eklendiğinde bu alanda aktif olacaktır. Şimdilik Havale / EFT veya Google Play seçeneğini kullanabilirsiniz.
                      </div>
                    )}
                  </div>
                )}

                {paymentMethod === 'google_play' && (
                  <div className="space-y-2">
                    <div className="font-bold text-amber-300">
                      Google Play Faturalandırma
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Android ve Google Play sürümünde VIP paket satın alımları doğrudan Google Play Faturalandırma sistemi üzerinden güvence altına alınır. Satın alma sonrası oyuncu kodunuz (<span className="font-mono text-white font-bold">{playerId}</span>) ile eşleştirilir.
                    </p>
                  </div>
                )}
              </div>

              {/* Payment Notice Form (NO code input, NO card fields) */}
              <form onSubmit={handleSubmitNotice} className="space-y-2.5 pt-2 border-t border-white/10">
                <label
                  htmlFor="vip-sender-note"
                  className="block text-xs font-bold text-slate-200"
                >
                  3. Gönderen Adı / Dekont Referans Notu <span className="text-slate-400 font-normal">(İsteğe bağlı)</span>
                </label>
                <input
                  id="vip-sender-note"
                  data-testid="vip-sender-note-input"
                  type="text"
                  autoComplete="off"
                  maxLength={160}
                  value={senderNote}
                  onChange={(e) => setSenderNote(e.target.value)}
                  placeholder="Örn: Ad Soyad veya dekont işlem saati"
                  className="w-full px-3 py-2.5 rounded-xl border border-white/15 bg-[#0B1222] text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:border-amber-400"
                />

                {errorMsg && (
                  <div
                    role="alert"
                    data-testid="vip-error-box"
                    className="rounded-xl border border-rose-400/45 bg-rose-500/15 px-3 py-2 text-xs text-rose-200 flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  data-testid="vip-submit-payment-btn"
                  className="game-btn-3d w-full px-4 py-3 rounded-xl bg-amber-400 border-b-4 border-amber-600 text-slate-950 text-xs sm:text-sm font-extrabold hover:bg-amber-300 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                >
                  <Crown className="w-4 h-4" />
                  <span>
                    {submitting
                      ? 'Gönderiliyor...'
                      : `Ödeme Bildirimi Gönder (₺${selectedPrice})`}
                  </span>
                </button>
              </form>

              {/* Included Perks (compact) */}
              <ul className="space-y-1 text-[11px] text-slate-300 pt-1">
                {VIP_PERKS.map((perk) => (
                  <li key={perk} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>

              <div className="rounded-xl border border-white/10 bg-[#0B1222] px-3 py-2 flex items-start gap-2 text-[11px] text-slate-400">
                <ShieldCheck className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                <span>
                  Ödemeniz doğrulandıktan sonra VIP tüm cihazlarınızda otomatik açılır. Bu pencerede promosyon veya erişim kodu kullanılmaz.
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
