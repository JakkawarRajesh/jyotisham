import type { AppLanguage } from './i18n';

export interface RashiTranslation {
  index: number;
  english: string;
  sanskritRoman: string;
  primary: Record<AppLanguage, string>;
  full: Record<AppLanguage, string>;
  short: Record<AppLanguage, string>;
  emblem: Record<AppLanguage, string>;
}

const PLANET_NAMES: Record<string, Record<AppLanguage, string>> = {
  Sun: { en: 'Sun', hi: 'सूर्य', te: 'సూర్యుడు', sa: 'सूर्यः' },
  Moon: { en: 'Moon', hi: 'चन्द्र', te: 'చంద్రుడు', sa: 'चन्द्रः' },
  Mars: { en: 'Mars', hi: 'मंगल', te: 'కుజుడు', sa: 'मङ्गलः' },
  Mercury: { en: 'Mercury', hi: 'बुध', te: 'బుధుడు', sa: 'बुधः' },
  Jupiter: { en: 'Jupiter', hi: 'गुरु', te: 'గురువు', sa: 'गुरुः' },
  Venus: { en: 'Venus', hi: 'शुक्र', te: 'శుక్రుడు', sa: 'शुक्रः' },
  Saturn: { en: 'Saturn', hi: 'शनि', te: 'శని', sa: 'शनिः' },
  Rahu: { en: 'Rahu', hi: 'राहु', te: 'రాహువు', sa: 'राहुः' },
  Ketu: { en: 'Ketu', hi: 'केतु', te: 'కేతువు', sa: 'केतुः' },
  Lagna: { en: 'Lagna', hi: 'लग्न', te: 'లగ్నం', sa: 'लग्नम्' },
};

const PLANET_SHORT: Record<string, Record<AppLanguage, string>> = {
  Sun: { en: 'Su', hi: 'सू', te: 'సూ', sa: 'सू' },
  Moon: { en: 'Mo', hi: 'चं', te: 'చం', sa: 'चं' },
  Mars: { en: 'Ma', hi: 'मं', te: 'కు', sa: 'मं' },
  Mercury: { en: 'Me', hi: 'बु', te: 'బు', sa: 'बु' },
  Jupiter: { en: 'Ju', hi: 'गु', te: 'గు', sa: 'गु' },
  Venus: { en: 'Ve', hi: 'शु', te: 'శు', sa: 'शु' },
  Saturn: { en: 'Sa', hi: 'श', te: 'శ', sa: 'श' },
  Rahu: { en: 'Ra', hi: 'रा', te: 'రా', sa: 'रा' },
  Ketu: { en: 'Ke', hi: 'के', te: 'కే', sa: 'के' },
  Lagna: { en: 'Asc', hi: 'ल', te: 'ల', sa: 'ल' },
};

export const RASHI_TRANSLATIONS: RashiTranslation[] = [
  {
    index: 1,
    english: 'Aries',
    sanskritRoman: 'Mesha',
    primary: { en: 'Mesha', hi: 'मेष', te: 'మేషం', sa: 'मेषः' },
    full: { en: 'Mesha (Aries)', hi: 'मेष', te: 'మేషం', sa: 'मेषः' },
    short: { en: 'Mesh', hi: 'मेष', te: 'మేష', sa: 'मेष' },
    emblem: { en: 'Ram', hi: 'मेष', te: 'మేషం (పొట్టేలు)', sa: 'मेषः' },
  },
  {
    index: 2,
    english: 'Taurus',
    sanskritRoman: 'Vrishabha',
    primary: { en: 'Vrishabha', hi: 'वृषभ', te: 'వృషభం', sa: 'वृषभः' },
    full: { en: 'Vrishabha (Taurus)', hi: 'वृषभ', te: 'వృషభం', sa: 'वृषभः' },
    short: { en: 'Vris', hi: 'वृष', te: 'వృష', sa: 'वृष' },
    emblem: { en: 'Bull', hi: 'वृषभ', te: 'వృషభం (ఎద్దు)', sa: 'वृषभः' },
  },
  {
    index: 3,
    english: 'Gemini',
    sanskritRoman: 'Mithuna',
    primary: { en: 'Mithuna', hi: 'मिथुन', te: 'మిథునం', sa: 'मिथुनम्' },
    full: { en: 'Mithuna (Gemini)', hi: 'मिथुन', te: 'మిథునం', sa: 'मिथुनम्' },
    short: { en: 'Mith', hi: 'मिथु', te: 'మిథు', sa: 'मिथु' },
    emblem: {
      en: 'Couple (Veena & Mace)',
      hi: 'युगल (वीणा और गदा)',
      te: 'జంట (వీణ, గద)',
      sa: 'युगलम् (वीणा गदा च)',
    },
  },
  {
    index: 4,
    english: 'Cancer',
    sanskritRoman: 'Karka',
    primary: { en: 'Karka', hi: 'कर्क', te: 'కర్కాటకం', sa: 'कर्कटः' },
    full: { en: 'Karka (Cancer)', hi: 'कर्क', te: 'కర్కాటకం', sa: 'कर्कटः' },
    short: { en: 'Kark', hi: 'कर्क', te: 'కర్క', sa: 'कर्क' },
    emblem: { en: 'Crab', hi: 'कर्कट', te: 'ఎండ్రకాయ (కర్కాటకం)', sa: 'कर्कटः' },
  },
  {
    index: 5,
    english: 'Leo',
    sanskritRoman: 'Simha',
    primary: { en: 'Simha', hi: 'सिंह', te: 'సింహం', sa: 'सिंहः' },
    full: { en: 'Simha (Leo)', hi: 'सिंह', te: 'సింహం', sa: 'सिंहः' },
    short: { en: 'Simh', hi: 'सिंह', te: 'సింహ', sa: 'सिंह' },
    emblem: { en: 'Lion', hi: 'सिंह', te: 'సింహం', sa: 'सिंहः' },
  },
  {
    index: 6,
    english: 'Virgo',
    sanskritRoman: 'Kanya',
    primary: { en: 'Kanya', hi: 'कन्या', te: 'కన్య', sa: 'कन्या' },
    full: { en: 'Kanya (Virgo)', hi: 'कन्या', te: 'కన్య', sa: 'कन्या' },
    short: { en: 'Kany', hi: 'कन्या', te: 'కన్య', sa: 'कन्या' },
    emblem: {
      en: 'Maiden in a boat holding grain and a flame',
      hi: 'नाव में अन्न और अग्नि लिए कन्या',
      te: 'పడవలో ధాన్యం, అగ్ని పట్టుకున్న కన్య',
      sa: 'नौकायां सस्याग्निधारिणी कन्या',
    },
  },
  {
    index: 7,
    english: 'Libra',
    sanskritRoman: 'Tula',
    primary: { en: 'Tula', hi: 'तुला', te: 'తుల', sa: 'तुला' },
    full: { en: 'Tula (Libra)', hi: 'तुला', te: 'తుల', sa: 'तुला' },
    short: { en: 'Tula', hi: 'तुला', te: 'తుల', sa: 'तुला' },
    emblem: { en: 'Merchant holding scales', hi: 'तराजू लिए व्यापारी', te: 'త్రాసు పట్టుకున్న వ్యాపారి', sa: 'तुलाधरो वणिक्' },
  },
  {
    index: 8,
    english: 'Scorpio',
    sanskritRoman: 'Vrishchika',
    primary: { en: 'Vrishchika', hi: 'वृश्चिक', te: 'వృశ్చికం', sa: 'वृश्चिकः' },
    full: { en: 'Vrishchika (Scorpio)', hi: 'वृश्चिक', te: 'వృశ్చికం', sa: 'वृश्चिकः' },
    short: { en: 'Vrch', hi: 'वृश्चि', te: 'వృశ్చి', sa: 'वृश्चि' },
    emblem: { en: 'Scorpion', hi: 'वृश्चिक', te: 'తేలు (వృశ్చికం)', sa: 'वृश्चिकः' },
  },
  {
    index: 9,
    english: 'Sagittarius',
    sanskritRoman: 'Dhanu',
    primary: { en: 'Dhanu', hi: 'धनु', te: 'ధనుస్సు', sa: 'धनुः' },
    full: { en: 'Dhanu (Sagittarius)', hi: 'धनु', te: 'ధనుస్సు', sa: 'धनुः' },
    short: { en: 'Dhan', hi: 'धनु', te: 'ధను', sa: 'धनु' },
    emblem: {
      en: 'Archer with the lower body of a horse',
      hi: 'घोड़े के धड़ वाला धनुर्धर',
      te: 'గుర్రపు శరీరం కలిగిన విలుకాడు',
      sa: 'अश्वजघनो धनुर्धरः',
    },
  },
  {
    index: 10,
    english: 'Capricorn',
    sanskritRoman: 'Makara',
    primary: { en: 'Makara', hi: 'मकर', te: 'మకరం', sa: 'मकरः' },
    full: { en: 'Makara (Capricorn)', hi: 'मकर', te: 'మకరం', sa: 'मकरः' },
    short: { en: 'Maka', hi: 'मकर', te: 'మక', sa: 'मकर' },
    emblem: { en: 'Deer-faced Makara with a scaly tail', hi: 'हिरण के मुख और शल्कदार पूँछ वाला मकर', te: 'జింక ముఖం, పొలుసుల తోక గల మకరం', sa: 'मृगास्यो मकरः' },
  },
  {
    index: 11,
    english: 'Aquarius',
    sanskritRoman: 'Kumbha',
    primary: { en: 'Kumbha', hi: 'कुम्भ', te: 'కుంభం', sa: 'कुम्भः' },
    full: { en: 'Kumbha (Aquarius)', hi: 'कुम्भ', te: 'కుంభం', sa: 'कुम्भः' },
    short: { en: 'Kumb', hi: 'कुम्भ', te: 'కుంభ', sa: 'कुम्भ' },
    emblem: { en: 'Man carrying a water pot', hi: 'जल का घड़ा लिए पुरुष', te: 'నీటి కుండ మోస్తున్న వ్యక్తి', sa: 'जलघटधरो नरः' },
  },
  {
    index: 12,
    english: 'Pisces',
    sanskritRoman: 'Meena',
    primary: { en: 'Meena', hi: 'मीन', te: 'మీనం', sa: 'मीनः' },
    full: { en: 'Meena (Pisces)', hi: 'मीन', te: 'మీనం', sa: 'मीनः' },
    short: { en: 'Meen', hi: 'मीन', te: 'మీన', sa: 'मीन' },
    emblem: { en: 'Two fish swimming head to tail', hi: 'विपरीत दिशा में तैरती दो मछलियाँ', te: 'వ్యతిరేక దిశల్లో ఈదుతున్న రెండు చేపలు', sa: 'विपरीतदिशि मत्स्यौ' },
  },
];

const RASHI_BY_NAME = new Map<string, RashiTranslation>();
for (const r of RASHI_TRANSLATIONS) {
  RASHI_BY_NAME.set(r.english.toLowerCase(), r);
  RASHI_BY_NAME.set(r.sanskritRoman.toLowerCase(), r);
  RASHI_BY_NAME.set('cancer', RASHI_TRANSLATIONS[3]);
  RASHI_BY_NAME.set('karkata', RASHI_TRANSLATIONS[3]);
  RASHI_BY_NAME.set('dhanus', RASHI_TRANSLATIONS[8]);
}

