// The engraved dial is shared by WebGL and the static fallback.
const repeat = (n: number, body: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => `<g transform="rotate(${i * 360 / n})">${body(i)}</g>`).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1800" viewBox="-500 -500 1000 1000">
<defs>
  <linearGradient id="gold" x2="75%" y2="95%">
    <stop stop-color="#bd6e28"/><stop offset=".24" stop-color="#fff2b2"/>
    <stop offset=".46" stop-color="#d78b32"/><stop offset=".67" stop-color="#ffe499"/>
    <stop offset=".9" stop-color="#b96625"/><stop offset="1" stop-color="#ffda87"/>
  </linearGradient>
  <radialGradient id="sky">
    <stop stop-color="#ffc14e"/><stop offset=".37" stop-color="#df650e" stop-opacity=".38"/>
    <stop offset=".66" stop-color="#170f23" stop-opacity=".65"/>
    <stop offset=".74" stop-color="#120e1d" stop-opacity=".92"/>
    <stop offset=".86" stop-color="#252032" stop-opacity=".9"/>
    <stop offset="1" stop-color="#0d0e20" stop-opacity=".94"/>
  </radialGradient>
  <radialGradient id="gem"><stop stop-color="#fff"/><stop offset=".25" stop-color="#ffdd7a"/><stop offset="1" stop-color="#ca580b" stop-opacity="0"/></radialGradient>
</defs>
<circle r="464" fill="url(#sky)"/>
<g stroke="url(#gold)" fill="none">
${[231,237,303,310,319,326,417,424,454,462,469,490].map((r,i)=>`<circle r="${r}" stroke-width="${[1,2,1,4,2,1,1,4,2,5,1,1][i]}"/>`).join('')}
</g>
<g stroke="#ffc975" fill="none">
${repeat(360, i => `<path d="M0 -451v${i%5 ? 10 : 21}" stroke-width="${i%5 ? 1.1 : 2.6}"/>`)}
<circle r="316" stroke-width="3" stroke-dasharray="1.8 4.4"/>
<circle r="476" stroke-width="3" stroke-dasharray="1.8 8.58"/>
<circle r="243" stroke-width="3" stroke-dasharray="1.5 5.57"/>
${repeat(36, () => `<path d="M0 -160 Q-45 -246 0 -299 Q45 -246 0 -160 M0 -222Q-22 -250 0 -285Q22 -250 0 -222" stroke-opacity=".74" stroke-width="1.5"/>
<path d="M0 -278L4 -263L0 -249L-4 -263Z" fill="#eda848" stroke="none"/>`)}
${repeat(72, i => `<path d="M0 -106V-${i%2 ? 225 : 245}" stroke-opacity=".5"/>`)}
${repeat(12, ()=>`<g transform="rotate(15)">
<path d="M0 -326V-425M-4 -326L0 -351L4 -326M-4 -417L0 -392L4 -417" stroke-width="2"/>
<path d="M0 -390L5 -374L0 -358L-5 -374Z" fill="#f5b457"/>
<circle cy="-461" r="9" fill="#3c2012" stroke-width="2"/><circle cy="-461" r="5" fill="#ffe09a"/>
</g>
<path d="M-11 -481L0 -498L11 -481L0 -465Z" fill="#e59a43"/><circle cy="-482" r="4" fill="white"/>`)}
</g>
${repeat(4,()=>`<circle cy="-472" r="28" fill="url(#gem)"/><path d="M0 -431L3 -469L32 -472L3 -475L0 -500L-3 -475L-32 -472L-3 -469Z" fill="#fff8cf"/>`)}
</svg>`;

export const dialUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
