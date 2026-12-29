import { useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Megaphone,
  MessageSquarePlus,
  Send,
  Wrench,
  X,
} from 'lucide-react';
import type {
  AdminAnnouncement,
  LiveGameConfig,
  PlayerBanInfo,
} from '../services/firebaseRtdb';

interface AnnouncementBannerProps {
  announcements: AdminAnnouncement[];
  dismissedIds: string[];
  onDismiss: (id: string) => void;
}

export function AnnouncementBanner({
  announcements,
  dismissedIds,
  onDismiss,
}: AnnouncementBannerProps) {
  const activeList = announcements.filter(
    (a) => a.active && !dismissedIds.includes(a.id)
  );
  if (activeList.length === 0) return null;

  const current = activeList[0];
  const toneClasses =
    current.severity === 'urgent'
      ? 'bg-rose-950/90 border-rose-400/40 text-rose-200'
      : current.severity === 'warning'
        ? 'bg-amber-950/90 border-amber-400/40 text-amber-200'
        : 'bg-sky-950/90 border-sky-400/35 text-sky-200';

  return (
    <div
      role="status"
      data-testid="admin-announcement-banner"
      className={`shrink-0 border-b px-4 lg:px-6 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm ${toneClasses}`}
    >
      <div className="flex items-start sm:items-center gap-2.5 min-w-0">
        <Megaphone className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
        <div className="min-w-0">
          <strong className="font-bold mr-1.5 text-white">{current.title}:</strong>
          <span className="break-words">{current.message}</span>
          {activeList.length > 1 && (
            <span className="ml-2 font-mono text-[11px] opacity-80">
              (+{activeList.length - 1} duyuru)
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onDismiss(current.id)}
        aria-label="Duyuruyu kapat"
        className="px-2.5 py-1 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold shrink-0 cursor-pointer flex items-center gap-1"
      >
        <X className="w-3.5 h-3.5" />
        <span>Kapat</span>
      </button>
    </div>
  );
}

interface MaintenanceOverlayProps {
  config: LiveGameConfig;
}

export function MaintenanceOverlay({ config }: MaintenanceOverlayProps) {
  if (!config.maintenanceMode) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sistem Bakım Modu"
      data-testid="maintenance-overlay"
      className="fixed inset-0 z-[100] bg-[#050814]/85 flex items-center justify-center p-4"
    >
      <div className="game-panel max-w-md w-full rounded-2xl border-amber-400/45 bg-[#10192E] p-6 sm:p-7 shadow-2xl text-center space-y-4 text-white">
        <div className="mx-auto w-14 h-14 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300">
          <Wrench className="w-7 h-7" />
        </div>
        <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
          MİZAN Merkezi Sistem Güncellemesi
        </div>
        <h2
          className="text-xl font-extrabold text-white"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Oyun Geçici Bakım Modunda
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          {config.maintenanceMessage ||
            'Sunucu ayarları ve canlı piyasa altyapısı güncelleniyor. Kayıtlı ilerlemeniz güvenle korunmaktadır; bakım tamamlandığında kaldığınız yerden devam edeceksiniz.'}
        </p>
        <div className="rounded-xl border border-white/10 bg-[#0B1222] px-4 py-2.5 text-xs text-slate-300 font-medium">
          Durum canlı olarak izleniyor · Bakım bittiğinde ekran otomatik açılır
        </div>
      </div>
    </div>
  );
}

interface BannedOverlayProps {
  playerId: string;
  banInfo: PlayerBanInfo;
}

export function BannedOverlay({ playerId, banInfo }: BannedOverlayProps) {
  if (!banInfo.isBanned) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hesap Askıya Alındı"
      data-testid="banned-overlay"
      className="fixed inset-0 z-[110] bg-[#050814]/90 flex items-center justify-center p-4"
    >
      <div className="game-panel max-w-md w-full rounded-2xl border-rose-400/50 bg-[#10192E] p-6 sm:p-7 shadow-2xl text-center space-y-4 text-white">
        <div className="mx-auto w-14 h-14 rounded-xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center text-rose-300">
          <Ban className="w-7 h-7" />
        </div>
        <div className="text-xs font-bold uppercase tracking-wider text-rose-400">
          Erişim Kısıtlaması · BDDK &amp; Sistem Denetimi
        </div>
        <h2
          className="text-xl font-extrabold text-white"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Hesabınız Askıya Alındı
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          {banInfo.banReason ||
            'Yönetici tarafından hesabınıza erişim engeli (isBanned) tanımlanmıştır. İtiraz veya inceleme için oyuncu kodunuz ile destek ekibine başvurabilirsiniz.'}
        </p>
        <div className="rounded-xl border border-white/10 bg-[#0B1222] px-4 py-2.5 text-xs text-slate-300">
          Oyuncu Kodunuz:{' '}
          <strong className="font-mono text-sky-300">{playerId}</strong>
        </div>
      </div>
    </div>
  );
}

