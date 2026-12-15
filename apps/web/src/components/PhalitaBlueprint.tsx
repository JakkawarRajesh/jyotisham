'use client';

import React, { useEffect, useState } from 'react';
import { BookMarked, ScrollText, ShieldCheck } from 'lucide-react';
import {
  type ChartSnapshot,
  type PhalitaCitationTag,
  type PhalitaReport,
  type PhalitaSection,
} from '@jyotisham/contracts';
import { streamReport } from '../lib/api';
import { useLanguage } from '../i18n';

interface PhalitaBlueprintProps {
  snapshot: ChartSnapshot;
  geminiEnabled: boolean;
  onInspectCitation: (citation: PhalitaCitationTag) => void;
}

export function PhalitaBlueprint({
  snapshot,
  geminiEnabled,
  onInspectCitation,
}: PhalitaBlueprintProps) {
  const { language, t: tr } = useLanguage();
  const [useGemini, setUseGemini] = useState(false);
  const [response, setReport] = useState<PhalitaReport | null>(null);
  const report = response?.language === language && response.chartId === snapshot.id ? response : null;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setReport(null);
    setLoading(true);
    setError(null);
    const partialSections: PhalitaSection[] = [];
    let partialMeta: Pick<
      PhalitaReport,
      'chartId' | 'language' | 'mode' | 'isMinorSafeMode' | 'disclaimer'
    > | null = null;

    streamReport(snapshot.id, language, useGemini, {
      onMeta: (meta) => {
        if (!active) return;
        partialMeta = meta;
        setReport({
          ...meta,
          generatedAt: new Date().toISOString(),
          sections: [],
        });
      },
      onSection: (sec) => {
        if (!active || !partialMeta) return;
        partialSections.push(sec);
        setReport({
          ...partialMeta,
          generatedAt: new Date().toISOString(),
          sections: [...partialSections],
        });
      },
    }, controller.signal)
      .then((res) => {
        if (active) setReport(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : tr('Unable to generate report'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [snapshot.id, language, useGemini]);

  return (
    <section id="reading" tabIndex={-1} lang={language} aria-busy={loading} className="min-w-0 rounded-2xl border bg-parchment-card p-4 sm:p-6">
      <div className="flex flex-col gap-4 border-b pb-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-serif text-2xl font-normal text-parchment-ink">
            {tr('Shastra Phalita Vivechana')}
          </h2>
          <p className="mt-1 text-sm text-parchment-secondary">
            {tr('Select a source beneath a reading to see how it relates to your chart.')}
          </p>
        </div>

        {geminiEnabled && (
          <button
            type="button"
            onClick={() => setUseGemini((prev) => !prev)}
            aria-pressed={useGemini}
            className={`flex min-h-9 shrink-0 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors ease-craft ${
              useGemini
                ? 'border-parchment-accent bg-parchment-accent/10 text-parchment-accent'
                : 'bg-parchment-raised text-parchment-secondary hover:text-parchment-ink'
            }`}
          >
            <ScrollText className="h-4 w-4" strokeWidth={1.5} />
            <span>{useGemini ? tr('Gemini Grounded On') : tr('Enhance with Gemini')}</span>
          </button>
        )}
      </div>

      {report?.isMinorSafeMode && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border bg-parchment-raised/70 p-3.5 text-xs text-parchment-secondary">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#15803d]" strokeWidth={1.5} />
          <span>{report.disclaimer}</span>
        </div>
      )}

      {!report?.isMinorSafeMode && report?.disclaimer && (
        <p className="mt-4 text-xs text-parchment-muted">{report.disclaimer}</p>
      )}

      {loading && (
        <div className="py-12 text-center text-sm text-parchment-secondary">
          {tr('Synthesizing Shastra blueprint')}
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-lg border border-[#b91c1c]/20 bg-[#b91c1c]/5 p-3 text-xs text-[#b91c1c]">
          {error}
        </div>
      )}

      {!loading && report && (
        <div key={`${report.language}-${report.mode}`} className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-2 animate-panel-swap">
          {report.sections.map((section, idx) => (
            <article
              key={section.key}
              className={`min-w-0 rounded-xl border bg-parchment-page/50 p-4 sm:p-5 ${
                idx === report.sections.length - 1 ? 'xl:col-span-2' : ''
              }`}
            >
              <h3 className="text-base font-medium text-parchment-ink">{section.title}</h3>
              <div className="mt-3 space-y-3">
                {section.paragraphs.map((para, idx) => (
                  <div key={`${section.key}-${idx}`} className="space-y-2.5">
                    <p className="text-sm leading-relaxed text-parchment-secondary">
                      {para.text}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {para.citations.map((cit) => (
                        <button
                          key={cit.id}
                          type="button"
                          onClick={() => onInspectCitation(cit)}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-md border bg-parchment-card px-2.5 py-1 text-left font-mono text-[11px] text-parchment-accent transition-colors ease-craft hover:bg-parchment-raised break-words"
                        >
                          <BookMarked className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                          <span className="min-w-0 break-words">[{cit.label}]</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
