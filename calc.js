'use strict';

// Malaysia Pos Laju / Pos Malaysia domestic volumetric weight & parcel rate reference engine.
// Standard volumetric divisor: L (cm) * W (cm) * H (cm) / 5000.
// All monetary values are computed in integer sen (1 RM = 100 sen) for zero rounding drift.
// Date checks use Date.UTC() to stay immune to local timezone / DST boundaries.

const LAW_META = Object.freeze({
  region: 'MY',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2027-03-31',
  authority: 'Pos Malaysia / Pos Laju (RMCD 6% Logistics SST)',
  officialUrl: 'https://www.pos.com.my/'
});

const VOLUMETRIC_DIVISOR = 5000;
const ALT_DIVISOR = 6000;
const SST_PCT = 6;

const LIMITS = Object.freeze({
  maxWeightKg: 30,
  maxSideStandardCm: 150,
  maxSideOversizeCm: 200,
  maxSumStandardCm: 250,
  maxSumOversizeCm: 300
});

const REGIONS = ['peninsular', 'sabah', 'sarawak'];

// Integer sen tables for Pos Laju domestic zones (standard counter reference incl. 6% SST):
// upTo2kg maps billed weights [0.50, 0.75, 1.00, 1.25, 1.50, 1.75, 2.00] kg.
// step500Num / step500Den gives exact sen increment per 0.50 kg above 2.00 kg up to 30.00 kg.
const ZONE_TARIFFS = Object.freeze({
  1: Object.freeze({
    code: 1,
    airLink: false,
    upTo2kg: [755, 783, 810, 838, 865, 893, 920],
    step500Num: 413,
    step500Den: 6
  }),
  2: Object.freeze({
    code: 2,
    airLink: false,
    upTo2kg: [770, 811, 852, 894, 935, 977, 1018],
    step500Num: 413,
    step500Den: 6
  }),
  3: Object.freeze({
    code: 3,
    airLink: false,
    upTo2kg: [782, 892, 1003, 1113, 1223, 1334, 1444],
    step500Num: 1653,
    step500Den: 16
  }),
  4: Object.freeze({
    code: 4,
    airLink: true,
    upTo2kg: [1435, 1684, 1932, 2180, 2428, 2676, 2924],
    step500Num: 2769,
    step500Den: 6
  }),
  5: Object.freeze({
    code: 5,
    airLink: true,
    upTo2kg: [1595, 1881, 2166, 2453, 2739, 3026, 3313],
    step500Num: 14006,
    step500Den: 16
  })
});

// Pos Laju Prepaid packaging (flat rate without volumetric weight when shape is undistorted).
const PREPAID_OPTIONS = Object.freeze([
  Object.freeze({ id: 'envS', dimsCm: [28, 20, 3], maxKg: 0.5 }),
  Object.freeze({ id: 'envL', dimsCm: [38, 32, 4], maxKg: 1.0 }),
  Object.freeze({ id: 'boxS', dimsCm: [34, 25, 8], maxKg: 2.0 }),
  Object.freeze({ id: 'boxL', dimsCm: [38, 32, 20], maxKg: 10.0 })
]);

function parseUtcIsoDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 59, 999);
}

function isReviewDueExpired(nowMs = Date.now()) {
  const dueMs = parseUtcIsoDate(LAW_META.reviewDue);
  if (!Number.isFinite(dueMs)) return false;
  const now = Number.isFinite(nowMs) ? nowMs : Date.now();
  return now > dueMs;
}

function clampDim(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(300, Math.round(n * 10) / 10);
}

function clampWeight(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.min(100, Math.round(n * 1000) / 1000);
}

function clampFuelPct(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(30, Math.round(n));
}

function resolveZone(originInput = 'peninsular', destInput = 'sabah', sameTown = false) {
  const origin = REGIONS.includes(originInput) ? originInput : 'peninsular';
  const dest = REGIONS.includes(destInput) ? destInput : 'sabah';
  if (sameTown && origin === dest) return 1;
  if (origin === 'peninsular' && dest === 'peninsular') return 2;
  if (origin !== 'peninsular' && dest !== 'peninsular') return 3;
  if ((origin === 'peninsular' && dest === 'sarawak') || (origin === 'sarawak' && dest === 'peninsular')) return 4;
  return 5;
}

