import test from 'node:test';
import assert from 'node:assert/strict';
import {
  accelerateConstruction,
  acceleratePartnershipVenture,
  advanceBankClock,
  advanceMonth,
  answerAcademyQuestion,
  applyLiveGameConfigToState,
  applyLiveMarketQuotes,
  assignGovernanceSeat,
  assignManagerToBranch,
  auditBranchDeficit,
  autoFillEmptyGovernanceSeats,
  BANK_CLOSING_MINUTES,
  BANK_DAY_END_MINUTES,
  BANK_OPEN_MINUTES,
  buyTradeLot,
  calculateRequestRiskPct,
  closeAllRegistersBefore17,
  closeBranchRegister,
  computeModelScenarioComparison,
  computePartnershipSettlementPreview,
  createInitialState,
  developLandToBuilding,
  DIFFICULTY_PROFILES,
  distributePoolProfit,
  ensureGovernanceDefaults,
  evaluateBankMission,
  executeCustomerTenderPartnership,
  formatBankDate,
  getBalanceSheetSummary,
  getBankRiskMetrics,
  getDifficultyMode,
  getGovernanceBonuses,
  getPartnersForCycle,
  getProvinceLeader,
  getTradeResalePrice,
  hireUniversityCandidate,
  leaseProperty,
  leaseTradeAsset,
  openDistrictBranch,
  PARTNER_CYCLE_LENGTH,
  poachRivalStaff,
  previewPartnershipTerms,
  processCustomerRequest,
  refreshUniversityCandidates,
  refreshVipEliteUniversityCandidates,
  resolveLawsuit,
  resolveMonthlyEvent,
  respondToBuyerOffer,
  sellTradeAsset,
  setDifficultyMode,
  settlePartnershipVenture,
  startPropertyPartnership,
  submitCustomerTenderOffer,
  submitTenderBid,
  tickLiveBankClock,
  tradeMarketAsset,
  unassignGovernanceSeat,
  vipCompleteConstruction,
} from './rules';
import {
  INITIAL_UNIVERSITY_OFFERS,
  RIVAL_BANK_GOVERNANCE,
} from './data';
import {
  buildPlayerSyncPayload,
  buildSetupInfoPayload,
  collectDeviceInfoPayload,
  emailToPlayerId,
  emailToRtdbKey,
  formatDeviceSummary,
  isAuthorizedResetDomain,
  isSafeCheckoutUrl,
  normalizeAnnouncements,
  normalizeGameConfig,
  normalizePlayersDirectory,
  normalizePremiumStatus,
  normalizeWorldLeaderboard,
  parseResetParamsFromSearch,
  validateAccountCredentials,
} from '../services/firebaseRtdb';
import {
  buildRealWorldLeaderboard,
  ONLINE_FRESH_TTL_MS,
} from '../components/WorldLeaderboard';
import {
  buildPublicBoardSnapshot,
  createPartnershipAgreement,
  getAssetSharePct,
  getRatingTheme,
  isStarterAiPartnerBank,
  normalizeGovernanceRules,
  normalizeRecruitmentOffers,
  terminatePartnershipAgreement,
  validateRecruitmentOfferInput,
} from './worldSocial';

test('Bank starts in Istanbul with custom founder, bank name, and partners capital', () => {
  const s0 = createInitialState(true, 'Selçuklu Katılım', 'İbrahim Bey', ['ptr-kalyon', 'ptr-esnaf']);
  assert.equal(s0.bankName, 'Selçuklu Katılım');
  assert.equal(s0.founderName, 'İbrahim Bey');
  assert.equal(s0.partners.length, 2);
  assert.equal(s0.openedBranches.length, 1);
  assert.equal(s0.openedBranches[0].provinceId, 'istanbul');
  assert.ok(s0.cash > 4_500_000, 'Partner capital should increase starting cash');
});

test('All 81 Turkish provinces and all 39 Istanbul districts exist and any district can be opened', () => {
  const s0 = createInitialState(true);
  assert.equal(s0.provinces.length, 81);
  const istanbul = s0.provinces.find((p) => p.plateNumber === 34)!;
  assert.equal(istanbul.districts.length, 39);

  // Open a district in Konya and an extra district in Istanbul
  const konya = s0.provinces.find((p) => p.plateNumber === 42)!;
  const s1 = openDistrictBranch(s0, konya.id, konya.districts[0].id);
  assert.equal(s1.openedBranches.length, 2);

  const kadikoy = istanbul.districts.find((d) => d.name.toLowerCase().includes('kadıköy'))!;
  const s2 = openDistrictBranch(s1, istanbul.id, kadikoy.id);
  assert.equal(s2.openedBranches.length, 3);
});

test('Opening a district branch updates province branch count and leader calculation', () => {
  const s0 = createInitialState(true);
  const trabzon = s0.provinces.find((p) => p.id === 'trabzon')!;
  const ortahisar = trabzon.districts[0];

  const s1 = openDistrictBranch(s0, 'trabzon', ortahisar.id);
  assert.equal(s1.openedBranches.length, 2);
  const updatedTrabzon = s1.provinces.find((p) => p.id === 'trabzon')!;
  const leaderInfo = getProvinceLeader(s1, updatedTrabzon);
  assert.equal(leaderInfo.playerBranchesHere, 1);
});

test('Hiring university candidate, poaching rival staff, and assigning/moving branch manager with profit share', () => {
  const s0 = createInitialState(true);
  const grad = s0.jobOffers[0];
  const s1 = hireUniversityCandidate(s0, grad.id);
  assert.equal(s1.staff.length, 1);

  const rival = s1.rivalTransfers[0];
  const s2 = poachRivalStaff(s1, rival.id);
  assert.equal(s2.staff.length, 2);
  assert.ok(s2.cash < s1.cash);

  const branch1 = s2.openedBranches[0];
  const s3 = assignManagerToBranch(s2, rival.id, branch1.id, 15);
  assert.equal(s3.openedBranches[0].managerId, rival.id);
  assert.equal(s3.openedBranches[0].profitSharePct, 15);

  const trabzon = s3.provinces.find((p) => p.id === 'trabzon')!;
  const targetDist = trabzon.districts[0];
  const s4 = openDistrictBranch(s3, 'trabzon', targetDist.id);
  const s5 = assignManagerToBranch(s4, rival.id, targetDist.id, 20);
  assert.equal(s5.openedBranches.find((b) => b.id === branch1.id)?.managerId, null);
  assert.equal(s5.openedBranches.find((b) => b.id === targetDist.id)?.managerId, rival.id);
});

test('Borsa & Hazine trading updates holdings, live quotes, and zigzag oscillation on advanceMonth', () => {
  const s0 = createInitialState(true);
  const usd = s0.marketAssets.find((a) => a.id === 'fx-usd')!;
  const s1 = tradeMarketAsset(s0, usd.id, 'buy', 10_000);
  const usdAfterBuy = s1.marketAssets.find((a) => a.id === 'fx-usd')!;
  assert.equal(usdAfterBuy.heldQty, 10_000);
  assert.ok(usdAfterBuy.price > usd.price, 'Large purchase should nudge market price upward');

  // Apply live market quote while preserving heldQty
  const sLive = applyLiveMarketQuotes(
    s1,
    {
      'fx-usd': {
        price: 36.4,
        prevPrice: 36.1,
        history: [35.4, 35.8, 35.55, 36.05, 35.9, 36.1, 36.4],
      },
    },
    'live',
    '2026-11-24T12:00:00Z'
  );
  const usdLive = sLive.marketAssets.find((a) => a.id === 'fx-usd')!;
  assert.equal(usdLive.price, 36.4);
  assert.equal(usdLive.heldQty, 10_000);
  assert.equal(sLive.isLiveMarketSynced, true);

  // Heavy construction spending drives EREGL / EKGYO on advanceMonth
  const landTender = sLive.tenders.find((t) => t.assetType === 'land' && t.nationalImpact > 0)!;
  const s2 = submitTenderBid(sLive, landTender.id, landTender.rivalBid);
  const ereglBefore = s2.marketAssets.find((a) => a.id === 'stk-eregl')!.price;
  const s3 = advanceMonth(distributePoolProfit(s2, 'balanced'));
  const ereglAfter = s3.marketAssets.find((a) => a.id === 'stk-eregl')!.price;
  assert.ok(ereglAfter !== ereglBefore);
});