const NAKSHATRAS_LIST: Array<{
  index: number;
  en: string;
  hi: string;
  te: string;
  sa: string;
  symbol: Record<AppLanguage, string>;
}> = [
  { index: 1, en: 'Ashwini', hi: 'अश्विनी', te: 'అశ్విని', sa: 'अश्विनी', symbol: { en: "Horse's Head", hi: 'अश्व मुख', te: 'అశ్వ ముఖం', sa: 'अश्वमुखम्' } },
  { index: 2, en: 'Bharani', hi: 'भरणी', te: 'భరణి', sa: 'भरणी', symbol: { en: 'Yoni (Vessel of Life)', hi: 'योनि / पात्र', te: 'యోని / జీవపాత్ర', sa: 'योनिः' } },
  { index: 3, en: 'Krittika', hi: 'कृत्तिका', te: 'కృత్తిక', sa: 'कृत्तिका', symbol: { en: 'Razor / Sacred Flame', hi: 'क्षुर / अग्निशिखा', te: 'కత్తి / అగ్నిశిఖ', sa: 'क्षुरः / अग्निशिखा' } },
  { index: 4, en: 'Rohini', hi: 'रोहिणी', te: 'రోహిణి', sa: 'रोहिणी', symbol: { en: 'Chariot / Banyan', hi: 'रथ / वटवृक्ष', te: 'రథం / మర్రిచెట్టు', sa: 'रथः / वटवृक्षः' } },
  { index: 5, en: 'Mrigashira', hi: 'मृगशिरा', te: 'మృగశిర', sa: 'मृगशिरा', symbol: { en: "Deer's Head", hi: 'मृग शिर', te: 'లేడి తల', sa: 'मृगशिरः' } },
  { index: 6, en: 'Ardra', hi: 'आर्द्रा', te: 'ఆరుద్ర', sa: 'आर्द्रा', symbol: { en: 'Teardrop / Diamond', hi: 'अश्रुबिन्दु / मणि', te: 'కన్నీటి బిందువు / వజ్రం', sa: 'अश्रुबिन्दुः / मणिः' } },
  { index: 7, en: 'Punarvasu', hi: 'पुनर्वसु', te: 'పునర్వసు', sa: 'पुनर्वसु', symbol: { en: 'Bow & Quiver', hi: 'धनुष और तूणीर', te: 'విల్లు, అమ్ములపొది', sa: 'धनुस्तूणीरः' } },
  { index: 8, en: 'Pushya', hi: 'पुष्य', te: 'పుష్యమి', sa: 'पुष्यः', symbol: { en: 'Lotus / Cow Udder', hi: 'कमल / गोधन', te: 'తామరపువ్వు / గోక్షీరం', sa: 'पद्मम् / गोधनम्' } },
  { index: 9, en: 'Ashlesha', hi: 'आश्लेषा', te: 'ఆశ్లేష', sa: 'आश्लेषा', symbol: { en: 'Coiled Serpent', hi: 'कुण्डलित सर्प', te: 'చుట్టుకున్న సర్పం', sa: 'कुण्डलितसर्पः' } },
  { index: 10, en: 'Magha', hi: 'मघा', te: 'మఖ', sa: 'मघा', symbol: { en: 'Royal Throne', hi: 'राजसिंहासन', te: 'రాజసింహాసనం', sa: 'राजसिंहासनम्' } },
  { index: 11, en: 'Purva Phalguni', hi: 'पूर्वा फाल्गुनी', te: 'పుబ్బ', sa: 'पूर्वफाल्गुनी', symbol: { en: 'Front Legs of Couch', hi: 'पर्यङ्क के पूर्व पाद', te: 'మంచం ముందు కాళ్లు', sa: 'पर्यङ्कपूर्वपादः' } },
  { index: 12, en: 'Uttara Phalguni', hi: 'उत्तरा फाल्गुनी', te: 'ఉత్తర', sa: 'उत्तरफाल्गुनी', symbol: { en: 'Rear Legs of Couch', hi: 'पर्यङ्क के उत्तर पाद', te: 'మంచం వెనుక కాళ్లు', sa: 'पर्यङ्कोत्तरपादः' } },
  { index: 13, en: 'Hasta', hi: 'हस्त', te: 'హస్త', sa: 'हस्तः', symbol: { en: 'Open Hand', hi: 'हस्त / पाणि', te: 'హస్తం (చేయి)', sa: 'हस्तः' } },
  { index: 14, en: 'Chitra', hi: 'चित्रा', te: 'చిత్త', sa: 'चित्रा', symbol: { en: 'Bright Jewel', hi: 'चमकता रत्न / मुक्ता', te: 'మెరిసే రత్నం', sa: 'रत्नम् / मुक्ता' } },
  { index: 15, en: 'Swati', hi: 'स्वाति', te: 'స్వాతి', sa: 'स्वातिः', symbol: { en: 'Young Shoot / Coral', hi: 'नया अंकुर / प्रवाल', te: 'లేత మొలక / పగడం', sa: 'प्रवालः / अङ्कुरः' } },
  { index: 16, en: 'Vishakha', hi: 'विशाखा', te: 'విశాఖ', sa: 'विशाखा', symbol: { en: 'Triumphal Arch', hi: 'तोरण द्वार', te: 'తోరణ ద్వారం', sa: 'तोरणम्' } },
  { index: 17, en: 'Anuradha', hi: 'अनुराधा', te: 'అనూరాధ', sa: 'अनुराधा', symbol: { en: 'Lotus / Staff', hi: 'कमल पुष्प', te: 'తామరపువ్వు', sa: 'कमलम्' } },
  { index: 18, en: 'Jyeshtha', hi: 'ज्येष्ठा', te: 'జ్యేష్ఠ', sa: 'ज्येष्ठा', symbol: { en: 'Circular Amulet / Umbrella', hi: 'कुण्डल / राजछत्र', te: 'కుండలం / రాజఛత్రం', sa: 'कुण्डलम् / छत्रम्' } },
  { index: 19, en: 'Mula', hi: 'मूल', te: 'मूल', sa: 'मूलम्', symbol: { en: 'Bunch of Roots', hi: 'जड़ों का गुच्छ', te: 'వేర్ల గుత్తి', sa: 'मूलबन्धः' } },
  { index: 20, en: 'Purva Ashadha', hi: 'पूर्वाषाढ़ा', te: 'పూర్వాషాఢ', sa: 'पूर्वाषाढा', symbol: { en: 'Fan / Elephant Tusk', hi: 'व्यजन / हाथीदाँत', te: 'వింజామర / ఏనుగు దంతం', sa: 'व्यजनम्' } },
  { index: 21, en: 'Uttara Ashadha', hi: 'उत्तराषाढ़ा', te: 'ఉత్తరాషాఢ', sa: 'उत्तराषाढा', symbol: { en: 'Elephant Tusk / Planks', hi: 'गजदन्त / विजय फलक', te: 'ఏనుగు దంతం / విజయ పలక', sa: 'गजदन्तः' } },
  { index: 22, en: 'Shravana', hi: 'श्रवण', te: 'శ్రవణం', sa: 'श्रवणः', symbol: { en: 'Ear / Three Footprints', hi: 'कर्ण / त्रिविक्रम पद', te: 'చెవి / మూడు అడుగులు', sa: 'श्रवणम् / पादत्रयम्' } },
  { index: 23, en: 'Dhanishta', hi: 'धनिष्ठा', te: 'ధనిష్ఠ', sa: 'धनिष्ठा', symbol: { en: 'Mridanga Drum', hi: 'मृदंग / डमरू', te: 'మృదంగం', sa: 'मृदङ्गः' } },
  { index: 24, en: 'Shatabhisha', hi: 'शतभिषा', te: 'శతభిషం', sa: 'शतभिषा', symbol: { en: 'Empty Circle / 100 Stars', hi: 'शून्य वृत्त / शत तारक', te: 'శూన్య వృత్తం / నూరు చుక్కలు', sa: 'वृत्तम् / शततारका' } },
  { index: 25, en: 'Purva Bhadrapada', hi: 'पूर्वाभाद्रपद', te: 'పూర్వాభాద్ర', sa: 'पूर्वभाद्रपदा', symbol: { en: 'Sword / Front Couch Legs', hi: 'खड्ग / दो अग्रपाद', te: 'ఖడ్గం / మంచం కాళ్లు', sa: 'खड्गः' } },
  { index: 26, en: 'Uttara Bhadrapada', hi: 'उत्तराभाद्रपद', te: 'ఉత్తరాభాద్ర', sa: 'उत्तरभाद्रपदा', symbol: { en: 'Twins / Back Couch Legs', hi: 'मञ्चपाद / अहिर्बुध्न्य', te: 'జంట / మంచం వెనుక కాళ్లు', sa: 'मञ्चपादः' } },
  { index: 27, en: 'Revati', hi: 'रेवती', te: 'రేవతి', sa: 'रेवती', symbol: { en: 'Pair of Fish / Drum', hi: 'युगल मीन / मृदंग', te: 'జంట చేపలు / మృదంగం', sa: 'युगलमीनः' } },
];

const NAK_BY_NAME = new Map<string, (typeof NAKSHATRAS_LIST)[number]>();
for (const n of NAKSHATRAS_LIST) {
  NAK_BY_NAME.set(n.en.toLowerCase(), n);
}

const TITHI_MAP: Record<string, Record<AppLanguage, string>> = {
  Pratipada: { en: 'Pratipada', hi: 'प्रतिपदा', te: 'పాడ్యమి', sa: 'प्रतिपदा' },
  Dwitiya: { en: 'Dwitiya', hi: 'द्वितीया', te: 'విదియ', sa: 'द्वितीया' },
  Tritiya: { en: 'Tritiya', hi: 'तृतीया', te: 'తదియ', sa: 'तृतीया' },
  Chaturthi: { en: 'Chaturthi', hi: 'चतुर्थी', te: 'చవితి', sa: 'चतुर्थी' },
  Panchami: { en: 'Panchami', hi: 'पञ्चमी', te: 'పంచమి', sa: 'पञ्चमी' },
  Shashthi: { en: 'Shashthi', hi: 'षष्ठी', te: 'షష్ఠి', sa: 'षष्ठी' },
  Saptami: { en: 'Saptami', hi: 'सप्तमी', te: 'సప్తమి', sa: 'सप्तमी' },
  Ashtami: { en: 'Ashtami', hi: 'अष्टमी', te: 'అష్టమి', sa: 'अष्टमी' },
  Navami: { en: 'Navami', hi: 'नवमी', te: 'నవమి', sa: 'नवमी' },
  Dashami: { en: 'Dashami', hi: 'दशमी', te: 'దశమి', sa: 'दशमी' },
  Ekadashi: { en: 'Ekadashi', hi: 'एकादशी', te: 'ఏకాదశి', sa: 'एकादशी' },
  Dwadashi: { en: 'Dwadashi', hi: 'द्वादशी', te: 'ద్వాదశి', sa: 'द्वादशी' },
  Trayodashi: { en: 'Trayodashi', hi: 'त्रयोदशी', te: 'త్రయోదశి', sa: 'त्रयोदशी' },
  Chaturdashi: { en: 'Chaturdashi', hi: 'चतुर्दशी', te: 'చతుర్దశి', sa: 'चतुर्दशी' },
  Purnima: { en: 'Purnima', hi: 'पूर्णिमा', te: 'పూర్ణిమ', sa: 'पूर्णिमा' },
  Amavasya: { en: 'Amavasya', hi: 'अमावस्या', te: 'అమావాస్య', sa: 'अमावास्या' },
};

