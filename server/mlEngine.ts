import fs from 'node:fs';
import path from 'node:path';

export interface PriceRow {
  date: string;
  state: string;
  district: string;
  mandi: string;
  crop: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  arrivalsTonnes: number;
  rainfallMm: number;
  dataSource: string;
}

export interface TransportRow {
  crop: string;
  state: string;
  district: string;
  mandi: string;
  distanceKm: number;
  transportCostPerQuintal: number;
}

export interface PreprocessedPoint {
  date: string;
  modalPrice: number;
  rawModalPrice: number | null;
  minPrice: number;
  maxPrice: number;
  arrivalsTonnes: number;
  rainfallMm: number;
  isInterpolated: boolean;
  wasOutlierSmoothed: boolean;
  dataSource: string;
}

export interface ForecastPoint {
  date: string;
  predictedPrice: number;
  lowerBound: number;
  upperBound: number;
}

export interface ModelMetrics {
  modelName: string;
  mape: number;
  baselineMape: number;
  directionAccuracy: number;
  confidence: 'high' | 'moderate' | 'low';
  trainDays: number;
  testDays: number;
  missingDaysFilled: number;
  outliersSmoothed: number;
}

export interface MandiComparisonItem {
  state: string;
  district: string;
  mandi: string;
  distanceKm: number;
  transportCostPerQuintal: number;
  latestDate: string;
  modalPrice: number;
  predictedPrice?: number;
  netPrice: number;
  predictedNetPrice?: number;
  totalNetRevenue: number;
  isSelected: boolean;
  isBest: boolean;
  dataSource: string;
}

export interface UrgentAlert {
  type: 'price_surge' | 'price_drop' | 'arrival_glut' | 'rain_disruption';
  severity: 'warning' | 'urgent';
  params: Record<string, string | number>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const PRICES_CSV = path.join(DATA_DIR, 'sample_prices.csv');
const TRANSPORT_CSV = path.join(DATA_DIR, 'transport_costs.csv');

let cachedPrices: PriceRow[] | null = null;
let cachedTransport: TransportRow[] | null = null;
let lastLoadedAt: string = new Date().toISOString();

function parseCsvLines(filePath: string): string[][] {
  const raw = fs.readFileSync(filePath, 'utf8');
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => line.split(',').map((c) => c.trim()));
}

export function loadData(forceReload = false): {
  prices: PriceRow[];
  transport: TransportRow[];
  lastLoadedAt: string;
} {
  if (!forceReload && cachedPrices && cachedTransport) {
    return { prices: cachedPrices, transport: cachedTransport, lastLoadedAt };
  }

  const priceLines = parseCsvLines(PRICES_CSV);
  const prices: PriceRow[] = [];
  for (let i = 1; i < priceLines.length; i++) {
    const cols = priceLines[i];
    if (cols.length < 10) continue;
    const modal = Number(cols[7]);
    if (!Number.isFinite(modal)) continue;
    prices.push({
      date: cols[0],
      state: cols[1],
      district: cols[2],
      mandi: cols[3],
      crop: cols[4],
      minPrice: Number(cols[5]) || Math.round(modal * 0.94),
      maxPrice: Number(cols[6]) || Math.round(modal * 1.06),
      modalPrice: modal,
      arrivalsTonnes: Number(cols[8]) || 200,
      rainfallMm: Number(cols[9]) || 0,
      dataSource: cols[10] || 'Sample Dataset',
    });
  }

  const transportLines = parseCsvLines(TRANSPORT_CSV);
  const transport: TransportRow[] = [];
  for (let i = 1; i < transportLines.length; i++) {
    const cols = transportLines[i];
    if (cols.length < 6) continue;
    transport.push({
      crop: cols[0],
      state: cols[1],
      district: cols[2],
      mandi: cols[3],
      distanceKm: Number(cols[4]) || 25,
      transportCostPerQuintal: Number(cols[5]) || 120,
    });
  }

  cachedPrices = prices;
  cachedTransport = transport;
  lastLoadedAt = new Date().toISOString();

  return { prices, transport, lastLoadedAt };
}