test('Lawsuits do not trigger immediately on first single greedy request', () => {
  const s0 = createInitialState(true);
  const murabaha = s0.requests.find((r) => r.category === 'murabaha')!;
  const s1 = processCustomerRequest(s0, murabaha.id, 'approve_greedy');
  assert.equal(s1.lawsuits.length, 0, 'First greedy request should issue warning rather than instant lawsuit');
  assert.equal(s1.greedWarnings, 1);
});

test('Müteahhit project design sets construction stages and accelerateConstruction advances build', () => {
  const s0 = createInitialState(true);
  const landTender = s0.tenders.find((t) => t.assetType === 'land' && t.nationalImpact > 0)!;
  const s1 = submitTenderBid(s0, landTender.id, landTender.rivalBid);
  const land = s1.properties.find((p) => p.canDevelopBuilding)!;

  const s2 = developLandToBuilding(s1, land.id, {
    buildingType: 'villa',
    floors: 2,
    unitsCount: 8,
    materialQuality: 'deprem_guvenli',
    katKarsiligi: false,
  });
  const developed = s2.properties.find((p) => p.id === land.id)!;
  assert.equal(developed.assetType, 'villa');
  assert.equal(developed.unitsCount, 8);
  assert.equal(developed.turnsRemaining, 2);
  assert.ok(developed.constructionProgressPct < 100);
  assert.ok(s2.unitsDelivered >= 24);
  assert.equal(s2.awards.find((a) => a.id === 'awd-seismic')?.unlocked, true);

  // Accelerate twice to complete construction early and attract buyers
  const s3 = accelerateConstruction(s2, developed.id);
  const midProp = s3.properties.find((p) => p.id === land.id)!;
  assert.equal(midProp.turnsRemaining, 1);
  assert.ok(midProp.constructionProgressPct > developed.constructionProgressPct);

  const s4 = accelerateConstruction(s3, developed.id);
  const doneProp = s4.properties.find((p) => p.id === land.id)!;
  assert.equal(doneProp.turnsRemaining, 0);
  assert.equal(doneProp.constructionProgressPct, 100);
  assert.ok(doneProp.buyers.length > 0);
});

test('Academy quiz rewards correct answer and records progress', () => {
  const s0 = createInitialState(true);
  const s1 = answerAcademyQuestion(s0, 'q-murabaha', 1);
  assert.ok(s1.cash > s0.cash);
  assert.equal(s1.answeredQuizIds.length, 1);
});

test('Balance sheet summary computes assets and equity accurately', () => {
  const s0 = createInitialState(true);
  const bs = getBalanceSheetSummary(s0);
  assert.equal(bs.cash, s0.cash);
  assert.ok(bs.totalAssets > bs.cash);
  assert.equal(bs.depositPool, s0.depositPool);
});

test('Leasing, buyer acceptance, trap penalty, lawsuit settlement, and endless day progression beyond day 12 work', () => {
  const s0 = createInitialState(true);
  const leased = leaseProperty(s0, s0.properties[0].id);
  assert.equal(leased.properties[0].isLeased, true);

  const trap = s0.requests.find((r) => r.isTrap)!;
  const trapped = processCustomerRequest(s0, trap.id, 'approve_fair');
  assert.equal(trapped.penalties.length, 1);
  assert.equal(trapped.lawsuits.length, 1);
  const settled = resolveLawsuit(trapped, trapped.lawsuits[0].id, 'settle');
  assert.equal(settled.lawsuits[0].status, 'settled');

  let state = createInitialState(true);
  for (let m = 1; m <= 15; m++) {
    state = distributePoolProfit(state, 'balanced');
    if (state.activeEvent && !state.activeEvent.resolved) {
      state = resolveMonthlyEvent(state, state.activeEvent.choices[0].id);
    }
    state = advanceMonth(state);
  }
  assert.equal(state.status, 'playing', 'Game must continue endlessly without day limit');
  assert.equal(state.day, 16);
  assert.equal(state.month, 16);

  const prop = s0.properties[0];
  const sold = respondToBuyerOffer(s0, prop.id, prop.buyers[0].id, 'accept');
  assert.equal(sold.propertiesSold, 1);
});

test('Bank General Risk incorporates dissatisfaction %, risk magnitude, and triggers early lawsuit under high pressure', () => {
  const s0 = createInitialState(true);
  const initialRisk = getBankRiskMetrics(s0);
  assert.equal(initialRisk.dissatisfactionPct, 22);
  assert.ok(initialRisk.overallRiskPct < 25, 'Healthy starting bank should have low overall risk');

  // Force higher customer dissatisfaction + high risk exposure to test combined trigger before 3 warnings
  const stressed = {
    ...s0,
    satisfaction: 32, // 68% dissatisfaction
    riskExposure: 34,
    greedWarnings: 1,
  };
  const stressedRisk = getBankRiskMetrics(stressed);
  assert.equal(stressedRisk.dissatisfactionPct, 68);
  assert.ok(stressedRisk.overallRiskPct >= 50, 'High dissatisfaction and risk magnitude must elevate overall bank risk');

  const murabaha = stressed.requests.find((r) => r.category === 'murabaha')!;
  const afterGreedy = processCustomerRequest(stressed, murabaha.id, 'approve_greedy');
  assert.equal(afterGreedy.lawsuits.length, 1, 'High dissatisfaction % + risk magnitude should trigger lawsuit before 3 warnings');
});

test('Commerce Desk: buying car fleet, leasing via Icare, oil port premium, and balance sheet integration', () => {
  const s0 = createInitialState(true);
  const s1 = buyTradeLot(s0, 'trd-kobi-auto');
  assert.equal(s1.tradeInventory.length, 1);
  const carLot = s1.tradeInventory[0];

  // Lease car fleet for monthly passive income
  const s2 = leaseTradeAsset(s1, carLot.id);
  assert.equal(s2.tradeInventory[0].isLeased, true);

  const bs = getBalanceSheetSummary(s2);
  assert.ok(bs.commercePortfolio > 0, 'Balance sheet should include active trade inventory value');

  // Advance month collects monthlyLeaseIncome
  const s3 = advanceMonth(distributePoolProfit(s2, 'balanced'));
  assert.ok(s3.cash > s2.cash, 'Monthly advance should collect lease income');

  // Open Izmir port branch to verify +12% port oil premium
  const izmir = s3.provinces.find((p) => p.id === 'izmir')!;
  const s4 = openDistrictBranch(s3, 'izmir', izmir.districts[0].id);
  const s5 = buyTradeLot(s4, 'trd-diesel');
  const dieselLot = s5.tradeInventory.find((t) => t.templateId === 'trd-diesel')!;
  const s6 = sellTradeAsset(s5, dieselLot.id);
  assert.ok(s6.tradeInventory.every((t) => t.id !== dieselLot.id));
  assert.ok(s6.dealsCompleted > s5.dealsCompleted);
});