function roundBilledWeightKg(rawKg) {
  const w = Number(rawKg);
  if (!Number.isFinite(w) || w <= 0) return 0;
  if (w <= 0.5) return 0.5;
  if (w <= 2.0) return Math.ceil(w * 4 - 1e-9) / 4;
  return Math.ceil(w * 2 - 1e-9) / 2;
}

function tariffSenFor(zoneCode, billedKg) {
  const zone = ZONE_TARIFFS[zoneCode] || ZONE_TARIFFS[2];
  if (!Number.isFinite(billedKg) || billedKg <= 0) return 0;
  const cappedKg = Math.min(LIMITS.maxWeightKg, billedKg);
  if (cappedKg <= 2.0) {
    const idx = Math.max(0, Math.min(6, Math.round((cappedKg - 0.5) / 0.25)));
    return zone.upTo2kg[idx];
  }
  const steps500 = Math.round((cappedKg - 2.0) / 0.5);
  return zone.upTo2kg[6] + Math.round((steps500 * zone.step500Num) / zone.step500Den);
}

function splitTaxAndSurcharge(referenceInclSstSen, airLink, fuelPct) {
  if (referenceInclSstSen <= 0) {
    return { baseExSstSen: 0, fuelSen: 0, subtotalExSstSen: 0, sstSen: 0, totalSen: 0, appliedFuelPct: 0 };
  }
  const baseExSstSen = Math.round(referenceInclSstSen / (1 + SST_PCT / 100));
  const baseSstSen = referenceInclSstSen - baseExSstSen;
  const appliedFuelPct = airLink ? clampFuelPct(fuelPct) : 0;
  if (appliedFuelPct <= 0) {
    return {
      baseExSstSen,
      fuelSen: 0,
      subtotalExSstSen: baseExSstSen,
      sstSen: baseSstSen,
      totalSen: referenceInclSstSen,
      appliedFuelPct: 0
    };
  }
  const fuelSen = Math.round((baseExSstSen * appliedFuelPct) / 100);
  const subtotalExSstSen = baseExSstSen + fuelSen;
  const sstSen = Math.round((subtotalExSstSen * SST_PCT) / 100);
  const totalSen = subtotalExSstSen + sstSen;
  return { baseExSstSen, fuelSen, subtotalExSstSen, sstSen, totalSen, appliedFuelPct };
}

function findPrepaidFit(lengthCm, widthCm, heightCm, actualKg) {
  if (lengthCm <= 0 || widthCm <= 0 || heightCm <= 0 || actualKg <= 0) return null;
  const sortedParcel = [lengthCm, widthCm, heightCm].sort((a, b) => b - a);
  for (const opt of PREPAID_OPTIONS) {
    const sortedBox = [...opt.dimsCm].sort((a, b) => b - a);
    const fitsDims = sortedParcel[0] <= sortedBox[0] && sortedParcel[1] <= sortedBox[1] && sortedParcel[2] <= sortedBox[2];
    if (fitsDims && actualKg <= opt.maxKg) {
      return opt.id;
    }
  }
  return null;
}

function normalizeConfig(input = {}) {
  const origin = REGIONS.includes(input.origin) ? input.origin : 'peninsular';
  const destination = REGIONS.includes(input.destination) ? input.destination : 'sabah';
  const sameTown = origin === destination ? Boolean(input.sameTown) : false;
  const lengthCm = clampDim(input.lengthCm, 30);
  const widthCm = clampDim(input.widthCm, 22);
  const heightCm = clampDim(input.heightCm, 15);
  const actualKg = clampWeight(input.actualKg, 1.2);
  const fuelPct = clampFuelPct(input.fuelPct ?? 0);
  return { origin, destination, sameTown, lengthCm, widthCm, heightCm, actualKg, fuelPct };
}

