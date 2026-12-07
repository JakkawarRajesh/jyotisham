'use client';

import React, { useEffect, useState } from 'react';
import { BookMarked, ScrollText, ShieldCheck } from 'lucide-react';
import {
  type ChartSnapshot,
  type PhalitaCitationTag,
  type PhalitaReport,
  type PhalitaSection,
  type ReportLanguage,
} from '@jyotisham/contracts';
import { streamReport } from '../lib/api';

interface PhalitaBlueprintProps {
  snapshot: ChartSnapshot;
  geminiEnabled: boolean;
  onInspectCitation: (citation: PhalitaCitationTag) => void;
}

const LANGUAGES: Array<{ code: ReportLanguage; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
];

export function PhalitaBlueprint({
  snapshot,
  geminiEnabled,
  onInspectCitation,
}: PhalitaBlueprintProps) {
  const [language, setLanguage] = useState<ReportLanguage>('en');
  const [useGemini, setUseGemini] = useState(false);
  const [report, setReport] = useState<PhalitaReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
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
    })
      .then((res) => {
        if (active) setReport(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to generate report');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [snapshot.id, language, useGemini]);

  return (
    <section className="rounded-2xl border bg-parchment-card p-6">
      <div className="flex flex-col gap-4 border-b pb-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-serif text-2xl font-normal text-parchment-ink">
            Shastra Phalita Vivechana
          </h2>
          <p className="mt-1 text-sm text-parchment-secondary">
            Classical Hora interpretations bound to BPHS, Brihat Jataka & Phaladeepika citations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border bg-parchment-raised p-1">
            {LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setLanguage(item.code)}
                className={`h-8 rounded-lg px-3 text-xs font-medium transition-colors ease-craft ${
                  language === item.code
                    ? 'bg-parchment-card text-parchment-ink shadow-sm'
                    : 'text-parchment-secondary hover:text-parchment-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {geminiEnabled && (
            <button
              type="button"
              onClick={() => setUseGemini((prev) => !prev)}
              className={`flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors ease-craft ${
                useGemini
                  ? 'border-parchment-accent bg-parchment-accent/10 text-parchment-accent'
                  : 'bg-parchment-raised text-parchment-secondary hover:text-parchment-ink'
              }`}
            >
              <ScrollText className="h-4 w-4" strokeWidth={1.5} />
              <span>{useGemini ? 'Gemini Grounded On' : 'Enhance with Gemini'}</span>
            </button>
          )}
        </div>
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
          Synthesizing Shastra blueprint
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-lg border border-[#b91c1c]/20 bg-[#b91c1c]/5 p-3 text-xs text-[#b91c1c]">
          {error}
        </div>
      )}

      {!loading && report && (
        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {report.sections.map((section) => (
            <article
              key={section.key}
              className="rounded-xl border bg-parchment-page/50 p-5"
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
                          className="inline-flex items-center gap-1.5 rounded-md border bg-parchment-card px-2.5 py-1 text-left font-mono text-[11px] text-parchment-accent transition-colors ease-craft hover:bg-parchment-raised"
                        >
                          <BookMarked className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                          <span>[{cit.label}]</span>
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