test('Diversified partners (>3 allowed) and 20-opening deterministic cycle repeats at 21', () => {
  assert.equal(PARTNER_CYCLE_LENGTH, 20);
  const c1 = getPartnersForCycle(1);
  const c2 = getPartnersForCycle(2);
  const c21 = getPartnersForCycle(21);

  assert.equal(c1.length, 8);
  assert.deepEqual(c21, c1, 'Cycle 21 must repeat Cycle 1 partner ratios and contributions');
  assert.notDeepEqual(c2, c1, 'Cycle 2 should vary partner ratios from Cycle 1');

  const multi = createInitialState(
    true,
    'MİZAN Test',
    'Kurucu',
    ['ptr-kalyon', 'ptr-esnaf', 'ptr-tekno', 'ptr-enerji'],
    2
  );
  assert.equal(multi.partners.length, 4, 'Must allow selecting more than 3 founding partners');
  assert.equal(multi.openingCycle, 2);
});

test('Customer request risk rate is returned as percentage (6..42%)', () => {
  const s0 = createInitialState(true);
  for (const req of s0.requests) {
    const pct = calculateRequestRiskPct(req, s0.initialCapital);
    assert.ok(pct >= 6 && pct <= 42, `Risk pct ${pct} should be within 6..42%`);
  }
});

test('17:00 cash register closing, late penalty, and IKA audit/fine enforcement', () => {
  const s0 = createInitialState(true);
  // Closing own branch before 17:00 succeeds cleanly
  const sClosed = closeAllRegistersBefore17(s0);
  assert.equal(sClosed.openedBranches[0].registerStatus, 'kapali_tam');

  // Advancing clock past 17:00 on an open branch flags gecikmis_17 & creates IKA case
  const sLate = advanceBankClock(s0, BANK_CLOSING_MINUTES + 15);
  assert.equal(sLate.openedBranches[0].registerStatus, 'gecikmis_17');
  const pendingCase = sLate.auditCases.find((c) => c.status === 'bekliyor')!;
  assert.ok(pendingCase, 'Audit case should exist for unclosed/deficit register');

  // Inspecting & fining collects penalty and improves IKA score
  const sAudited = auditBranchDeficit(sLate, pendingCase.id, 'ika_denetim');
  assert.ok(sAudited.ikaComplianceScore >= sLate.ikaComplianceScore);
  const sFined = auditBranchDeficit(sAudited, pendingCase.id, 'ceza_kes');
  assert.ok(sFined.cash > sAudited.cash, 'Applying IKA fine should recover penalty to bank');

  // Leaving a branch open past 17:00 at month-end incurs automatic IKA fine
  const sMonthLate = advanceMonth(distributePoolProfit(sLate, 'balanced'));
  assert.ok(
    sMonthLate.penalties.some((p) => p.authority.includes('İKA')),
    'Unclosed register past 17:00 should trigger month-end IKA penalty'
  );
});

test('Firebase RTDB config multipliers, announcement normalizer, and reward scaling', () => {
  const cfg = normalizeGameConfig({
    difficultyMultiplier: 1.5,
    rewardMultiplier: 2,
    maintenanceMode: true,
    maintenanceMessage: 'Bakım sürüyor',
  });
  assert.equal(cfg.difficultyMultiplier, 1.5);
  assert.equal(cfg.rewardMultiplier, 2);
  assert.equal(cfg.maintenanceMode, true);

  const anns = normalizeAnnouncements({
    a1: { title: 'Duyuru', message: 'Yeni dönem başladı', active: true, severity: 'info' },
    a2: { title: 'Pasif', message: 'Görünmemeli', active: false },
  });
  assert.equal(anns.length, 1);
  assert.equal(anns[0].id, 'a1');

  const s0 = createInitialState(true);
  const sDouble = applyLiveGameConfigToState(s0, {
    difficultyMultiplier: 1,
    rewardMultiplier: 2,
  });
  const req = s0.requests.find((r) => r.category === 'murabaha')!;
  const resBase = processCustomerRequest(s0, req.id, 'approve_fair');
  const resDouble = processCustomerRequest(sDouble, req.id, 'approve_fair');
  assert.ok(resDouble.totalProfit > resBase.totalProfit, 'rewardMultiplier 2x must increase profit');
});

test('Live daily bank clock ticks from 09:00, triggers 17:00 IKA check, and rolls over endlessly at 20:00', () => {
  const s0 = createInitialState(true);
  assert.equal(s0.day, 1);
  assert.equal(s0.bankClockMinutes, BANK_OPEN_MINUTES);

  const sTick = tickLiveBankClock(s0, 15);
  assert.equal(sTick.bankClockMinutes, BANK_OPEN_MINUTES + 15);
  assert.equal(sTick.day, 1);

  // Cross 17:00 live while branch register is still open
  const near17 = { ...sTick, bankClockMinutes: BANK_CLOSING_MINUTES };
  const past17 = tickLiveBankClock(near17, 5);
  assert.equal(past17.bankClockMinutes, BANK_CLOSING_MINUTES + 5);
  assert.equal(past17.openedBranches[0].registerStatus, 'gecikmis_17');

  // Reach 20:00 (BANK_DAY_END_MINUTES) -> auto-advance to Day 2 at 09:00
  const nearDayEnd = { ...past17, bankClockMinutes: BANK_DAY_END_MINUTES - 2 };
  const day2 = tickLiveBankClock(nearDayEnd, 5);
  assert.equal(day2.day, 2);
  assert.equal(day2.bankClockMinutes, BANK_OPEN_MINUTES);
  assert.equal(day2.status, 'playing');
});

test('Calendar starts at 1 Ocak 2026 and advances day-by-day realistically without skipping years', () => {
  assert.equal(formatBankDate(1), '1 Ocak 2026');
  assert.equal(formatBankDate(31), '31 Ocak 2026');
  assert.equal(formatBankDate(32), '1 Şubat 2026');
  assert.equal(formatBankDate(366), '1 Ocak 2027');
});

test('Banka Amacı evaluates 4 progressive stages and awards milestone cash once idempotently', () => {
  const s0 = createInitialState(true);
  const m0 = evaluateBankMission(s0);
  assert.equal(m0.stages.length, 4);
  assert.equal(m0.completedCount, 0);
  assert.equal(m0.activeStage.id, 'goal-1-foundation');

  // Open a 2nd branch and complete 2 fair customer deals to satisfy Stage 1
  const ankara = s0.provinces.find((p) => p.id === 'ankara')!;
  let cur = openDistrictBranch(s0, 'ankara', ankara.districts[0].id);
  const fairReqs = cur.requests.filter((r) => !r.isTrap);
  for (const r of fairReqs.slice(0, 2)) {
    cur = processCustomerRequest(cur, r.id, 'approve_fair');
  }
  // Ensure cash >= 6M (add via trade/boost if initial partners didn't reach 6M)
  const preCash = cur.cash;
  if (preCash < 6_000_000) {
    cur = answerAcademyQuestion({ ...cur, cash: 6_100_000 }, 'q-murabaha', 1);
  }

  const m1 = evaluateBankMission(cur);
  assert.ok(m1.completedCount >= 1, 'Stage 1 should be completed');
  assert.ok(
    (cur.completedGoalIds ?? []).includes('goal-1-foundation'),
    'Stage 1 reward should be claimed automatically'
  );

  // Triggering another action must NOT claim Stage 1 reward a second time
  const cashAfterGoal = cur.cash;
  const afterSecondCheck = closeAllRegistersBefore17(cur);
  assert.equal(
    afterSecondCheck.completedGoalIds?.filter((id) => id === 'goal-1-foundation').length,
    1
  );
  assert.equal(afterSecondCheck.cash, cashAfterGoal);
});

