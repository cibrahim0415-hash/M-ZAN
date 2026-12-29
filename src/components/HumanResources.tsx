import { useState } from 'react';
import { Crown, GraduationCap, Lock, RefreshCw, Users } from 'lucide-react';
import { formatTRY } from '../game/rules';
import type { GameState, StaffMember, StaffRole } from '../game/types';

interface HumanResourcesProps {
  state: GameState;
  isPremium?: boolean;
  onHireUniversity: (candidateId: string) => void;
  onPoachRival: (candidateId: string) => void;
  onAssignManager: (
    staffId: string,
    branchId: string,
    profitSharePct: number
  ) => void;
  onRefreshUniversityOffers: () => void;
  onVipEliteRefresh?: () => void;
  onOpenGovernance: () => void;
}

function StaffAssignmentRow({
  person,
  state,
  onAssignManager,
}: {
  person: StaffMember;
  state: GameState;
  onAssignManager: (
    staffId: string,
    branchId: string,
    profitSharePct: number
  ) => void;
}) {
  const [branchId, setBranchId] = useState<string>(
    person.assignedBranchId ?? state.openedBranches[0]?.id ?? ''
  );
  const [profitShare, setProfitShare] = useState<number>(10);

  const currentBranch = state.openedBranches.find(
    (b) => b.id === person.assignedBranchId
  );

  return (
    <div className="game-panel rounded-2xl border-sky-400/20 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h4 className="text-sm font-extrabold text-white">{person.name}</h4>
          <span className="text-xs font-bold text-sky-300">
            · {person.specialty}
          </span>
          <span className="text-xs font-mono text-amber-300 tabular-nums">
            · Yetkinlik {person.skillLevel}/100
          </span>
        </div>
        <div className="text-xs text-slate-300 mt-0.5">
          {person.university} · Maaş:{' '}
          <span className="font-mono font-bold text-white tabular-nums whitespace-nowrap">
            {formatTRY(person.monthlySalary)}/ay
          </span>{' '}
          · {person.bonusLabel}
        </div>
        <div className="text-xs font-bold mt-1 text-emerald-300">
          {currentBranch
            ? `Aktif Görev: ${currentBranch.provinceName} / ${currentBranch.districtName} (%${currentBranch.profitSharePct} Kâr Payı)`
            : 'Şu an Merkez Havuzda (Henüz şube müdürü atanmadı)'}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 shrink-0 w-full lg:w-auto">
        <select
          aria-label={`${person.name} şube seçimi`}
          value={branchId}
          onChange={(e) => setBranchId(e.target.value)}
          className="w-full sm:w-auto min-w-0 rounded-xl border border-white/15 bg-[#0B1222] px-2.5 py-2 text-xs font-semibold text-white"
        >
          {state.openedBranches.map((br) => (
            <option key={br.id} value={br.id} className="bg-[#0B1222] text-white">
              {br.provinceName} — {br.districtName}
            </option>
          ))}
        </select>

        <select
          aria-label={`${person.name} şube kâr payı`}
          value={profitShare}
          onChange={(e) => setProfitShare(Number(e.target.value))}
          className="w-full sm:w-auto rounded-xl border border-white/15 bg-[#0B1222] px-2.5 py-2 text-xs font-mono font-bold text-white"
        >
          <option value={5} className="bg-[#0B1222] text-white">%5 Kâr Payı</option>
          <option value={10} className="bg-[#0B1222] text-white">%10 Kâr Payı</option>
          <option value={15} className="bg-[#0B1222] text-white">%15 Kâr Payı</option>
          <option value={20} className="bg-[#0B1222] text-white">%20 Kâr Payı</option>
        </select>

        <button
          type="button"
          onClick={() => onAssignManager(person.id, branchId, profitShare)}
          className="game-btn-3d w-full sm:w-auto px-3.5 py-2 rounded-xl bg-sky-400 border-b-4 border-sky-600 text-slate-950 text-xs font-extrabold hover:bg-sky-300 cursor-pointer sm:whitespace-nowrap text-center"
        >
          {currentBranch ? 'Şubeye Taşı / Güncelle' : 'Müdür Ata'}
        </button>
      </div>
    </div>
  );
}

const SPECIALTY_FILTERS: Array<'Tümü' | StaffRole> = [
  'Tümü',
  'Şube Yöneticisi',
  'Murabaha Uzmanı',
  'Proje & İhale Uzmanı',
  'Hazine & Borsa Analisti',
];

