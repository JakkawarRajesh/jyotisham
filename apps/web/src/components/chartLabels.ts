import type { AppLanguage } from '../i18n';

// Compact labels shared by the chart cells, sky wheel, legends and data tables.
export const chartLabels = {
  en: { retrograde: 'R', combust: 'C', vargottama: 'V', day: 'd', pada: 'P' },
  hi: { retrograde: 'व', combust: 'अ', vargottama: 'वर्ग', day: 'दिन', pada: 'पाद ' },
  te: { retrograde: 'వ', combust: 'అ', vargottama: 'వర్గ', day: 'రోజు', pada: 'పాదం ' },
  sa: { retrograde: 'व', combust: 'अ', vargottama: 'वर्ग', day: 'दिनम्', pada: 'पादः ' },
} as const satisfies Record<AppLanguage, Record<string, string>>;

// Keep the astronomical names and render them in the reader's script.
const starNames: Record<string, [devanagari: string, telugu: string, sanskrit?: string]> = {
  'Sheratan & Hamal': ['शेराटन, हमल', 'షెరాటన్, హమల్'],
  '41 Arietis': ['41 एरियेटिस', '41 ఏరియేటిస్'],
  'Alcyone (6 Stars)': ['अल्सियोनी, छह तारे', 'అల్సియోనీ, ఆరు తారలు', 'अल्सियोनी, षट् ताराः'],
  Aldebaran: ['एल्डेबरन', 'ఆల్డెబరాన్'],
  'Meissa Triad': ['मेइसा त्रय', 'మెయిస్సా త్రయం', 'मेइसा त्रयम्'],
  Betelgeuse: ['बेटेलजूस', 'బెటెల్జ్యూస్'],
  'Castor & Pollux': ['कैस्टर, पोलक्स', 'కాస్టర్, పోలక్స్'],
  'Delta Cancri': ['डेल्टा कैंक्री', 'డెల్టా కాంక్రీ'],
  'Hydra Ring': ['हाइड्रा वलय', 'హైడ్రా వలయం', 'हाइड्रा वलयम्'],
  Regulus: ['रेगुलस', 'రెగ్యులస్'],
  'Zosma & Chertan': ['ज़ोस्मा, चेर्टान', 'జోస్మా, చెర్టాన్'],
  Denebola: ['डेनेबोला', 'డెనెబోలా'],
  'Corvus Quintet': ['कॉर्वस के पाँच तारे', 'కోర్వస్‌లోని ఐదు తారలు', 'कॉर्वस तारापञ्चकम्'],
  Spica: ['स्पाइका', 'స్పైకా'],
  Arcturus: ['आर्कटूरस', 'ఆర్క్టూరస్'],
  Zubenelgenubi: ['ज़ुबेन एलजेनूबी', 'జుబెన్ ఎల్జెనూబీ'],
  Dschubba: ['जुब्बा', 'జుబ్బా'],
  Antares: ['ऐंटेरेस', 'అంటారెస్'],
  'Shaula & Lesath': ['शौला, लेसथ', 'షౌలా, లెసత్'],
  'Kaus Australis': ['काउस ऑस्ट्रालिस', 'కాస్ ఆస్ట్రాలిస్'],
  Nunki: ['नुनकी', 'నుంకీ'],
  Altair: ['अल्टेयर', 'ఆల్టెయిర్'],
  'Delphinus Diamond': ['डेल्फ़िनस हीरक', 'డెల్ఫినస్ వజ్రం', 'डेल्फिनस हीरकम्'],
  Sadalachbia: ['सदालखबिया', 'సదాలఖ్బియా'],
  'Markab & Scheat': ['मरकब, शियाट', 'మర్కబ్, షియాట్'],
  'Algenib & Alpheratz': ['अल्जेनिब, अल्फ़ेराट्ज़', 'అల్జెనిబ్, ఆల్ఫెరాట్జ్'],
  'Zeta Piscium': ['ज़ीटा पिस्कियम', 'జీటా పిస్కియం'],
};

export function localStarName(name: string, language: AppLanguage): string {
  const entry = starNames[name];
  if (language === 'en' || !entry) return name;
  const [devanagari, telugu, sanskrit] = entry;
  if (language === 'te') return telugu;
  return language === 'sa' ? sanskrit ?? devanagari : devanagari;
}
