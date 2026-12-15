'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, ArrowUp, ArrowUpRight, BookOpen, CalendarDays, ChevronDown, Eye,
  Globe2, Heart, Menu, Orbit, Pause, Play, ShieldCheck, Sparkles, X,
} from 'lucide-react';
import { APP_LANGUAGES, useLanguage } from '../../i18n';
import type { ChartListItem } from '../../lib/api';
import { NAKSHATRA_STARS, RASHI_TRADITIONS, RashiEmblem, renderRashiPaths } from '../VedicSymbols';
import { copy } from './copy';
import { guide } from './guide';
import { dialUrl } from './dial';
import styles from './Landing.module.css';

export type Destination = 'KUNDALI' | 'GOCHARA' | 'MILAN' | 'MUHURTHA' | 'SAMPLE' | { savedId: string };
type Orrery = Awaited<ReturnType<typeof import('./orrery').buildOrrery>>;

export function Lotus() {
  return <svg viewBox="-32 -32 64 64" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
    {Array.from({ length: 12 }, (_, i) =>
      <g key={i} transform={`rotate(${i * 30})`}>
        <path d="M0 -8Q-10 -16 0 -28Q10 -16 0 -8Z" />
        <path d="M0 -12L0 -22M-4 -15L0 -9L4 -15" />
        <circle cy="-30" r=".9" fill="currentColor" />
      </g>)}
    <circle r="10" /><circle r="7" />
    <path d="M0 -6L1.7 -1.7L6 0L1.7 1.7L0 6L-1.7 1.7L-6 0L-1.7 -1.7Z" fill="currentColor" />
  </svg>;
}

function CelestialWheel() {
  const { language } = useLanguage();
  const t = copy[language];
  const canvas = useRef<HTMLCanvasElement>(null);
  const model = useRef<Orrery | null>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const target = canvas.current!;
    let disposed = false;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const reset = () => setPaused(motion.matches);
    reset();
    motion.addEventListener('change', reset);
    const fallback = () => setReady(false);
    target.addEventListener('webglcontextlost', fallback);
    target.addEventListener('webglcontextrestored', restore);
    function restore() { if (model.current) setReady(true); }
    if (target.getContext('webgl2', { alpha: true, antialias: true })) {
      import('./orrery').then(async ({ buildOrrery }) => {
        if (disposed) return;
        const view = await buildOrrery(target);
        if (disposed) return view.dispose();
        model.current = view;
        setReady(true);
      }).catch(fallback);
    }
    return () => {
      disposed = true;
      motion.removeEventListener('change', reset);
      target.removeEventListener('webglcontextlost', fallback);
      target.removeEventListener('webglcontextrestored', restore);
      model.current?.dispose();
      model.current = null;
    };
  }, []);
  useEffect(() => { model.current?.setPaused(paused); }, [ready, paused]);

  return <>
    <figure className={styles.stage} aria-label={t.wheel}>
      {!ready && <div className={styles.fallback} aria-hidden="true">
        <img src={dialUrl} alt="" />
        <img src="/images/surya.webp" alt="" />
        <svg className={styles.figures} viewBox="-500 -500 1000 1000">
          {RASHI_TRADITIONS.map(({ index }, i) =>
            <g key={index} transform={`rotate(${i * 30}) translate(0 -372) rotate(${-i * 30}) scale(3.65) translate(-12 -12)`}>
              {renderRashiPaths(index)}
            </g>)}
        </svg>
        <i /><i /><i /><i />
      </div>}
      <canvas ref={canvas} aria-hidden="true" data-ready={ready} title={ready ? t.rotate : undefined} />
    </figure>
    {ready && <button className={styles.motion} aria-label={paused ? t.play : t.pause}
      title={paused ? t.play : t.pause} onClick={() => setPaused(!paused)}>
      {paused ? <Play size={15} fill="currentColor" /> : <Pause size={15} fill="currentColor" />}
    </button>}
  </>;
}

function RashiGuide() {
  const { language, tRashi, tPlanet, tNakshatra, tElement } = useLanguage();
  const t = copy[language];
  const [index, select] = useState(1);
  const sign = RASHI_TRADITIONS[index - 1];
  // Each sign spans nine padas, each nakshatra four.
  const stars = NAKSHATRA_STARS.slice(Math.floor((index - 1) * 9 / 4), Math.ceil(index * 9 / 4));
  return <section className={styles.section} id="rashis">
    <div className={styles.eyebrow}>{t.rashiLabel}</div>
    <h2>{t.rashiTitle}</h2>
    <div className={styles.zodiac}>
      {RASHI_TRADITIONS.map(({ index: id }) =>
        <button key={id} onClick={() => select(id)} aria-pressed={index === id}>
          <RashiEmblem rashi={id} size={59} />
          {tRashi(id).primary}
        </button>)}
    </div>
    <div className={styles.reading} aria-live="polite">
      <div><span>{tRashi(index).full}</span>{tRashi(index).emblem}</div>
      <div><span>{t.ruler}</span>{tPlanet(sign.ruler)}</div>
      <div><span>{t.element}</span>{tElement(sign.tattva).label}</div>
      <div><span>{t.stars}</span>{stars.map(star => tNakshatra(star.name)).join(' · ')}</div>
    </div>
    <div className={styles.source}>
      {(index - 1) * 30}° – {index * 30}°　·　
      <a href="https://www.siva.sh/brihat-jataka/1/5" target="_blank" rel="noreferrer">Brihat Jataka 1.5 <ArrowUpRight size={14} /></a>
    </div>
  </section>;
}

