import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ArrowRightLeft,
  RefreshCw,
  Plus,
  CloudRain,
} from 'lucide-react';
import {
  buildLongTermExplanation,
  buildSmsSummary,
  getCropDisplayName,
  UI_STRINGS,
} from '../i18n/translations';
import {
  LONG_TERM_CROPS,
  type CropName,
  type LanguageCode,
  type LongTermAdvisory,
  type MetaCatalog,
} from '../types/market';
import { CropSelector } from './CropSelector';
import { PriceChart } from './PriceChart';
import { SmsSummaryCard } from './SmsSummaryCard';
import { VoiceAssistant } from './VoiceAssistant';

interface LongTermPortalProps {
  lang: LanguageCode;
  catalog: MetaCatalog;
  refreshSignal: number;
  onDataUpdated: () => void;
}

export function LongTermPortal({
  lang,
  catalog,
  refreshSignal,
  onDataUpdated,
}: LongTermPortalProps) {
  const t = UI_STRINGS[lang];
  const [crop, setCrop] = useState<CropName>('Rice');
  const [selectedState, setSelectedState] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [selectedMandi, setSelectedMandi] = useState<string>('');
  const [horizonDays, setHorizonDays] = useState<14 | 21 | 28>(14);
  const [quantity, setQuantity] = useState<number>(15);

  const [data, setData] = useState<LongTermAdvisory | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // One-command update & new price record form state
  const [retraining, setRetraining] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDate, setNewDate] = useState('2026-12-08');
  const [newModalPrice, setNewModalPrice] = useState('');
  const [newArrivals, setNewArrivals] = useState('320');
  const [newRainfall, setNewRainfall] = useState('4.5');
  const [updateFeedback, setUpdateFeedback] = useState<string | null>(null);

  const mandisForCrop = useMemo(
    () => catalog.mandisByCrop[crop] || [],
    [catalog, crop]
  );

  const statesForCrop = useMemo(
    () => Array.from(new Set(mandisForCrop.map((m) => m.state))),
    [mandisForCrop]
  );

  const districtsForState = useMemo(
    () =>
      Array.from(
        new Set(
          mandisForCrop
            .filter((m) => !selectedState || m.state === selectedState)
            .map((m) => m.district)
        )
      ),
    [mandisForCrop, selectedState]
  );

  const mandisForDistrict = useMemo(
    () =>
      mandisForCrop.filter(
        (m) =>
          (!selectedState || m.state === selectedState) &&
          (!selectedDistrict || m.district === selectedDistrict)
      ),
    [mandisForCrop, selectedState, selectedDistrict]
  );

  useEffect(() => {
    if (mandisForCrop.length === 0) return;
    const first = mandisForCrop[0];
    setSelectedState(first.state);
    setSelectedDistrict(first.district);
    setSelectedMandi(first.mandi);
  }, [crop, mandisForCrop]);

  const handleStateChange = (nextState: string) => {
    setSelectedState(nextState);
    const match = mandisForCrop.find((m) => m.state === nextState);
    if (match) {
      setSelectedDistrict(match.district);
      setSelectedMandi(match.mandi);
    }
  };

  const handleDistrictChange = (nextDistrict: string) => {
    setSelectedDistrict(nextDistrict);
    const match = mandisForCrop.find(
      (m) => m.state === selectedState && m.district === nextDistrict
    );
    if (match) {
      setSelectedMandi(match.mandi);
    }
  };

  useEffect(() => {
    if (!selectedMandi) return;
    let active = true;
    setLoading(true);
    setError(null);
    fetch(
      `/api/forecast?crop=${encodeURIComponent(crop)}&mandi=${encodeURIComponent(selectedMandi)}&horizon=${horizonDays}&qty=${quantity}`
    )
      .then((res) => {
        if (!res.ok) throw new Error('Unable to generate forecast');
        return res.json();
      })
      .then((json: LongTermAdvisory) => {
        if (active) {
          setData(json);
          setNewModalPrice(String(json.currentModalPrice));
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Forecast failed');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [crop, selectedMandi, horizonDays, quantity, refreshSignal]);

  const handleOneClickRetrain = async () => {
    setRetraining(true);
    setUpdateFeedback(null);
    try {
      const res = await fetch('/api/retrain', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Retrain failed');
      setUpdateFeedback(`Model retrained across ${json.totalRecords.toLocaleString('en-IN')} market records.`);
      onDataUpdated();
    } catch (err) {
      setUpdateFeedback(err instanceof Error ? err.message : 'Retrain error');
    } finally {
      setRetraining(false);
    }
  };

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModalPrice) return;
    setRetraining(true);
    setUpdateFeedback(null);
    try {
      const res = await fetch('/api/data/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: newDate,
          crop,
          mandi: selectedMandi,
          modalPrice: Number(newModalPrice),
          arrivalsTonnes: Number(newArrivals),
          rainfallMm: Number(newRainfall),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to add record');
      setUpdateFeedback(json.message);
      setShowAddForm(false);
      onDataUpdated();
    } catch (err) {
      setUpdateFeedback(err instanceof Error ? err.message : 'Failed to save price');
    } finally {
      setRetraining(false);
    }
  };

  const explanation = useMemo(() => {
    if (!data) return '';
    return buildLongTermExplanation(
      lang,
      data.crop,
      data.mandi,
      data.predictedChangePct,
      data.horizonDays,
      data.horizonEndPrice
    );
  }, [data, lang]);

  const recommendationLabel = useMemo(() => {
    if (!data) return '';
    if (data.recommendation === 'WAIT') return t.waitAdvice;
    if (data.recommendation === 'CONSIDER_OTHER_MANDI') return t.considerOtherMandi;
    return t.sellNow;
  }, [data, t]);

  const confidenceLabel = useMemo(() => {
    if (!data) return '';
    if (data.metrics.confidence === 'high') return t.confidenceHigh;
    if (data.metrics.confidence === 'moderate') return t.confidenceModerate;
    return t.confidenceLow;
  }, [data, t]);

  const smsMessage = useMemo(() => {
    if (!data) return '';
    return buildSmsSummary(lang, {
      crop: data.crop,
      mandi: data.mandi,
      latestDate: data.latestDate,
      currentPrice: data.currentModalPrice,
      nextWeekPrice: data.weekAheadPrice,
      bestMandi: data.bestMandi.mandi,
      shouldWait: data.recommendation === 'WAIT',
    });
  }, [data, lang]);

  return (
    <div className="space-y-8">
      <div className="border-b border-[#DCE6DD] pb-5">
        <h1 className="text-2xl md:text-3xl font-bold text-[#112217] text-balance">
          {t.longTermTitle}
        </h1>
        <p className="mt-1.5 text-sm md:text-base text-[#4A5E50] max-w-3xl">
          {t.longTermDesc}
        </p>
      </div>

      <CropSelector lang={lang} crops={LONG_TERM_CROPS} selectedCrop={crop} onSelect={setCrop} />

      {/* Location, Horizon & Quantity Controls */}
      <section className="bg-white border border-[#DCE6DD] rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#3C5042]">
            <span>{t.stateLabel}</span>
            <select
              value={selectedState}
              onChange={(e) => handleStateChange(e.target.value)}
              className="min-h-[44px] px-3 rounded-lg border border-[#CBD8CD] bg-[#FBFDFB] text-sm font-medium text-[#112217] focus:outline-none focus:border-[#15803D]"
            >
              {statesForCrop.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#3C5042]">
            <span>{t.districtLabel}</span>
            <select
              value={selectedDistrict}
              onChange={(e) => handleDistrictChange(e.target.value)}
              className="min-h-[44px] px-3 rounded-lg border border-[#CBD8CD] bg-[#FBFDFB] text-sm font-medium text-[#112217] focus:outline-none focus:border-[#15803D]"
            >
              {districtsForState.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#3C5042]">
            <span>{t.mandiLabel}</span>
            <select
              value={selectedMandi}
              onChange={(e) => setSelectedMandi(e.target.value)}
              className="min-h-[44px] px-3 rounded-lg border border-[#CBD8CD] bg-[#FBFDFB] text-sm font-medium text-[#112217] focus:outline-none focus:border-[#15803D]"
            >
              {mandisForDistrict.map((m) => (
                <option key={m.mandi} value={m.mandi}>
                  {m.mandi}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#3C5042]">
            <span>{t.quantityLabel}</span>
            <input
              type="number"
              min={1}
              max={1000}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              className="min-h-[44px] px-3 rounded-lg border border-[#CBD8CD] bg-[#FBFDFB] text-sm font-medium text-[#112217] tabular-nums focus:outline-none focus:border-[#15803D]"
            />
          </label>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[#EEF3EE]">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-[#3C5042]">{t.horizonLabel}:</span>
            <div className="inline-flex items-center gap-1 p-1 bg-[#F1F6F1] rounded-lg">
              {[
                { days: 14 as const, label: t.weeks2 },
                { days: 21 as const, label: t.weeks3 },
                { days: 28 as const, label: t.weeks4 },
              ].map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  onClick={() => setHorizonDays(opt.days)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    horizonDays === opt.days
                      ? 'bg-white text-[#112217] shadow-xs'
                      : 'text-[#4A5E50] hover:text-[#112217]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleOneClickRetrain}
              disabled={retraining}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#CBD8CD] bg-[#F8FAF8] hover:bg-[#ECF3EC] text-xs font-semibold text-[#14532D] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${retraining ? 'animate-spin' : ''}`} />
              <span>{t.retrainNowBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>{t.addPriceRecordBtn}</span>
            </button>
          </div>
        </div>

        {updateFeedback && (
          <p className="text-xs font-medium text-[#15803D] pt-1">{updateFeedback}</p>
        )}

        {showAddForm && (
          <form
            onSubmit={handleAddRecord}
            className="mt-3 pt-4 border-t border-[#E8EFE9] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <label className="flex flex-col gap-1 text-xs font-medium text-[#3C5042]">
              <span>{t.priceDateLabel}</span>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                required
                className="min-h-[40px] px-3 rounded-lg border border-[#CBD8CD] bg-white text-sm tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-[#3C5042]">
              <span>{t.latestPriceLabel} (₹/qtl)</span>
              <input
                type="number"
                value={newModalPrice}
                onChange={(e) => setNewModalPrice(e.target.value)}
                required
                min={100}
                className="min-h-[40px] px-3 rounded-lg border border-[#CBD8CD] bg-white text-sm tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-[#3C5042]">
              <span>Arrivals (Tonnes)</span>
              <input
                type="number"
                value={newArrivals}
                onChange={(e) => setNewArrivals(e.target.value)}
                min={1}
                className="min-h-[40px] px-3 rounded-lg border border-[#CBD8CD] bg-white text-sm tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium text-[#3C5042]">
              <span>Rainfall (mm)</span>
              <input
                type="number"
                step="0.1"
                value={newRainfall}
                onChange={(e) => setNewRainfall(e.target.value)}
                min={0}
                className="min-h-[40px] px-3 rounded-lg border border-[#CBD8CD] bg-white text-sm tabular-nums"
              />
            </label>
            <button
              type="submit"
              disabled={retraining}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#112217] hover:bg-[#1F3A28] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              {t.retrainNowBtn}
            </button>
          </form>
        )}
      </section>

      {error && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-xl p-4 text-sm">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="h-80 bg-white border border-[#DCE6DD] rounded-xl animate-pulse" />
      ) : (
        data && (
          <>
            {/* Forecast Summary Strip */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#DCE6DD] rounded-xl p-5">
                <div className="text-xs font-medium text-[#526658]">
                  {t.latestPriceLabel}
                </div>
                <div className="mt-2 text-2xl md:text-3xl font-bold text-[#112217] font-mono tabular-nums">
                  ₹{data.currentModalPrice.toLocaleString('en-IN')}
                </div>
                <div className="mt-2 text-xs text-[#526658] tabular-nums">
                  {data.latestDate} · {data.mandi}
                </div>
              </div>

              <div className="bg-white border border-[#DCE6DD] rounded-xl p-5">
                <div className="text-xs font-medium text-[#526658]">
                  {t.colPredictedPrice} ({Math.round(data.horizonDays / 7)}w)
                </div>
                <div className="mt-2 text-2xl md:text-3xl font-bold text-[#D97706] font-mono tabular-nums">
                  ₹{data.horizonEndPrice.toLocaleString('en-IN')}
                </div>
                <div className="mt-2 text-xs text-[#526658] tabular-nums">
                  {data.horizonEndDate} · {data.predictedChangePct >= 0 ? '+' : ''}
                  {data.predictedChangePct}%
                </div>
              </div>

              <div className="bg-white border border-[#DCE6DD] rounded-xl p-5">
                <div className="text-xs font-medium text-[#526658]">
                  {t.netPriceLabel} ({Math.round(data.horizonDays / 7)}w)
                </div>
                <div className="mt-2 text-2xl md:text-3xl font-bold text-[#15803D] font-mono tabular-nums">
                  ₹{data.predictedNetPrice.toLocaleString('en-IN')}
                </div>
                <div className="mt-2 text-xs text-[#526658] tabular-nums">
                  {t.transportCostLabel}: ₹{data.transportCostPerQuintal.toLocaleString('en-IN')}/qtl
                </div>
              </div>

              <div className="bg-[#F1F8F2] border border-[#BBDAC1] rounded-xl p-5">
                <div className="text-xs font-medium text-[#14532D]">
                  {t.recommendationLabel}
                </div>
                <div className="mt-2 flex items-center gap-2 text-lg font-bold text-[#14532D]">
                  {data.recommendation === 'WAIT' ? (
                    <Clock className="w-5 h-5 shrink-0 text-[#D97706]" />
                  ) : data.recommendation === 'CONSIDER_OTHER_MANDI' ? (
                    <ArrowRightLeft className="w-5 h-5 shrink-0 text-[#D97706]" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 shrink-0 text-[#15803D]" />
                  )}
                  <span>{recommendationLabel}</span>
                </div>
                <div className="mt-2 text-xs font-medium text-[#14532D]">
                  {t.confidenceLabel}: {confidenceLabel}
                </div>
              </div>
            </section>

            {/* ONE Simple Plotly Line Graph */}
            <PriceChart
              title={`${getCropDisplayName(lang, data.crop)} Price – ${data.mandi} Mandi`}
              lang={lang}
              historical={data.historical}
              forecast={data.forecast}
              explanation={explanation}
            />

            {/* Model Validation & Rainfall/Arrival Effects */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#DCE6DD] rounded-xl p-5 md:p-6">
                <h2 className="text-base font-semibold text-[#112217] mb-4">
                  {t.confidenceLabel} · {data.metrics.modelName}
                </h2>
                <dl className="grid grid-cols-2 gap-y-4 gap-x-6 text-sm">
                  <div>
                    <dt className="text-xs text-[#526658]">{t.mapeLabel}</dt>
                    <dd className="mt-1 text-lg font-bold font-mono tabular-nums text-[#112217]">
                      {data.metrics.mape}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#526658]">{t.baselineMapeLabel}</dt>
                    <dd className="mt-1 text-lg font-bold font-mono tabular-nums text-[#526658]">
                      {data.metrics.baselineMape}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#526658]">{t.directionAccuracyLabel}</dt>
                    <dd className="mt-1 text-lg font-bold font-mono tabular-nums text-[#15803D]">
                      {data.metrics.directionAccuracy}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#526658]">Time-Split Validation</dt>
                    <dd className="mt-1 text-sm font-semibold text-[#112217] tabular-nums">
                      {data.metrics.trainDays}d train / {data.metrics.testDays}d test
                    </dd>
                  </div>
                </dl>
                <p className="mt-4 pt-3 border-t border-[#EEF3EE] text-xs text-[#526658] tabular-nums">
                  Data cleaning: {data.metrics.missingDaysFilled} missing days interpolated ·{' '}
                  {data.metrics.outliersSmoothed} outlier spikes smoothed.
                </p>
              </div>

              <div className="bg-white border border-[#DCE6DD] rounded-xl p-5 md:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <CloudRain className="w-4 h-4 text-[#15803D] shrink-0" />
                  <h2 className="text-base font-semibold text-[#112217]">
                    {t.rainfallArrivalsTitle}
                  </h2>
                </div>
                <dl className="grid grid-cols-2 gap-y-4 gap-x-6 text-sm">
                  <div>
                    <dt className="text-xs text-[#526658]">14-Day Avg Arrivals</dt>
                    <dd className="mt-1 text-lg font-bold font-mono tabular-nums text-[#112217]">
                      {data.exogenous.avgRecentArrivals} t/day
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#526658]">Arrival Volume Shift</dt>
                    <dd className="mt-1 text-lg font-bold font-mono tabular-nums text-[#112217]">
                      {data.exogenous.arrivalChangePct >= 0 ? '+' : ''}
                      {data.exogenous.arrivalChangePct}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#526658]">14-Day Total Rainfall</dt>
                    <dd className="mt-1 text-lg font-bold font-mono tabular-nums text-[#112217]">
                      {data.exogenous.recentRainMmTotal} mm
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#526658]">Daily Avg Rainfall</dt>
                    <dd className="mt-1 text-lg font-bold font-mono tabular-nums text-[#112217]">
                      {data.exogenous.avgDailyRainMm} mm/day
                    </dd>
                  </div>
                </dl>
                <p className="mt-4 pt-3 border-t border-[#EEF3EE] text-xs text-[#526658] leading-relaxed">
                  {data.exogenous.arrivalChangePct > 8
                    ? 'Higher market arrivals are placing mild downward pressure on short-term mandi prices.'
                    : data.exogenous.recentRainMmTotal > 60
                    ? 'Recent rainfall is slowing harvest arrivals, offering upward support to predicted prices.'
                    : 'Arrivals and rainfall remain within normal seasonal ranges.'}
                </p>
              </div>
            </section>

            {/* Multi-Mandi Forecast Comparison Table */}
            <section className="bg-white border border-[#DCE6DD] rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E8EFE9] flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold text-[#112217]">
                  {t.mandiComparisonTitle} ({Math.round(data.horizonDays / 7)} {t.horizonLabel})
                </h2>
                <span className="text-xs text-[#526658] tabular-nums">
                  {data.quantityQuintals} {t.quintalsUnit}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E8EFE9] bg-[#F8FAF8] text-xs font-semibold text-[#4A5E50]">
                      <th className="py-3 px-4">{t.colMandi}</th>
                      <th className="py-3 px-4 text-right">{t.colMarketPrice}</th>
                      <th className="py-3 px-4 text-right">{t.colPredictedPrice}</th>
                      <th className="py-3 px-4 text-right">{t.colTransport}</th>
                      <th className="py-3 px-4 text-right">{t.colNetPrice}</th>
                      <th className="py-3 px-4 text-right">{t.colTotalRevenue}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3EE] text-sm">
                    {data.comparisons.map((row) => (
                      <tr
                        key={row.mandi}
                        className={
                          row.isBest
                            ? 'bg-[#F1F8F2]'
                            : row.isSelected
                            ? 'bg-[#FBFDFB]'
                            : 'hover:bg-[#F8FAF8]'
                        }
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-[#112217]">
                            {row.mandi}
                            {row.isBest && (
                              <span className="ml-2 text-xs font-semibold text-[#15803D]">
                                · {t.bestTag}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#526658]">
                            {row.district}, {row.state} · {row.distanceKm} km
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#526658]">
                          ₹{row.modalPrice.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#D97706]">
                          ₹{(row.predictedPrice ?? row.modalPrice).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#92400E]">
                          -₹{row.transportCostPerQuintal.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#15803D]">
                          ₹{(row.predictedNetPrice ?? row.netPrice).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#112217]">
                          ₹{row.totalNetRevenue.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* SMS Summary */}
            <SmsSummaryCard lang={lang} message={smsMessage} />

            {/* Voice Assistant */}
            <VoiceAssistant
              lang={lang}
              context={{
                crop: data.crop,
                mandi: data.mandi,
                latestDate: data.latestDate,
                currentPrice: data.currentModalPrice,
                netPrice: data.currentNetPrice,
                bestMandi: data.bestMandi.mandi,
                bestNetPrice: data.bestMandi.predictedNetPrice ?? data.bestMandi.netPrice,
                nextWeekPrice: data.weekAheadPrice,
                recommendation: data.recommendation,
              }}
            />

            <p className="text-xs text-[#526658] leading-relaxed">
              {t.sampleDataNotice} {t.disclaimerNotice}
            </p>
          </>
        )
      )}
    </div>
  );
}
