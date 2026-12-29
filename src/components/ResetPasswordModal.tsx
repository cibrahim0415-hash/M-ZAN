import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Loader2, X } from 'lucide-react';
import {
  completePasswordResetWithCode,
  verifyResetCode,
} from '../services/firebaseRtdb';

interface ResetPasswordModalProps {
  oobCode: string;
  onClose: (prefillEmail?: string) => void;
}

export function ResetPasswordModal({ oobCode, onClose }: ResetPasswordModalProps) {
  const [status, setStatus] = useState<'verifying' | 'ready' | 'invalid' | 'success'>(
    'verifying'
  );
  const [targetEmail, setTargetEmail] = useState<string>('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setStatus('verifying');
    setError(null);
    void verifyResetCode(oobCode).then((res) => {
      if (!active) return;
      if (!res.ok) {
        setStatus('invalid');
        setError(res.error);
        return;
      }
      setTargetEmail(res.email);
      setStatus('ready');
    });
    return () => {
      active = false;
    };
  }, [oobCode]);

  const handleSubmit = async () => {
    if (submitting || status !== 'ready') return;
    setError(null);
    if (newPassword.length < 6) {
      setError('Yeni şifre en az 6 karakter olmalıdır.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Girilen iki şifre birbiriyle eşleşmiyor.');
      return;
    }
    setSubmitting(true);
    const res = await completePasswordResetWithCode(oobCode, newPassword, targetEmail);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setNewPassword('');
    setConfirmPassword('');
    setSuccessMessage(res.message);
    setStatus('success');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
      data-testid="reset-password-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-sky-400/35 bg-[#0F1930] text-slate-100 shadow-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl border border-sky-400/40 bg-sky-500/15 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <h2 id="reset-modal-title" className="text-base font-bold text-white">
                Şifre Yenileme
              </h2>
              <p className="text-xs text-slate-300">
                Firebase doğrulamalı güvenli şifre sıfırlama
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Kapat"
            onClick={() => onClose(status === 'success' ? targetEmail : undefined)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {status === 'verifying' && (
          <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#0B1222] px-4 py-5 text-xs text-slate-200">
            <Loader2 className="w-4 h-4 text-sky-400 animate-spin shrink-0" />
            <span>Şifre sıfırlama bağlantısı doğrulanıyor...</span>
          </div>
        )}

        {status === 'invalid' && (
          <div className="space-y-3">
            <div
              role="alert"
              data-testid="reset-modal-error"
              className="rounded-xl border border-rose-400/50 bg-rose-500/15 px-3.5 py-3 text-xs text-rose-200 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-300 mt-0.5" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => onClose()}
              className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs cursor-pointer"
            >
              Giriş Ekranına Dön
            </button>
          </div>
        )}

        {status === 'ready' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-100">
              Sıfırlanacak hesap: <strong className="text-white">{targetEmail}</strong>
            </div>

            <div>
              <label
                htmlFor="reset-new-password"
                className="block text-xs font-semibold text-slate-200 mb-1"
              >
                Yeni Şifre (En az 6 karakter)
              </label>
              <input
                id="reset-new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3 py-2 rounded-lg border border-white/15 bg-[#0B1222] text-white text-sm placeholder-slate-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label
                htmlFor="reset-confirm-password"
                className="block text-xs font-semibold text-slate-200 mb-1"
              >
                Yeni Şifre (Tekrar)
              </label>
              <input
                id="reset-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3 py-2 rounded-lg border border-white/15 bg-[#0B1222] text-white text-sm placeholder-slate-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            {error && (
              <div
                role="alert"
                data-testid="reset-modal-error"
                className="rounded-lg border border-rose-400/50 bg-rose-500/15 px-3 py-2 text-xs text-rose-200 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              data-testid="reset-modal-submit"
              disabled={submitting}
              onClick={() => void handleSubmit()}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm disabled:opacity-55 cursor-pointer"
            >
              {submitting ? 'Şifre Güncelleniyor...' : 'Yeni Şifreyi Kaydet'}
            </button>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-3">
            <div
              role="status"
              data-testid="reset-modal-success"
              className="rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-3 text-xs text-emerald-200 flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300 mt-0.5" />
              <span>{successMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => onClose(targetEmail)}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
            >
              Giriş Ekranına Geç
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
