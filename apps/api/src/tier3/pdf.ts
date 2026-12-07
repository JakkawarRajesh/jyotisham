import PDFDocument from 'pdfkit';
import {
  RASHIS,
  getNamakaranaNameSuggestions,
  type ChartSnapshot,
  type PhalitaReport,
  type SevenPlanetName,
} from '@jyotisham/contracts';

function formatDeg(deg: number): string {
  const d = Math.floor(deg);
  const mFloat = (deg - d) * 60;
  const m = Math.floor(mFloat);
  const s = Math.round((mFloat - m) * 60);
  return `${String(d).padStart(2, '0')}°${String(m).padStart(2, '0')}'${String(s).padStart(2, '0')}"`;
}

const SHORT_PLANET: Record<string, string> = {
  Lagna: 'Asc',
  Sun: 'Su',
  Moon: 'Mo',
  Mars: 'Ma',
  Mercury: 'Me',
  Jupiter: 'Ju',
  Venus: 'Ve',
  Saturn: 'Sa',
  Rahu: 'Ra',
  Ketu: 'Ke',
};

const SOUTH_GRID: Record<number, { col: number; row: number }> = {
  12: { col: 0, row: 0 },
  1: { col: 1, row: 0 },
  2: { col: 2, row: 0 },
  3: { col: 3, row: 0 },
  4: { col: 3, row: 1 },
  5: { col: 3, row: 2 },
  6: { col: 3, row: 3 },
  7: { col: 2, row: 3 },
  8: { col: 1, row: 3 },
  9: { col: 0, row: 3 },
  10: { col: 0, row: 2 },
  11: { col: 0, row: 1 },
};

function drawSouthIndianChart(
  doc: PDFKit.PDFDocument,
  snapshot: ChartSnapshot,
  originX: number,
  originY: number,
  size: number,
): void {
  const cell = size / 4;

  doc.save();
  doc.lineWidth(0.75).strokeColor('#5e554a');
  doc.rect(originX, originY, size, size).stroke();

  for (const rashi of RASHIS) {
    const pos = SOUTH_GRID[rashi.index];
    const x = originX + pos.col * cell;
    const y = originY + pos.row * cell;
    const isLagna = rashi.index === snapshot.lagna.rashiIndex;

    doc.rect(x, y, cell, cell).stroke();
    if (isLagna) {
      doc
        .save()
        .strokeColor('#9a3412')
        .lineWidth(1)
        .moveTo(x, y + 10)
        .lineTo(x + 10, y)
        .stroke()
        .restore();
    }

    doc
      .fontSize(6.5)
      .fillColor('#7b7266')
      .text(rashi.sanskritName, x + (isLagna ? 11 : 4), y + 3, { width: cell - 14 });

    const occupants = (snapshot.vargas.D1[rashi.index] ?? []).map(
      (p) => SHORT_PLANET[p] ?? p.slice(0, 2),
    );
    if (occupants.length > 0) {
      doc
        .fontSize(7.5)
        .fillColor('#1f1b16')
        .text(occupants.join(' '), x + 4, y + 16, { width: cell - 8 });
    }
  }

  // Center label
  doc
    .fontSize(9)
    .fillColor('#1f1b16')
    .text('Rashi Chakra (D1)', originX + cell, originY + cell + 28, {
      width: cell * 2,
      align: 'center',
    });
  doc
    .fontSize(7.5)
    .fillColor('#9a3412')
    .text(
      `${RASHIS[snapshot.lagna.rashiIndex - 1]?.sanskritName ?? snapshot.lagna.rashi} Lagna ${snapshot.lagna.degreeInRashi.toFixed(2)}°`,
      originX + cell,
      originY + cell + 42,
      { width: cell * 2, align: 'center' },
    );
  doc.restore();
}