function calculateParcel(input = {}) {
  const cfg = normalizeConfig(input);
  const zoneCode = resolveZone(cfg.origin, cfg.destination, cfg.sameTown);
  const zone = ZONE_TARIFFS[zoneCode];

  const volumeCm3 = Math.round(cfg.lengthCm * cfg.widthCm * cfg.heightCm);
  const volumetricKg = Math.round((volumeCm3 / VOLUMETRIC_DIVISOR) * 1000) / 1000;
  const volumetricAlt6000Kg = Math.round((volumeCm3 / ALT_DIVISOR) * 1000) / 1000;

  const chargeableRawKg = Math.max(cfg.actualKg, volumetricKg);
  const governs = volumetricKg > cfg.actualKg + 0.0005
    ? 'volumetric'
    : cfg.actualKg > volumetricKg + 0.0005
      ? 'actual'
      : 'equal';

  const billedKg = roundBilledWeightKg(chargeableRawKg);
  const actualBilledKg = roundBilledWeightKg(cfg.actualKg);

  const maxSideCm = Math.max(cfg.lengthCm, cfg.widthCm, cfg.heightCm);
  const totalDimCm = Math.round((cfg.lengthCm + cfg.widthCm + cfg.heightCm) * 10) / 10;

  const sideStatus = maxSideCm > LIMITS.maxSideOversizeCm
    ? 'rejected'
    : maxSideCm > LIMITS.maxSideStandardCm
      ? 'oversize'
      : 'ok';
  const sumStatus = totalDimCm > LIMITS.maxSumOversizeCm
    ? 'rejected'
    : totalDimCm > LIMITS.maxSumStandardCm
      ? 'oversize'
      : 'ok';
  const weightOverLimit = chargeableRawKg > LIMITS.maxWeightKg;

  const refSen = tariffSenFor(zoneCode, billedKg);
  const pricing = splitTaxAndSurcharge(refSen, zone.airLink, cfg.fuelPct);

  const actualRefSen = tariffSenFor(zoneCode, actualBilledKg);
  const actualPricing = splitTaxAndSurcharge(actualRefSen, zone.airLink, cfg.fuelPct);
  const volumetricExtraSen = Math.max(0, pricing.totalSen - actualPricing.totalSen);

  const prepaidFitId = findPrepaidFit(cfg.lengthCm, cfg.widthCm, cfg.heightCm, cfg.actualKg);

  const zoneComparison = [1, 2, 3, 4, 5].map(z => {
    const zTariff = ZONE_TARIFFS[z];
    const zRef = tariffSenFor(z, billedKg);
    const zPrice = splitTaxAndSurcharge(zRef, zTariff.airLink, cfg.fuelPct);
    return { zone: z, airLink: zTariff.airLink, totalSen: zPrice.totalSen };
  });

  return {
    config: cfg,
    zoneCode,
    airLink: zone.airLink,
    volumeCm3,
    volumetricKg,
    volumetricAlt6000Kg,
    chargeableRawKg,
    billedKg,
    actualBilledKg,
    governs,
    maxSideCm,
    totalDimCm,
    sideStatus,
    sumStatus,
    weightOverLimit,
    ...pricing,
    actualOnlySen: actualPricing.totalSen,
    volumetricExtraSen,
    prepaidFitId,
    zoneComparison
  };
}

function formatRM(sen) {
  const safe = Number.isFinite(sen) ? Math.round(sen) : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const rm = Math.floor(abs / 100);
  const cents = String(abs % 100).padStart(2, '0');
  return `${sign}RM ${rm.toLocaleString('en-MY')}.${cents}`;
}

function formatKg(kg, decimals = 2) {
  const safe = Number.isFinite(kg) ? Math.max(0, kg) : 0;
  return `${safe.toFixed(decimals)} kg`;
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    VOLUMETRIC_DIVISOR,
    ALT_DIVISOR,
    SST_PCT,
    LIMITS,
    REGIONS,
    ZONE_TARIFFS,
    PREPAID_OPTIONS,
    parseUtcIsoDate,
    isReviewDueExpired,
    clampDim,
    clampWeight,
    clampFuelPct,
    resolveZone,
    roundBilledWeightKg,
    tariffSenFor,
    splitTaxAndSurcharge,
    findPrepaidFit,
    normalizeConfig,
    calculateParcel,
    formatRM,
    formatKg
  };
}