export function HumanResources({
  state,
  isPremium = false,
  onHireUniversity,
  onPoachRival,
  onAssignManager,
  onRefreshUniversityOffers,
  onVipEliteRefresh,
  onOpenGovernance,
}: HumanResourcesProps) {
  const [specialtyFilter, setSpecialtyFilter] = useState<'Tümü' | StaffRole>('Tümü');
  const [bannerErr, setBannerErr] = useState(false);

  const filteredOffers =
    specialtyFilter === 'Tümü'
      ? state.jobOffers
      : state.jobOffers.filter((c) => c.specialty === specialtyFilter);

  return (
    <div className="space-y-6">
      {/* HR & University Hero Banner */}
      <section className="game-panel rounded-2xl border-sky-400/30 overflow-hidden grid grid-cols-1 md:grid-cols-[240px_1fr]">
        <div className="relative h-32 sm:h-40 md:h-auto bg-[#0B1222]">
          {!bannerErr ? (
            <img
              src="/src/assets/images/game_desk_hr_campus_1795795290991.jpg"
              alt="Üniversite kariyer kampüsü ve yönetim ekibi"
              referrerPolicy="no-referrer"
              onError={() => setBannerErr(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xs font-bold text-sky-300">
              Yetenek &amp; Kadro Merkezi
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#111A2E]/60 pointer-events-none" />
        </div>

        <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
              22 Üniversite Ağı · Şube Müdürleri &amp; Genel Merkez
            </div>
            <h2
              className="text-lg sm:text-xl font-extrabold text-white mt-0.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              İnsan Kaynakları, Üniversiteler &amp; Şube Müdürleri
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              22 üniversiteden mezun adayları işe alın, kadronuzu hem şubelere müdür hem GMY / Yönetim Kurulu koltuklarına atayın.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenGovernance}
            className="game-btn-3d px-4 py-2.5 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer flex items-center gap-1.5 shrink-0 self-start sm:self-auto whitespace-nowrap"
          >
            <Users className="w-4 h-4" />
            <span>Yönetim Kurulu &amp; GMY Atamaları</span>
          </button>
        </div>
      </section>

      {/* Opened Branches Overview */}
      <section>
        <h3 className="text-sm font-bold text-slate-200 mb-2.5">
          Açık Şubeler ve Müdür Durumu ({state.openedBranches.length} Şube)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {state.openedBranches.map((br) => {
            const mgr = state.staff.find((s) => s.id === br.managerId);
            return (
              <div
                key={br.id}
                className="game-panel rounded-2xl border-emerald-400/20 p-4 text-xs"
              >
                <div className="font-extrabold text-sm text-white">
                  {br.provinceName} — {br.districtName}
                </div>
                <div className="text-slate-300 mt-1">
                  Müdür:{' '}
                  <strong className={mgr ? 'text-emerald-300' : 'text-amber-300'}>
                    {mgr ? `${mgr.name} (%${br.profitSharePct} pay)` : 'Atanmadı'}
                  </strong>
                </div>
                <div className="font-mono text-sky-300 font-bold mt-1.5 tabular-nums whitespace-nowrap">
                  Son Ay Net Şube Kârı: {formatTRY(br.lastMonthNetProfit)}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Staff & Manager Assignment */}
      <section>
        <h3 className="text-sm font-bold text-slate-200 mb-2.5">
          Banka Kadronuz &amp; Şube Müdürü Ataması ({state.staff.length} Personel)
        </h3>
        {state.staff.length === 0 ? (
          <div className="game-panel rounded-2xl border-dashed border-white/20 p-5 text-xs sm:text-sm text-slate-300">
            Henüz işe alınmış uzman bulunmuyor. Aşağıdaki üniversite başvurularından veya rakip banka transferlerinden kadro kurun.
          </div>
        ) : (
          <div className="space-y-3">
            {state.staff.map((person) => (
              <StaffAssignmentRow
                key={person.id}
                person={person}
                state={state}
                onAssignManager={onAssignManager}
              />
            ))}
          </div>
        )}
      </section>

      {/* University Graduate Job Offers (Expanded Pool & Filter) */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">
              Üniversitelerden Gelen İş Başvuruları ({filteredOffers.length} / {state.jobOffers.length} Aday)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              data-testid="hr-refresh-uni-btn"
              onClick={onRefreshUniversityOffers}
              className="game-btn-3d px-3 py-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 text-xs font-bold hover:bg-emerald-500/25 cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Yeni Üniversite Adayları Çağır</span>
            </button>

            {onVipEliteRefresh && (
              <button
                type="button"
                data-testid="hr-vip-elite-btn"
                onClick={onVipEliteRefresh}
                className={`game-btn-3d px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                  isPremium
                    ? 'border-amber-400 bg-amber-400 text-slate-950'
                    : 'border-amber-400/45 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                }`}
              >
                {isPremium ? (
                  <Crown className="w-3.5 h-3.5" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )}
                <span>VIP Yıldız Seçkisi</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          {SPECIALTY_FILTERS.map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setSpecialtyFilter(role)}
              className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer transition-colors ${
                specialtyFilter === role
                  ? 'bg-sky-400 border-sky-400 text-slate-950'
                  : 'bg-[#0B1222] border-white/15 text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {role}
            </button>
          ))}
        </div>

        {filteredOffers.length === 0 ? (
          <div className="game-panel rounded-2xl p-4 text-xs text-slate-300">
            Bu uzmanlık filtresinde aday kalmadı. &ldquo;Yeni Üniversite Adayları Çağır&rdquo; ile yeni mezunları listeleyebilir veya filtreyi sıfırlayabilirsiniz.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" data-testid="hr-uni-grid">
            {filteredOffers.map((cand) => (
              <article
                key={cand.id}
                className="game-panel game-card-lift rounded-2xl border-sky-400/25 hover:border-emerald-400/50 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-sky-300 font-bold mb-1">
                    <span className="truncate">{cand.university}</span>
                    <span className="font-mono text-amber-300 tabular-nums shrink-0">Not: {cand.gpa}</span>
                  </div>
                  <h4 className="text-base font-extrabold text-white">{cand.name}</h4>
                  <div className="text-xs font-semibold text-slate-300 mt-0.5">
                    {cand.specialty} · Yetkinlik <span className="text-emerald-300">{cand.skillLevel}/100</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-2 bg-[#0B1222] border border-white/10 rounded-xl px-2.5 py-2">
                    {cand.bonusLabel}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                  <span className="font-mono text-xs font-bold text-slate-200 tabular-nums whitespace-nowrap">
                    Maaş: <strong className="text-white">{formatTRY(cand.monthlySalary)}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => onHireUniversity(cand.id)}
                    className="game-btn-3d px-4 py-2 rounded-xl bg-emerald-500 border-b-4 border-emerald-700 text-slate-950 text-xs font-extrabold hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
                  >
                    İşe Al
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Starter AI Partner Bank Transfers */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
          <h3 className="text-sm font-bold text-amber-300">
            Başlangıç İş Birliği Transfer Havuzu
          </h3>
          <span className="text-[11px] text-slate-400">
            AI işaretli kurumlardan başlangıç kadrosu transfer edebilirsiniz
          </span>
        </div>
        {state.rivalTransfers.length === 0 ? (
          <div className="game-panel rounded-2xl p-4 text-xs text-slate-300">
            Transfer havuzundaki tüm yıldız yöneticiler bankanıza katıldı.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {state.rivalTransfers.map((riv) => (
              <article
                key={riv.id}
                className="game-panel game-card-lift rounded-2xl border-amber-400/30 hover:border-amber-400/60 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-bold text-amber-300 mb-1 flex flex-wrap items-center gap-1.5">
                    <span>Eski Kurumu: {riv.previousBank}</span>
                    <span
                      title="Başlangıç iş birliği için yapay zeka kurum"
                      className="px-1 py-0.5 rounded border border-white/15 bg-white/[0.04] text-[9px] font-medium text-slate-400 leading-none"
                    >
                      AI
                    </span>
                    <span>· {riv.gpa}</span>
                  </div>
                  <h4 className="text-base font-extrabold text-white">{riv.name}</h4>
                  <div className="text-xs text-slate-300 mt-0.5">
                    {riv.specialty} · Yetkinlik <span className="text-emerald-300">{riv.skillLevel}/100</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-2 bg-[#0B1222] border border-white/10 rounded-xl px-2.5 py-2">
                    {riv.bonusLabel}
                  </p>
                </div>

                <div className="pt-2 border-t border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-slate-400">Maaş: {formatTRY(riv.monthlySalary)}</span>
                    <span className="font-bold text-amber-300">
                      Transfer: {formatTRY(riv.transferFee)}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={state.cash < riv.transferFee}
                    onClick={() => onPoachRival(riv.id)}
                    className="game-btn-3d w-full px-3.5 py-2 rounded-xl bg-amber-400 border-b-4 border-amber-600 text-slate-950 text-xs font-extrabold hover:bg-amber-300 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer sm:whitespace-nowrap text-center"
                  >
                    {state.cash < riv.transferFee
                      ? 'Transfer Bütçesi Yetersiz'
                      : `Bankama Transfer Et (${formatTRY(riv.transferFee)})`}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
