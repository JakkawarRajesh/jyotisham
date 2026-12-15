import type { Metadata } from 'next';
import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/newsreader';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/cormorant-garamond';
import '@fontsource-variable/cormorant-garamond/wght-italic.css';
import { LanguageProvider } from '../i18n';
import './globals.css';

export const metadata: Metadata = {
  title: 'Jyotisham — Vedic Astrology & Birth Chart (Janma Kundali)',
  description:
    'Sidereal Vedic astrology workbench with planetary ephemeris, Panchanga, divisional charts, Shadbala, Ashtakavarga, Vimshottari/Ashtottari Dasha, Gochara, Kundali Milan, and Muhurtha.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
    >
      <body
        className="bg-parchment-page font-sans text-parchment-ink antialiased selection:bg-[#9a3412]/15 selection:text-parchment-ink"
        suppressHydrationWarning
      >
        <svg width="0" height="0" aria-hidden="true" className="absolute">
          <defs>
            <filter id="rashi-cutout" colorInterpolationFilters="sRGB">
              <feComponentTransfer><feFuncA type="linear" slope="5" intercept="-3" /></feComponentTransfer>
            </filter>
          </defs>
        </svg>
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