interface FeedbackModalProps {
  playerId: string;
  bankName: string;
  onClose: () => void;
  onSubmit: (
    category: 'hata' | 'oneri' | 'diger',
    message: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function FeedbackModal({
  playerId,
  bankName,
  onClose,
  onSubmit,
}: FeedbackModalProps) {
  const [category, setCategory] = useState<'hata' | 'oneri' | 'diger'>('oneri');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentSuccess, setSentSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    const res = await onSubmit(category, message);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Gönderim sırasında hata oluştu.');
      return;
    }
    setSentSuccess(true);
    setMessage('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Görüş ve Hata Bildirimi"
      className="fixed inset-0 z-50 bg-[#050814]/80 flex items-center justify-center p-4"
    >
      <div className="game-panel max-w-lg w-full rounded-2xl border-sky-400/35 bg-[#10192E] shadow-2xl overflow-hidden text-white">
        <div className="px-5 py-4 border-b border-white/10 bg-[#0B1222] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <MessageSquarePlus className="w-5 h-5 text-emerald-400" />
            <div>
              <h2
                className="text-base font-extrabold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Görüş &amp; Hata Bildirimi
              </h2>
              <p className="text-[11px] text-slate-400">
                Oyuncu: <span className="font-mono font-bold text-sky-300">{playerId}</span> ·{' '}
                {bankName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Geri bildirim penceresini kapat"
            className="h-8 w-8 rounded-xl border border-white/15 bg-[#172340] hover:bg-[#1E2E52] flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {sentSuccess ? (
            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-4 text-sm text-emerald-200 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-400" />
              <div>
                <div className="font-extrabold text-white">Geri bildiriminiz kaydedildi!</div>
                <p className="text-xs mt-1">
                  Mesajınız geliştirici ekibine Firebase veritabanı üzerinden başarıyla iletildi.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Bildirim Türü
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['hata', 'Hata Bildir'],
                      ['oneri', 'Öneri / Fikir'],
                      ['diger', 'Diğer'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCategory(val)}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                        category === val
                          ? 'bg-sky-400 border-sky-400 text-slate-950'
                          : 'bg-[#0B1222] border-white/15 text-slate-300 hover:bg-[#172340]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="feedback-message-input"
                  className="block text-xs font-bold text-slate-300 mb-1.5"
                >
                  Mesajınız
                </label>
                <textarea
                  id="feedback-message-input"
                  rows={4}
                  maxLength={1000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Karşılaştığınız bir hatayı veya eklenmesini istediğiniz bir bankacılık özelliğini yazın..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-white/15 bg-[#0B1222] text-sm text-white placeholder-slate-400 focus:outline-none focus:border-sky-400"
                />
                <div className="flex items-center justify-between mt-1 text-[11px] text-slate-400">
                  <span>Doğrudan bulut veritabanına kaydedilir</span>
                  <span className="font-mono">{message.length}/1000</span>
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-rose-400/45 bg-rose-500/15 px-3 py-2 text-xs text-rose-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="game-btn-3d px-4 py-2 rounded-xl border border-white/15 bg-[#172340] text-xs font-bold text-slate-200 hover:bg-[#1E2E52] cursor-pointer"
            >
              {sentSuccess ? 'Kapat' : 'Vazgeç'}
            </button>
            {!sentSuccess && (
              <button
                type="submit"
                disabled={submitting}
                data-testid="feedback-submit-btn"
                className="game-btn-3d px-4 py-2 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Gönderiliyor...' : 'Gönder'}</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