export function appendMarketRecord(input: {
  date: string;
  crop: string;
  mandi: string;
  modalPrice: number;
  minPrice?: number;
  maxPrice?: number;
  arrivalsTonnes?: number;
  rainfallMm?: number;
}): { success: boolean; message: string; lastLoadedAt: string } {
  const { prices, transport } = loadData();
  const match =
    transport.find((t) => t.crop === input.crop && t.mandi === input.mandi) ||
    prices.find((p) => p.crop === input.crop && p.mandi === input.mandi);

  const state = match?.state ?? 'Andhra Pradesh';
  const district = match?.district ?? input.mandi;
  const modal = Math.max(100, Math.round(input.modalPrice));
  const minP = input.minPrice ? Math.round(input.minPrice) : Math.round(modal * 0.95);
  const maxP = input.maxPrice ? Math.round(input.maxPrice) : Math.round(modal * 1.05);
  const arrivals = input.arrivalsTonnes !== undefined ? Math.round(input.arrivalsTonnes) : 280;
  const rainfall = input.rainfallMm !== undefined ? Number(input.rainfallMm.toFixed(1)) : 2.0;

  const row = `${input.date},${state},${district},${input.mandi},${input.crop},${minP},${maxP},${modal},${arrivals},${rainfall},User Added Market Record`;
  fs.appendFileSync(PRICES_CSV, row + '\n', 'utf8');

  const reloaded = loadData(true);
  return {
    success: true,
    message: `Saved ${input.crop} price ₹${modal}/qtl for ${input.mandi} on ${input.date} and retrained model.`,
    lastLoadedAt: reloaded.lastLoadedAt,
  };
}

export function getMetaCatalog() {
  const { prices, transport, lastLoadedAt: loadedAt } = loadData();
  const cropsMap = new Map<
    string,
    Array<{ state: string; district: string; mandi: string; distanceKm: number; transportCost: number }>
  >();

  for (const t of transport) {
    const list = cropsMap.get(t.crop) ?? [];
    list.push({
      state: t.state,
      district: t.district,
      mandi: t.mandi,
      distanceKm: t.distanceKm,
      transportCost: t.transportCostPerQuintal,
    });
    cropsMap.set(t.crop, list);
  }

  const latestDate = prices.reduce((max, r) => (r.date > max ? r.date : max), '2026-01-01');

  return {
    crops: Array.from(cropsMap.keys()),
    mandisByCrop: Object.fromEntries(cropsMap.entries()),
    totalRecords: prices.length,
    latestDate,
    lastLoadedAt: loadedAt,
  };
}