export function renderJanmaPatrikaPdf(
  snapshot: ChartSnapshot,
  report: PhalitaReport,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 42,
      info: {
        Title: `Janma Patrika — ${snapshot.birthInput.fullName}`,
        Author: 'Jyotisha Shastram — Classical Hora Engine',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header
    doc.fontSize(19).fillColor('#1f1b16').text('JANMA PATRIKA', { align: 'center' });
    doc
      .fontSize(9.5)
      .fillColor('#5e554a')
      .text('Jyotisha Shastram · Brihat Hora & Janma Panchanga Record', { align: 'center' });
    doc.moveDown(0.7);

    // Metadata + South Indian Rashi Chart side-by-side
    const topY = doc.y;
    const chartSize = 168;
    const leftWidth = 325;
    const moon = snapshot.grahas.find((g) => g.planet === 'Moon');
    const moonRashi = moon ? RASHIS[moon.rashiIndex - 1] : undefined;
    const janmaRashi = snapshot.panchanga.janmaRashi ?? (moonRashi
      ? { name: moonRashi.englishName, sanskritName: moonRashi.sanskritName, index: moonRashi.index }
      : { name: snapshot.lagna.rashi, sanskritName: snapshot.lagna.rashi, index: snapshot.lagna.rashiIndex });
    const suggestedNames =
      snapshot.panchanga.suggestedNames && snapshot.panchanga.suggestedNames.length > 0
        ? snapshot.panchanga.suggestedNames
        : getNamakaranaNameSuggestions(snapshot.panchanga.birthPadaSyllable);

    doc
      .fontSize(11)
      .fillColor('#1f1b16')
      .text(`Vyavaharika Nama (Official): ${snapshot.birthInput.fullName}`, 42, topY, { width: leftWidth });
    if (snapshot.birthInput.janmaNama) {
      doc
        .fontSize(9.5)
        .fillColor('#9a3412')
        .text(`Janma Nama (Rashi Name): ${snapshot.birthInput.janmaNama}`, { width: leftWidth });
    }
    doc
      .fontSize(9)
      .fillColor('#443d35')
      .text(
        `Birth: ${snapshot.birthInput.birthDate} at ${snapshot.birthInput.birthTime} (${snapshot.birthInput.ianaTimezone})`,
        { width: leftWidth },
      )
      .text(
        `Place: ${snapshot.birthInput.placeName} (${snapshot.birthInput.latitude.toFixed(4)}°, ${snapshot.birthInput.longitude.toFixed(4)}°)`,
        { width: leftWidth },
      )
      .text(
        `Ganita Config: ${snapshot.config.ayanamsa} (${snapshot.ayanamsaValue.toFixed(4)}°) | ${snapshot.config.nodeType} Node | ${snapshot.config.houseSystem} | ${snapshot.config.dashaYearDays}d`,
        { width: leftWidth },
      )
      .text(
        `Suryodaya: ${snapshot.sunrise.slice(11, 19)} | Suryastamaya: ${snapshot.sunset.slice(11, 19)}`,
        { width: leftWidth },
      );

    doc.moveDown(0.5);
    doc.fontSize(10.5).fillColor('#9a3412').text('Janma Panchanga & Namakarana (108-Pada System)', { width: leftWidth });
    doc.moveDown(0.2);
    doc
      .fontSize(8.8)
      .fillColor('#1f1b16')
      .text(
        `Vara: ${snapshot.panchanga.vara.sanskritName} (${snapshot.panchanga.vara.name}) | Tithi: ${snapshot.panchanga.tithi.paksha} ${snapshot.panchanga.tithi.name} (#${snapshot.panchanga.tithi.number})`,
        { width: leftWidth },
      )
      .text(
        `Janma Rashi: ${janmaRashi.sanskritName} (${janmaRashi.name}) | Nakshatra: ${snapshot.panchanga.nakshatra.name} Pada ${snapshot.panchanga.nakshatra.pada} (${snapshot.panchanga.nakshatra.lord})`,
        { width: leftWidth },
      )
      .text(
        `Gana: ${snapshot.panchanga.nakshatra.gana} | Nadi: ${snapshot.panchanga.nakshatra.nadi} | Yoga: ${snapshot.panchanga.nityaYoga.name} | Karana: ${snapshot.panchanga.karana.name}`,
        { width: leftWidth },
      )
      .text(
        `Namakarana Aksharas: ${snapshot.panchanga.namakaranaSyllables.join(', ')} (Birth Pada: ${snapshot.panchanga.birthPadaSyllable})`,
        { width: leftWidth },
      )
      .text(
        `Sample Janma Names ("${snapshot.panchanga.birthPadaSyllable}"): ${suggestedNames.join(', ')}`,
        { width: leftWidth },
      )
      .fontSize(8)
      .fillColor('#5e554a')
      .text(
        `Sankalpam Note: Janma Nama uses the Moon (Manas) Nakshatra Pada syllable ("${snapshot.panchanga.birthPadaSyllable}") for temple pujas & Rashi recognition, distinct from everyday Vyavaharika Nama.`,
        { width: leftWidth },
      );

    drawSouthIndianChart(doc, snapshot, 385, topY, chartSize);

    doc.y = Math.max(doc.y, topY + chartSize + 10);
    doc.x = 42;
    doc.moveDown(0.4);

    // Graha Sthiti + Vargas
    doc.fontSize(11).fillColor('#9a3412').text('Graha Sthiti & Varga Placements (D1 / D9 / D10 / D24 / D7)');
    doc.moveDown(0.25);

    const findInVarga = (varga: Record<number, string[]>, planet: string): string => {
      for (let r = 1; r <= 12; r++) {
        if (varga[r]?.includes(planet)) {
          return RASHIS[r - 1].sanskritName.slice(0, 4);
        }
      }
      return '-';
    };

    doc
      .fontSize(8.3)
      .fillColor('#5e554a')
      .text(
        `Lagna: ${RASHIS[snapshot.lagna.rashiIndex - 1]?.sanskritName ?? snapshot.lagna.rashi} ${formatDeg(snapshot.lagna.degreeInRashi)} (${snapshot.lagna.nakshatra} P${snapshot.lagna.pada}) | D9:${findInVarga(snapshot.vargas.D9, 'Lagna')} D10:${findInVarga(snapshot.vargas.D10, 'Lagna')} D24:${findInVarga(snapshot.vargas.D24, 'Lagna')} D7:${findInVarga(snapshot.vargas.D7, 'Lagna')}`,
      );
    doc.moveDown(0.15);

    const sevenSet = new Set(['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn']);
    for (const g of snapshot.grahas) {
      const flags = [
        g.isRetrograde ? 'R' : '',
        g.isCombust ? 'C' : '',
        g.isVargottama ? 'V' : '',
      ]
        .filter(Boolean)
        .join(',');
      const shadbalaStr = sevenSet.has(g.planet)
        ? ` | ${snapshot.shadbala[g.planet as SevenPlanetName].totalRupas.toFixed(2)}R`
        : '';
      const rashiLabel = RASHIS[g.rashiIndex - 1]?.sanskritName ?? g.rashi;
      doc
        .fontSize(8.2)
        .fillColor('#1f1b16')
        .text(
          `${g.planet.padEnd(7)} | B${String(g.house).padStart(2, '0')} | ${rashiLabel.padEnd(10)} ${formatDeg(g.degreeInRashi)} | ${g.nakshatra.slice(0, 11).padEnd(11)} P${g.pada} | ${g.dignity}${flags ? ` [${flags}]` : ''} | D9:${findInVarga(snapshot.vargas.D9, g.planet)} D10:${findInVarga(snapshot.vargas.D10, g.planet)}${shadbalaStr}`,
        );
    }

    doc.moveDown(0.6);

    // Vimshottari Mahadasha
    doc.fontSize(11).fillColor('#9a3412').text('Vimshottari Mahadasha Cycle');
    doc.moveDown(0.2);
    for (const md of snapshot.dashas) {
      doc
        .fontSize(8.2)
        .fillColor('#1f1b16')
        .text(
          `${md.lord.padEnd(8)} : ${md.startDate.slice(0, 10)}  to  ${md.endDate.slice(0, 10)}  (${md.durationYears.toFixed(2)} yrs)`,
        );
    }

    doc.moveDown(0.6);

    // Yogas & Doshas
    doc.fontSize(11).fillColor('#9a3412').text('Classical Yoga & Dosha Evaluation');
    doc.moveDown(0.2);
    const pdfYogas = snapshot.isMinor
      ? snapshot.yogas.filter((y) => y.id !== 'dosha-kuja')
      : snapshot.yogas;
    for (const y of pdfYogas) {
      doc
        .fontSize(8.4)
        .fillColor('#1f1b16')
        .text(`• ${y.name} [${y.classicalSource}]: ${y.description ?? ''}`);
    }

    doc.addPage();
    doc.fontSize(13.5).fillColor('#9a3412').text('Shastra Phalita Vivechana (Life Blueprint)');
    doc.moveDown(0.25);
    doc.fontSize(8.2).fillColor('#5e554a').text(report.disclaimer);
    doc.moveDown(0.5);

    for (const section of report.sections) {
      doc.fontSize(10.5).fillColor('#1f1b16').text(section.title);
      doc.moveDown(0.15);
      for (const para of section.paragraphs) {
        doc.fontSize(8.8).fillColor('#2b2620').text(para.text, { align: 'left' });
        if (para.citations.length > 0) {
          doc
            .fontSize(7.5)
            .fillColor('#7b7266')
            .text(`Citations: ${para.citations.map((c) => `[${c.label}]`).join(' ')}`);
        }
        doc.moveDown(0.35);
      }
      doc.moveDown(0.25);
    }

    doc.end();
  });
}