const NITYA_YOGA_MAP: Record<string, Record<AppLanguage, string>> = {
  Vishkambha: { en: 'Vishkambha', hi: 'विष्कम्भ', te: 'విష్కంభం', sa: 'विष्कम्भः' },
  Priti: { en: 'Priti', hi: 'प्रीति', te: 'ప్రీతి', sa: 'प्रीतिः' },
  Ayushman: { en: 'Ayushman', hi: 'आयुष्मान्', te: 'ఆయుష్మాన్', sa: 'आयुष्मान्' },
  Saubhagya: { en: 'Saubhagya', hi: 'सौभाग्य', te: 'సౌభాగ్యం', sa: 'सौभाग्यम्' },
  Shobhana: { en: 'Shobhana', hi: 'शोभन', te: 'శోభనం', sa: 'शोभनम्' },
  Atiganda: { en: 'Atiganda', hi: 'अतिगण्ड', te: 'అతిగండం', sa: 'अतिगण्डः' },
  Sukarma: { en: 'Sukarma', hi: 'सुकर्मा', te: 'సుకర్మ', sa: 'सुकर्मा' },
  Dhriti: { en: 'Dhriti', hi: 'धृति', te: 'ధృతి', sa: 'धृतिः' },
  Shoola: { en: 'Shoola', hi: 'शूल', te: 'శూలం', sa: 'शूलम्' },
  Ganda: { en: 'Ganda', hi: 'गण्ड', te: 'గండం', sa: 'गण्डः' },
  Vriddhi: { en: 'Vriddhi', hi: 'वृद्धि', te: 'వృద్ధి', sa: 'वृद्धिः' },
  Dhruva: { en: 'Dhruva', hi: 'ध्रुव', te: 'ధ్రువం', sa: 'ध्रुवम्' },
  Vyaghata: { en: 'Vyaghata', hi: 'व्याघात', te: 'వ్యాఘాతం', sa: 'व्याघातः' },
  Harshana: { en: 'Harshana', hi: 'हर्षण', te: 'హర్షణం', sa: 'हर्षणम्' },
  Vajra: { en: 'Vajra', hi: 'वज्र', te: 'వజ్రం', sa: 'वज्रम्' },
  Siddhi: { en: 'Siddhi', hi: 'सिद्धि', te: 'సిద్ధి', sa: 'सिद्धिः' },
  Vyatipata: { en: 'Vyatipata', hi: 'व्यतीपात', te: 'వ్యతీపాతం', sa: 'व्यतीपातः' },
  Variyan: { en: 'Variyan', hi: 'वरीयान्', te: 'వరీయాన్', sa: 'वरीयान्' },
  Parigha: { en: 'Parigha', hi: 'परिघ', te: 'పరిఘం', sa: 'परिघः' },
  Shiva: { en: 'Shiva', hi: 'शिव', te: 'శివం', sa: 'शिवः' },
  Siddha: { en: 'Siddha', hi: 'सिद्ध', te: 'సిద్ధం', sa: 'सिद्धः' },
  Sadhya: { en: 'Sadhya', hi: 'साध्य', te: 'సాధ్యం', sa: 'साध्यः' },
  Shubha: { en: 'Shubha', hi: 'शुभ', te: 'శుభం', sa: 'शुभः' },
  Shukla: { en: 'Shukla', hi: 'शुक्ल', te: 'శుక్లం', sa: 'शुक्लः' },
  Brahma: { en: 'Brahma', hi: 'ब्रह्म', te: 'బ్రహ్మం', sa: 'ब्रह्म' },
  Indra: { en: 'Indra', hi: 'इन्द्र', te: 'ఇంద్రం', sa: 'इन्द्रः' },
  Vaidhriti: { en: 'Vaidhriti', hi: 'वैधृति', te: 'వైధృతి', sa: 'वैधृतिः' },
};

const KARANA_MAP: Record<string, Record<AppLanguage, string>> = {
  Bava: { en: 'Bava', hi: 'बव', te: 'బవ', sa: 'बवः' },
  Balava: { en: 'Balava', hi: 'बालव', te: 'బాలవ', sa: 'बालवः' },
  Kaulava: { en: 'Kaulava', hi: 'कौलव', te: 'కౌలవ', sa: 'कौलवः' },
  Taitila: { en: 'Taitila', hi: 'तैतिल', te: 'తైతుల', sa: 'तैतिलः' },
  Garaja: { en: 'Garaja', hi: 'गरज', te: 'గరజి', sa: 'गरजः' },
  Vanija: { en: 'Vanija', hi: 'वणिज', te: 'వణిజి', sa: 'वणिजः' },
  Vishti: { en: 'Vishti (Bhadra)', hi: 'विष्टि (भद्रा)', te: 'విష్టి (భద్ర)', sa: 'विष्टिः' },
  Shakuni: { en: 'Shakuni', hi: 'शकुनि', te: 'శకుని', sa: 'शकुनिः' },
  Chatushpada: { en: 'Chatushpada', hi: 'चतुष्पाद', te: 'చతుష్పాద', sa: 'चतुष्पादः' },
  Naga: { en: 'Naga', hi: 'नाग', te: 'నాగ', sa: 'नागः' },
  Kimstughna: { en: 'Kimstughna', hi: 'किंस्तुघ्न', te: 'కింస్తుఘ్న', sa: 'किंस्तुघ्नः' },
};

const VARA_MAP: Record<string, Record<AppLanguage, string>> = {
  Sunday: { en: 'Sunday (Ravivara)', hi: 'रविवार', te: 'ఆదివారం', sa: 'रविवासरः' },
  Monday: { en: 'Monday (Somavara)', hi: 'सोमवार', te: 'సోమవారం', sa: 'सोमवासरः' },
  Tuesday: { en: 'Tuesday (Mangalavara)', hi: 'मंगलवार', te: 'మంగళవారం', sa: 'मङ्गलवासरः' },
  Wednesday: { en: 'Wednesday (Budhavara)', hi: 'बुधवार', te: 'బుధవారం', sa: 'बुधवासरः' },
  Thursday: { en: 'Thursday (Guruvara)', hi: 'गुरुवार', te: 'గురువారం', sa: 'गुरुवासरः' },
  Friday: { en: 'Friday (Shukravara)', hi: 'शुक्रवार', te: 'శుక్రవారం', sa: 'शुक्रवासरः' },
  Saturday: { en: 'Saturday (Shanivara)', hi: 'शनिवार', te: 'శనివారం', sa: 'शनिवासरः' },
  Ravivara: { en: 'Sunday (Ravivara)', hi: 'रविवार', te: 'ఆదివారం', sa: 'रविवासरः' },
  Somavara: { en: 'Monday (Somavara)', hi: 'सोमवार', te: 'సోమవారం', sa: 'सोमवासरः' },
  Mangalavara: { en: 'Tuesday (Mangalavara)', hi: 'मंगलवार', te: 'మంగళవారం', sa: 'मङ्गलवासरः' },
  Budhavara: { en: 'Wednesday (Budhavara)', hi: 'बुधवार', te: 'బుధవారం', sa: 'बुधवासरः' },
  Guruvara: { en: 'Thursday (Guruvara)', hi: 'गुरुवार', te: 'గురువారం', sa: 'गुरुवासरः' },
  Shukravara: { en: 'Friday (Shukravara)', hi: 'शुक्रवार', te: 'శుక్రవారం', sa: 'शुक्रवासरः' },
  Shanivara: { en: 'Saturday (Shanivara)', hi: 'शनिवार', te: 'శనివారం', sa: 'शनिवासरः' },
  Sun: { en: 'Sunday (Ravivara)', hi: 'रविवार', te: 'ఆదివారం', sa: 'रविवासरः' },
  Moon: { en: 'Monday (Somavara)', hi: 'सोमवार', te: 'సోమవారం', sa: 'सोमवासरः' },
  Mars: { en: 'Tuesday (Mangalavara)', hi: 'मंगलवार', te: 'మంగళవారం', sa: 'मङ्गलवासरः' },
  Mercury: { en: 'Wednesday (Budhavara)', hi: 'बुधवार', te: 'బుధవారం', sa: 'बुधवासरः' },
  Jupiter: { en: 'Thursday (Guruvara)', hi: 'गुरुवार', te: 'గురువారం', sa: 'गुरुवासरः' },
  Venus: { en: 'Friday (Shukravara)', hi: 'शुक्रवार', te: 'శుక్రవారం', sa: 'शुक्रवासरः' },
  Saturn: { en: 'Saturday (Shanivara)', hi: 'शनिवार', te: 'శనివారం', sa: 'शनिवासरः' },
};

const DIGNITY_MAP: Record<string, Record<AppLanguage, string>> = {
  Exalted: { en: 'Exalted', hi: 'उच्च', te: 'ఉచ్చ', sa: 'उच्चः' },
  Moolatrikona: { en: 'Moolatrikona', hi: 'मूलत्रिकोण', te: 'మూలత్రికోణం', sa: 'मूलत्रिकोणम्' },
  Own: { en: 'Own Sign', hi: 'स्वक्षेत्री', te: 'స్వక్షేత్రం', sa: 'स्वक्षेत्री' },
  'Own Sign': { en: 'Own Sign', hi: 'स्वक्षेत्री', te: 'స్వక్షేత్రం', sa: 'स्वक्षेत्री' },
  'Great Friend': { en: 'Great Friend', hi: 'परम मित्र', te: 'పరమ మిత్రుడు', sa: 'परममित्रः' },
  Friend: { en: 'Friend', hi: 'मित्र', te: 'మిత్రుడు', sa: 'मित्रः' },
  Neutral: { en: 'Neutral', hi: 'सम', te: 'సముడు', sa: 'समः' },
  Enemy: { en: 'Enemy', hi: 'शत्रु', te: 'శత్రువు', sa: 'शत्रुः' },
  'Great Enemy': { en: 'Great Enemy', hi: 'परम शत्रु', te: 'పరమ శత్రువు', sa: 'परमशत्रुः' },
  Debilitated: { en: 'Debilitated', hi: 'नीच', te: 'నీచ', sa: 'नीचः' },
};

const MAITRI_SHORT: Record<string, Record<AppLanguage, string>> = {
  GF: { en: 'GF', hi: 'प.मि', te: 'ప.మి', sa: 'प.मि' },
  Fr: { en: 'Fr', hi: 'मि', te: 'మి', sa: 'मि' },
  Nu: { en: 'Nu', hi: 'सम', te: 'స', sa: 'स' },
  En: { en: 'En', hi: 'श', te: 'శ', sa: 'श' },
  GE: { en: 'GE', hi: 'प.श', te: 'ప.శ', sa: 'प.श' },
};

const ELEMENT_MAP: Record<string, { label: Record<AppLanguage, string>; short: Record<AppLanguage, string> }> = {
  Fire: {
    label: { en: 'Fire (Agni)', hi: 'अग्नि', te: 'అగ్ని', sa: 'अग्निः' },
    short: { en: 'Fire', hi: 'अग्नि', te: 'అగ్ని', sa: 'अग्नि' },
  },
  Earth: {
    label: { en: 'Earth (Prithvi)', hi: 'पृथ्वी', te: 'పృథ్వి (భూమి)', sa: 'पृथ्वी' },
    short: { en: 'Earth', hi: 'पृथ्वी', te: 'పృథ్వి', sa: 'पृथ्वी' },
  },
  Air: {
    label: { en: 'Air (Vayu)', hi: 'वायु', te: 'వాయువు', sa: 'वायुः' },
    short: { en: 'Air', hi: 'वायु', te: 'వాయు', sa: 'वायु' },
  },
  Water: {
    label: { en: 'Water (Jala)', hi: 'जल', te: 'జలం (నీరు)', sa: 'जलम्' },
    short: { en: 'Water', hi: 'जल', te: 'జలం', sa: 'जल' },
  },
  Agni: {
    label: { en: 'Fire (Agni)', hi: 'अग्नि', te: 'అగ్ని', sa: 'अग्निः' },
    short: { en: 'Fire', hi: 'अग्नि', te: 'అగ్ని', sa: 'अग्नि' },
  },
  Prithvi: {
    label: { en: 'Earth (Prithvi)', hi: 'पृथ्वी', te: 'పృథ్వి', sa: 'पृथ्वी' },
    short: { en: 'Earth', hi: 'पृथ्वी', te: 'పృథ్వి', sa: 'पृथ्वी' },
  },
  Vayu: {
    label: { en: 'Air (Vayu)', hi: 'वायु', te: 'వాయువు', sa: 'वायुः' },
    short: { en: 'Air', hi: 'वायु', te: 'వాయు', sa: 'वायु' },
  },
  Jala: {
    label: { en: 'Water (Jala)', hi: 'जल', te: 'జలం', sa: 'जलम्' },
    short: { en: 'Water', hi: 'जल', te: 'జలం', sa: 'जल' },
  },
};