interface LandingProps {
  enter: (destination: Destination) => void;
  savedCharts: ChartListItem[];
}

export function Landing({ enter, savedCharts }: LandingProps) {
  const { language, setLanguage, t: tr, tRashi } = useLanguage();
  const library = useRef<HTMLDialogElement>(null);
  const t = copy[language];
  const info = guide[language];
  const [open, setOpen] = useState(false);
  const features = [
    ['KUNDALI', t.chart, Sparkles],
    ['MILAN', t.milan, Heart],
    ['GOCHARA', t.gochara, Orbit],
    ['MUHURTHA', t.muhurtha, CalendarDays],
  ] as const;
  return <main className={styles.landing} lang={language}>
    <section className={styles.hero} id="home">
      <header className={styles.header} onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
        <a href="#home" className={styles.logo} onClick={() => setOpen(false)}><Lotus />{t.brand}</a>
        <nav id="landing-menu" aria-label={t.nav} data-open={open} onClick={() => setOpen(false)}>
          <a href="#home" aria-current="page">{t.home}</a>
          <a href="#explore">{t.tools}</a>
          <a href="#rashis">{t.signs}</a>
          <button onClick={() => enter('MILAN')}>{t.milan}</button>
        </nav>
        <div className={styles.actions}>
          <label>
            <Globe2 size={17} />
            <span>{APP_LANGUAGES.find(item => item.code === language)?.label}</span>
            <ChevronDown size={14} />
            <select value={language} aria-label={t.language} onChange={e => {
              const choice = APP_LANGUAGES.find(item => item.code === e.target.value);
              if (choice) setLanguage(choice.code);
            }}>
              {APP_LANGUAGES.map(item => <option value={item.code} key={item.code}>{item.label}</option>)}
            </select>
          </label>
          <button className={styles.saved} onClick={() => {
            setOpen(false);
            library.current?.showModal();
          }} aria-label={t.saved} aria-haspopup="dialog">
            <BookOpen size={17} /><span>{t.saved}</span>
          </button>
          <button className={styles.menu} aria-controls="landing-menu" aria-expanded={open}
            aria-label={open ? t.close : t.open} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <dialog className={styles.library} ref={library} aria-labelledby="library-title">
        <div className={styles.libraryTitle}>
          <h2 id="library-title">{t.saved}</h2>
          <button onClick={() => library.current?.close()} aria-label={t.closeDialog}><X size={20} /></button>
        </div>
        {savedCharts.length === 0 && <p>{tr('No saved snapshots yet')}</p>}
        {savedCharts.map(item =>
          <button key={item.id} className={styles.entry} onClick={() => enter({ savedId: item.id })}>
            <RashiEmblem rashi={item.lagnaRashi} size={30} />
            <span>{item.fullName}<small>{item.birthDate} · {tRashi(item.lagnaRashi).full}</small></span>
            <ArrowUpRight size={18} />
          </button>)}
        <button className={styles.saved} onClick={() => enter('KUNDALI')}>{t.newChart}<ArrowRight size={16} /></button>
      </dialog>
      <div className={styles.content}>
        <div className={styles.intro}>
          <div className={styles.eyebrow}>{t.eyebrow}</div>
          <h1>{t.headline}<em>{t.emphasis}</em></h1>
          <p>{t.intro}</p>
          <div className={styles.ctas}>
            <button className={styles.primary} onClick={() => enter('KUNDALI')}>{t.start}<ArrowRight size={19} /></button>
            <button className={styles.secondary} onClick={() => enter('SAMPLE')}><Eye size={19} />{t.sample}</button>
          </div>
          <a href="#privacy" className={styles.notice}>
            <ShieldCheck size={17} />{info.privacyLink}<ArrowUpRight size={14} />
          </a>
        </div>
        <CelestialWheel />
      </div>
      <a href="#explore" className={styles.scroll}>{t.scroll}<ChevronDown size={19} /></a>
    </section>
    <section id="explore" className={styles.section}>
      <div className={styles.eyebrow}>{t.featuresLabel}</div>
      <h2>{t.features}</h2>
      <nav className={styles.features} aria-label={t.featuresLabel}>
        {features.map(([key, title, Icon]) =>
          <a key={key} href={`#${key.toLowerCase()}`}><Icon size={18} />{title}</a>)}
      </nav>
      {features.map(([key, title], index) => {
        const detail = info.sections[index];
        return <article className={styles.tool} key={key} id={key.toLowerCase()}>
          <div className={styles.engraving} aria-hidden="true" />
          <div>
            <span className={styles.kicker}>0{index + 1}　/　{detail.label}</span>
            <h3>{title}</h3>
            <p>{detail.description}</p>
            <ul>{detail.points.map(point => <li key={point}>{point}</li>)}</ul>
            <button className={styles.saved} onClick={() => enter(key)}>{detail.action}<ArrowRight size={17} /></button>
          </div>
        </article>;
      })}
    </section>
    <section className={styles.privacy} id="privacy">
      <ShieldCheck size={42} strokeWidth={1.4} />
      <h2>{info.privacyTitle}</h2>
      <p>{info.privacyBody}</p>
      <p>{info.privacyExtra}</p>
    </section>
    <RashiGuide />
    <footer className={styles.footer}>
      <a href="#home" className={styles.logo}><Lotus />{t.brand}</a>
      <a href="#home">{t.back}<ArrowUp size={16} /></a>
    </footer>
  </main>;
}
