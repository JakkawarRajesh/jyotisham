'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useLanguage } from '../../i18n';
import { KhagolaStarWheel } from '../KhagolaStarWheel';
import { localStarName } from '../chartLabels';
import { NAKSHATRA_STARS, RASHI_TRADITIONS } from '../VedicSymbols';
import { copy } from './copy';
import styles from './SkyExplorer.module.css';

const labels = {
  en: {
    title: 'The sky wheel',
    guide: 'Explore the 12 signs (Rashis) and 27 star groups (Nakshatras). Choose a sign, then select a star group to see its pattern.',
    previous: 'Previous sign', next: 'Next sign',
  },
  hi: {
    title: 'खगोल चक्र',
    guide: '12 राशियों में से एक चुनें और देखें कि 27 नक्षत्रों में से कौन से उसमें आते हैं। तारों का आकार देखने के लिए कोई नक्षत्र चुनें।',
    previous: 'पिछली राशि', next: 'अगली राशि',
  },
  te: {
    title: 'ఖగోళ చక్రం',
    guide: '12 రాశుల్లో ఒకదాన్ని ఎంచుకుని, 27 నక్షత్రాల్లో ఏవి ఆ రాశిలో వస్తాయో చూడండి. తారల అమరికను చూడటానికి నక్షత్రాన్ని ఎంచుకోండి.',
    previous: 'మునుపటి రాశి', next: 'తరువాతి రాశి',
  },
  sa: {
    title: 'खगोलचक्रम्',
    guide: 'द्वादशराशिषु एकं चिनोतु। सप्तविंशतिनक्षत्रेषु कानि तस्मिन् सन्ति इति पश्यतु। ताराविन्यासं द्रष्टुं नक्षत्रं चिनोतु।',
    previous: 'पूर्वराशिः', next: 'अग्रिमराशिः',
  },
};

export function SkyExplorer() {
  const { language, t: tr, tRashi, tNakshatra, tNakshatraSymbol, tPlanet, tElement } = useLanguage();
  const t = copy[language];
  const text = labels[language];
  const [selected, setSelected] = useState(1);
  const [preview, setPreview] = useState<number | null>(null);
  const [activeStar, setActiveStar] = useState<number | null>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const index = preview ?? selected;
  const sign = RASHI_TRADITIONS[index - 1];
  const name = tRashi(index);
  // Each Rashi spans nine quarters (padas), each Nakshatra spans four.
  const stars = NAKSHATRA_STARS.slice(Math.floor((index - 1) * 9 / 4), Math.ceil(index * 9 / 4));

  function choose(id: number, star: number | null = null, focus = false) {
    setSelected(id);
    setActiveStar(star);
    setPreview(null);
    const list = tabs.current;
    const button = list?.children[id - 1] as HTMLButtonElement | undefined;
    if (!list || !button) return;
    if (focus) button.focus({ preventScroll: true });
    // Reveal the current sign on narrow screens without scrolling the page.
    const visible = Math.round(list.clientWidth / button.getBoundingClientRect().width);
    list.scrollLeft = button.offsetLeft - Math.floor(visible / 2) * button.getBoundingClientRect().width;
  }

  const previous = selected === 1 ? 12 : selected - 1;
  const next = selected === 12 ? 1 : selected + 1;
  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    const targets: Record<string, number> = { ArrowLeft: previous, ArrowRight: next, Home: 1, End: 12 };
    const id = targets[event.key];
    if (!id) return;
    event.preventDefault();
    choose(id, null, true);
  }

  return (
    <section className={styles.explorer} id="rashis" aria-labelledby="sky-title">
      <header className={styles.heading}>
        <div>{t.rashiLabel}</div>
        <h2 id="sky-title">{text.title}</h2>
        <p>{text.guide}</p>
      </header>
      <div className={styles.tabs} role="tablist" aria-label={t.rashiTitle} ref={tabs} onKeyDown={handleKeys}>
        {RASHI_TRADITIONS.map(({ index: id, englishName }) => (
          <button key={id} type="button" role="tab" id={`rashi-${id}`} aria-controls="rashi-details"
            aria-selected={selected === id} tabIndex={selected === id ? 0 : -1} onClick={() => choose(id)}>
            {tRashi(id).primary}
            {language === 'en' && <span>{englishName}</span>}
          </button>
        ))}
      </div>
      <div className={styles.display} role="tabpanel" id="rashi-details" aria-labelledby={`rashi-${selected}`}>
        <div className={styles.wheel}>
          <KhagolaStarWheel activeRashi={selected} hoveredRashi={preview}
            activeNakshatra={activeStar} onHoverRashi={setPreview} onSelectRashi={choose}
            onSelectNakshatra={(id, star) => choose(id, activeStar === star ? null : star)} />
        </div>
        <div className={styles.details}>
          <div className={styles.name}>
            <h3 aria-live="polite" aria-atomic="true">
              {name.primary}
              {language === 'en' && <span>{name.english}</span>}
            </h3>
            <button type="button" onClick={() => choose(previous)} aria-label={text.previous}><ArrowLeft size={19} /></button>
            <button type="button" onClick={() => choose(next)} aria-label={text.next}><ArrowRight size={19} /></button>
          </div>
          <dl className={styles.facts}>
            <div><dt>{tr('Classical Emblem')}</dt><dd>{name.emblem}</dd></div>
            <div><dt>{t.ruler}</dt><dd>{tPlanet(sign.ruler)}</dd></div>
            <div><dt>{t.element}</dt><dd>{tElement(sign.tattva).label}</dd></div>
          </dl>
          <h4>{t.stars}<span>{(index - 1) * 30}° – {index * 30}° {tr('Sidereal')}</span></h4>
          <ul className={styles.stars}>
            {stars.map(star => (
              <li key={star.index}>
                <button type="button" aria-pressed={activeStar === star.index}
                  onClick={() => choose(index, activeStar === star.index ? null : star.index)}>
                  <span className={styles.number}>#{star.index}</span>
                  <span className={styles.group}>{tNakshatra(star.name)}
                    <small>{tNakshatraSymbol(star.index, star.classicalSymbol)}</small>
                  </span>
                  <span className={styles.bright}>{localStarName(star.brightStar, language)}</span>
                </button>
              </li>
            ))}
          </ul>
          <a className={styles.source} href="https://www.siva.sh/brihat-jataka/1/5" target="_blank" rel="noreferrer">
            {tr('Brihat Jataka')} 1.5 <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
    </section>
  );
}