test('Bank governance initializes 1 GM + 5 GMY + 10 Board seats and rival banks have matching 16-member boards', () => {
  const s0 = createInitialState(true, 'Anadolu Mizan', 'Ahmet Bey');
  const slots = s0.governanceSlots ?? [];
  assert.equal(slots.length, 16);
  assert.equal(slots.filter((s) => s.role === 'genel_mudur').length, 1);
  assert.equal(slots.filter((s) => s.role === 'gmy').length, 5);
  assert.equal(slots.filter((s) => s.role === 'yonetim_kurulu').length, 10);

  // Assign a GMY and a Board Member and promote a university hire
  const s1 = assignGovernanceSeat(s0, 'gov-gmy-1', 'exec-gmy-1');
  const s2 = assignGovernanceSeat(s1, 'gov-yk-1', 'exec-yk-1');
  const bonuses = getGovernanceBonuses(s2);
  assert.equal(bonuses.gmFilled, 1);
  assert.equal(bonuses.gmyFilled, 1);
  assert.equal(bonuses.boardFilled, 1);
  assert.ok(bonuses.profitBoostPct >= 10);

  // Auto-fill fills all 16 seats
  const sFull = autoFillEmptyGovernanceSeats(s2);
  assert.equal(getGovernanceBonuses(sFull).totalFilled, 16);

  // Unassign clears a seat
  const sUnassigned = unassignGovernanceSeat(sFull, 'gov-yk-1');
  assert.equal(getGovernanceBonuses(sUnassigned).boardFilled, 9);

  // ensureGovernanceDefaults upgrades legacy saved state without governanceSlots
  const legacy = { ...s0, governanceSlots: undefined, executivePool: undefined };
  const upgraded = ensureGovernanceDefaults(legacy);
  assert.equal(upgraded.governanceSlots?.length, 16);

  // Check all 3 rival banks each have 1 GM + 5 GMY + 10 Board Members
  assert.equal(RIVAL_BANK_GOVERNANCE.length, 3);
  for (const rival of RIVAL_BANK_GOVERNANCE) {
    assert.ok(rival.generalManager.name.length > 0);
    assert.equal(rival.deputyManagers.length, 5);
    assert.equal(rival.boardMembers.length, 10);
  }
});

test('University candidate pool is expanded to 20+ graduates and rotates cleanly', () => {
  assert.ok(INITIAL_UNIVERSITY_OFFERS.length >= 20);
  const s0 = createInitialState(true);
  assert.equal(s0.jobOffers.length, 8);

  const sRefreshed = refreshUniversityCandidates(s0);
  assert.equal(sRefreshed.jobOffers.length, 8);
  const firstIds = new Set(s0.jobOffers.map((j) => j.id));
  const refreshedNew = sRefreshed.jobOffers.filter((j) => !firstIds.has(j.id));
  assert.ok(refreshedNew.length >= 4, 'Refreshing university pool should surface new candidates');
});

test('Email account validation, RTDB key safety, setupInfo payload, and Admin game_config controls', () => {
  const badEmail = validateAccountCredentials('gecersiz-mail', '123456');
  assert.equal(badEmail.ok, false);

  const badPass = validateAccountCredentials('uye@mizan.com', '123');
  assert.equal(badPass.ok, false);

  const valid = validateAccountCredentials('  Uye@Mizan.Com ', 'gucluSifre99');
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.email, 'uye@mizan.com');
  }

  const key = emailToRtdbKey('uye.test+1@mizan.com.tr');
  assert.ok(!/[.#$[\]/@]/.test(key), `RTDB key must not contain illegal chars: ${key}`);

  const pid1 = emailToPlayerId('Uye@Mizan.Com');
  const pid2 = emailToPlayerId('  uye@mizan.com ');
  assert.equal(pid1, pid2, 'emailToPlayerId must be deterministic across casing/spaces');
  assert.match(pid1, /^OYN-[A-F0-9]{8}$/);

  const s0 = autoFillEmptyGovernanceSeats(createInitialState(true, 'Anadolu Katılım', 'İbrahim'));
  const payload = buildPlayerSyncPayload(pid1, s0, 1700000000000, 'uye@mizan.com');
  assert.equal(payload.email, 'uye@mizan.com');
  assert.equal(payload.accountEmail, 'uye@mizan.com');
  assert.equal(payload.governanceSummary?.totalFilled, 16);
  assert.equal(payload.governanceSummary?.gmyCount, 5);
  assert.equal(payload.governanceSummary?.boardCount, 10);
  assert.ok(payload.deviceInfo && typeof payload.deviceInfo.collectedAtIso === 'string', 'sync payload must include deviceInfo');
  assert.ok(typeof payload.lastDeviceSummary === 'string' && payload.lastDeviceSummary.length > 0, 'sync payload must include lastDeviceSummary');
  assert.equal(Object.prototype.hasOwnProperty.call(payload, 'password'), false, 'sync payload must never store plaintext password');

  const device = collectDeviceInfoPayload();
  assert.ok(['Masaüstü', 'Mobil', 'Tablet'].includes(device.deviceType));
  const summary = formatDeviceSummary(device);
  assert.ok(summary.includes('·'), 'device summary should join diagnostic parts');

  const setup = buildSetupInfoPayload('uye@mizan.com', pid1, s0, 1700000000000);
  assert.equal(setup.email, 'uye@mizan.com');
  assert.equal(setup.playerId, pid1);
  assert.equal(setup.bankName, 'Anadolu Katılım');
  assert.equal(setup.founderName, 'İbrahim');
  assert.ok(setup.startingCapital >= 5_000_000);

  const expertCfg = normalizeGameConfig({
    difficulty: 'expert',
    forceLogoutAt: 1795698950181,
    resetAllAt: 1795698355000,
    requireEmailAuth: true,
    rewardMultiplier: 1,
  });
  assert.equal(expertCfg.difficultyMultiplier, 1.6);
  assert.equal(expertCfg.forceLogoutAt, 1795698950181);
  assert.equal(expertCfg.resetAllAt, 1795698355000);
  assert.equal(expertCfg.requireEmailAuth, true);
});

test('Ledger and trade inventory IDs remain strictly unique past 35-entry cap and legacy duplicates are repaired', () => {
  let state = createInitialState(true);
  // Push >40 ledger entries with identical month and identical amountDelta (both 0 and 330000)
  for (let i = 0; i < 42; i++) {
    state = answerAcademyQuestion(
      { ...state, answeredQuizIds: [] },
      'q-murabaha',
      1
    );
  }
  assert.equal(state.ledger.length, 35);
  const ledgerIds = new Set(state.ledger.map((e) => e.id));
  assert.equal(ledgerIds.size, state.ledger.length, 'All 35 ledger entry IDs must be unique');

  // Repair legacy state containing pre-existing duplicate ledger IDs
  const corrupted = {
    ...state,
    ledger: [
      { id: 'log-4-35-0', month: 4, text: 'Kayıt A', amountDelta: 0, tone: 'positive' as const },
      { id: 'log-4-35-0', month: 4, text: 'Kayıt B', amountDelta: 0, tone: 'positive' as const },
      { id: 'log-4-35-330000', month: 4, text: 'İşlem 1', amountDelta: 330000, tone: 'positive' as const },
      { id: 'log-4-35-330000', month: 4, text: 'İşlem 2', amountDelta: 330000, tone: 'positive' as const },
    ],
  };
  const repaired = ensureGovernanceDefaults(corrupted);
  const repairedIds = new Set(repaired.ledger.map((e) => e.id));
  assert.equal(repairedIds.size, 4, 'ensureGovernanceDefaults must deduplicate legacy ledger IDs');

  // Buy two trade assets, sell the first, buy a third -> no duplicate IDs
  const b1 = buyTradeLot(state, 'trd-kobi-auto');
  const firstId = b1.tradeInventory[0].id;
  const b2 = buyTradeLot(b1, 'trd-diesel');
  const s1 = sellTradeAsset(b2, firstId);
  const b3 = buyTradeLot(s1, 'trd-kobi-auto');
  const invIds = new Set(b3.tradeInventory.map((item) => item.id));
  assert.equal(invIds.size, b3.tradeInventory.length, 'Trade inventory IDs must stay unique after selling and rebuying');
});