function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function preprocessSeries(crop: string, mandi: string): {
  series: PreprocessedPoint[];
  missingDaysFilled: number;
  outliersSmoothed: number;
} {
  const { prices } = loadData();
  const filtered = prices
    .filter((p) => p.crop === crop && p.mandi === mandi)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (filtered.length === 0) {
    return { series: [], missingDaysFilled: 0, outliersSmoothed: 0 };
  }

  // Deduplicate same-date rows by keeping the latest entry
  const byDate = new Map<string, PriceRow>();
  for (const row of filtered) {
    byDate.set(row.date, row);
  }

  const dates = Array.from(byDate.keys()).sort();
  const startDate = dates[0];
  const endDate = dates[dates.length - 1];

  // Step 1: Build continuous calendar date sequence & linearly interpolate missing dates
  const continuous: PreprocessedPoint[] = [];
  let cursor = startDate;
  let missingDaysFilled = 0;

  while (cursor <= endDate) {
    const existing = byDate.get(cursor);
    if (existing) {
      continuous.push({
        date: cursor,
        modalPrice: existing.modalPrice,
        rawModalPrice: existing.modalPrice,
        minPrice: existing.minPrice,
        maxPrice: existing.maxPrice,
        arrivalsTonnes: existing.arrivalsTonnes,
        rainfallMm: existing.rainfallMm,
        isInterpolated: false,
        wasOutlierSmoothed: false,
        dataSource: existing.dataSource,
      });
    } else {
      missingDaysFilled++;
      continuous.push({
        date: cursor,
        modalPrice: NaN,
        rawModalPrice: null,
        minPrice: NaN,
        maxPrice: NaN,
        arrivalsTonnes: NaN,
        rainfallMm: 0,
        isInterpolated: true,
        wasOutlierSmoothed: false,
        dataSource: 'Interpolated (Missing Day)',
      });
    }
    cursor = addDaysIso(cursor, 1);
  }

  // Linearly interpolate NaN slots
  for (let i = 0; i < continuous.length; i++) {
    if (Number.isNaN(continuous[i].modalPrice)) {
      let prev = i - 1;
      while (prev >= 0 && Number.isNaN(continuous[prev].modalPrice)) prev--;
      let next = i + 1;
      while (next < continuous.length && Number.isNaN(continuous[next].modalPrice)) next++;

      const prevPt = continuous[prev];
      const nextPt = continuous[next];
      const ratio = (i - prev) / (next - prev);

      continuous[i].modalPrice = Math.round(prevPt.modalPrice + (nextPt.modalPrice - prevPt.modalPrice) * ratio);
      continuous[i].minPrice = Math.round(prevPt.minPrice + (nextPt.minPrice - prevPt.minPrice) * ratio);
      continuous[i].maxPrice = Math.round(prevPt.maxPrice + (nextPt.maxPrice - prevPt.maxPrice) * ratio);
      continuous[i].arrivalsTonnes = Math.round(
        prevPt.arrivalsTonnes + (nextPt.arrivalsTonnes - prevPt.arrivalsTonnes) * ratio
      );
      continuous[i].rainfallMm = Number(
        (prevPt.rainfallMm + (nextPt.rainfallMm - prevPt.rainfallMm) * ratio).toFixed(1)
      );
    }
  }

  // Step 2: Detect & smooth outliers using local rolling median + IQR fence
  let outliersSmoothed = 0;
  const windowRadius = 5;
  const rawVals = continuous.map((c) => c.modalPrice);

  for (let i = 1; i < continuous.length - 1; i++) {
    const start = Math.max(0, i - windowRadius);
    const end = Math.min(continuous.length - 1, i + windowRadius);
    const neighbors: number[] = [];
    for (let j = start; j <= end; j++) {
      if (j !== i) neighbors.push(rawVals[j]);
    }
    neighbors.sort((a, b) => a - b);
    const q1 = neighbors[Math.floor(neighbors.length * 0.25)];
    const median = neighbors[Math.floor(neighbors.length * 0.5)];
    const q3 = neighbors[Math.floor(neighbors.length * 0.75)];
    const iqr = Math.max(median * 0.06, q3 - q1);
    const lowerFence = q1 - 1.75 * iqr;
    const upperFence = q3 + 1.75 * iqr;

    if (rawVals[i] < lowerFence || rawVals[i] > upperFence) {
      outliersSmoothed++;
      continuous[i].modalPrice = Math.round(median);
      continuous[i].wasOutlierSmoothed = true;
    }
  }

  return { series: continuous, missingDaysFilled, outliersSmoothed };
}

interface HoltWintersParams {
  alpha: number;
  beta: number;
  gamma: number;
}

function fitHoltWintersAdditive(values: number[], period: number, params: HoltWintersParams) {
  const { alpha, beta, gamma } = params;
  const n = values.length;
  if (n < period * 2) {
    const last = values[n - 1] || 0;
    const prev = values[Math.max(0, n - 7)] || last;
    const slope = (last - prev) / 7;
    return {
      predict: (h: number) => last + slope * h,
      residuals: [0],
    };
  }

  // Initialize level, trend, and seasonal components
  let level = values.slice(0, period).reduce((s, v) => s + v, 0) / period;
  const secondMean = values.slice(period, period * 2).reduce((s, v) => s + v, 0) / period;
  let trend = (secondMean - level) / period;

  const seasonals = new Array<number>(period);
  for (let i = 0; i < period; i++) {
    seasonals[i] = values[i] - level;
  }

  const residuals: number[] = [];

  for (let t = 0; t < n; t++) {
    const val = values[t];
    const sIdx = t % period;
    const prevSeason = seasonals[sIdx];
    const fitted = level + trend + prevSeason;
    if (t >= period) {
      residuals.push(val - fitted);
    }
    const nextLevel = alpha * (val - prevSeason) + (1 - alpha) * (level + trend);
    const nextTrend = beta * (nextLevel - level) + (1 - beta) * trend;
    seasonals[sIdx] = gamma * (val - nextLevel) + (1 - gamma) * prevSeason;
    level = nextLevel;
    trend = nextTrend;
  }

  // Dampen trend slightly for 2-4 week horizons to prevent runaway extrapolation
  const phi = 0.94;
  return {
    predict: (h: number) => {
      let dampedTrendSum = 0;
      for (let k = 1; k <= h; k++) {
        dampedTrendSum += Math.pow(phi, k);
      }
      const sIdx = (n - 1 + h) % period;
      return level + trend * dampedTrendSum + seasonals[sIdx];
    },
    residuals,
  };
}

