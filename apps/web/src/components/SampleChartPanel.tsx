'use client';

import { ArrowRight } from 'lucide-react';
import { EXAMPLE_CHART_NAMES } from '@jyotisham/contracts';
import { useLanguage } from '../i18n';
import { dialUrl } from './landing/dial';
import { RASHI_TRADITIONS, renderRashiPaths } from './VedicSymbols';

export const workspaceLabels = {
  en: {
    edit: 'Edit details', back: 'Back to chart', transits: 'Transits', milan: 'Matching',
    sampleNote: 'Explore a complete chart without saving anything to your library.',
    intro: 'Use the date, time and place recorded at birth.',
    chart: 'Chart', planets: 'Planets & Yogas', dasha: 'Dasha', reading: 'Reading',
  },
  hi: {
    edit: 'विवरण बदलें', back: 'कुंडली पर लौटें', transits: 'गोचर', milan: 'मिलान',
    sampleNote: 'पूरी कुंडली देखें। यह उदाहरण आपकी सूची में सहेजा नहीं जाएगा।',
    intro: 'जन्म के समय दर्ज तारीख, समय और स्थान भरें।',
    chart: 'कुंडली', planets: 'ग्रह और योग', dasha: 'दशा', reading: 'फलित',
  },
  te: {
    edit: 'వివరాలు మార్చండి', back: 'జాతకానికి తిరిగి వెళ్ళండి', transits: 'గోచారం', milan: 'పొంతన',
    sampleNote: 'పూర్తి జాతకాన్ని చూడండి. ఈ నమూనా మీ జాబితాలో సేవ్ కాదు.',
    intro: 'పుట్టిన తేదీ, సమయం, ప్రదేశం నమోదు చేయండి.',
    chart: 'జాతకం', planets: 'గ్రహాలు, యోగాలు', dasha: 'దశ', reading: 'ఫలితం',
  },
  sa: {
    edit: 'विवरणं परिवर्तयतु', back: 'कुण्डलीं प्रत्यागच्छतु', transits: 'गोचरः', milan: 'मेलनम्',
    sampleNote: 'सम्पूर्णां कुण्डलीं पश्यतु। एतदुदाहरणं भवतः सूच्यां न सङ्गृह्यते।',
    intro: 'जन्मदिनाङ्कं जन्मसमयं जन्मस्थानं च प्रविशतु।',
    chart: 'कुण्डली', planets: 'ग्रहाः योगाश्च', dasha: 'दशा', reading: 'फलम्',
  },
};

export function SampleChartPanel({ busy, onOpen }: { busy: boolean; onOpen: () => void }) {
  const { language, t } = useLanguage();
  const labels = workspaceLabels[language];
  return (
    <div className="sample-panel">
      <div className="sample-dial" aria-hidden="true">
        <img src={dialUrl} alt="" width={310} height={310} />
        <img src="/images/surya.webp" alt="" width={140} height={140} />
        <svg viewBox="-500 -500 1000 1000">
          {RASHI_TRADITIONS.map(({ index }, i) =>
            <g key={index} transform={`rotate(${i * 30}) translate(0 -372) rotate(${-i * 30}) scale(3.65) translate(-12 -12)`}>
              {renderRashiPaths(index)}
            </g>)}
        </svg>
      </div>
      <div className="sample-content">
        <h2>{EXAMPLE_CHART_NAMES[language]}</h2>
        <p>{labels.sampleNote}</p>
        <button type="button" onClick={onOpen} disabled={busy}>
          {t('Example Kundali View')} <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
}
