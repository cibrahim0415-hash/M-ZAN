import { useState } from 'react';
import { Clock, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  BANK_CLOSING_MINUTES,
  formatBankClock,
  formatBankDate,
  formatTRY,
} from '../game/rules';
import type { GameState, RegisterStatus } from '../game/types';

interface CashRegisterAuditDeskProps {
  state: GameState;
  onCloseRegister: (branchId: string) => void;
  onCloseAllRegisters: () => void;
  onAuditCase: (caseId: string, action: 'ika_denetim' | 'ceza_kes') => void;
}

const REGISTER_STATUS_LABEL: Record<RegisterStatus, { text: string; tone: string }> = {
  acik: { text: 'Kasa Açık (17:00 Bekliyor)', tone: 'text-sky-300' },
  kapali_tam: { text: '17:00 Öncesi Kapalı · Mutabık', tone: 'text-emerald-300' },
  kasa_acigi: { text: 'Kasa Açığı Tespit Edildi', tone: 'text-rose-400' },
  gecikmis_17: { text: '17:00 Sınırı Aşıldı (Açık)', tone: 'text-amber-300' },
  denetlendi: { text: 'İKA Denetimli & Mührü Tamam', tone: 'text-emerald-300' },
};

export function CashRegisterAuditDesk({
  state,
  onCloseRegister,
  onCloseAllRegisters,
  onAuditCase,
}: CashRegisterAuditDeskProps) {
  const [bannerErr, setBannerErr] = useState(false);
  const currentDay = state.day ?? state.month;
  const clockLabel = formatBankClock(state.bankClockMinutes);
  const minsLeft = BANK_CLOSING_MINUTES - state.bankClockMinutes;
  const isAfter17 = state.bankClockMinutes > BANK_CLOSING_MINUTES;
  const openCount = state.openedBranches.filter(
    (b) => b.registerStatus === 'acik'
  ).length;
  const pendingAuditCount = state.auditCases.filter(
    (c) => c.status === 'bekliyor'
  ).length;

  return (
    <div className="space-y-6">
      {/* Header with Audit Clock Hero Banner */}
      <section className="game-panel rounded-2xl border-amber-400/35 overflow-hidden grid grid-cols-1 md:grid-cols-[230px_1fr]">
        <div className="relative h-32 sm:h-40 md:h-auto bg-[#0B1222]">
          {!bannerErr ? (
            <img
              src="/src/assets/images/game_desk_audit_clock_1795795292108.jpg"
              alt="17:00 kasa kapanışı ve İKA iç kontrol denetimi"
              referrerPolicy="no-referrer"
              onError={() => setBannerErr(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xs font-bold text-amber-300">
              17:00 Kasa Kapanışı &amp; İKA
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#111A2E]/65 pointer-events-none" />
        </div>

        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              İç Kontrol &amp; Teftiş (İKA) · Günlük Mutabakat
            </div>
            <h2
              className="text-lg sm:text-xl font-extrabold text-white mt-0.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {formatBankDate(currentDay)} · Saat 17:00 Kasa Kapanışı &amp; İKA Denetimi
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Oyun saati her gün 09:00&apos;dan 20:00&apos;a kadar sakin tempoda canlı akar ve saat 20:00&apos;da otomatik yeni güne geçer. Her şube saat 17:00&apos;a kadar kasasını kapatmalıdır.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2.5 shrink-0">
            <div className="rounded-xl border border-white/15 bg-[#0B1222] px-3 sm:px-3.5 py-2 text-left sm:text-right">
              <div className="text-[11px] text-slate-400">İKA Uyum Skoru</div>
              <div className="font-mono font-bold text-base text-sky-300 tabular-nums">
                %{state.ikaComplianceScore}
              </div>
            </div>
            <div
              className={`rounded-xl border px-3 sm:px-3.5 py-2 text-left sm:text-right ${
                isAfter17
                  ? 'border-rose-400/45 bg-rose-500/15'
                  : 'border-emerald-400/40 bg-emerald-500/15'
              }`}
            >
              <div className="text-[11px] text-slate-300">Canlı Mesai Saati</div>
              <div
                className={`font-mono font-bold text-base tabular-nums ${
                  isAfter17 ? 'text-rose-300' : 'text-emerald-300'
                }`}
                data-testid="bank-clock-display"
              >
                {clockLabel} / 17:00
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 17:00 Control Strip */}
      <section className="game-panel rounded-2xl border-sky-400/25 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
            <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              {isAfter17
                ? 'Saat 17:00 sınırı geçildi! Kapanmayan şubeler İKA incelemesine düştü.'
                : minsLeft === 0
                  ? 'Saat tam 17:00 — son kasa mutabakatını tamamlayın.'
                  : `17:00 kasa kapanışına ${minsLeft} dakika kaldı (${openCount} açık şube kasası).`}
            </span>
          </div>
          <p className="text-xs text-slate-300">
            Günler manuel olarak atlanamaz; saat 20:00&apos;da otomatik devreder. Kasayı 17:00 öncesi kapatmayan her şube için ₺85.000 İKA cezası uygulanır.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={openCount === 0}
            onClick={onCloseAllRegisters}
            className="game-btn-3d w-full sm:w-auto px-4 py-2.5 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 disabled:opacity-45 cursor-pointer sm:whitespace-nowrap text-center"
          >
            Tüm Kasaları 17:00&apos;da Kapat
          </button>
        </div>
      </section>

      {/* Player Branches Daily Register Status */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-base font-extrabold text-white">
            Banka Şubeleriniz · Günlük Kasa Durumu
          </h3>
          <span className="text-xs font-mono text-sky-300 tabular-nums">
            {state.openedBranches.length} Aktif Şube
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {state.openedBranches.map((br) => {
            const st = REGISTER_STATUS_LABEL[br.registerStatus];
            const hasDeficit = br.registerDiff < 0;
            const canClose =
              br.registerStatus === 'acik' || br.registerStatus === 'gecikmis_17';
            return (
              <article
                key={br.id}
                className="game-panel rounded-2xl border-sky-400/20 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs mb-1">
                    <span className={`font-bold ${st.tone}`}>{st.text}</span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      İKA: %{br.ikaScore}
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-white">
                    {br.provinceName} / {br.districtName}
                  </h4>

                  <div className="grid grid-cols-3 gap-2 border-t border-b border-white/10 py-2.5 mt-2.5 text-[11px] sm:text-xs">
                    <div className="min-w-0">
                      <div className="text-slate-400">Beklenen</div>
                      <div className="font-mono font-bold text-white tabular-nums truncate">
                        {formatTRY(br.registerExpected)}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-slate-400">Fiili Sayım</div>
                      <div className="font-mono font-bold text-sky-300 tabular-nums truncate">
                        {formatTRY(br.registerCounted)}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-slate-400">Kasa Farkı</div>
                      <div
                        className={`font-mono font-bold tabular-nums truncate ${
                          hasDeficit ? 'text-rose-400' : 'text-emerald-300'
                        }`}
                      >
                        {br.registerDiff === 0
                          ? '₺0 (Tam)'
                          : formatTRY(br.registerDiff)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400 font-mono tabular-nums">
                    {br.closedAtTime
                      ? `Kapanış Saati: ${br.closedAtTime}`
                      : 'Henüz kapatılmadı'}
                  </span>
                  {canClose && (
                    <button
                      type="button"
                      onClick={() => onCloseRegister(br.id)}
                      className="game-btn-3d px-3 py-1.5 rounded-xl bg-sky-400 border-b-2 border-sky-600 text-slate-950 font-extrabold hover:bg-sky-300 cursor-pointer sm:whitespace-nowrap text-center"
                    >
                      {hasDeficit ? 'Sayımı Kilitle (Açık Raporla)' : 'Kasayı Kapat (17:00)'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* İKA Inspection & Penalty Desk */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-base font-extrabold text-white">
            İKA Denetim &amp; Ceza Masası (Açık Veren / 17:00 İhlal Şubeleri)
          </h3>
          <span className="text-xs font-mono text-amber-300 font-bold tabular-nums">
            {pendingAuditCount} bekleyen İKA dosyası
          </span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {state.auditCases.map((c) => {
            const isResolved = c.status === 'cezalandirildi';
            const isAuditedOnly = c.status === 'denetlendi';

            return (
              <article
                key={c.id}
                className={`game-panel rounded-2xl p-4 space-y-3 ${
                  isResolved
                    ? 'border-emerald-400/35 bg-emerald-950/20 opacity-85'
                    : c.isPlayerBranch
                      ? 'border-rose-400/45 bg-rose-950/20'
                      : 'border-sky-400/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-sky-300">
                    {c.isPlayerBranch ? 'Kendi Şubeniz · İKA Dosyası' : 'Sektör Şube Denetim Dosyası'}
                  </span>
                  <span className="font-mono text-slate-400">{c.cityDistrict}</span>
                </div>

                <div>
                  <h4 className="text-base font-extrabold text-white">
                    {c.branchName}
                  </h4>
                  <div className="text-xs text-slate-300 mt-0.5">
                    Sorumlu: {c.cashierOrManager} · Kapanış: <strong className="text-white">{c.closingTimeLabel}</strong>
                  </div>
                </div>

                <p className="text-xs text-slate-200 leading-relaxed bg-[#0B1222] border border-white/10 rounded-xl px-3 py-2.5">
                  {c.ikaNote}
                </p>

                <div className="grid grid-cols-3 gap-2 border-t border-b border-white/10 py-2.5 text-[11px] sm:text-xs">
                  <div className="min-w-0">
                    <div className="text-slate-400">Beklenen Kasa</div>
                    <div className="font-mono font-bold text-white tabular-nums truncate">
                      {formatTRY(c.expectedCash)}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-slate-400">Kasa Açığı</div>
                    <div
                      className={`font-mono font-bold tabular-nums truncate ${
                        c.deficitAmount > 0 ? 'text-rose-400' : 'text-emerald-300'
                      }`}
                    >
                      {c.deficitAmount > 0 ? `-${formatTRY(c.deficitAmount)}` : '₺0 (Geç Kapanış)'}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-slate-400">İKA Ceza Tutarı</div>
                    <div className="font-mono font-bold text-emerald-300 tabular-nums truncate">
                      +{formatTRY(c.penaltyFine)}
                    </div>
                  </div>
                </div>

                {isResolved ? (
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>İKA Cezası Kesildi ve Kasa Açığı Tazmin Edildi</span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isAuditedOnly}
                      onClick={() => onAuditCase(c.id, 'ika_denetim')}
                      className="game-btn-3d px-3.5 py-2 rounded-xl border border-sky-400/35 bg-[#172340] text-sky-200 text-xs font-bold hover:bg-[#1E2E52] disabled:opacity-45 cursor-pointer flex items-center justify-center gap-1.5 sm:whitespace-nowrap text-center"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>{isAuditedOnly ? 'İKA Denetimi Yapıldı' : 'İKA Denetimi Yap'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAuditCase(c.id, 'ceza_kes')}
                      className="game-btn-3d px-3.5 py-2 rounded-xl bg-rose-500 border-b-4 border-rose-700 text-white text-xs font-extrabold hover:bg-rose-400 cursor-pointer flex items-center justify-center gap-1.5 sm:whitespace-nowrap text-center"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      <span>Ceza Kes &amp; Tahsil Et (+{formatTRY(c.penaltyFine)})</span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