const ROLE_MAP: Record<string, Record<AppLanguage, string>> = {
  Yogakaraka: { en: 'Yogakaraka', hi: 'योगकारक', te: 'యోగకారకుడు', sa: 'योगकारकः' },
  Benefic: { en: 'Benefic', hi: 'शुभ', te: 'శుభుడు', sa: 'शुभः' },
  Malefic: { en: 'Malefic', hi: 'पाप', te: 'పాపి', sa: 'पापः' },
  Neutral: { en: 'Neutral', hi: 'सम', te: 'సముడు', sa: 'समः' },
  Maraka: { en: 'Maraka', hi: 'मारक', te: 'మారకుడు', sa: 'मारकः' },
};

const GANA_MAP: Record<string, Record<AppLanguage, string>> = {
  Deva: { en: 'Deva (Divine)', hi: 'देव', te: 'దేవ', sa: 'देवः' },
  Manushya: { en: 'Manushya (Human)', hi: 'मनुष्य', te: 'మనుష్య', sa: 'मनुष्यः' },
  Rakshasa: { en: 'Rakshasa (Fierce)', hi: 'राक्षस', te: 'రాక్షస', sa: 'राक्षसः' },
};

const NADI_MAP: Record<string, Record<AppLanguage, string>> = {
  Adi: { en: 'Adi (Vata)', hi: 'आदि', te: 'ఆది', sa: 'आदिः' },
  Madhya: { en: 'Madhya (Pitta)', hi: 'मध्य', te: 'మధ్య', sa: 'मध्यः' },
  Antya: { en: 'Antya (Kapha)', hi: 'अन्त्य', te: 'అంత్య', sa: 'अन्त्यः' },
};

const NAK_TYPE_MAP: Record<string, Record<AppLanguage, string>> = {
  Dhruva: { en: 'Fixed (Dhruva)', hi: 'ध्रुव (स्थिर)', te: 'ధ్రువ (స్థిర)', sa: 'ध्रुवम्' },
  Mridu: { en: 'Gentle (Mridu)', hi: 'मृदु (कोमल)', te: 'మృదు (మెత్తని)', sa: 'मृदु' },
  Chara: { en: 'Movable (Chara)', hi: 'चर (गतिशील)', te: 'చర (చలన)', sa: 'चरम्' },
  Tikshna: { en: 'Sharp (Tikshna)', hi: 'तीक्ष्ण', te: 'తీక్ష్ణ', sa: 'तीक्ष्णम्' },
  Ugra: { en: 'Fierce (Ugra)', hi: 'उग्र', te: 'ఉగ్ర', sa: 'उग्रम्' },
  Misra: { en: 'Mixed (Misra)', hi: 'मिश्र', te: 'మిశ్ర', sa: 'मिश्रम्' },
  Kshipra: { en: 'Swift (Kshipra)', hi: 'क्षिप्र (शीघ्र)', te: 'క్షిప్ర (వేగ)', sa: 'क्षिप्रम्' },
};

const BHAVA_INFO: Record<
  number,
  {
    sanskrit: Record<AppLanguage, string>;
    english: Record<AppLanguage, string>;
    domains: Record<AppLanguage, string>;
  }
> = {
  1: {
    sanskrit: { en: 'Tanu Bhava', hi: 'तनु भाव', te: 'తను భావం', sa: 'तनुभावः' },
    english: { en: 'Self & Vitality', hi: 'स्वयं और स्वास्थ्य', te: 'వ్యక్తిత్వం, ఆరోగ్యం', sa: 'आत्मा स्वास्थ्यं च' },
    domains: {
      en: 'Physical constitution, temperament, self-identity, appearance, and life vitality',
      hi: 'शारीरिक गठन, स्वभाव, आत्म-पहचान, रूप और जीवन शक्ति',
      te: 'శరీర తత్వం, స్వభావం, గుర్తింపు, రూపం మరియు జీవశక్తి',
      sa: 'शरीरगठनं, स्वभावः, आत्मपरिचयः, रूपं, प्राणशक्तिश्च',
    },
  },
  2: {
    sanskrit: { en: 'Dhana Bhava', hi: 'धन भाव', te: 'ధన భావం', sa: 'धनभावः' },
    english: { en: 'Wealth & Speech', hi: 'धन और वाणी', te: 'ధనం, వాక్కు', sa: 'धनं वाक् च' },
    domains: {
      en: 'Accumulated wealth, family heritage, early upbringing, food, and speech',
      hi: 'संचित धन, पारिवारिक संस्कार, भोजन और वाणी',
      te: 'సంచిత ధనం, కుటుంబ సంప్రదాయం, ఆహారం మరియు వాక్కు',
      sa: 'सञ्चितधनं, कुलपरम्परा, आहारः, वाक् च',
    },
  },
  3: {
    sanskrit: { en: 'Sahaja Bhava', hi: 'सहज भाव', te: 'సహజ భావం', sa: 'सहजभावः' },
    english: { en: 'Courage & Siblings', hi: 'पराक्रम और भाई-बहन', te: 'ధైర్యం, సోదరులు', sa: 'पराक्रमः सहोदराश्च' },
    domains: {
      en: 'Courage, initiative, younger siblings, hands-on skills, and short journeys',
      hi: 'साहस, पराक्रम, छोटे भाई-बहन, कौशल और छोटी यात्राएँ',
      te: 'ధైర్యం, ప్రయత్నం, తమ్ముళ్లు-చెల్లెళ్లు, నైపుణ్యాలు మరియు స్వల్ప ప్రయాణాలు',
      sa: 'साहसं, पुरुषार्थः, अनुजाः, कौशलं, लघ्व्यः यात्राश्च',
    },
  },
  4: {
    sanskrit: { en: 'Sukha Bhava', hi: 'सुख भाव', te: 'సుఖ భావం', sa: 'सुखभावः' },
    english: { en: 'Home & Mother', hi: 'गृह और माता', te: 'గృహం, తల్లి', sa: 'गृहं माता च' },
    domains: {
      en: 'Mother, domestic peace, property, vehicles, formal education, and emotional comfort',
      hi: 'माता, गृह सुख, भूमि-भवन, वाहन, शिक्षा और मानसिक शांति',
      te: 'తల్లి, గృహశాంతి, ఆస్తులు, వాహనాలు, విద్యాభ్యాసం మరియు మానసిక సౌఖ్యం',
      sa: 'माता, गृहशान्तिः, भूमिः, वाहनानि, विद्या, चित्तसुखं च',
    },
  },
  5: {
    sanskrit: { en: 'Putra Bhava', hi: 'पुत्र भाव', te: 'పుత్ర భావం', sa: 'पुत्रभावः' },
    english: { en: 'Intellect & Children', hi: 'बुद्धि और संतान', te: 'బుద్ధి, సంతానం', sa: 'बुद्धिः सन्ततिश्च' },
    domains: {
      en: 'Creative intelligence, learning, Purva Punya (merit), children, and speculation',
      hi: 'रचनात्मक बुद्धि, विद्या, पूर्व पुण्य, संतान और विवेक',
      te: 'సృజనాత్మక బుద్ధి, వివేకం, పూర్వ పుణ్యం, సంతానం మరియు ప్రతిభ',
      sa: 'सर्जनात्मिका बुद्धिः, पूर्वपुण्यं, सन्ततिः, विवेकश्च',
    },
  },
  6: {
    sanskrit: { en: 'Ari Bhava', hi: 'अरि भाव', te: 'అరి భావం', sa: 'अरिभावः' },
    english: { en: 'Service & Health', hi: 'सेवा और रोग-ऋण', te: 'సేవ, ఆరోగ్య పోరాటం', sa: 'सेवा रोगऋणानि च' },
    domains: {
      en: 'Daily service, competition, overcoming obstacles, debts, and digestive health',
      hi: 'सेवा कार्य, प्रतिस्पर्धा, बाधा निवारण, ऋण और स्वास्थ्य देखभाल',
      te: 'సేవా వృత్తి, పోటీ, అడ్డంకులను అధిగమించడం, రుణాలు మరియు ఆరోగ్యం',
      sa: 'सेवाकार्यं, स्पर्धा, बाधानिवारणम्, ऋणम्, आरोग्यं च',
    },
  },
  7: {
    sanskrit: { en: 'Kalatra Bhava', hi: 'कलत्र भाव', te: 'కళత్ర భావం', sa: 'कलत्रभावः' },
    english: { en: 'Partnerships', hi: 'साझेदारी और विवाह', te: 'భాగస్వామ్యం, వివాహం', sa: 'सहजीवनं साझेदारी च' },
    domains: {
      en: 'Marriage, committed partnerships, business alliances, and public interaction',
      hi: 'विवाह, जीवनसाथी, व्यापारिक साझेदारी और जन-संपर्क',
      te: 'వివాహం, జీవిత భాగస్వామి, వ్యాపార భాగస్వామ్యం మరియు ప్రజా సంబంధాలు',
      sa: 'विवाहः, सहधर्मचारित्वं, वाणिज्यसहयोगः, जनसम्पर्कश्च',
    },
  },
  8: {
    sanskrit: { en: 'Randhra Bhava', hi: 'रन्ध्र भाव', te: 'రంధ్ర భావం', sa: 'रन्ध्रभावः' },
    english: { en: 'Transformation & Longevity', hi: 'आयु और रूपांतरण', te: 'ఆయుస్సు, మార్పు', sa: 'आयुः परिवर्तनं च' },
    domains: {
      en: 'Longevity, deep research, inheritance, occult wisdom, and sudden transformations',
      hi: 'आयु, गहन शोध, पैतृक संपत्ति, गूढ़ विद्या और आकस्मिक परिवर्तन',
      te: 'ఆయుర్దాయం, లోతైన పరిశోధన, వారసత్వం, గూఢ విద్య మరియు ఆకస్మిక మార్పులు',
      sa: 'आयुः, गहनगवेषणा, दायभागः, गूढविद्या, आकस्मिकपरिवर्तनं च',
    },
  },
  9: {
    sanskrit: { en: 'Dharma Bhava', hi: 'धर्म भाव', te: 'ధర్మ భావం', sa: 'धर्मभावः' },
    english: { en: 'Fortune & Higher Wisdom', hi: 'भाग्य और धर्म', te: 'భాగ్యం, ధర్మం', sa: 'भाग्यं धर्मश्च' },
    domains: {
      en: 'Father, teachers, Dharma, fortune, philosophy, and long pilgrimages',
      hi: 'पिता, गुरु, धर्म, सौभाग्य, उच्च दर्शन और तीर्थ यात्राएँ',
      te: 'తండ్రి, గురువులు, ధర్మం, అదృష్టం, తత్వశాస్త్రం మరియు దూర ప్రయాణాలు',
      sa: 'पिता, गुरवः, धर्मः, सौभाग्यं, दर्शनं, तीर्थयात्राश्च',
    },
  },
  10: {
    sanskrit: { en: 'Karma Bhava', hi: 'कर्म भाव', te: 'కర్మ భావం', sa: 'कर्मभावः' },
    english: { en: 'Career & Action', hi: 'कर्म और प्रतिष्ठा', te: 'కర్మ, వృత్తి', sa: 'कर्म प्रतिष्ठा च' },
    domains: {
      en: 'Career vocation, leadership, public reputation, and worldly achievements',
      hi: 'आजीविका, नेतृत्व, सामाजिक प्रतिष्ठा और कर्मसिद्धि',
      te: 'వృత్తి, నాయకత్వం, సామాజిక గౌరవం మరియు కర్మఫలాలు',
      sa: 'वृत्तिः, नेतृत्वं, लोकप्रतिष्ठा, कर्मसिद्धिः',
    },
  },
  11: {
    sanskrit: { en: 'Labha Bhava', hi: 'लाभ भाव', te: 'లాభ భావం', sa: 'लाभभावः' },
    english: { en: 'Gains & Fulfillment', hi: 'लाभ और उपलब्धियाँ', te: 'లాభం, సిద్ధులు', sa: 'लाभः सिद्धिः' },
    domains: {
      en: 'Income, fulfillment of aspirations, elder siblings, and social networks',
      hi: 'आय, मनोकामना सिद्धि, बड़े भाई-बहन और मित्र-मंडली',
      te: 'ఆదాయం, కోరికల నెరవేర్పు, అన్నదమ్ములు-అక్కచెల్లెళ్లు మరియు స్నేహ బృందాలు',
      sa: 'आयः, मनोरथसिद्धिः, अग्रजाः, मित्रसमूहश्च',
    },
  },
  12: {
    sanskrit: { en: 'Vyaya Bhava', hi: 'व्यय भाव', te: 'వ్యయ భావం', sa: 'व्ययभावः' },
    english: { en: 'Expenses & Liberation', hi: 'व्यय और मोक्ष', te: 'వ్యయం, మోక్షం', sa: 'व्ययः मोक्षश्च' },
    domains: {
      en: 'Expenditure, charity, rest, foreign lands, contemplation, and spiritual release',
      hi: 'व्यय, दान, विश्राम, विदेश निवास, ध्यान और मोक्ष चिंतन',
      te: 'ఖర్చులు, దానం, విశ్రాంతి, విదేశీ నివాసం, ధ్యానం మరియు మోక్షం',
      sa: 'व्ययः, दानं, विश्रामः, विदेशवासः, ध्यानं, मोक्षचिन्तनं च',
    },
  },
};