function tuneHoltWinters(values: number[], period = 7) {
  const alphas = [0.25, 0.4, 0.55];
  const betas = [0.08, 0.16, 0.28];
  const gammas = [0.15, 0.3];

  let bestParams: HoltWintersParams = { alpha: 0.4, beta: 0.16, gamma: 0.2 };
  let bestMse = Infinity;

  for (const alpha of alphas) {
    for (const beta of betas) {
      for (const gamma of gammas) {
        const fit = fitHoltWintersAdditive(values, period, { alpha, beta, gamma });
        const mse =
          fit.residuals.reduce((s, r) => s + r * r, 0) / Math.max(1, fit.residuals.length);
        if (mse < bestMse) {
          bestMse = mse;
          bestParams = { alpha, beta, gamma };
        }
      }
    }
  }
  return bestParams;
}

export function trainAndForecast(crop: string, mandi: string, horizonDays = 21) {
  const { series, missingDaysFilled, outliersSmoothed } = preprocessSeries(crop, mandi);
  if (series.length < 21) {
    throw new Error(`Insufficient historical data for ${crop} at ${mandi}`);
  }

  const values = series.map((p) => p.modalPrice);
  const testDays = Math.min(14, Math.floor(values.length * 0.22));
  const splitIdx = values.length - testDays;

  const trainVals = values.slice(0, splitIdx);
  const testVals = values.slice(splitIdx);

  // Tune strictly on training split (never train on future data)
  const bestParams = tuneHoltWinters(trainVals, 7);
  const trainModel = fitHoltWintersAdditive(trainVals, 7, bestParams);

  let modelApeSum = 0;
  let baselineApeSum = 0;
  let dirCorrect = 0;

  for (let h = 1; h <= testDays; h++) {
    const actual = testVals[h - 1];
    const pred = Math.max(100, trainModel.predict(h));
    // Seasonal-naive baseline (7 days prior)
    const lagIdx = splitIdx + (h - 1) - 7;
    const seasonalNaive = values[Math.max(0, lagIdx)];

    modelApeSum += Math.abs(actual - pred) / Math.max(1, actual);
    baselineApeSum += Math.abs(actual - seasonalNaive) / Math.max(1, actual);

    const refIdx = splitIdx + (h - 1) - 1;
    const prevActual = values[refIdx];
    const actualUp = actual >= prevActual;
    const predUp = pred >= prevActual;
    if (actualUp === predUp) {
      dirCorrect++;
    }
  }

  const mape = Number(((modelApeSum / testDays) * 100).toFixed(1));
  const baselineMape = Number(((baselineApeSum / testDays) * 100).toFixed(1));
  const directionAccuracy = Math.round((dirCorrect / testDays) * 100);

  // Refit on full available history up to latest date
  const fullParams = tuneHoltWinters(values, 7);
  const fullModel = fitHoltWintersAdditive(values, 7, fullParams);

  // Residual standard deviation for prediction uncertainty interval
  const resStd = Math.sqrt(
    fullModel.residuals.reduce((s, r) => s + r * r, 0) / Math.max(1, fullModel.residuals.length)
  );

  // Analyze rainfall and arrival-volume effects from last 14 days vs prior 30 days
  const recent14 = series.slice(-14);
  const prior30 = series.slice(-44, -14);
  const avgRecentArrivals =
    recent14.reduce((s, p) => s + p.arrivalsTonnes, 0) / Math.max(1, recent14.length);
  const avgPriorArrivals =
    prior30.reduce((s, p) => s + p.arrivalsTonnes, 0) / Math.max(1, prior30.length);
  const arrivalChangePct = Number(
    (((avgRecentArrivals - avgPriorArrivals) / Math.max(1, avgPriorArrivals)) * 100).toFixed(1)
  );

  const recentRainSum = recent14.reduce((s, p) => s + p.rainfallMm, 0);
  const avgDailyRain = Number((recentRainSum / Math.max(1, recent14.length)).toFixed(1));

  // Small calibrated exogenous adjustment based on supply/rain shock
  const arrivalNudgeFactor = Math.max(-0.035, Math.min(0.035, -(arrivalChangePct / 100) * 0.14));
  const rainNudgeFactor = recentRainSum > 85 ? 0.018 : recentRainSum > 40 ? 0.008 : 0;

  const lastDate = series[series.length - 1].date;
  const forecast: ForecastPoint[] = [];

  for (let h = 1; h <= horizonDays; h++) {
    const basePred = fullModel.predict(h);
    const horizonRamp = Math.min(1, h / 10);
    const adjusted = Math.max(
      100,
      Math.round(basePred * (1 + (arrivalNudgeFactor + rainNudgeFactor) * horizonRamp))
    );
    const margin = Math.max(
      Math.round(adjusted * 0.025),
      Math.round(1.28 * resStd * Math.sqrt(1 + h / 14))
    );
    forecast.push({
      date: addDaysIso(lastDate, h),
      predictedPrice: adjusted,
      lowerBound: Math.max(100, adjusted - margin),
      upperBound: adjusted + margin,
    });
  }

  const confidence: 'high' | 'moderate' | 'low' =
    mape <= 6.5 ? 'high' : mape <= 12.0 ? 'moderate' : 'low';

  const metrics: ModelMetrics = {
    modelName: 'Holt-Winters Seasonal + Exogenous Trend (CPU)',
    mape,
    baselineMape,
    directionAccuracy,
    confidence,
    trainDays: trainVals.length,
    testDays,
    missingDaysFilled,
    outliersSmoothed,
  };

  return {
    series,
    forecast,
    metrics,
    exogenous: {
      avgRecentArrivals: Math.round(avgRecentArrivals),
      arrivalChangePct,
      recentRainMmTotal: Number(recentRainSum.toFixed(1)),
      avgDailyRainMm: avgDailyRain,
    },
  };
}

