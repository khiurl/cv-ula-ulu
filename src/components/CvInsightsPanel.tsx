import React from 'react';
import { Check, Circle, AlertCircle } from 'lucide-react';
import {
  evaluateAtsReadability,
  evaluateCvCompleteness,
  evaluateImprovementSuggestions,
} from '../shared/cvInsights';
import type { CvData } from '../shared/cvSchema';

interface CvInsightsPanelProps {
  cv: CvData;
}

export const CvInsightsPanel: React.FC<CvInsightsPanelProps> = ({ cv }) => {
  const isEn = cv.language === 'en';
  const completeness = evaluateCvCompleteness(cv);
  const suggestions = evaluateImprovementSuggestions(cv);
  const readability = evaluateAtsReadability(cv);

  return (
    <div className="space-y-8 border border-stone-200 bg-white p-6 sm:p-8">
      {/* 1. Kelengkapan Informasi */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-editorial text-lg font-medium text-stone-950">
            {isEn ? 'Information Completeness' : 'Kelengkapan Informasi CV'}
          </h3>
          <span className="font-mono text-xs tabular-nums text-stone-600">
            {completeness.filledCount}/{completeness.totalCount}{' '}
            {isEn ? 'sections filled' : 'bagian terisi'} ({completeness.percentage}%)
          </span>
        </div>
        <p className="text-xs leading-relaxed text-stone-600">
          {isEn
            ? 'Measures filled core fields only. This is not a guarantee of passing any specific ATS.'
            : 'Mengukur kelengkapan informasi inti yang sudah terisi, bukan jaminan kualitas atau kelulusan seluruh sistem ATS.'}
        </p>

        <ul className="divide-y divide-stone-200 border-t border-b border-stone-200">
          {completeness.items.map((item) => (
            <li
              key={item.key}
              className="flex items-center justify-between gap-3 py-2.5 text-sm"
            >
              <span className="flex items-center gap-2.5 text-stone-800">
                {item.filled ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-800" aria-hidden="true" />
                ) : (
                  <Circle className="h-4 w-4 shrink-0 text-stone-300" aria-hidden="true" />
                )}
                <span>{isEn ? item.labelEn : item.labelId}</span>
              </span>
              <span
                className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                  item.filled ? 'text-emerald-900' : 'text-stone-500'
                }`}
              >
                {item.filled
                  ? isEn
                    ? 'Filled'
                    : 'Terisi'
                  : isEn
                  ? 'Missing'
                  : 'Belum diisi'}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* 2. Pemeriksaan Keterbacaan ATS */}
      <section className="space-y-3 border-t border-stone-200 pt-6">
        <h3 className="font-editorial text-lg font-medium text-stone-950">
          {isEn ? 'ATS Structural Readability' : 'Pemeriksaan Keterbacaan ATS'}
        </h3>
        <p className="text-xs leading-relaxed text-stone-600">
          {isEn
            ? 'Designed for ATS compatibility using single-column structure and selectable text. Parsing behavior can vary between ATS platforms.'
            : 'Dirancang agar kompatibel dengan ATS melalui tata letak satu kolom dan teks standar. Aturan parsing tiap sistem ATS dapat berbeda.'}
        </p>
        <ul className="space-y-2.5 pt-1">
          {readability.map((check) => (
            <li key={check.id} className="flex items-start gap-2.5 text-sm">
              {check.passed ? (
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
              )}
              <span className={check.passed ? 'text-stone-800' : 'text-stone-700'}>
                {isEn ? check.labelEn : check.labelId}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* 3. Saran Penyempurnaan (tanpa mengarang angka/fakta) */}
      <section className="space-y-3 border-t border-stone-200 pt-6">
        <h3 className="font-editorial text-lg font-medium text-stone-950">
          {isEn ? 'Draft Improvement Notes' : 'Saran Penyempurnaan'}
        </h3>
        {suggestions.length === 0 ? (
          <p className="text-sm text-stone-700">
            {isEn
              ? 'All primary CV sections are present. Double-check dates, spelling, and factual accuracy before exporting.'
              : 'Seluruh bagian utama sudah terisi. Periksa kembali ejaan, tanggal, dan keakuratan fakta sebelum mengunduh dokumen.'}
          </p>
        ) : (
          <ul className="divide-y divide-stone-200 border-t border-stone-200">
            {suggestions.map((s) => (
              <li key={s.id} className="py-3">
                <p className="text-sm font-medium text-stone-900">
                  {isEn ? s.titleEn : s.titleId}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-600">
                  {isEn ? s.detailEn : s.detailId}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