test('VIP isPremium status normalization, sync payload safety, and VIP actions work properly', () => {
  assert.equal(normalizePremiumStatus(null, null), false);
  assert.equal(normalizePremiumStatus({ isPremium: false }, { isPremium: false }), false);
  assert.equal(normalizePremiumStatus({ isPremium: true }, { isPremium: false }), true);
  assert.equal(normalizePremiumStatus({ isPremium: false }, { isPremium: true }), true);

  const s0 = createInitialState(true);
  const syncPayload = buildPlayerSyncPayload('OYN-VIP001', s0, 1700000000000, 'vip@mizan.com');
  assert.equal(
    Object.prototype.hasOwnProperty.call(syncPayload, 'isPremium'),
    false,
    'buildPlayerSyncPayload must omit isPremium so routine syncs never overwrite Admin VIP grants'
  );

  // VIP elite candidate refresh ranks highest-skill university graduates first
  const eliteState = refreshVipEliteUniversityCandidates(s0);
  assert.equal(eliteState.jobOffers.length, 8);
  assert.ok(
    eliteState.jobOffers[0].skillLevel >= eliteState.jobOffers[eliteState.jobOffers.length - 1].skillLevel
  );

  // VIP fast construction completes multi-month project in one action and spawns buyers
  const landTender = s0.tenders.find((t) => t.assetType === 'land' && t.nationalImpact > 0)!;
  const s1 = submitTenderBid(s0, landTender.id, landTender.rivalBid);
  const land = s1.properties.find((p) => p.canDevelopBuilding)!;
  const underBuild = developLandToBuilding(s1, land.id, {
    buildingType: 'villa',
    floors: 3,
    unitsCount: 8,
    materialQuality: 'deprem_guvenli',
    katKarsiligi: false,
  });
  const builtProp = underBuild.properties.find((p) => p.id === land.id)!;
  assert.ok(builtProp.turnsRemaining > 0);

  const completed = vipCompleteConstruction(underBuild, builtProp.id);
  const finishedProp = completed.properties.find((p) => p.id === builtProp.id)!;
  assert.equal(finishedProp.turnsRemaining, 0);
  assert.equal(finishedProp.constructionProgressPct, 100);
  assert.ok(finishedProp.buyers.length > 0);
});

test('Trade-based partnership tenders: Müşareke equity partnership, Mudarebe profit-loss sharing, Murabaha transfer, and loss rules', () => {
  const s0 = createInitialState(true);
  // Every tender must carry customer applicants
  for (const t of s0.tenders) {
    assert.ok(
      Array.isArray(t.customerApplicants) && t.customerApplicants.length === 3,
      `Tender ${t.id} should have 3 customer applicants`
    );
  }

  // 1. Land tender + Müşareke (60% bank / 40% customer capital split)
  const landTender = s0.tenders.find((t) => t.assetType === 'land' && t.nationalImpact > 0)!;
  const musarekeApp = landTender.customerApplicants!.find(
    (a) => a.preferredModel === 'ortaklik_musareke' && !a.isSpeculativeTrap
  )!;
  const terms = previewPartnershipTerms(s0, landTender, musarekeApp, 'ortaklik_musareke', 60);
  assert.equal(terms.bankCapPct, 60);
  assert.equal(terms.customerCapPct, 40);
  assert.equal(terms.bankCapital + terms.customerCapital, terms.effectiveTotalCost);

  const sMus = executeCustomerTenderPartnership(
    s0,
    landTender.id,
    musarekeApp.id,
    'ortaklik_musareke',
    60
  );
  assert.equal(sMus.cash, s0.cash - terms.bankCapital);
  assert.equal(sMus.partnershipVentures?.length, 1);
  const vMus = sMus.partnershipVentures![0];
  assert.equal(vMus.status, 'aktif');
  assert.equal(vMus.turnsRemaining, 0, 'Immediate land trade venture should be ready for settlement');

  // Balance sheet includes active partnership capital
  const bs = getBalanceSheetSummary(sMus);
  assert.equal(bs.partnershipPortfolio, terms.bankCapital);

  // Settle Müşareke under favorable market -> profitable split
  const sMusSettled = settlePartnershipVenture(sMus, vMus.id);
  const vMusDone = sMusSettled.partnershipVentures![0];
  assert.equal(vMusDone.status, 'kar_sonuclandi');
  assert.ok((vMusDone.bankNetReturnDelta ?? 0) > 0);
  assert.ok((vMusDone.realizedCustomerPayout ?? 0) > vMusDone.customerCapital);
  assert.ok(sMusSettled.cash > sMus.cash);

  // 2. Mudarebe profit-loss sharing on building tender -> countdown & loss allocation under Sıkı Likidite Dönemi
  const bldgTender = sMusSettled.tenders.find((t) => t.buildTurns > 0 && t.nationalImpact > 0)!;
  const mudApp = bldgTender.customerApplicants!.find(
    (a) => a.preferredModel === 'kar_zarar_mudarebe' && !a.isSpeculativeTrap
  )!;
  const sMud = executeCustomerTenderPartnership(
    sMusSettled,
    bldgTender.id,
    mudApp.id,
    'kar_zarar_mudarebe'
  );
  const vMud = sMud.partnershipVentures![0];
  assert.equal(vMud.customerCapital, 0, 'Mudarebe customer contributes labor, 0 financial capital');
  assert.ok(vMud.turnsRemaining > 0);

  // Accelerate / advance until ready, then force tight liquidity + elevated risk to verify real loss sharing
  let readyMud = sMud;
  while (readyMud.partnershipVentures![0].turnsRemaining > 0) {
    readyMud = acceleratePartnershipVenture(readyMud, vMud.id);
  }
  const tightState = {
    ...readyMud,
    marketClimate: 'Sıkı Likidite Dönemi' as const,
    partnershipVentures: readyMud.partnershipVentures!.map((v) =>
      v.id === vMud.id ? { ...v, projectRiskPct: 36 } : v
    ),
  };
  const lossPreview = computePartnershipSettlementPreview(
    tightState,
    tightState.partnershipVentures![0]
  );
  assert.equal(lossPreview.isProfit, false, 'Tight liquidity + high risk should produce real trade loss');
  assert.equal(lossPreview.customerPayout, 0, 'In Mudarebe loss, customer earns 0 and loses labor');
  assert.ok(lossPreview.bankPayout < tightState.partnershipVentures![0].bankCapital);

  const sMudLoss = settlePartnershipVenture(tightState, vMud.id);
  assert.equal(sMudLoss.partnershipVentures![0].status, 'zarar_sonuclandi');

  // Verify Müşareke splits loss proportionally to capital
  const musLossPreview = computePartnershipSettlementPreview(tightState, {
    ...vMus,
    status: 'aktif',
    projectRiskPct: 48,
  });
  assert.equal(musLossPreview.isProfit, false);
  assert.ok(
    musLossPreview.customerPayout < vMus.customerCapital,
    'In Müşareke loss, customer capital absorbs proportional share of loss'
  );

  // 3. Murabaha title transfer creates 4-month installment contract
  const sMrbBase = createInitialState(true);
  const openTnd = sMrbBase.tenders.find((t) => t.status === 'open' && t.nationalImpact > 0)!;
  const appAny = openTnd.customerApplicants!.find((a) => !a.isSpeculativeTrap)!;
  const sMrb = executeCustomerTenderPartnership(
    sMrbBase,
    openTnd.id,
    appAny.id,
    'ticari_murabaha'
  );
  assert.ok(
    sMrb.contracts.some((c) => c.title.includes('Murabaha Devri')),
    'Murabaha tender transfer must create installment contract'
  );

  // 4. Speculative trap applicant triggers Katılım Danışma penalty and lawsuit
  const sTrapBase = createInitialState(true);
  const trapTender = sTrapBase.tenders.find((t) =>
    t.customerApplicants?.some((a) => a.isSpeculativeTrap)
  )!;
  const trapApp = trapTender.customerApplicants!.find((a) => a.isSpeculativeTrap)!;
  const sTrapped = executeCustomerTenderPartnership(
    sTrapBase,
    trapTender.id,
    trapApp.id,
    'kar_zarar_mudarebe'
  );
  assert.ok(sTrapped.penalties.length > sTrapBase.penalties.length);
  assert.ok(sTrapped.lawsuits.length > sTrapBase.lawsuits.length);

  // 5. Existing ready property in PropertyMarket can enter Müşareke partnership
  const readyProp = sTrapBase.properties.find((p) => !p.sold && p.turnsRemaining === 0)!;
  const sPropMus = startPropertyPartnership(sTrapBase, readyProp.id, 'ortaklik_musareke');
  assert.ok(sPropMus.cash > sTrapBase.cash, 'Müşareke partner buy-in increases bank cash');
  assert.equal(sPropMus.properties.find((p) => p.id === readyProp.id)?.sold, true);
  assert.equal(sPropMus.partnershipVentures?.length, 1);
});