const GROUPING_MAP: Record<string, Record<AppLanguage, string>> = {
  Kendra: { en: 'Kendra (Angular)', hi: 'केन्द्र', te: 'కేంద్రం', sa: 'केन्द्रम्' },
  Trikona: { en: 'Trikona (Trinal)', hi: 'त्रिकोण', te: 'త్రికోణం', sa: 'त्रिकोणम्' },
  Upachaya: { en: 'Upachaya (Growth)', hi: 'उपचय', te: 'ఉపచయం', sa: 'उपचयः' },
  Dusthana: { en: 'Dusthana (Challenging)', hi: 'दुस्थान', te: 'దుస్థానం', sa: 'दुस्थानम्' },
  Maraka: { en: 'Maraka', hi: 'मारक', te: 'మారక', sa: 'मारकम्' },
  Panaphara: { en: 'Panaphara (Succedent)', hi: 'पणफर', te: 'పణఫరం', sa: 'पणफरम्' },
  Panapara: { en: 'Panapara (Succedent)', hi: 'पणपर', te: 'పణపరం', sa: 'पणपरम्' },
  Apoklima: { en: 'Apoklima (Cadent)', hi: 'आपोक्लिम', te: 'ఆపోక్లిమం', sa: 'आपोक्लिमम्' },
  Lagna: { en: 'Lagna', hi: 'लग्न', te: 'లగ్నం', sa: 'लग्नम्' },
};

const YOGA_NAME_MAP: Record<
  string,
  {
    name: Record<AppLanguage, string>;
    romanTitle: string;
    hiTitle: string;
    teTitle: string;
    saTitle: string;
  }
> = {
  'yoga-ruchaka': {
    name: { en: 'Ruchaka Mahapurusha Yoga', hi: 'रुचक महापुरुष योग', te: 'రుచక మహాపురుష యోగం', sa: 'रुचक महापुरुषयोगः' },
    romanTitle: 'Ruchaka Mahapurusha Yoga',
    hiTitle: 'रुचक महापुरुष योग',
    teTitle: 'రుచక మహాపురుష యోగం',
    saTitle: 'रुचक महापुरुषयोगः',
  },
  'yoga-bhadra': {
    name: { en: 'Bhadra Mahapurusha Yoga', hi: 'भद्र महापुरुष योग', te: 'భద్ర మహాపురుష యోగం', sa: 'भद्र महापुरुषयोगः' },
    romanTitle: 'Bhadra Mahapurusha Yoga',
    hiTitle: 'भद्र महापुरुष योग',
    teTitle: 'భద్ర మహాపురుష యోగం',
    saTitle: 'भद्र महापुरुषयोगः',
  },
  'yoga-hamsa': {
    name: { en: 'Hamsa Mahapurusha Yoga', hi: 'हंस महापुरुष योग', te: 'హంస మహాపురుష యోగం', sa: 'हंस महापुरुषयोगः' },
    romanTitle: 'Hamsa Mahapurusha Yoga',
    hiTitle: 'हंस महापुरुष योग',
    teTitle: 'హంస మహాపురుష యోగం',
    saTitle: 'हंस महापुरुषयोगः',
  },
  'yoga-malavya': {
    name: { en: 'Malavya Mahapurusha Yoga', hi: 'मालव्य महापुरुष योग', te: 'మాలవ్య మహాపురుష యోగం', sa: 'मालव्य महापुरुषयोगः' },
    romanTitle: 'Malavya Mahapurusha Yoga',
    hiTitle: 'मालव्य महापुरुष योग',
    teTitle: 'మాలవ్య మహాపురుష యోగం',
    saTitle: 'मालव्य महापुरुषयोगः',
  },
  'yoga-shasha': {
    name: { en: 'Shasha Mahapurusha Yoga', hi: 'शश महापुरुष योग', te: 'శశ మహాపురుష యోగం', sa: 'शश महापुरुषयोगः' },
    romanTitle: 'Shasha Mahapurusha Yoga',
    hiTitle: 'शश महापुरुष योग',
    teTitle: 'శశ మహాపురుష యోగం',
    saTitle: 'शश महापुरुषयोगः',
  },
  'yoga-gaja-kesari': {
    name: { en: 'Gaja Kesari Yoga', hi: 'गजकेसरी योग', te: 'గజకేసరి యోగం', sa: 'गजकेसरीयोगः' },
    romanTitle: 'Gaja Kesari Yoga',
    hiTitle: 'गजकेसरी योग',
    teTitle: 'గజకేసరి యోగం',
    saTitle: 'गजकेसरीयोगः',
  },
  'yoga-budhaditya': {
    name: { en: 'Budhaditya Yoga', hi: 'बुधादित्य योग', te: 'బుధాదిత్య యోగం', sa: 'बुधादित्ययोगः' },
    romanTitle: 'Budhaditya Yoga',
    hiTitle: 'बुधादित्य योग',
    teTitle: 'బుధాదిత్య యోగం',
    saTitle: 'बुधादित्ययोगः',
  },
  'yoga-raja-kendra-trikona': {
    name: { en: 'Kendra–Trikona Raja Yoga', hi: 'केन्द्र–त्रिकोण राजयोग', te: 'కేంద్ర–త్రికోణ రాజయోగం', sa: 'केन्द्र–त्रिकोण राजयोगः' },
    romanTitle: 'Kendra-Trikona Raja Yoga',
    hiTitle: 'केन्द्र–त्रिकोण राजयोग',
    teTitle: 'కేంద్ర–త్రికోణ రాజయోగం',
    saTitle: 'केन्द्र–त्रिकोण राजयोगः',
  },
  'yoga-dhana': {
    name: { en: 'Dhana Yoga (Wealth Combination)', hi: 'धन योग', te: 'ధన యోగం', sa: 'धनयोगः' },
    romanTitle: 'Dhana Yoga',
    hiTitle: 'धन योग',
    teTitle: 'ధన యోగం',
    saTitle: 'धनयोगः',
  },
  'yoga-vipareeta-raja': {
    name: { en: 'Vipareeta Raja Yoga', hi: 'विपरीत राजयोग', te: 'విపరీత రాజయోగం', sa: 'विपरीतराजयोगः' },
    romanTitle: 'Vipareeta Raja Yoga',
    hiTitle: 'विपरीत राजयोग',
    teTitle: 'విపరీత రాజయోగం',
    saTitle: 'विपरीतराजयोगः',
  },
  'yoga-neecha-bhanga': {
    name: { en: 'Neecha Bhanga Raja Yoga', hi: 'नीचभङ्ग राजयोग', te: 'నీచభంగ రాజయోగం', sa: 'नीचभङ्गराजयोगः' },
    romanTitle: 'Neecha Bhanga Raja Yoga',
    hiTitle: 'नीचभङ्ग राजयोग',
    teTitle: 'నీచభంగ రాజయోగం',
    saTitle: 'नीचभङ्गराजयोगः',
  },
  'dosha-kuja-active': {
    name: { en: 'Active Kuja / Mangal Dosha', hi: 'सक्रिय कुज / मंगल दोष', te: 'క్రియాశీల కుజ / మంగళ దోషం', sa: 'सक्रियः कुजदोषः' },
    romanTitle: 'Kuja Dosha',
    hiTitle: 'कुज दोष',
    teTitle: 'కుజ దోషం',
    saTitle: 'कुजदोषः',
  },
  'dosha-kuja-neutralized': {
    name: { en: 'Kuja Dosha (Cancelled)', hi: 'कुज दोष (निरस्त / भंग)', te: 'కుజ దోషం (నిర్వీర్యం / భంగం)', sa: 'कुजदोषः (निरस्तः)' },
    romanTitle: 'Kuja Dosha (Cancelled)',
    hiTitle: 'कुज दोष (निष्प्रभावी)',
    teTitle: 'కుజ దోషం (నిర్వీర్యం)',
    saTitle: 'कुजदोषः (निष्प्रभावः)',
  },
};

const KOOTA_NAME_MAP: Record<string, Record<AppLanguage, string>> = {
  'Varna Koota': { en: 'Varna Koota (Temperament)', hi: 'वर्ण कूट', te: 'వర్ణ కూటం', sa: 'वर्णकूटम्' },
  'Vasya Koota': { en: 'Vasya Koota (Mutual Affinity)', hi: 'वश्य कूट', te: 'వశ్య కూటం', sa: 'वश्यकूटम्' },
  'Tara Koota': { en: 'Tara Koota (Star Harmony)', hi: 'तारा कूट', te: 'తారా కూటం', sa: 'ताराकूटम्' },
  'Yoni Koota': { en: 'Yoni Koota (Compatibility)', hi: 'योनि कूट', te: 'యోని కూటం', sa: 'योनिकूटम्' },
  'Graha Maitri Koota': { en: 'Graha Maitri Koota (Mental Harmony)', hi: 'ग्रह मैत्री कूट', te: 'గ్రహ మైత్రి కూటం', sa: 'ग्रहमैत्रीकूटम्' },
  'Gana Koota': { en: 'Gana Koota (Nature)', hi: 'गण कूट', te: 'గణ కూటం', sa: 'गणकूटम्' },
  'Bhakuta Koota': { en: 'Bhakuta Koota (Rashi Harmony)', hi: 'भकूट कूट', te: 'భకూట కూటం', sa: 'भकूटकूटम्' },
  'Nadi Koota': { en: 'Nadi Koota (Constitution)', hi: 'नाड़ी कूट', te: 'నాడి కూటం', sa: 'नाडीकूटम्' },
};

