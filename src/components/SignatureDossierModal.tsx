import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  CheckCircle2,
  Eraser,
  FileSignature,
  FileText,
  FileX2,
  PenTool,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  AGREEMENT_SCOPE_META,
  buildAgreementProtocolNo,
  TERMINATION_REASONS,
  type AgreementScope,
  type BankPartnershipAgreement,
} from '../game/worldSocial';
import { soundFX } from '../utils/sound';

export interface SignatureDossierTarget {
  partnerId: string;
  partnerName: string;
  isAiStarter: boolean;
  defaultScope?: AgreementScope;
}

interface SignatureDossierModalProps {
  bankName: string;
  founderName: string;
  currentMonth: number;
  target: SignatureDossierTarget;
  existingAgreement?: BankPartnershipAgreement | null;
  onClose: () => void;
  onSign: (payload: {
    partnerId: string;
    partnerName: string;
    isAiStarter: boolean;
    scope: AgreementScope;
    signatureDataUrl?: string;
    customNote?: string;
  }) => void;
  onTerminate: (agreementId: string, reason: string) => void;
}

function buildCursivePath(name: string): string {
  const seed = Array.from(name || 'M').reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const loop1 = 16 + (seed % 10);
  const loop2 = 36 + ((seed * 3) % 14);
  return `M 14 ${loop1 + 22} C 26 ${loop1 - 6}, 42 ${loop1 + 28}, 56 ${loop1 + 8} C 68 ${loop1 - 8}, 74 ${loop2 + 2}, 94 26 C 110 14, 126 38, 146 22 C 164 8, 178 36, 206 20 C 218 14, 232 28, 250 24`;
}

