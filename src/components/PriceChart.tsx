import { useEffect, useRef } from 'react';
import Plotly from 'plotly.js-dist-min';
import { UI_STRINGS } from '../i18n/translations';
import type { LanguageCode } from '../types/market';

interface PriceChartProps {
  title: string;
  lang: LanguageCode;
  historical: Array<{ date: string; modalPrice: number }>;
  forecast?: Array<{
    date: string;
    predictedPrice: number;
    lowerBound: number;
    upperBound: number;
  }>;
  explanation: string;
}

export function PriceChart({
  title,
  lang,
  historical,
  forecast = [],
  explanation,
}: PriceChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const t = UI_STRINGS[lang];

  useEffect(() => {
    const el = containerRef.current;
    if (!el || historical.length === 0) return;

    const histDates = historical.map((p) => p.date);
    const histPrices = historical.map((p) => p.modalPrice);

    const traces: Plotly.Data[] = [
      {
        x: histDates,
        y: histPrices,
        type: 'scatter',
        mode: 'lines+markers',
        name: t.actualPriceLegend,
        line: { color: '#15803D', width: 3 },
        marker: { size: 4, color: '#15803D' },
        hovertemplate: '%{x|%d %b %Y}<br><b>₹%{y:,.0f}</b> / qtl<extra></extra>',
      },
    ];

    const shapes: Partial<Plotly.Shape>[] = [];
    const annotations: Partial<Plotly.Annotation>[] = [];

    if (forecast.length > 0) {
      const lastHist = historical[historical.length - 1];
      const predDates = [lastHist.date, ...forecast.map((f) => f.date)];
      const predPrices = [lastHist.modalPrice, ...forecast.map((f) => f.predictedPrice)];
      const upperPrices = [lastHist.modalPrice, ...forecast.map((f) => f.upperBound)];
      const lowerPrices = [lastHist.modalPrice, ...forecast.map((f) => f.lowerBound)];

      // Uncertainty band
      traces.push({
        x: [...predDates, ...predDates.slice().reverse()],
        y: [...upperPrices, ...lowerPrices.slice().reverse()],
        type: 'scatter',
        fill: 'toself',
        fillcolor: 'rgba(217, 119, 6, 0.11)',
        line: { color: 'transparent' },
        showlegend: false,
        hoverinfo: 'skip',
      });

      traces.push({
        x: predDates,
        y: predPrices,
        type: 'scatter',
        mode: 'lines+markers',
        name: t.predictedPriceLegend,
        line: { color: '#D97706', width: 3, dash: 'dash' },
        marker: { size: 5, color: '#D97706' },
        hovertemplate: '%{x|%d %b %Y}<br><b>₹%{y:,.0f}</b> / qtl<extra></extra>',
      });

      shapes.push({
        type: 'line',
        x0: lastHist.date,
        x1: lastHist.date,
        y0: 0,
        y1: 1,
        xref: 'x',
        yref: 'paper',
        line: { color: '#475569', width: 1.5, dash: 'dot' },
      });

      annotations.push({
        x: lastHist.date,
        y: 1,
        xref: 'x',
        yref: 'paper',
        text: t.forecastStartLabel,
        showarrow: false,
        xanchor: 'left',
        yanchor: 'bottom',
        xshift: 6,
        font: { size: 11, color: '#334155', family: 'Plus Jakarta Sans, sans-serif' },
        bgcolor: 'rgba(248, 250, 248, 0.9)',
      });
    }

    const layout: Partial<Plotly.Layout> = {
      margin: { l: 64, r: 20, t: 32, b: 48 },
      paper_bgcolor: '#FFFFFF',
      plot_bgcolor: '#FFFFFF',
      font: { family: 'Plus Jakarta Sans, sans-serif', color: '#1E293B', size: 12 },
      hovermode: 'x unified',
      legend: {
        orientation: 'h',
        yanchor: 'bottom',
        y: 1.02,
        xanchor: 'left',
        x: 0,
        font: { size: 12 },
      },
      xaxis: {
        title: { text: t.dateAxis, font: { size: 12, color: '#475569' } },
        gridcolor: '#EEF2EE',
        tickformat: '%d %b',
        automargin: true,
      },
      yaxis: {
        title: { text: t.priceUnit, font: { size: 12, color: '#475569' } },
        gridcolor: '#EEF2EE',
        tickprefix: '₹',
        separatethousands: true,
        automargin: true,
      },
      shapes,
      annotations,
    };

    Plotly.react(el, traces, layout, {
      responsive: true,
      displayModeBar: false,
    });

    const handleResize = () => {
      if (containerRef.current) {
        Plotly.Plots.resize(containerRef.current);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [historical, forecast, lang, t]);

  return (
    <section className="bg-white border border-[#DCE6DD] rounded-xl p-5 md:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h3 className="text-lg md:text-xl font-semibold text-[#112217]">{title}</h3>
        <span className="text-xs text-[#526658] tabular-nums">{t.priceUnit}</span>
      </div>
      <div ref={containerRef} className="w-full h-[320px] md:h-[360px]" />
      <p className="mt-4 pt-4 border-t border-[#E8EFE9] text-sm md:text-base font-medium text-[#14532D]">
        {explanation}
      </p>
    </section>
  );
}
