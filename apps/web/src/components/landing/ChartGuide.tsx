'use client';

import { BookOpen, ChevronDown, Compass, Grid2X2, Layers, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../i18n';
import styles from './ChartGuide.module.css';

const highlights = [
  {
    code: '01 · Ganita Skandha',
    title: 'Nirayana Graha & Suryodaya',
    summary: 'Computes Nirayana longitudes, Vakri speeds, Ayanamsha precession, and local Suryodaya–Suryastamaya with historical regional clock offsets.',
    icon: Compass,
  },
  {
    code: '02 · Panchanga & Varga',
    title: 'Janma Panchanga & Varga Chakras',
    summary: 'Constructs D1 Rashi, D9 Navamsha, D10 Dashamsha, D24 Siddhamsa, D7 Saptamsha, and Sripati Bhava Chalit across South, North, and East styles.',
    icon: Grid2X2,
  },
  {
    code: '03 · Bala & Dasha',
    title: 'Shadbala, Ashtakavarga & Yoga Vichara',
    summary: 'Evaluates 6-fold Virupas, 337-bindu Sarvashtakavarga, 12 classical Yogas with Kuja Dosha Bhanga checks, and 120-Varsha Vimshottari cycles.',
    icon: Layers,
  },
  {
    code: '04 · Phalita & Patrika',
    title: 'Shastra Pramana & Janma Patrika',
    summary: 'Chart reading and PDF',
    icon: BookOpen,
  },
] as const;

const sources = [
  {
    title: 'Brihat Parashara Hora Shastra',
    author: 'Maharshi Parashara',
    scope: 'Shodasha Varga, Panchadha Maitri, Shadbala, 337-bindu Ashtakavarga, Vimshottari Dasha & Kuja Dosha Bhanga',
  },
  {
    title: 'Brihat Jataka',
    author: 'Acharya Varahamihira',
    scope: 'Rashi Tatva (Tattwa balance), Graha Avastha, Budhaditya combustion orb & Lagna temperament',
  },
  {
    title: 'Phaladeepika',
    author: 'Mantreshwara',
    scope: 'Gaja Kesari, Vipareeta Raja Yoga, Neecha Bhanga Raja Yoga & Dasha Phala principles',
  },
  {
    title: 'Vedanga Jyotisha & Drik Ganita',
    author: 'Chitra Paksha Nirayana',
    scope: 'Suryodaya Vara, Tithi, 27 Nakshatras, 108 Namakarana Aksharas, Nitya Yoga & Karana',
  },
] as const;

export function ChartGuide() {
  const { t, language } = useLanguage();
  return (
    <section id="chart-guide" aria-labelledby="chart-guide-title" className={styles.guide}>
      <div className={styles.intro}>
        <h2 id="chart-guide-title">{t('Shastra Ganita & Phalita Vibhaga')}</h2>
        <p>{t('Drik Ganita precision grounded in Arsha Jyotisha Granthas')}</p>
        <div className={styles.portrait}>
          <img
            src="/images/jyotisha-sage-hero.jpg"
            alt={t('Editorial ink-and-watercolor illustration of a Vedic Rishi examining a Jyotisha Shastra manuscript scroll and brass armillary sphere')}
            width={1200}
            height={896}
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>
      <ol className={styles.topics}>
        {highlights.map(({ code, title, summary, icon: Icon }) => (
          <li key={code}>
            <div className={styles.kicker}>
              <Icon size={18} strokeWidth={1.55} aria-hidden="true" />
              {language === 'en' ? code : t(code)}
            </div>
            <h3>{t(title)}</h3>
            <p>{t(summary)}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ClassicalSources() {
  const { t } = useLanguage();
  return (
    <section id="sources" aria-labelledby="sources-title" className={styles.sources}>
      <div className={styles.intro}>
        <h2 id="sources-title">{t('Mula Jyotisha Granthas (Classical Vedic Sources)')}</h2>
        <p>{t('Primary Sanskrit treatises referenced by this engine')}</p>
      </div>
      <div className={styles.texts}>
        {sources.map(({ title, author, scope }, index) => (
          <details key={title} open={index === 0}>
            <summary>
              <span>
                <span className={styles.textTitle}>{t(title)}</span>
                <span className={styles.author}>{t(author)}</span>
              </span>
              <ChevronDown size={20} strokeWidth={1.6} aria-hidden="true" />
            </summary>
            <p>{t(scope)}</p>
          </details>
        ))}
      </div>
      <div className={styles.note}>
        <ShieldCheck size={20} strokeWidth={1.6} aria-hidden="true" />
        <p>{t('Ganita Niyama settings (Ayanamsha, Rahu–Ketu, Bhava Paddhati, and Dasha Varsha) are preserved per Kundali alongside Bala-Suraksha (minor-safe) Shastra framing below age 18.')}</p>
      </div>
    </section>
  );
}