test('Customer bid submission, validation, offer hydration, and profit-loss scenario comparison', () => {
  const s0 = createInitialState(true);
  const landTender = s0.tenders.find((t) => t.status === 'open' && t.assetType === 'land' && t.nationalImpact > 0)!;

  // Every generated applicant must carry a realistic proposedOfferAmount >= basePrice
  for (const app of landTender.customerApplicants ?? []) {
    assert.ok(
      typeof app.proposedOfferAmount === 'number' && app.proposedOfferAmount >= landTender.basePrice,
      `Applicant ${app.id} should carry proposedOfferAmount >= basePrice`
    );
  }

  // Legacy hydration adds proposedOfferAmount to older saved applicants missing it
  const legacyState = {
    ...s0,
    tenders: s0.tenders.map((t) => ({
      ...t,
      customerApplicants: (t.customerApplicants ?? []).map(({ proposedOfferAmount: _, ...rest }) => rest),
    })),
  };
  const hydrated = ensureGovernanceDefaults(legacyState);
  const hydratedTender = hydrated.tenders.find((t) => t.id === landTender.id)!;
  assert.ok(
    hydratedTender.customerApplicants!.every(
      (a) => typeof a.proposedOfferAmount === 'number' && a.proposedOfferAmount >= hydratedTender.basePrice
    )
  );

  // Validation rejects empty customer name
  const badName = submitCustomerTenderOffer(s0, landTender.id, {
    customerName: ' ',
    sector: 'İnşaat',
    offerAmount: landTender.basePrice + 100_000,
    preferredModel: 'ortaklik_musareke',
    customerSharePct: 35,
    proposedBankProfitSharePct: 60,
  });
  assert.equal(
    badName.tenders.find((t) => t.id === landTender.id)!.customerApplicants!.length,
    landTender.customerApplicants!.length
  );
  assert.equal(badName.lastFeedback?.tone, 'warning');

  // Validation rejects offer below basePrice
  const lowOffer = submitCustomerTenderOffer(s0, landTender.id, {
    customerName: 'Özlem Yapı Kooperatifi',
    sector: 'İnşaat',
    offerAmount: landTender.basePrice - 50_000,
    preferredModel: 'ortaklik_musareke',
    customerSharePct: 35,
    proposedBankProfitSharePct: 60,
  });
  assert.equal(
    lowOffer.tenders.find((t) => t.id === landTender.id)!.customerApplicants!.length,
    landTender.customerApplicants!.length
  );
  assert.equal(lowOffer.lastFeedback?.tone, 'warning');

  // Validation rejects out-of-range share ratios
  const badShare = submitCustomerTenderOffer(s0, landTender.id, {
    customerName: 'Özlem Yapı Kooperatifi',
    sector: 'İnşaat',
    offerAmount: landTender.basePrice + 200_000,
    preferredModel: 'ortaklik_musareke',
    customerSharePct: 85,
    proposedBankProfitSharePct: 60,
  });
  assert.equal(badShare.lastFeedback?.tone, 'warning');

  const badProfitPct = submitCustomerTenderOffer(s0, landTender.id, {
    customerName: 'Özlem Yapı Kooperatifi',
    sector: 'İnşaat',
    offerAmount: landTender.basePrice + 200_000,
    preferredModel: 'kar_zarar_mudarebe',
    customerSharePct: 0,
    proposedBankProfitSharePct: 95,
  });
  assert.equal(badProfitPct.lastFeedback?.tone, 'warning');

  // Valid custom Müşareke bid appends uniquely, logs to ledger, and drives terms & scenario comparison
  const customOfferAmount = landTender.basePrice + 350_000;
  const sWithBid = submitCustomerTenderOffer(s0, landTender.id, {
    customerName: 'Özlem Yapı Kooperatifi',
    sector: 'Konut & Şehircilik',
    offerAmount: customOfferAmount,
    preferredModel: 'ortaklik_musareke',
    customerSharePct: 40,
    proposedBankProfitSharePct: 60,
  });
  const updatedTender = sWithBid.tenders.find((t) => t.id === landTender.id)!;
  assert.equal(
    updatedTender.customerApplicants!.length,
    landTender.customerApplicants!.length + 1
  );
  const customApp = updatedTender.customerApplicants!.find((a) => a.isCustomBid)!;
  assert.equal(customApp.customerName, 'Özlem Yapı Kooperatifi');
  assert.equal(customApp.proposedOfferAmount, customOfferAmount);
  assert.equal(sWithBid.ledger.length, s0.ledger.length + 1);
  assert.ok(sWithBid.ledger[0].text.includes('Özlem Yapı Kooperatifi'));

  // Scenario comparison proves zero guaranteed interest & distinct loss allocation rules
  const musScenario = computeModelScenarioComparison(
    sWithBid,
    updatedTender,
    customApp,
    'ortaklik_musareke',
    60
  );
  assert.equal(musScenario.isFixedTradeTransfer, false);
  assert.ok(musScenario.profitScenario.bankDelta > 0);
  assert.ok(musScenario.profitScenario.customerDelta > 0);
  assert.ok(musScenario.lossScenario.bankDelta < 0);
  assert.ok(musScenario.lossScenario.customerDelta < 0, 'Müşareke splits loss proportionally');

  const mudScenario = computeModelScenarioComparison(
    sWithBid,
    updatedTender,
    customApp,
    'kar_zarar_mudarebe'
  );
  assert.equal(mudScenario.isFixedTradeTransfer, false);
  assert.ok(mudScenario.lossScenario.bankDelta < 0);
  assert.equal(mudScenario.lossScenario.customerDelta, 0, 'Mudarebe customer loses labor, not financial capital');

  const mrbScenario = computeModelScenarioComparison(
    sWithBid,
    updatedTender,
    customApp,
    'ticari_murabaha'
  );
  assert.equal(mrbScenario.isFixedTradeTransfer, true);
  assert.ok(mrbScenario.profitScenario.bankDelta > 0);

  // Award and settle the custom customer bid end-to-end
  const sAwarded = executeCustomerTenderPartnership(
    sWithBid,
    landTender.id,
    customApp.id,
    'ortaklik_musareke',
    60
  );
  const vCustom = sAwarded.partnershipVentures!.find((v) => v.customerName === 'Özlem Yapı Kooperatifi')!;
  assert.ok(vCustom, 'Awarded venture should record custom customer');
  assert.equal(vCustom.turnsRemaining, 0);
  const sSettled = settlePartnershipVenture(sAwarded, vCustom.id);
  assert.equal(sSettled.dealsCompleted, sAwarded.dealsCompleted + 1);
  assert.ok(sSettled.cash > sAwarded.cash);
});

