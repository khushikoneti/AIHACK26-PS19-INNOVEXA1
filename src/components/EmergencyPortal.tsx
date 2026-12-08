import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ArrowRightLeft, Volume2, Square } from 'lucide-react';
import {
  buildEmergencyExplanation,
  buildSmsSummary,
  formatAlertMessage,
  getCropDisplayName,
  UI_STRINGS,
} from '../i18n/translations';
import {
  SHORT_TERM_CROPS,
  type CropName,
  type EmergencyAdvisory,
  type LanguageCode,
  type MetaCatalog,
} from '../types/market';
import { CropSelector } from './CropSelector';
import { PriceChart } from './PriceChart';
import { SmsSummaryCard } from './SmsSummaryCard';
import { VoiceAssistant, speakLocalizedText, stopSpeaking } from './VoiceAssistant';

interface EmergencyPortalProps {
  lang: LanguageCode;
  catalog: MetaCatalog;
  refreshSignal: number;
}

export function EmergencyPortal({ lang, catalog, refreshSignal }: EmergencyPortalProps) {
  const t = UI_STRINGS[lang];
  const [crop, setCrop] = useState<CropName>('Tomato');
  const [selectedState, setSelectedState] = useState<string>('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('');
  const [selectedMandi, setSelectedMandi] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(15);
  const [data, setData] = useState<EmergencyAdvisory | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [speakingAdvice, setSpeakingAdvice] = useState(false);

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

  // Sync location dropdowns when crop changes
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
      `/api/emergency?crop=${encodeURIComponent(crop)}&mandi=${encodeURIComponent(selectedMandi)}&qty=${quantity}`
    )
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load market data');
        return res.json();
      })
      .then((json: EmergencyAdvisory) => {
        if (active) {
          setData(json);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Error loading market data');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [crop, selectedMandi, quantity, refreshSignal]);

  const recommendationLabel = useMemo(() => {
    if (!data) return '';
    if (data.recommendation === 'CONSIDER_OTHER_MANDI') return t.considerOtherMandi;
    if (data.recommendation === 'WAIT_IF_POSSIBLE') return t.waitIfPossible;
    return t.sellNow;
  }, [data, t]);

  const explanation = useMemo(() => {
    if (!data) return '';
    return buildEmergencyExplanation(
      lang,
      data.crop,
      data.mandi,
      data.latestPrice.modalPrice,
      data.netSellingPrice,
      data.bestMandi.mandi,
      data.bestMandi.netPrice,
      data.recommendation
    );
  }, [data, lang]);

  const smsMessage = useMemo(() => {
    if (!data) return '';
    return buildSmsSummary(lang, {
      crop: data.crop,
      mandi: data.mandi,
      latestDate: data.latestPrice.date,
      currentPrice: data.latestPrice.modalPrice,
      nextWeekPrice: data.latestPrice.modalPrice,
      bestMandi: data.bestMandi.mandi,
      shouldWait: data.recommendation === 'WAIT_IF_POSSIBLE',
    });
  }, [data, lang]);

  const chartExplanation = useMemo(() => {
    if (!data) return '';
    const diff = data.weeklyChangePct;
    const sign = diff > 0 ? `+${diff}%` : `${diff}%`;
    return `${getCropDisplayName(lang, data.crop)} (${data.mandi}): ₹${data.latestPrice.modalPrice.toLocaleString('en-IN')}/qtl · 7-day change ${sign}. ${explanation}`;
  }, [data, lang, explanation]);

  const handleSpeakAdvice = () => {
    if (speakingAdvice) {
      stopSpeaking();
      setSpeakingAdvice(false);
      return;
    }
    if (!explanation) return;
    const fullSpeech = `${recommendationLabel}. ${explanation}`;
    setSpeakingAdvice(true);
    speakLocalizedText(fullSpeech, lang, () => setSpeakingAdvice(false));
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#DCE6DD] pb-5">
        <h1 className="text-2xl md:text-3xl font-bold text-[#112217] text-balance">
          {t.emergencyTitle}
        </h1>
        <p className="mt-1.5 text-sm md:text-base text-[#4A5E50] max-w-3xl">
          {t.emergencyDesc}
        </p>
      </div>

      <CropSelector lang={lang} crops={SHORT_TERM_CROPS} selectedCrop={crop} onSelect={setCrop} />

      {/* Location & Quantity Controls */}
      <section className="bg-white border border-[#DCE6DD] rounded-xl p-5">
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
      </section>

      {error && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-xl p-4 text-sm">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-32 bg-white border border-[#DCE6DD] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        data && (
          <>
            {/* Urgent Market Alerts */}
            {data.alerts.length > 0 && (
              <section
                aria-label={t.urgentAlertsTitle}
                className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-4 md:p-5 space-y-2"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[#92400E]">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-[#D97706]" />
                  <span>{t.urgentAlertsTitle}</span>
                </div>
                <ul className="space-y-1.5 text-sm text-[#78350F]">
                  {data.alerts.map((al, i) => (
                    <li key={`${al.type}-${i}`}>
                      {formatAlertMessage(lang, al)}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Key Immediate Decision Strip */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-[#DCE6DD] rounded-xl p-5">
                <div className="text-xs font-medium text-[#526658]">
                  {t.latestPriceLabel}
                </div>
                <div className="mt-2 text-2xl md:text-3xl font-bold text-[#112217] font-mono tabular-nums">
                  ₹{data.latestPrice.modalPrice.toLocaleString('en-IN')}
                </div>
                <div className="mt-2 text-xs text-[#526658] tabular-nums">
                  {t.priceDateLabel}: {data.latestPrice.date} · {data.latestPrice.dataSource}
                </div>
              </div>

              <div className="bg-white border border-[#DCE6DD] rounded-xl p-5">
                <div className="text-xs font-medium text-[#526658]">
                  {t.minMaxLabel}
                </div>
                <div className="mt-2 text-xl md:text-2xl font-bold text-[#112217] font-mono tabular-nums">
                  ₹{data.latestPrice.minPrice.toLocaleString('en-IN')} – ₹{data.latestPrice.maxPrice.toLocaleString('en-IN')}
                </div>
                <div className="mt-2 text-xs text-[#526658] tabular-nums">
                  {t.transportCostLabel}: ₹{data.transportCostPerQuintal.toLocaleString('en-IN')}/qtl · {data.distanceKm} km
                </div>
              </div>

              <div className="bg-white border border-[#DCE6DD] rounded-xl p-5">
                <div className="text-xs font-medium text-[#526658]">
                  {t.netPriceLabel}
                </div>
                <div className="mt-2 text-2xl md:text-3xl font-bold text-[#15803D] font-mono tabular-nums">
                  ₹{data.netSellingPrice.toLocaleString('en-IN')}
                </div>
                <div className="mt-2 text-xs text-[#526658] tabular-nums">
                  {t.bestMandiLabel}: {data.bestMandi.mandi} (₹{data.bestMandi.netPrice.toLocaleString('en-IN')})
                </div>
              </div>

              <div className="bg-[#F1F8F2] border border-[#BBDAC1] rounded-xl p-5 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-medium text-[#14532D]">
                    {t.recommendationLabel}
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-lg md:text-xl font-bold text-[#14532D]">
                    {data.recommendation === 'CONSIDER_OTHER_MANDI' ? (
                      <ArrowRightLeft className="w-5 h-5 shrink-0 text-[#D97706]" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 shrink-0 text-[#15803D]" />
                    )}
                    <span>{recommendationLabel}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSpeakAdvice}
                  className="mt-3 min-h-[40px] px-3.5 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {speakingAdvice ? (
                    <>
                      <Square className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.stopSpeaking}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4 shrink-0" />
                      <span>{t.listenAloud}</span>
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* Simple Explanation Callout */}
            <section className="bg-white border border-[#DCE6DD] rounded-xl p-5">
              <p className="text-sm md:text-base font-medium text-[#112217] leading-relaxed">
                {explanation}
              </p>
            </section>

            {/* Nearby Mandi Net Price Comparison Table */}
            <section className="bg-white border border-[#DCE6DD] rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E8EFE9] flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold text-[#112217]">
                  {t.mandiComparisonTitle}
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
                      <th className="py-3 px-4 text-right">{t.colDistance}</th>
                      <th className="py-3 px-4 text-right">{t.colMarketPrice}</th>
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
                            {row.district}, {row.state} · {row.latestDate}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#3C5042]">
                          {row.distanceKm} km
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#112217]">
                          ₹{row.modalPrice.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#92400E]">
                          -₹{row.transportCostPerQuintal.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#15803D]">
                          ₹{row.netPrice.toLocaleString('en-IN')}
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

            {/* Simple 21-Day Price Trend Graph */}
            <PriceChart
              title={`${getCropDisplayName(lang, data.crop)} Price – ${data.mandi} Mandi`}
              lang={lang}
              historical={data.recentHistory}
              explanation={chartExplanation}
            />

            {/* SMS Summary */}
            <SmsSummaryCard lang={lang} message={smsMessage} />

            {/* Voice Assistant */}
            <VoiceAssistant
              lang={lang}
              context={{
                crop: data.crop,
                mandi: data.mandi,
                latestDate: data.latestPrice.date,
                currentPrice: data.latestPrice.modalPrice,
                netPrice: data.netSellingPrice,
                bestMandi: data.bestMandi.mandi,
                bestNetPrice: data.bestMandi.netPrice,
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