export function getEmergencyAdvisory(crop: string, mandi: string, quantityQuintals = 10) {
  const { transport } = loadData();
  const cropMandis = transport.filter((t) => t.crop === crop);
  const selectedMandiCfg = cropMandis.find((t) => t.mandi === mandi) || cropMandis[0];
  if (!selectedMandiCfg) {
    throw new Error(`No mandi data found for crop ${crop}`);
  }

  const { series, missingDaysFilled, outliersSmoothed } = preprocessSeries(
    crop,
    selectedMandiCfg.mandi
  );
  const latest = series[series.length - 1];
  const prev7 = series[Math.max(0, series.length - 8)];
  const avg30 =
    series.slice(-30).reduce((s, p) => s + p.modalPrice, 0) / Math.min(30, series.length);

  const comparisons: MandiComparisonItem[] = cropMandis.map((cfg) => {
    const mSeries = preprocessSeries(crop, cfg.mandi).series;
    const mLatest = mSeries[mSeries.length - 1];
    const netPrice = mLatest.modalPrice - cfg.transportCostPerQuintal;
    return {
      state: cfg.state,
      district: cfg.district,
      mandi: cfg.mandi,
      distanceKm: cfg.distanceKm,
      transportCostPerQuintal: cfg.transportCostPerQuintal,
      latestDate: mLatest.date,
      modalPrice: mLatest.modalPrice,
      netPrice,
      totalNetRevenue: Math.round(netPrice * quantityQuintals),
      isSelected: cfg.mandi === selectedMandiCfg.mandi,
      isBest: false,
      dataSource: mLatest.dataSource,
    };
  });

  comparisons.sort((a, b) => b.netPrice - a.netPrice);
  if (comparisons.length > 0) {
    comparisons[0].isBest = true;
  }

  const bestMandi = comparisons[0];
  const selectedComp = comparisons.find((c) => c.isSelected) || comparisons[0];

  const weeklyChangePct = Number(
    (((latest.modalPrice - prev7.modalPrice) / Math.max(1, prev7.modalPrice)) * 100).toFixed(1)
  );
  const avg14Arrivals =
    series.slice(-14).reduce((s, p) => s + p.arrivalsTonnes, 0) / Math.min(14, series.length);
  const arrivalSpikePct = Math.round(
    ((latest.arrivalsTonnes - avg14Arrivals) / Math.max(1, avg14Arrivals)) * 100
  );

  const alerts: UrgentAlert[] = [];
  if (weeklyChangePct >= 7) {
    alerts.push({
      type: 'price_surge',
      severity: 'warning',
      params: { pct: weeklyChangePct, mandi: selectedMandiCfg.mandi, crop },
    });
  } else if (weeklyChangePct <= -7) {
    alerts.push({
      type: 'price_drop',
      severity: 'urgent',
      params: { pct: Math.abs(weeklyChangePct), mandi: selectedMandiCfg.mandi, crop },
    });
  }
  if (arrivalSpikePct >= 20) {
    alerts.push({
      type: 'arrival_glut',
      severity: 'urgent',
      params: { pct: arrivalSpikePct, arrivals: latest.arrivalsTonnes, mandi: selectedMandiCfg.mandi },
    });
  }
  if (latest.rainfallMm >= 14) {
    alerts.push({
      type: 'rain_disruption',
      severity: 'warning',
      params: { rain: latest.rainfallMm, mandi: selectedMandiCfg.mandi },
    });
  }

  let recommendation: 'SELL_NOW' | 'WAIT_IF_POSSIBLE' | 'CONSIDER_OTHER_MANDI' = 'SELL_NOW';
  const netGainOther = bestMandi.netPrice - selectedComp.netPrice;

  if (!bestMandi.isSelected && netGainOther >= 110) {
    recommendation = 'CONSIDER_OTHER_MANDI';
  } else if (latest.modalPrice < avg30 * 0.96 && weeklyChangePct > -2) {
    recommendation = 'WAIT_IF_POSSIBLE';
  } else {
    recommendation = 'SELL_NOW';
  }

  return {
    crop,
    state: selectedMandiCfg.state,
    district: selectedMandiCfg.district,
    mandi: selectedMandiCfg.mandi,
    quantityQuintals,
    latestPrice: {
      date: latest.date,
      minPrice: latest.minPrice,
      maxPrice: latest.maxPrice,
      modalPrice: latest.modalPrice,
      arrivalsTonnes: latest.arrivalsTonnes,
      rainfallMm: latest.rainfallMm,
      dataSource: latest.dataSource,
    },
    transportCostPerQuintal: selectedMandiCfg.transportCostPerQuintal,
    distanceKm: selectedMandiCfg.distanceKm,
    netSellingPrice: selectedComp.netPrice,
    totalNetRevenue: selectedComp.totalNetRevenue,
    weeklyChangePct,
    avg30Price: Math.round(avg30),
    recommendation,
    bestMandi,
    comparisons,
    alerts,
    recentHistory: series.slice(-21).map((p) => ({
      date: p.date,
      modalPrice: p.modalPrice,
      minPrice: p.minPrice,
      maxPrice: p.maxPrice,
    })),
    preprocessing: { missingDaysFilled, outliersSmoothed },
  };
}