const DOSHA_NAME_MAP: Record<string, Record<AppLanguage, string>> = {
  'Yoni Virodha': { en: 'Yoni Mismatch', hi: 'योनि विरोध', te: 'యోని విరోధం', sa: 'योनिवैरोध्यम्' },
  'Bhakuta Dosha': { en: 'Bhakuta Dosha', hi: 'भकूट दोष', te: 'భకూట దోషం', sa: 'भकूटदोषः' },
  'Nadi Dosha': { en: 'Nadi Dosha', hi: 'नाड़ी दोष', te: 'నాడి దోషం', sa: 'नाडीदोषः' },
};

const COMPAT_MAP: Record<string, Record<AppLanguage, string>> = {
  excellent: { en: 'EXCELLENT', hi: 'उत्तम', te: 'అత్యుత్తమం', sa: 'अत्युत्तमम्' },
  good: { en: 'GOOD', hi: 'शुभ', te: 'మంచిది', sa: 'शोभनम्' },
  acceptable: { en: 'ACCEPTABLE', hi: 'मध्यम / स्वीकार्य', te: 'సమంజసం', sa: 'मध्यमम्' },
  poor: { en: 'LOW', hi: 'कम', te: 'తక్కువ', sa: 'न्यूनम्' },
  incompatible: { en: 'INCOMPATIBLE', hi: 'असंगत', te: 'అసంగతం', sa: 'असङ्गतम्' },
};

const QUALITY_OVERALL_MAP: Record<string, Record<AppLanguage, string>> = {
  shubha: { en: 'Favorable', hi: 'शुभ', te: 'శుభం', sa: 'शुभम्' },
  madhya: { en: 'Moderate / Mixed', hi: 'मध्यम', te: 'మధ్యమం', sa: 'मध्यमम्' },
  ashubha: { en: 'Challenging', hi: 'अशुभ', te: 'అశుభం', sa: 'अशुभम्' },
};

const MUHURTHA_REC_MAP: Record<string, Record<AppLanguage, string>> = {
  excellent: { en: 'Excellent', hi: 'सर्वोत्तम', te: 'అత్యుత్తమం', sa: 'उत्तमम्' },
  good: { en: 'Good', hi: 'शुभ', te: 'మంచిది', sa: 'शुभम्' },
  neutral: { en: 'Neutral', hi: 'मध्यम', te: 'సాధారణం', sa: 'मध्यमम्' },
  avoid: { en: 'Avoid', hi: 'वर्जित', te: 'వదిలేయాలి', sa: 'वर्ज्यम्' },
};

const VARNA_MAP: Record<string, Record<AppLanguage, string>> = {
  Brahmin: { en: 'Brahmin', hi: 'ब्राह्मण', te: 'బ్రాహ్మణ', sa: 'ब्राह्मणः' },
  Kshatriya: { en: 'Kshatriya', hi: 'क्षत्रिय', te: 'క్షత్రియ', sa: 'क्षत्रियः' },
  Vaishya: { en: 'Vaishya', hi: 'वैश्य', te: 'వైశ్య', sa: 'वैश्यः' },
  Shudra: { en: 'Shudra', hi: 'शूद्र', te: 'శూద్ర', sa: 'शूद्रः' },
};

const VASYA_MAP: Record<string, Record<AppLanguage, string>> = {
  Chatushpada: { en: 'Quadruped (Chatushpada)', hi: 'चतुष्पद', te: 'చతుష్పాద', sa: 'चतुष्पदः' },
  Jalachara: { en: 'Aquatic (Jalachara)', hi: 'जलचर', te: 'జలచర', sa: 'जलचरः' },
  Manava: { en: 'Human (Manava)', hi: 'मानव', te: 'మానవ', sa: 'मानवः' },
  Vanachara: { en: 'Wild (Vanachara)', hi: 'वनचर', te: 'వనచర', sa: 'वनचरः' },
  Kita: { en: 'Insect (Kita)', hi: 'कीट', te: 'కీట', sa: 'कीटः' },
};

const YONI_ANIMAL_MAP: Record<string, Record<AppLanguage, string>> = {
  Ashwa: { en: 'Horse (Ashwa)', hi: 'अश्व', te: 'అశ్వం', sa: 'अश्वः' },
  Gaja: { en: 'Elephant (Gaja)', hi: 'गज', te: 'గజం', sa: 'गजः' },
  Mesha: { en: 'Ram (Mesha)', hi: 'मेष', te: 'మేషం', sa: 'मेषः' },
  Sarpa: { en: 'Serpent (Sarpa)', hi: 'सर्प', te: 'సర్పం', sa: 'सर्पः' },
  Shwana: { en: 'Dog (Shwana)', hi: 'श्वान', te: 'శ్వానం', sa: 'श्वानः' },
  Marjara: { en: 'Cat (Marjara)', hi: 'मार्जार', te: 'మార్జాలం', sa: 'मार्जारः' },
  Mushaka: { en: 'Rat (Mushaka)', hi: 'मूषक', te: 'మూషికం', sa: 'मूषकः' },
  Go: { en: 'Cow (Go)', hi: 'गो', te: 'గోవు', sa: 'गौः' },
  Mahisha: { en: 'Buffalo (Mahisha)', hi: 'महिष', te: 'మహిషం', sa: 'महिषः' },
  Vyaghra: { en: 'Tiger (Vyaghra)', hi: 'व्याघ्र', te: 'వ్యాఘ్రం', sa: 'व्याघ्रः' },
  Mriga: { en: 'Deer (Mriga)', hi: 'मृग', te: 'మృగం', sa: 'मृगः' },
  Vanara: { en: 'Monkey (Vanara)', hi: 'वानर', te: 'వానరం', sa: 'वानरः' },
  Nakula: { en: 'Mongoose (Nakula)', hi: 'नकुल', te: 'నకులం', sa: 'नकुलः' },
  Simha: { en: 'Lion (Simha)', hi: 'सिंह', te: 'సింహం', sa: 'सिंहः' },
};

const REL_UPPER_MAP: Record<string, Record<AppLanguage, string>> = {
  FRIEND: { en: 'Friend', hi: 'मित्र', te: 'మిత్రుడు', sa: 'मित्रः' },
  NEUTRAL: { en: 'Neutral', hi: 'सम', te: 'సముడు', sa: 'समः' },
  ENEMY: { en: 'Enemy', hi: 'शत्रु', te: 'శత్రువు', sa: 'शत्रुः' },
};

export function translatePlanet(planet: string, lang: AppLanguage): string {
  return PLANET_NAMES[planet]?.[lang] ?? planet;
}

export function translatePlanetShort(planet: string, lang: AppLanguage): string {
  return PLANET_SHORT[planet]?.[lang] ?? planet.slice(0, 2);
}

export function getRashiInfoLocale(rashiInput: string | number): RashiTranslation {
  if (typeof rashiInput === 'number') {
    const idx = (((rashiInput - 1) % 12) + 12) % 12;
    return RASHI_TRANSLATIONS[idx] ?? RASHI_TRANSLATIONS[0];
  }
  const found = RASHI_BY_NAME.get(rashiInput.trim().toLowerCase());
  if (found) return found;
  for (const r of RASHI_TRANSLATIONS) {
    if (rashiInput.toLowerCase().includes(r.sanskritRoman.toLowerCase())) return r;
    if (rashiInput.toLowerCase().includes(r.english.toLowerCase())) return r;
  }
  return RASHI_TRANSLATIONS[0];
}

export function translateRashi(rashiInput: string | number, lang: AppLanguage) {
  const r = getRashiInfoLocale(rashiInput);
  return {
    index: r.index,
    primary: r.primary[lang],
    full: r.full[lang],
    short: r.short[lang],
    emblem: r.emblem[lang],
    sanskritRoman: r.sanskritRoman,
    english: r.english,
  };
}

export function translateHouseShort(houseNum: number | string, lang: AppLanguage): string {
  if (lang === 'en') return `H${houseNum}`;
  if (lang === 'te') return `భా${houseNum}`;
  return `भा${houseNum}`;
}

export function translateNakshatra(nameOrIdx: string | number, lang: AppLanguage): string {
  if (typeof nameOrIdx === 'number') {
    const found = NAKSHATRAS_LIST[nameOrIdx - 1];
    return found ? found[lang] : String(nameOrIdx);
  }
  const found = NAK_BY_NAME.get(nameOrIdx.trim().toLowerCase());
  return found ? found[lang] : nameOrIdx;
}

export function translateNakshatraSymbol(nameOrIdx: string | number, fallback: string, lang: AppLanguage): string {
  const found =
    typeof nameOrIdx === 'number'
      ? NAKSHATRAS_LIST[nameOrIdx - 1]
      : NAK_BY_NAME.get(nameOrIdx.trim().toLowerCase());
  return found ? found.symbol[lang] : fallback;
}

export function translateNakshatraType(type: string, lang: AppLanguage): string {
  return NAK_TYPE_MAP[type]?.[lang] ?? type;
}

export function translateGana(gana: string, lang: AppLanguage): string {
  return GANA_MAP[gana]?.[lang] ?? gana;
}

export function translateNadi(nadi: string, lang: AppLanguage): string {
  return NADI_MAP[nadi]?.[lang] ?? nadi;
}

export function translatePaksha(paksha: string, lang: AppLanguage): string {
  if (paksha === 'Shukla') {
    if (lang === 'en') return 'Shukla';
    if (lang === 'hi') return 'शुक्ल';
    if (lang === 'te') return 'శుక్ల';
    return 'शुक्ल';
  }
  if (paksha === 'Krishna') {
    if (lang === 'en') return 'Krishna';
    if (lang === 'hi') return 'कृष्ण';
    if (lang === 'te') return 'కృష్ణ';
    return 'कृष्ण';
  }
  return paksha;
}

export function translateTithi(tithi: string, lang: AppLanguage): string {
  return TITHI_MAP[tithi]?.[lang] ?? tithi;
}

export function translateVara(varaEnglish: string, varaSanskrit: string, lang: AppLanguage): string {
  return VARA_MAP[varaEnglish]?.[lang] ?? VARA_MAP[varaSanskrit]?.[lang] ?? `${varaEnglish} (${varaSanskrit})`;
}

export function translateVaraSingle(varaName: string, lang: AppLanguage): string {
  return VARA_MAP[varaName]?.[lang] ?? varaName;
}

export function translateNityaYoga(name: string, lang: AppLanguage): string {
  return NITYA_YOGA_MAP[name]?.[lang] ?? name;
}

export function translateKarana(name: string, lang: AppLanguage): string {
  return KARANA_MAP[name]?.[lang] ?? name;
}

export function translateDignity(dignity: string, lang: AppLanguage): string {
  return DIGNITY_MAP[dignity]?.[lang] ?? dignity;
}

export function translateMaitriCode(code: string, lang: AppLanguage): string {
  return MAITRI_SHORT[code]?.[lang] ?? code;
}

export function translateElement(element: string, lang: AppLanguage) {
  const entry = ELEMENT_MAP[element];
  return {
    label: entry?.label[lang] ?? element,
    short: entry?.short[lang] ?? element,
  };
}

export function translateRole(role: string, lang: AppLanguage): string {
  return ROLE_MAP[role]?.[lang] ?? role;
}

export function translateBhava(
  house: number,
  fallbackSanskrit: string,
  fallbackEnglish: string,
  fallbackDomains: string,
  structuralGroupings: readonly string[],
  lang: AppLanguage,
) {
  const info = BHAVA_INFO[house];
  return {
    sanskrit: info ? info.sanskrit[lang] : fallbackSanskrit,
    english: info ? info.english[lang] : fallbackEnglish,
    keyLifeDomains: info ? info.domains[lang] : fallbackDomains,
    structuralGroupings: structuralGroupings.map((g) => GROUPING_MAP[g]?.[lang] ?? g),
  };
}