test('Password reset authorized domain check and URL reset query parser', () => {
  assert.equal(isAuthorizedResetDomain('localhost'), true);
  assert.equal(isAuthorizedResetDomain('mizan-katilim-bankacilik.vercel.app'), true);
  assert.equal(isAuthorizedResetDomain('simulations-game-mizan.firebaseapp.com'), true);
  assert.equal(isAuthorizedResetDomain('evil-phishing.example.com'), false);

  const parsed = parseResetParamsFromSearch('?mode=resetPassword&oobCode=ABC123XYZ&lang=tr');
  assert.equal(parsed.oobCode, 'ABC123XYZ');
  assert.equal(parsed.authTab, null);

  const loginTab = parseResetParamsFromSearch('?authTab=login');
  assert.equal(loginTab.oobCode, null);
  assert.equal(loginTab.authTab, 'login');

  const ignored = parseResetParamsFromSearch('?mode=verifyEmail&oobCode=ABC123');
  assert.equal(ignored.oobCode, null);
});

test('Difficulty modes (Kolay, Normal, Zor, Kriz) enforce realistic loss risk, spreads, fees, and overhead', () => {
  const s0 = createInitialState(true);
  assert.equal(getDifficultyMode(s0), 'normal');
  assert.equal(DIFFICULTY_PROFILES.kriz.multiplier, 1.85);

  const sKolay = setDifficultyMode(s0, 'kolay');
  const sKriz = setDifficultyMode(s0, 'kriz');
  assert.equal(getDifficultyMode(sKriz), 'kriz');
  assert.equal(sKriz.liveConfig?.difficultyMultiplier, 1.85);

  // 1. Customer deal profit is significantly tighter in Kriz than Kolay
  const req = s0.requests.find((r) => r.category === 'murabaha')!;
  const resKolay = processCustomerRequest(sKolay, req.id, 'approve_fair');
  const resKriz = processCustomerRequest(sKriz, req.id, 'approve_fair');
  assert.ok(
    resKriz.totalProfit < resKolay.totalProfit,
    `Kriz profit (${resKriz.totalProfit}) must be lower than Kolay profit (${resKolay.totalProfit})`
  );

  // 2. Trade resale spread is harsher in Kriz (real downside risk on commodity trading)
  const sampleLot = { category: 'otomobil' as const, baseResaleValue: 1_000_000, boughtMonth: 1, isLeased: false };
  const resaleKolay = getTradeResalePrice(sKolay, sampleLot);
  const resaleKriz = getTradeResalePrice(sKriz, sampleLot);
  assert.ok(resaleKriz < resaleKolay, 'Kriz mode must enforce wider trade resale spread');

  // 3. Exchange brokerage fee makes instant round-trip buy/sell lose money
  const usd = sKriz.marketAssets.find((a) => a.id === 'fx-usd')!;
  const afterBuy = tradeMarketAsset(sKriz, usd.id, 'buy', 5_000);
  assert.ok(afterBuy.totalProfit < 0, 'Buying stock/FX must charge real brokerage commission');
  const afterSell = tradeMarketAsset(afterBuy, usd.id, 'sell', 5_000);
  assert.ok(afterSell.cash < sKriz.cash, 'Instant round-trip FX trade in Kriz mode must lose money due to fees');

  // 4. Monthly overhead & bad-debt risk drain an idle bank in Kriz mode much harder than Kolay
  const monthKolay = advanceMonth(distributePoolProfit(sKolay, 'balanced'));
  const monthKriz = advanceMonth(distributePoolProfit(sKriz, 'balanced'));
  assert.ok(
    monthKriz.totalProfit < monthKolay.totalProfit,
    `Kriz monthly net (${monthKriz.totalProfit}) must be much harsher than Kolay (${monthKolay.totalProfit})`
  );
  assert.ok(
    monthKriz.totalProfit < 0,
    'An idle bank with no extra leases/deals should actually lose money in Kriz mode'
  );
});

test('VIP payment config normalizes safely and blocks unsafe checkout URLs', () => {
  assert.equal(isSafeCheckoutUrl('https://iyzico.com/pay/vip'), true);
  assert.equal(isSafeCheckoutUrl('javascript:alert(1)'), false);
  assert.equal(isSafeCheckoutUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeCheckoutUrl('http://evil.example.com/pay'), false);
  assert.equal(isSafeCheckoutUrl(''), false);

  const safeCfg = normalizeGameConfig({
    vipPayment: {
      monthlyPriceTry: 199,
      lifetimePriceTry: 649,
      iban: 'TR12 0001 0002 0003 0004 0005 06',
      ibanOwner: 'Mizan Teknoloji',
      checkoutUrl: 'javascript:alert(1)',
    },
  });
  assert.equal(safeCfg.vipPayment?.monthlyPriceTry, 199);
  assert.equal(safeCfg.vipPayment?.lifetimePriceTry, 649);
  assert.equal(safeCfg.vipPayment?.iban, 'TR12 0001 0002 0003 0004 0005 06');
  assert.equal(safeCfg.vipPayment?.checkoutUrl, '');

  const validCfg = normalizeGameConfig({
    vipPayment: {
      checkoutUrl: 'https://shopier.com/mizan-vip',
      monthlyPriceTry: -50,
    },
  });
  assert.equal(validCfg.vipPayment?.checkoutUrl, 'https://shopier.com/mizan-vip');
  assert.equal(validCfg.vipPayment?.monthlyPriceTry, 149);
});

test('World Leaderboard normalizer filters invalid entries, sanitizes ratings, and sorts descending', () => {
  const rows = normalizeWorldLeaderboard({
    p1: {
      playerId: 'OYN-ALPHA',
      bankName: 'Alfa Katılım',
      founderName: 'Ali',
      rating: 'aa',
      branchesCount: 6,
      assetScore: 12_500_000,
      isPremium: true,
    },
    p2: {
      playerId: 'OYN-BETA',
      bankName: 'Beta Finans',
      rating: 'INVALID',
      branchesCount: 2,
      assetScore: 18_900_000,
    },
    bad_empty: {
      bankName: '',
      assetScore: 99_999_999,
    },
    bad_neg: {
      bankName: 'Negatif Bank',
      assetScore: -500,
    },
  });

  assert.equal(rows.length, 2);
  assert.equal(rows[0].playerId, 'OYN-BETA');
  assert.equal(rows[0].rating, 'BBB');
  assert.equal(rows[1].playerId, 'OYN-ALPHA');
  assert.equal(rows[1].rating, 'AA');
  assert.equal(rows[1].isPremium, true);
});

