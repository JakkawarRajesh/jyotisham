import type { Metadata } from 'next';
import { Instrument_Sans, Newsreader, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const instrument = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-instrument',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-newsreader',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains',
});

export const metadata: Metadata = {
  title: 'Jyotisha Shastram — Brihat Hora & Janma Kundali',
  description:
    'Classical Vedic Hora and Janma Panchanga workbench with Sidereal Graha Sthiti, Shodasha Varga Kundali, Shadbala, Ashtakavarga, Vimshottari Dasha, and BPHS-cited Phalita.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrument.variable} ${newsreader.variable} ${jetbrains.variable}`}
    >
      <body className="bg-parchment-page font-sans text-parchment-ink antialiased selection:bg-[#9a3412]/15 selection:text-parchment-ink">
        {children}
      </body>
    </html>
  );
}