const sourceTerms: Record<string, [hi: string, te: string, sa: string]> = {
  'BPHS': ['बृहत्पाराशर होराशास्त्र', 'బృహత్పరాశర హోరాశాస్త్రం', 'बृहत्पाराशरहोराशास्त्रम्'],
  'Brihat Parashara Kuja Dosha Cancellation Rules': ['बृहत्पाराशर कुज दोष भंग नियम', 'బృహత్పరాశర కుజ దోష భంగ నియమాలు', 'बृहत्पाराशर-कुजदोषभङ्गनियमाः'],
  'Brihat Jataka': ['बृहत् जातक', 'బృహజ్జాతకం', 'बृहज्जातकम्'],
  'Phaladeepika': ['फलदीपिका', 'ఫలదీపిక', 'फलदीपिका'],
  'Ch.': ['अध्याय', 'అధ్యాయం', 'अध्यायः'],
  'Pancha Mahapurusha Yoga': ['पंच महापुरुष योग', 'పంచ మహాపురుష యోగం', 'पञ्चमहापुरुषयोगः'],
  'Raja Yoga': ['राजयोग', 'రాజయోగం', 'राजयोगः'],
  'Dhana Yoga': ['धन योग', 'ధన యోగం', 'धनयोगः'],
  'Vedanga Jyotisha': ['वेदांग ज्योतिष', 'వేదాంగ జ్యోతిషం', 'वेदाङ्गज्योतिषम्'],
  'Surya Siddhanta Panchanga': ['सूर्य सिद्धान्त पंचांग', 'సూర్య సిద్ధాంత పంచాంగం', 'सूर्यसिद्धान्तपञ्चाङ्गम्'],
  'Traditional Namakarana': ['पारंपरिक नामकरण', 'సంప్రదాయ నామకరణం', 'पारम्परिकनामकरणम्'],
  'Grihya Sutras Namakarana Samskara': ['गृह्यसूत्र नामकरण संस्कार', 'గృహ్యసూత్ర నామకరణ సంస్కారం', 'गृह्यसूत्रनामकरणसंस्कारः'],
  'Moon (Manas)': ['चन्द्रमा (मन)', 'చంద్రుడు (మనస్సు)', 'चन्द्रः (मनः)'],
  'Vargottama Strength': ['वर्गोत्तम बल', 'వర్గోత్తమ బలం', 'वर्गोत्तमबलम्'],
  'Elemental & Luminary Balance': ['तत्त्व और सूर्य-चन्द्र का संतुलन', 'తత్త్వాలు, సూర్యచంద్రుల సమతుల్యత', 'तत्त्वसूर्यचन्द्रसाम्यम्'],
  'Siddhamsa': ['सिद्धांश', 'సిద్ధాంశ', 'सिद्धांशः'],
  'Navamsha': ['नवांश', 'నవాంశ', 'नवांशः'],
  'Karma Bhava': ['कर्म भाव', 'కర్మ భావం', 'कर्मभावः'],
  'Shadbala': ['षड्बल', 'షడ్బలం', 'षड्बलम्'],
};

export function translateClassicalSource(source: string, lang: AppLanguage): string {
  if (lang === 'en') {
    return source.replace('BPHS / Brihat Parashara Kuja Dosha Cancellation Rules', 'BPHS — Kuja Dosha Cancellation Rules');
  }
  const column = { hi: 0, te: 1, sa: 2 }[lang];
  return Object.entries(sourceTerms).reduce(
    (text, [term, translations]) => text.replaceAll(term, translations[column]), source,
  );
}

function translateCancellationNote(text: string, lang: AppLanguage): string {
  if (lang === 'en') return text;
  let out = text;
  out = out
    .replace(
      /Mercury is ([\d.]+)° from Sun \(combust orb, outside 3° inner burn\)/gi,
      (_, deg) =>
        lang === 'hi'
          ? `बुध सूर्य से ${deg}° दूर है (अस्त कक्षा, ३° से बाहर)`
          : lang === 'te'
            ? `బుధుడు సూర్యుని నుండి ${deg}° దూరంలో ఉన్నాడు (అస్తంగత పరిధి, 3° లోపల కాదు)`
            : `बुधः सूर्यात् ${deg}° दूरे अस्ति (अस्तकक्षा, ३°-अन्तः न)`,
    )
    .replace(
      /is combust; expression is moderated/gi,
      lang === 'hi'
        ? 'अस्त है; फल कुछ मध्यम रहता है'
        : lang === 'te'
          ? 'అస్తంగతం లో ఉన్నందున ఫలితం కొంత మృదువుగా ఉంటుంది'
          : 'अस्तङ्गतः; फलं किञ्चित् मध्यमम्',
    )
    .replace(
      /([A-Za-z]+) debilitation in ([A-Za-z]+) neutralized \(([^)]+)\)/gi,
      (_, pl, rashi, clause) => {
        const plLoc = translatePlanet(pl, lang);
        const rashiLoc = translateRashi(rashi, lang).primary;
        const clauseLoc = translateCancellationNote(clause, lang);
        return lang === 'hi'
          ? `${rashiLoc} में ${plLoc} का नीच भंग (${clauseLoc})`
          : lang === 'te'
            ? `${rashiLoc} లో ${plLoc} నీచభంగం (${clauseLoc})`
            : `${rashiLoc}-राशौ ${plLoc}-नीचभङ्गः (${clauseLoc})`;
      },
    )
    .replace(/([A-Za-z]+) in Kendra/gi, (_, pl) => {
      const plLoc = translatePlanet(pl, lang);
      return lang === 'hi' ? `${plLoc} केन्द्र में` : lang === 'te' ? `${plLoc} కేంద్రంలో` : `${plLoc} केन्द्रे`;
    })
    .replace(/aspected\/conjunct by ([A-Za-z]+)/gi, (_, pl) => {
      const plLoc = translatePlanet(pl, lang);
      return lang === 'hi' ? `${plLoc} द्वारा दृष्ट/युत` : lang === 'te' ? `${plLoc} దృష్టి/యుతి` : `${plLoc}-दृष्टः/युतः`;
    })
    .replace(/receives benefic aspect from Jupiter/gi, lang === 'hi' ? 'पर गुरु की शुभ दृष्टि है' : lang === 'te' ? 'పై గురువు శుభ దృష్టి ఉంది' : 'उपरि गुरोः शुभदृष्टिः')
    .replace(/Mars is in ([A-Za-z ]+) dignity/gi, (_, d) => {
      const dl = translateDignity(d.trim(), lang);
      return lang === 'hi' ? `मंगल ${dl} स्थिति में है` : lang === 'te' ? `కుజుడు ${dl} స్థితిలో ఉన్నాడు` : `मङ्गलः ${dl}-स्थितौ अस्ति`;
    })
    .replace(/Mars in house (\d+)/gi, (_, h) => {
      const hl = translateHouseShort(h, lang);
      return lang === 'hi' ? `${hl} में स्थित मंगल` : lang === 'te' ? `${hl} లో ఉన్న కుజుడు` : `${hl}-स्थितः मङ्गलः`;
    })
    .replace(/Lagna exemption \(Mars is Yogakaraka\)/gi, lang === 'hi' ? 'लग्न अपवाद (मंगल योगकारक हैं)' : lang === 'te' ? 'లగ్న మినహాయింపు (కుజుడు యోగకారకుడు)' : 'लग्नापवादः (मङ्गलः योगकारकः)')
    .replace(/Combust within/gi, lang === 'hi' ? 'सूर्य से अस्त:' : lang === 'te' ? 'సూర్యునితో అస్తంగతం:' : 'अस्तङ्गता:');
  return replaceKnownTermsInProse(out, lang);
}

function replaceKnownTermsInProse(text: string, lang: AppLanguage): string {
  if (lang === 'en') return text;
  let out = text;
  // Translate planet names carefully
  for (const [enPlanet, trans] of Object.entries(PLANET_NAMES)) {
    if (enPlanet === 'Lagna') continue;
    out = out.replace(new RegExp(`\\b${enPlanet}\\b`, 'g'), trans[lang]);
  }
  // Translate Rashi names carefully
  for (const r of RASHI_TRANSLATIONS) {
    out = out.replace(new RegExp(`\\b${r.english}\\b`, 'gi'), r.primary[lang]);
    out = out.replace(new RegExp(`\\b${r.sanskritRoman}\\b`, 'gi'), r.primary[lang]);
  }
  for (const [k, v] of Object.entries(DIGNITY_MAP)) {
    out = out.replace(new RegExp(`\\b${k}\\b`, 'g'), v[lang]);
  }
  return out;
}

export function translateYoga(
  yoga: {
    id: string;
    name: string;
    sanskritName: string;
    classicalSource: string;
    description?: string;
    involvedPlanets: string[];
    involvedHouses: number[];
    cancellationNotes?: string[];
    isPresent: boolean;
  },
  lang: AppLanguage,
) {
  let lookupKey = yoga.id;
  if (yoga.id === 'dosha-kuja') {
    lookupKey = yoga.isPresent ? 'dosha-kuja-active' : 'dosha-kuja-neutralized';
  }
  const entry = YOGA_NAME_MAP[lookupKey];
  const planetsJoined = yoga.involvedPlanets.map((p) => translatePlanet(p, lang)).join(', ');
  const housesJoined = yoga.involvedHouses.map((h) => translateHouseShort(h, lang)).join(', ');

  const name = entry ? entry.name[lang] : yoga.name;
  // In English: never show Devanagari! In native scripts, omit duplicate script subtitle.
  const subtitle =
    lang === 'en' && entry && entry.romanTitle !== name ? entry.romanTitle : '';

  let description = yoga.description ?? '';
  let cancellationNotes = yoga.cancellationNotes;

  if (lang !== 'en') {
    if (yoga.id === 'dosha-kuja') {
      const hLabel = translateHouseShort(yoga.involvedHouses[0] ?? 1, lang);
      if (lang === 'hi') {
        description = yoga.isPresent
          ? `मंगल ${hLabel} में स्थित है और कोई शास्त्रीय दोष-भंग योग लागू नहीं है।`
          : `मंगल ${hLabel} में स्थित है, परन्तु शास्त्रीय नियमों से दोष निष्प्रभावी (भंग) हो गया है।`;
      } else if (lang === 'te') {
        description = yoga.isPresent
          ? `కుజుడు ${hLabel} లో ఉన్నాడు; శాస్త్రీయ దోష భంగ నియమాలు వర్తించలేదు.`
          : `కుజుడు ${hLabel} లో ఉన్నాడు, కానీ శాస్త్రీయ నియమాలతో దోషం నిర్వీర్యం (భంగం) అయింది.`;
      } else {
        description = yoga.isPresent
          ? `मङ्गलः ${hLabel}-स्थाने अस्ति; शास्त्रीयदोषभङ्गः नास्ति।`
          : `मङ्गलः ${hLabel}-स्थाने अस्ति, किन्तु शास्त्रीयनियमैः दोषः निष्प्रभावः जातः।`;
      }
      if (cancellationNotes) {
        cancellationNotes = cancellationNotes.map((n) => translateCancellationNote(n, lang));
      }
    } else if (lang === 'hi') {
      description = `${planetsJoined} (${housesJoined}) के संयोग से ${name} बनता है।`;
      if (cancellationNotes) cancellationNotes = cancellationNotes.map((n) => translateCancellationNote(n, lang));
    } else if (lang === 'te') {
      description = `${planetsJoined} (${housesJoined}) స్థితుల వలన ${name} ఏర్పడుతుంది.`;
      if (cancellationNotes) cancellationNotes = cancellationNotes.map((n) => translateCancellationNote(n, lang));
    } else {
      description = `${planetsJoined} (${housesJoined}) योगात् ${name} फलति।`;
      if (cancellationNotes) cancellationNotes = cancellationNotes.map((n) => translateCancellationNote(n, lang));
    }
  }

  return {
    name,
    subtitle,
    classicalSource: translateClassicalSource(yoga.classicalSource, lang),
    description,
    cancellationNotes,
  };
}