function DossierSheetContent({
  protocolNo,
  bankName,
  founderName,
  partnerName,
  isAiStarter,
  scope,
  customNote,
  termsSummary,
  signedMonth,
  isSignedStamp,
  isTerminatedStamp,
  signatureDataUrl,
  cursivePath,
  drawCanvasRef,
  interactiveCanvas,
  onPointerDown,
  onPointerMove,
  onPointerUp,
}: {
  protocolNo: string;
  bankName: string;
  founderName: string;
  partnerName: string;
  isAiStarter: boolean;
  scope: AgreementScope;
  customNote?: string;
  termsSummary?: string;
  signedMonth: number;
  isSignedStamp: boolean;
  isTerminatedStamp: boolean;
  signatureDataUrl?: string;
  cursivePath: string;
  drawCanvasRef?: React.RefObject<HTMLCanvasElement | null>;
  interactiveCanvas?: boolean;
  onPointerDown?: (e: ReactPointerEvent<HTMLCanvasElement>) => void;
  onPointerMove?: (e: ReactPointerEvent<HTMLCanvasElement>) => void;
  onPointerUp?: (e: ReactPointerEvent<HTMLCanvasElement>) => void;
}) {
  const meta = AGREEMENT_SCOPE_META[scope];
  const dateLabel = `2026 / ${String(Math.min(12, Math.max(1, ((signedMonth - 1) % 12) + 1))).padStart(2, '0')}`;

  return (
    <div className="relative bg-[#F7F3E9] text-[#172033] rounded-2xl border border-[#C9BEAA] shadow-[0_14px_34px_rgba(2,6,23,0.45)] p-4 sm:p-6 overflow-hidden">
      {/* Archival inner border frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2.5 rounded-xl border border-[#C9BEAA]/75"
      />

      {/* Stamp Overlays */}
      {isSignedStamp && !isTerminatedStamp && (
        <div
          data-testid="dossier-signed-stamp"
          className="pointer-events-none absolute right-4 sm:right-6 bottom-24 z-20 animate-stamp-slam"
        >
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-emerald-700 bg-emerald-50/90 text-emerald-800 flex flex-col items-center justify-center text-center shadow-inner select-none">
            <div className="w-[86%] h-[86%] rounded-full border border-dashed border-emerald-700/80 flex flex-col items-center justify-center px-1">
              <CheckCircle2 className="w-4 h-4 mb-0.5" />
              <span className="text-[10px] font-black tracking-wider leading-tight">
                RESMİ ONAY
              </span>
              <span className="text-[11px] font-black tracking-widest leading-tight">
                İMZALANDI
              </span>
              <span className="text-[8px] font-mono font-bold mt-0.5 opacity-80">
                {protocolNo}
              </span>
            </div>
          </div>
        </div>
      )}

      {isTerminatedStamp && (
        <div
          data-testid="dossier-terminated-stamp"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30"
        >
          <div className="px-6 py-2.5 rounded-lg border-4 border-rose-700 bg-rose-50/95 text-rose-800 font-black tracking-[0.2em] text-lg sm:text-2xl shadow-lg select-none whitespace-nowrap -rotate-6">
            FESHEDİLDİ
          </div>
        </div>
      )}

      {/* Letterhead */}
      <div className="relative z-10 flex items-start justify-between gap-3 border-b border-[#D2C7B4] pb-3">
        <div>
          <div className="text-[10px] font-bold tracking-[0.18em] text-[#6B5D45]">
            KURUMSAL İŞ BİRLİĞİ PROTOKOLÜ
          </div>
          <h3
            className="text-base sm:text-lg font-extrabold text-[#111827] mt-0.5 leading-snug"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {meta.label}
          </h3>
        </div>
        <div className="text-right font-mono text-[11px] text-[#5B4F3B] shrink-0">
          <div className="font-bold text-[#172033]">{protocolNo}</div>
          <div>{dateLabel} · {meta.durationMonths} Ay</div>
        </div>
      </div>

      {/* Parties */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3 py-3 text-xs border-b border-[#D2C7B4]/80">
        <div>
          <div className="text-[10px] font-bold text-[#6B5D45]">1. TARAF (BANKANIZ)</div>
          <div className="font-extrabold text-[#111827] mt-0.5">{bankName}</div>
          <div className="text-[#4B5563]">Yetkili: {founderName}</div>
        </div>
        <div>
          <div className="text-[10px] font-bold text-[#6B5D45]">2. TARAF (ORTAK KURUM)</div>
          <div className="font-extrabold text-[#111827] mt-0.5 inline-flex items-center gap-1.5">
            <span>{partnerName}</span>
            {isAiStarter && (
              <span className="px-1 py-0.5 rounded border border-[#B7AB95] bg-[#EDE6D6] text-[9px] font-semibold text-[#6B5D45] leading-none">
                AI
              </span>
            )}
          </div>
          <div className="text-[#4B5563]">
            {isAiStarter ? 'Başlangıç İş Birliği Kurumu' : 'Kayıtlı Katılım Bankası'}
          </div>
        </div>
      </div>

      {/* Clauses */}
      <div className="relative z-10 py-3 space-y-1.5 text-xs text-[#263248] leading-relaxed border-b border-[#D2C7B4]/80">
        <p>
          <strong>Madde 1 — Amaç:</strong>{' '}
          {termsSummary || meta.summary}
        </p>
        {customNote && !termsSummary && (
          <p className="text-[#374151]">
            <strong>Ek Protokol Notu:</strong> {customNote}
          </p>
        )}
        <p>
          <strong>Madde 2 — Fesih Hakkı:</strong> Taraflardan her biri, işbu imza dosyasını
          gerekçe göstererek her zaman yürürlükten kaldırabilir ve anlaşmayı sonlandırabilir.
        </p>
      </div>

      {/* Dual Signature Row */}
      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3.5 items-end">
        {/* Player Signature Area */}
        <div>
          <div className="text-[10px] font-bold text-[#6B5D45] mb-1">
            İMZA · {founderName}
          </div>
          <div className="relative h-20 rounded-xl border border-dashed border-[#B7AB95] bg-white/85 overflow-hidden flex items-center justify-center">
            {interactiveCanvas && drawCanvasRef ? (
              <canvas
                ref={drawCanvasRef}
                width={320}
                height={80}
                data-testid="signature-canvas"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerLeave={onPointerUp}
                className="w-full h-full touch-none cursor-crosshair"
              />
            ) : signatureDataUrl ? (
              <img
                src={signatureDataUrl}
                alt={`${founderName} imzası`}
                className="max-h-full max-w-full object-contain px-2"
              />
            ) : (
              <svg viewBox="0 0 264 60" className="w-5/6 h-14 text-[#143066]">
                <path
                  d={cursivePath}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={isSignedStamp ? 'animate-sign-stroke' : ''}
                />
              </svg>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-3 right-3 bottom-2.5 border-b border-[#B7AB95]"
            />
          </div>
        </div>

        {/* Counterparty Approval */}
        <div>
          <div className="text-[10px] font-bold text-[#6B5D45] mb-1">
            KARŞI TARAF · {partnerName}
          </div>
          <div className="relative h-20 rounded-xl border border-[#D2C7B4] bg-[#F1ECE0] flex items-center justify-center overflow-hidden">
            {isSignedStamp || isTerminatedStamp ? (
              <svg viewBox="0 0 264 60" className="w-5/6 h-14 text-[#1F4A40]">
                <path
                  d={buildCursivePath(partnerName)}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={isTerminatedStamp ? '' : 'animate-sign-stroke'}
                />
              </svg>
            ) : (
              <span className="text-[11px] font-semibold text-[#7A6D57]">
                İmza bekleniyor
              </span>
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-3 right-3 bottom-2.5 border-b border-[#B7AB95]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function SignatureDossierModal({
  bankName,
  founderName,
  currentMonth,
  target,
  existingAgreement,
  onClose,
  onSign,
  onTerminate,
}: SignatureDossierModalProps) {
  const isViewingExisting = Boolean(existingAgreement && existingAgreement.status === 'aktif');
  const [scope, setScope] = useState<AgreementScope>(
    existingAgreement?.scope ?? target.defaultScope ?? 'likidite'
  );
  const [customNote, setCustomNote] = useState('');
  const [phase, setPhase] = useState<'draft' | 'signing' | 'signed' | 'confirm_tear' | 'tearing'>(
    isViewingExisting ? 'signed' : 'draft'
  );
  const [hasDrawn, setHasDrawn] = useState(false);
  const [drawnDataUrl, setDrawnDataUrl] = useState<string | undefined>(
    existingAgreement?.signatureDataUrl
  );
  const [terminateReason, setTerminateReason] = useState<string>(TERMINATION_REASONS[0]);
  const [protocolNo] = useState(
    () => existingAgreement?.protocolNo ?? buildAgreementProtocolNo(2026)
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
    };
  }, []);

  const cursivePath = buildCursivePath(founderName);

  const getCanvasPoint = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'draft') return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const pt = getCanvasPoint(e);
    if (!ctx || !pt || !canvas) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    ctx.strokeStyle = '#143066';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + 0.5, pt.y + 0.5);
    ctx.stroke();
    setHasDrawn(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || phase !== 'draft') return;
    const ctx = canvasRef.current?.getContext('2d');
    const pt = getCanvasPoint(e);
    if (!ctx || !pt) return;
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (canvasRef.current && hasDrawn) {
      setDrawnDataUrl(canvasRef.current.toDataURL('image/png'));
    }
  };

  const handleClearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawn(false);
    setDrawnDataUrl(undefined);
  };

  const handleExecuteSign = () => {
    if (phase !== 'draft') return;
    const finalDataUrl =
      hasDrawn && canvasRef.current ? canvasRef.current.toDataURL('image/png') : undefined;
    setDrawnDataUrl(finalDataUrl);
    setPhase('signing');
    soundFX.playSignature();

    const t = window.setTimeout(() => {
      setPhase('signed');
      onSign({
        partnerId: target.partnerId,
        partnerName: target.partnerName,
        isAiStarter: target.isAiStarter,
        scope,
        signatureDataUrl: finalDataUrl,
        customNote: customNote.trim() || undefined,
      });
    }, 820);
    timersRef.current.push(t);
  };

  const handleConfirmTerminate = () => {
    if (!existingAgreement) return;
    setPhase('tearing');
    soundFX.playTearPaper();

    const t = window.setTimeout(() => {
      onTerminate(existingAgreement.id, terminateReason);
      onClose();
    }, 860);
    timersRef.current.push(t);
  };

  const sharedSheetProps = {
    protocolNo,
    bankName,
    founderName,
    partnerName: target.partnerName,
    isAiStarter: target.isAiStarter,
    scope,
    customNote: customNote.trim() || undefined,
    termsSummary: existingAgreement?.termsSummary,
    signedMonth: existingAgreement?.signedMonth ?? currentMonth,
    isSignedStamp: phase === 'signing' || phase === 'signed' || phase === 'confirm_tear',
    isTerminatedStamp: phase === 'tearing',
    signatureDataUrl: drawnDataUrl,
    cursivePath,
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${target.partnerName} İş Birliği İmza Dosyası`}
      data-testid="signature-dossier-modal"
      className="fixed inset-0 z-[90] bg-[#040712]/88 flex items-center justify-center p-2.5 sm:p-4"
      onClick={phase === 'signing' || phase === 'tearing' ? undefined : onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] rounded-3xl bg-[#0E172B] border border-amber-400/35 shadow-[0_24px_64px_rgba(2,6,23,0.92)] flex flex-col overflow-hidden text-white animate-tab-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-[#0A1120] border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                phase === 'tearing' || phase === 'confirm_tear'
                  ? 'bg-rose-500/20 border-rose-400/45 text-rose-300'
                  : 'bg-amber-400/20 border-amber-400/45 text-amber-300'
              }`}
            >
              {phase === 'tearing' || phase === 'confirm_tear' ? (
                <FileX2 className="w-4 h-4" />
              ) : (
                <FileSignature className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                className="text-sm sm:text-base font-extrabold text-white truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {phase === 'tearing'
                  ? 'Dosya Ortadan Kaldırılıyor...'
                  : phase === 'confirm_tear'
                    ? 'Anlaşmayı Boz ve Dosyayı Kaldır'
                    : isViewingExisting || phase === 'signed'
                      ? 'İmzalı İş Birliği Dosyası'
                      : 'İş Birliği Protokolü İmzala'}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {target.partnerName} · Protokol {protocolNo}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={phase === 'signing' || phase === 'tearing'}
            onClick={onClose}
            aria-label="İmza dosyasını kapat"
            data-testid="dossier-close-btn"
            className="h-9 w-9 rounded-xl border border-white/15 bg-[#172340] hover:bg-[#1E2E52] disabled:opacity-40 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-5 space-y-4">
          {phase === 'draft' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="space-y-1">
                <span className="font-bold text-slate-200">İş Birliği Kapsamı</span>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value as AgreementScope)}
                  data-testid="dossier-scope-select"
                  className="w-full rounded-xl border border-white/15 bg-[#0A1120] px-3 py-2 text-white font-semibold"
                >
                  {(Object.keys(AGREEMENT_SCOPE_META) as AgreementScope[]).map((key) => (
                    <option key={key} value={key} className="bg-[#0A1120] text-white">
                      {AGREEMENT_SCOPE_META[key].label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-bold text-slate-200">Protokol Notu (İsteğe Bağlı)</span>
                <input
                  type="text"
                  maxLength={140}
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  data-testid="dossier-note-input"
                  placeholder="Örn: Ortak ihale ve eğitim desteği"
                  className="w-full rounded-xl border border-white/15 bg-[#0A1120] px-3 py-2 text-white"
                />
              </label>
            </div>
          )}

          {/* Dossier Paper OR Split Tear Effect */}
          {phase === 'tearing' ? (
            <div
              className="relative py-2 overflow-hidden"
              data-testid="dossier-tear-animation"
            >
              {/* Left torn half */}
              <div
                className="animate-dossier-tear-left"
                style={{
                  clipPath:
                    'polygon(0 0, 52% 0, 48% 12%, 53% 25%, 47% 39%, 52% 52%, 48% 66%, 53% 79%, 48% 90%, 51% 100%, 0 100%)',
                }}
              >
                <DossierSheetContent {...sharedSheetProps} />
              </div>
              {/* Right torn half */}
              <div
                className="absolute inset-x-0 top-2 animate-dossier-tear-right pointer-events-none"
                style={{
                  clipPath:
                    'polygon(52% 0, 100% 0, 100% 100%, 51% 100%, 48% 90%, 53% 79%, 48% 66%, 52% 52%, 47% 39%, 53% 25%, 48% 12%)',
                }}
              >
                <DossierSheetContent {...sharedSheetProps} />
              </div>
            </div>
          ) : (
            <DossierSheetContent
              {...sharedSheetProps}
              drawCanvasRef={canvasRef}
              interactiveCanvas={phase === 'draft'}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
            />
          )}

          {/* Draft Guidance */}
          {phase === 'draft' && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <PenTool className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>
                  Yukarıdaki kutuya parmak/fare ile imzanızı çizin veya doğrudan{' '}
                  <strong className="text-white">İmzala ve Dosyayı Onayla</strong>ya basın.
                </span>
              </span>
              {hasDrawn && (
                <button
                  type="button"
                  onClick={handleClearCanvas}
                  className="inline-flex items-center gap-1 text-slate-300 hover:text-white font-semibold cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>İmzayı Temizle</span>
                </button>
              )}
            </div>
          )}

          {/* Confirmation Form for Breaking Agreement */}
          {phase === 'confirm_tear' && existingAgreement && (
            <div
              data-testid="dossier-terminate-confirm"
              className="rounded-2xl border border-rose-400/40 bg-rose-500/10 p-4 space-y-3 text-xs"
            >
              <div className="font-extrabold text-rose-200 flex items-center gap-1.5">
                <FileX2 className="w-4 h-4 shrink-0" />
                <span>
                  Bu imza dosyasını ortadan kaldırmak ve anlaşmayı feshetmek üzeresiniz.
                </span>
              </div>
              <label className="block space-y-1">
                <span className="font-bold text-slate-200">Fesih Gerekçesi</span>
                <select
                  value={terminateReason}
                  onChange={(e) => setTerminateReason(e.target.value)}
                  data-testid="dossier-terminate-reason"
                  className="w-full rounded-xl border border-white/15 bg-[#0A1120] px-3 py-2 text-white font-semibold"
                >
                  {TERMINATION_REASONS.map((reason) => (
                    <option key={reason} value={reason} className="bg-[#0A1120] text-white">
                      {reason}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPhase('signed')}
                  className="px-3.5 py-2 rounded-xl border border-white/15 bg-[#172340] text-slate-200 font-bold cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  data-testid="dossier-confirm-tear-btn"
                  onClick={handleConfirmTerminate}
                  className="game-btn-3d px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-extrabold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <FileX2 className="w-3.5 h-3.5" />
                  <span>Anlaşmayı Boz ve Dosyayı Yırt</span>
                </button>
              </div>
            </div>
          )}

          {/* Signed Status Banner */}
          {phase === 'signed' && (
            <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200 flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 font-bold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  Dosya resmi olarak imzalandı ve bankanızın arşivine kaydedildi.
                </span>
              </span>
              <span className="font-mono text-[11px] text-emerald-300">
                {AGREEMENT_SCOPE_META[scope].durationMonths} ay geçerli
              </span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        {phase !== 'confirm_tear' && phase !== 'tearing' && (
          <div className="shrink-0 px-4 sm:px-6 py-3 bg-[#0A1120] border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
            {phase === 'draft' && (
              <>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-white/15 bg-[#172340] text-slate-200 text-xs font-bold cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  data-testid="dossier-sign-submit-btn"
                  onClick={handleExecuteSign}
                  className="game-btn-3d px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 text-xs font-extrabold hover:brightness-105 cursor-pointer inline-flex items-center gap-1.5 shadow-lg shadow-emerald-500/20"
                >
                  <FileSignature className="w-4 h-4" />
                  <span>{hasDrawn ? 'İmzayı Onayla ve Mühürle' : 'Otomatik İmza At ve Mühürle'}</span>
                </button>
              </>
            )}

            {phase === 'signing' && (
              <div className="w-full text-center text-xs font-extrabold text-emerald-300 inline-flex items-center justify-center gap-2 py-1">
                <FileText className="w-4 h-4 animate-bounce" />
                <span>İmza atılıyor ve resmi mühür basılıyor...</span>
              </div>
            )}

            {phase === 'signed' && (
              <>
                {existingAgreement && existingAgreement.status === 'aktif' ? (
                  <button
                    type="button"
                    data-testid="dossier-break-open-btn"
                    onClick={() => setPhase('confirm_tear')}
                    className="px-3.5 py-2 rounded-xl border border-rose-400/45 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <FileX2 className="w-3.5 h-3.5" />
                    <span>Anlaşmayı Boz / Dosyayı Kaldır</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400">
                    Dosyayı daha sonra banka profilinden iptal edebilirsiniz.
                  </span>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="game-btn-3d px-5 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  Tamam
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