export function getLongTermAdvisory(
  crop: string,
  mandi: string,
  horizonDays = 21,
  quantityQuintals = 10
) {
  const { transport } = loadData();
  const cropMandis = transport.filter((t) => t.crop === crop);
  const selectedMandiCfg = cropMandis.find((t) => t.mandi === mandi) || cropMandis[0];
  if (!selectedMandiCfg) {
    throw new Error(`No mandi data found for crop ${crop}`);
  }

  const primary = trainAndForecast(crop, selectedMandiCfg.mandi, horizonDays);
  const latestPoint = primary.series[primary.series.length - 1];
  const weekAheadPoint = primary.forecast[Math.min(6, primary.forecast.length - 1)];
  const horizonEndPoint = primary.forecast[primary.forecast.length - 1];

  const predictedChangePct = Number(
    (
      ((horizonEndPoint.predictedPrice - latestPoint.modalPrice) /
        Math.max(1, latestPoint.modalPrice)) *
      100
    ).toFixed(1)
  );

  // Compare predicted prices across all mandis for this crop
  const comparisons: MandiComparisonItem[] = cropMandis.map((cfg) => {
    const mResult =
      cfg.mandi === selectedMandiCfg.mandi
        ? primary
        : trainAndForecast(crop, cfg.mandi, horizonDays);
    const mLatest = mResult.series[mResult.series.length - 1];
    const mHorizonEnd = mResult.forecast[mResult.forecast.length - 1];
    const netPrice = mLatest.modalPrice - cfg.transportCostPerQuintal;
    const predictedNetPrice = mHorizonEnd.predictedPrice - cfg.transportCostPerQuintal;

    return {
      state: cfg.state,
      district: cfg.district,
      mandi: cfg.mandi,
      distanceKm: cfg.distanceKm,
      transportCostPerQuintal: cfg.transportCostPerQuintal,
      latestDate: mLatest.date,
      modalPrice: mLatest.modalPrice,
      predictedPrice: mHorizonEnd.predictedPrice,
      netPrice,
      predictedNetPrice,
      totalNetRevenue: Math.round(predictedNetPrice * quantityQuintals),
      isSelected: cfg.mandi === selectedMandiCfg.mandi,
      isBest: false,
      dataSource: mLatest.dataSource,
    };
  });

  comparisons.sort((a, b) => (b.predictedNetPrice ?? 0) - (a.predictedNetPrice ?? 0));
  if (comparisons.length > 0) {
    comparisons[0].isBest = true;
  }

  const bestMandi = comparisons[0];
  const selectedComp = comparisons.find((c) => c.isSelected) || comparisons[0];
  const netGainOther =
    (bestMandi.predictedNetPrice ?? 0) - (selectedComp.predictedNetPrice ?? 0);

  let recommendation: 'SELL_NOW' | 'WAIT' | 'CONSIDER_OTHER_MANDI' = 'SELL_NOW';
  if (!bestMandi.isSelected && netGainOther >= 150) {
    recommendation = 'CONSIDER_OTHER_MANDI';
  } else if (predictedChangePct >= 3.0) {
    recommendation = 'WAIT';
  } else {
    recommendation = 'SELL_NOW';
  }

  return {
    crop,
    state: selectedMandiCfg.state,
    district: selectedMandiCfg.district,
    mandi: selectedMandiCfg.mandi,
    horizonDays,
    quantityQuintals,
    latestDate: latestPoint.date,
    currentModalPrice: latestPoint.modalPrice,
    weekAheadPrice: weekAheadPoint.predictedPrice,
    weekAheadDate: weekAheadPoint.date,
    horizonEndPrice: horizonEndPoint.predictedPrice,
    horizonEndDate: horizonEndPoint.date,
    predictedChangePct,
    transportCostPerQuintal: selectedMandiCfg.transportCostPerQuintal,
    currentNetPrice: selectedComp.netPrice,
    predictedNetPrice: selectedComp.predictedNetPrice ?? selectedComp.netPrice,
    recommendation,
    bestMandi,
    comparisons,
    metrics: primary.metrics,
    exogenous: primary.exogenous,
    historical: primary.series.slice(-45).map((p) => ({
      date: p.date,
      modalPrice: p.modalPrice,
      isInterpolated: p.isInterpolated,
    })),
    forecast: primary.forecast,
  };
}