export function translateCompatibility(compat: string, lang: AppLanguage): string {
  return COMPAT_MAP[compat.toLowerCase()]?.[lang] ?? compat.toUpperCase();
}

export function translateRecommendation(rec: string, lang: AppLanguage): string {
  return MUHURTHA_REC_MAP[rec.toLowerCase()]?.[lang] ?? rec;
}

export function translateOverallQuality(q: string, lang: AppLanguage): string {
  return QUALITY_OVERALL_MAP[q.toLowerCase()]?.[lang] ?? q;
}

export function translateKoota(
  k: {
    name: string;
    sanskritName: string;
    score: number;
    maxScore: number;
    hasDosha: boolean;
    doshaName?: string;
    description: string;
  },
  lang: AppLanguage,
) {
  const name = KOOTA_NAME_MAP[k.name]?.[lang] ?? k.name;
  const scriptSubtitle = '';
  const doshaName = k.doshaName ? DOSHA_NAME_MAP[k.doshaName]?.[lang] ?? k.doshaName : undefined;

  let description = k.description;
  if (lang !== 'en') {
    description = description
      .replace(/\bRashi positions:/g, lang === 'hi' ? 'राशि स्थिति:' : lang === 'te' ? 'రాశి స్థానాలు:' : 'राशिस्थितिः:')
      .replace(
        /\bNadi Dosha — same Nadi \(serious affliction\)\./g,
        lang === 'hi'
          ? 'नाड़ी दोष — समान नाड़ी (महत्त्वपूर्ण दोष)।'
          : lang === 'te'
            ? 'నాడి దోషం — ఒకే నాడి (ప్రధాన దోషం).'
            : 'नाडीदोषः — समाना नाडी (प्रमुखदोषः)।',
      )
      .replace(
        /\bDifferent Nadis — favourable\./g,
        lang === 'hi' ? 'भिन्न नाड़ी — शुभ।' : lang === 'te' ? 'వేరు నాడులు — శుభం.' : 'भिन्ना नाडी — शुभा।',
      )
      .replace(/\bBhakuta Dosha present\./g, lang === 'hi' ? 'भकूट दोष उपस्थित।' : lang === 'te' ? 'భకూట దోషం ఉంది.' : 'भकूटदोषः अस्ति।')
      .replace(/\bNo dosha\./g, lang === 'hi' ? 'दोष नहीं।' : lang === 'te' ? 'దోషం లేదు.' : 'दोषः नास्ति।')
      .replace(/\bVarna mismatch\./g, lang === 'hi' ? 'वर्ण असंगति।' : lang === 'te' ? 'వర్ణ అసంగతి.' : 'वर्णासङ्गतिः।')
      .replace(/\bCompatible\./g, lang === 'hi' ? 'अनुकूल।' : lang === 'te' ? 'అనుకూలం.' : 'अनुकूलम्।')
      .replace(/\bSame Yoni\./g, lang === 'hi' ? 'समान योनि।' : lang === 'te' ? 'ఒకే యోని.' : 'समाना योनिः।')
      .replace(/\bEnemy Yoni pair\./g, lang === 'hi' ? 'शत्रु योनि युग्म।' : lang === 'te' ? 'శత్రు యోని.' : 'शत्रुयोनियुग्मम्।')
      .replace(/\bPerson A\b/g, lang === 'hi' ? 'प्रथम' : lang === 'te' ? 'మొదటి' : 'प्रथमः')
      .replace(/\bPerson B\b/g, lang === 'hi' ? 'द्वितीय' : lang === 'te' ? 'రెండవ' : 'द्वितीयः')
      .replace(/\bVasya\b/g, lang === 'hi' ? 'वश्य' : lang === 'te' ? 'వశ్యం' : 'वश्यम्')
      .replace(/\bTara\b/g, lang === 'hi' ? 'तारा' : lang === 'te' ? 'తార' : 'तारा')
      .replace(/\bYoni\b/g, lang === 'hi' ? 'योनि' : lang === 'te' ? 'యోని' : 'योनिः')
      .replace(/\bGana\b/g, lang === 'hi' ? 'गण' : lang === 'te' ? 'గణం' : 'गणः')
      .replace(/\bNadi\b/g, lang === 'hi' ? 'नाड़ी' : lang === 'te' ? 'నాడి' : 'नाडी')
      .replace(/\bDosha\b/gi, lang === 'hi' ? 'दोष' : lang === 'te' ? 'దోషం' : 'दोषः')
      .replace(/A→B/g, '1→2')
      .replace(/B→A/g, '2→1')
      .replace(/\bauspicious\b/g, lang === 'hi' ? 'शुभ' : lang === 'te' ? 'శుభం' : 'शुभम्')
      .replace(/\binauspicious\b/g, lang === 'hi' ? 'अशुभ' : lang === 'te' ? 'అశుభం' : 'अशुभम्');

    for (const [k1, v1] of Object.entries(VARNA_MAP)) {
      description = description.replace(new RegExp(`\\b${k1}\\b`, 'g'), v1[lang]);
    }
    for (const [k2, v2] of Object.entries(VASYA_MAP)) {
      description = description.replace(new RegExp(`\\b${k2}\\b`, 'g'), v2[lang]);
    }
    for (const [ka, va] of Object.entries(YONI_ANIMAL_MAP)) {
      description = description.replace(new RegExp(`\\b${ka}\\b`, 'g'), va[lang]);
    }
    for (const [k3, v3] of Object.entries(GANA_MAP)) {
      description = description.replace(new RegExp(`\\b${k3}\\b`, 'g'), v3[lang]);
    }
    for (const [k4, v4] of Object.entries(NADI_MAP)) {
      description = description.replace(new RegExp(`\\b${k4}\\b`, 'g'), v4[lang]);
    }
    for (const [k5, v5] of Object.entries(REL_UPPER_MAP)) {
      description = description.replace(new RegExp(`\\b${k5}\\b`, 'g'), v5[lang]);
    }
    for (const [k6, v6] of Object.entries(PLANET_NAMES)) {
      description = description.replace(new RegExp(`\\b${k6}\\b`, 'g'), v6[lang]);
    }
  }

  return { name, scriptSubtitle, doshaName, description };
}

export function translateMilanSummary(
  result: {
    totalScore: number;
    maxScore: number;
    compatibility: string;
    kootas: Array<{ name: string; hasDosha: boolean; doshaName?: string }>;
    mangalDosha: { chart1: boolean; chart2: boolean; isCancelled: boolean };
  },
  lang: AppLanguage,
): string {
  const compat = translateCompatibility(result.compatibility, lang);
  const doshas = result.kootas
    .filter((k) => k.hasDosha)
    .map((k) => {
      if (k.doshaName && DOSHA_NAME_MAP[k.doshaName]) return DOSHA_NAME_MAP[k.doshaName][lang];
      return KOOTA_NAME_MAP[k.name]?.[lang] ?? k.name;
    });

  if (lang === 'en') {
    return (
      `Score: ${result.totalScore.toFixed(1)}/${result.maxScore} — ${compat}.` +
      (doshas.length > 0 ? ` Doshas: ${doshas.join(', ')}.` : ' No major doshas.') +
      (result.mangalDosha.chart1 && !result.mangalDosha.isCancelled ? ' Person A has Mangal Dosha.' : '') +
      (result.mangalDosha.chart2 && !result.mangalDosha.isCancelled ? ' Person B has Mangal Dosha.' : '') +
      (result.mangalDosha.isCancelled ? ' Mangal Dosha mutually cancelled.' : '')
    );
  }
  if (lang === 'hi') {
    return (
      `कुल अंक: ${result.totalScore.toFixed(1)}/${result.maxScore} — ${compat}।` +
      (doshas.length > 0 ? ` दोष: ${doshas.join(', ')}।` : ' कोई प्रमुख दोष नहीं।') +
      (result.mangalDosha.chart1 && !result.mangalDosha.isCancelled ? ' प्रथम व्यक्ति में मंगल दोष।' : '') +
      (result.mangalDosha.chart2 && !result.mangalDosha.isCancelled ? ' द्वितीय व्यक्ति में मंगल दोष।' : '') +
      (result.mangalDosha.isCancelled ? ' दोनों में मंगल दोष होने से परस्पर भंग।' : '')
    );
  }
  if (lang === 'te') {
    return (
      `మొత్తం స్కోరు: ${result.totalScore.toFixed(1)}/${result.maxScore} — ${compat}.` +
      (doshas.length > 0 ? ` దోషాలు: ${doshas.join(', ')}.` : ' ప్రధాన దోషాలు లేవు.') +
      (result.mangalDosha.chart1 && !result.mangalDosha.isCancelled ? ' మొదటి వ్యక్తికి కుజ దోషం ఉంది.' : '') +
      (result.mangalDosha.chart2 && !result.mangalDosha.isCancelled ? ' రెండవ వ్యక్తికి కుజ దోషం ఉంది.' : '') +
      (result.mangalDosha.isCancelled ? ' ఇద్దరికీ కుజ దోషం ఉన్నందున పరస్పర భంగం.' : '')
    );
  }
  return (
    `पूर्णाङ्काः: ${result.totalScore.toFixed(1)}/${result.maxScore} — ${compat}।` +
    (doshas.length > 0 ? ` दोषाः: ${doshas.join(', ')}।` : ' प्रमुखदोषः नास्ति।') +
    (result.mangalDosha.chart1 && !result.mangalDosha.isCancelled ? ' प्रथमे कुजदोषः।' : '') +
    (result.mangalDosha.chart2 && !result.mangalDosha.isCancelled ? ' द्वितीये कुजदोषः।' : '') +
    (result.mangalDosha.isCancelled ? ' उभयोः कुजदोषः परस्परं भग्नः।' : '')
  );
}

export function translateGocharaSummary(
  result: {
    transitDate: string;
    planets: Array<{ gochara: { quality: string } }>;
    overallQuality: string;
  },
  lang: AppLanguage,
): string {
  const shubha = result.planets.filter((r) => r.gochara.quality === 'shubha').length;
  const ashubha = result.planets.filter((r) => r.gochara.quality === 'ashubha').length;
  const overall = translateOverallQuality(result.overallQuality, lang);

  if (lang === 'en') {
    const neutral = result.planets.length - shubha - ashubha;
    return `For ${result.transitDate}, the traditional reading is ${overall.toLowerCase()}. Of the ${result.planets.length} transits, ${shubha} ${shubha === 1 ? 'is' : 'are'} rated favorable, ${neutral} neutral and ${ashubha} challenging.`;
  }
  if (lang === 'hi') {
    return `${result.transitDate}: ${shubha} ग्रह शुभ गोचर में, ${ashubha} अशुभ में। समग्र फल: ${overall}।`;
  }
  if (lang === 'te') {
    return `${result.transitDate}: ${shubha} గ్రహాలు శుభ గోచారంలో, ${ashubha} అశుభంలో ఉన్నాయి. మొత్తం: ${overall}.`;
  }
  return `${result.transitDate}: ${shubha} ग्रहाः शुभगोचरे, ${ashubha} अशुभे। समग्रफलम्: ${overall}।`;
}