test('Real World Leaderboard excludes sector bots and computes live online status accurately', () => {
  const s0 = createInitialState(true, 'Gerçek Banka', 'Kurucu');
  const now = 1_700_000_000_000;
  const rows = buildRealWorldLeaderboard(
    s0,
    'OYN-ME',
    true,
    [
      {
        playerId: 'OYN-OTHER-ON',
        bankName: 'Anadolu Gerçek Oyuncu',
        founderName: 'Ayşe',
        rating: 'A',
        branchesCount: 4,
        assetScore: 15_000_000,
        isPremium: false,
        online: true,
        gameMode: 'online',
        updatedAt: now - 10_000,
      },
      {
        playerId: 'OYN-OTHER-STALE',
        bankName: 'Eski Oturum Banka',
        founderName: 'Mehmet',
        rating: 'BBB',
        branchesCount: 2,
        assetScore: 6_000_000,
        isPremium: false,
        online: true,
        gameMode: 'online',
        updatedAt: now - ONLINE_FRESH_TTL_MS - 5_000,
      },
    ],
    { playMode: 'online', isNetworkOnline: true, nowMs: now }
  );

  // Only 3 real users (2 remote + 1 current player); ZERO bots
  assert.equal(rows.length, 3);
  assert.equal(rows.some((r) => r.name === 'Bereket Katılım A.Ş.'), false);
  assert.equal(rows.some((r) => r.name === 'Anadolu Ticaret Bankası'), false);
  assert.equal(rows.some((r) => r.name === 'Avrasya İktisat Finans'), false);

  const otherOnline = rows.find((r) => r.id === 'OYN-OTHER-ON')!;
  const otherStale = rows.find((r) => r.id === 'OYN-OTHER-STALE')!;
  const me = rows.find((r) => r.isPlayer)!;
  assert.equal(otherOnline.isOnlineNow, true);
  assert.equal(otherStale.isOnlineNow, false);
  assert.equal(me.isOnlineNow, true);
});

test('All registered players directory merges into leaderboard without PII or AI starter banks', () => {
  assert.equal(isStarterAiPartnerBank('Bereket Katılım A.Ş.'), true);
  assert.equal(isStarterAiPartnerBank('Anadolu Ticaret Bankası'), true);
  assert.equal(isStarterAiPartnerBank('Avrasya İktisat Finans'), true);
  assert.equal(isStarterAiPartnerBank('Kuzey Katılım Bankası'), false);

  const dir = normalizePlayersDirectory({
    u1: {
      playerId: 'OYN-REG1',
      email: 'gizli@ornek.com',
      bankName: 'Kuzey Katılım Bankası',
      founderName: 'Zeynep',
      rating: 'AA',
      resources: { cash: 9_000_000, branches: 3 },
      score: 2_000_000,
      isPremium: true,
      updatedAt: 1_700_000_000_000,
    },
    ai_bot: {
      playerId: 'AI-1',
      bankName: 'Bereket Katılım A.Ş.',
      resources: { cash: 50_000_000, branches: 10 },
    },
  });

  assert.equal(dir.length, 1);
  assert.equal(dir[0].playerId, 'OYN-REG1');
  assert.equal('email' in dir[0], false);

  const s0 = createInitialState(true, 'Benim Bankam', 'İbrahim');
  const merged = buildRealWorldLeaderboard(
    s0,
    'OYN-ME',
    false,
    [
      {
        playerId: 'OYN-LIVE1',
        bankName: 'Canlı Oyuncu Katılım',
        founderName: 'Kemal',
        rating: 'A',
        branchesCount: 4,
        assetScore: 14_000_000,
        isPremium: false,
        online: true,
        gameMode: 'online',
        updatedAt: Date.now(),
      },
    ],
    { directoryEntries: dir, playMode: 'online', isNetworkOnline: true }
  );

  assert.equal(merged.length, 3);
  assert.equal(merged.some((r) => r.id === 'OYN-REG1'), true);
  assert.equal(merged.some((r) => r.id === 'OYN-LIVE1'), true);
  assert.equal(merged.some((r) => r.isPlayer), true);
  assert.equal(merged[0].rank, 1);
});

test('Public board snapshot, governance rules, and rating visual helpers work cleanly', () => {
  const s0 = createInitialState(true, 'Anadolu Gerçek', 'Kurucu Ali');
  const board = buildPublicBoardSnapshot(s0);
  assert.ok(board.length >= 1);
  assert.equal(board[0].name.length > 0, true);

  const rules = normalizeGovernanceRules({
    salaryPolicy: 'rekabetci',
    profitSharePct: 99,
    workModel: 'esnek',
    trainingLevel: 'akademi',
    openToTransfers: false,
    cultureNote: 'Liyakat ve şeffaflık',
  });
  assert.equal(rules.salaryPolicy, 'rekabetci');
  assert.equal(rules.profitSharePct, 12);
  assert.equal(rules.openToTransfers, false);

  assert.equal(getRatingTheme('AAA').label, 'Üstün Güven');
  assert.equal(getAssetSharePct(5_000_000, 10_000_000), 50);
  assert.equal(getAssetSharePct(0, 10_000_000), 4);
});

test('Recruitment offer validation blocks self-offers and out-of-range salaries', () => {
  const selfOffer = validateRecruitmentOfferInput({
    fromPlayerId: 'OYN-1',
    fromBankName: 'A Bank',
    fromFounderName: 'Ali',
    toPlayerId: 'OYN-1',
    toBankName: 'A Bank',
    kind: 'transfer',
    targetRole: 'GMY',
    targetMemberName: 'Veli',
    monthlySalary: 120_000,
    transferBonus: 200_000,
    message: 'Test',
  });
  assert.equal(selfOffer.ok, false);

  const lowSalary = validateRecruitmentOfferInput({
    fromPlayerId: 'OYN-1',
    fromBankName: 'A Bank',
    fromFounderName: 'Ali',
    toPlayerId: 'OYN-2',
    toBankName: 'B Bank',
    kind: 'transfer',
    targetRole: 'GMY',
    targetMemberName: 'Veli',
    monthlySalary: 1_000,
    transferBonus: 0,
    message: 'Test',
  });
  assert.equal(lowSalary.ok, false);

  const valid = validateRecruitmentOfferInput({
    fromPlayerId: 'OYN-1',
    fromBankName: 'A Bank',
    fromFounderName: 'Ali',
    toPlayerId: 'OYN-2',
    toBankName: 'B Bank',
    kind: 'transfer',
    targetRole: 'Hazine GMY',
    targetMemberName: 'Ayşe Yılmaz',
    monthlySalary: 150_000,
    transferBonus: 300_000,
    message: 'Transfer görüşmesine davet ediyoruz.',
  });
  assert.equal(valid.ok, true);

  const normalized = normalizeRecruitmentOffers({
    ofr1: {
      fromPlayerId: 'OYN-1',
      fromBankName: 'A Bank',
      toPlayerId: 'OYN-2',
      toBankName: 'B Bank',
      kind: 'transfer',
      monthlySalary: 150_000,
      transferBonus: 300_000,
      status: 'pending',
      createdAt: 1000,
    },
  });
  assert.equal(normalized.length, 1);
  assert.equal(normalized[0].status, 'pending');
});

test('Partnership signature dossier can be created and terminated cleanly', () => {
  const agr = createPartnershipAgreement({
    partnerId: 'ai-0',
    partnerName: 'Bereket Katılım A.Ş.',
    isAiStarter: true,
    scope: 'likidite',
    signerName: 'Kurucu Ali',
    signedMonth: 3,
    customNote: 'İlk yıl ortak destek',
    nowMs: 1_700_000_001_234,
  });

  assert.equal(agr.status, 'aktif');
  assert.equal(agr.isAiStarter, true);
  assert.match(agr.protocolNo, /^MZN-2026-\d{4}$/);
  assert.ok(agr.termsSummary.includes('İlk yıl ortak destek'));

  const updated = terminatePartnershipAgreement(
    [agr],
    agr.id,
    'Stratejik öncelik değişikliği',
    1_700_000_999_000
  );
  assert.equal(updated[0].status, 'feshedildi');
  assert.equal(updated[0].terminationReason, 'Stratejik öncelik değişikliği');
  assert.equal(updated[0].terminatedAt, 1_700_000_999_000);
});


