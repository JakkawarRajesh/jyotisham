import type { AppLanguage } from '../../i18n';

interface ToolSection {
  label: string;
  description: string;
  points: [string, string, string];
  action: string;
}

interface LandingGuide {
  privacyLink: string;
  privacyTitle: string;
  privacyBody: string;
  privacyExtra: string;
  sections: [ToolSection, ToolSection, ToolSection, ToolSection];
}

export const guide: Record<AppLanguage, LandingGuide> = {
  en: {
    privacyLink: 'Your charts are saved only in this browser',
    privacyTitle: 'Where your charts are saved',
    privacyBody: 'Your saved charts live in this browser on this device. Clearing site data removes them. Jyotisham has no permanent chart database. To calculate charts and prepare reports, the server keeps up to 100 recent charts and their reports in memory until deletion, replacement, or restart.',
    privacyExtra: 'Place suggestions come from our city list. Only “Search online” sends the place name to a map provider. If you choose an optional AI report, Gemini receives chart placements, language, minor status, and selected report text. Your name and birth details are excluded from that request.',
    sections: [
      {
        label: 'Birth chart',
        description: 'Enter your birth date, exact time, and place to map the planets at birth. Find your rising sign, see which star group the Moon occupied, and follow the planetary periods called Dashas.',
        points: ['Panchanga and divisional charts', 'Planetary strengths, Yogas, and Dashas', 'A PDF reading in your chosen language'],
        action: 'Create a birth chart',
      },
      {
        label: 'Compatibility',
        description: 'Choose two birth charts saved in this browser to explore traditional compatibility. See how each person’s Moon sign and birth star contribute to eight scores, known as Kootas, with a short explanation of each.',
        points: ['Compatibility score out of 36', 'Breakdown of all eight Kootas', 'Mangal Dosha and cancellation checks'],
        action: 'Compare two charts',
      },
      {
        label: 'Planetary transits',
        description: 'Open a birth chart and choose a date to see where the planets are that day. Compare their positions with your Moon sign and rising sign at birth, then read a summary of the transits.',
        points: ['Planetary signs and retrograde motion', 'Houses from the Moon and Lagna', 'Conjunctions with planets at birth'],
        action: 'Explore transits',
      },
      {
        label: 'Auspicious times',
        description: 'Choose a location and date range for a wedding, housewarming, journey, or another occasion. We check the Sun and Moon each hour and use the five parts of the Hindu calendar (Panchanga) to rank local times for your occasion.',
        points: ['Date ranges up to 90 days', 'Hourly options in local time', 'Scores tailored to your occasion'],
        action: 'Find a Muhurtha',
      },
    ],
  },
  hi: {
    privacyLink: 'आपकी कुण्डलियाँ केवल इसी ब्राउज़र में सहेजी जाती हैं',
    privacyTitle: 'आपकी कुण्डलियाँ कहाँ सहेजी जाती हैं',
    privacyBody: 'आपकी कुण्डलियाँ इस डिवाइस के इसी ब्राउज़र में सहेजी जाती हैं। साइट का डेटा साफ़ करने पर वे मिट जाएँगी। कोई स्थायी डेटाबेस नहीं है। सर्वर की मेमोरी में हाल की अधिकतम 100 कुण्डलियाँ और उनकी रिपोर्ट रहती हैं। हटाने पर, नई कुण्डलियाँ उनकी जगह लेने पर या सर्वर दोबारा शुरू होने पर वे मिट जाती हैं।',
    privacyExtra: 'स्थानों के सुझाव हमारी शहरों की सूची से आते हैं। “ऑनलाइन खोजें” चुनने पर ही स्थान का नाम मानचित्र सेवा को भेजा जाता है। वैकल्पिक एआई रिपोर्ट चुनने पर Gemini को ग्रहों की स्थिति, भाषा, नाबालिग होने की जानकारी और रिपोर्ट के कुछ अंश मिलते हैं। नाम और जन्म विवरण नहीं भेजे जाते।',
    sections: [
      {
        label: 'जन्मपत्री',
        description: 'जन्म के समय ग्रहों की स्थिति देखने के लिए जन्म की तारीख, सही समय और स्थान भरें। अपना लग्न और चन्द्रमा का जन्म नक्षत्र जानें और देखें कि कौन सी ग्रह दशा कब आती है।',
        points: ['पञ्चाङ्ग और वर्ग कुण्डलियाँ', 'ग्रहबल, योग और दशाएँ', 'आपकी चुनी हुई भाषा में पीडीएफ़ रिपोर्ट'],
        action: 'जन्म कुण्डली बनाएँ',
      },
      {
        label: 'वैवाहिक अनुकूलता',
        description: 'पारम्परिक मिलान के लिए इस ब्राउज़र में सहेजी गई दो जन्म कुण्डलियाँ चुनें। दोनों की चन्द्र राशि और जन्म नक्षत्र के आधार पर आठ कूटों के अंक और प्रत्येक का संक्षिप्त अर्थ देखें।',
        points: ['36 में से मिले गुण', 'आठों कूटों का विवरण', 'मंगल दोष और उसके परिहार की जाँच'],
        action: 'दो कुण्डलियाँ मिलाएँ',
      },
      {
        label: 'ग्रहों की चाल',
        description: 'जन्म कुण्डली खोलें और किसी दिन ग्रहों की स्थिति देखने के लिए तारीख चुनें। ग्रहों की स्थिति की तुलना अपनी जन्म राशि और लग्न से करें और गोचर का सार पढ़ें।',
        points: ['ग्रहों की राशि और वक्री चाल', 'चन्द्रमा और लग्न से भाव', 'जन्मकालीन ग्रहों से युति'],
        action: 'गोचर देखें',
      },
      {
        label: 'शुभ समय',
        description: 'विवाह, गृह प्रवेश, यात्रा या किसी अन्य अवसर के लिए स्थान और तारीखों की सीमा चुनें। हर घंटे सूर्य और चन्द्रमा की स्थिति से पंचांग के पाँच अंगों की गणना करके स्थानीय समय की तुलना करें।',
        points: ['90 दिनों तक की अवधि', 'स्थानीय समय के अनुसार हर घंटे का आकलन', 'अवसर के अनुसार अंक'],
        action: 'मुहूर्त खोजें',
      },
    ],
  },
  te: {
    privacyLink: 'మీ జాతకాలను ఈ బ్రౌజర్‌లో మాత్రమే భద్రపరుస్తాం',
    privacyTitle: 'మీ జాతకాలను ఎక్కడ భద్రపరుస్తాం?',
    privacyBody: 'మీ జాతకాలను ఈ పరికరంలోని ఈ బ్రౌజర్‌లో మాత్రమే భద్రపరుస్తాం. సైట్ డేటాను తొలగిస్తే జాతకాలు కూడా తొలగిపోతాయి. జాతకాలకు శాశ్వత డేటాబేస్ లేదు. సర్వర్ మెమరీలో ఇటీవల గణించిన గరిష్ఠంగా 100 జాతకాలు, వాటి నివేదికలు ఉంటాయి. వాటిని తొలగించినప్పుడు, వాటి స్థానంలో కొత్తవి వచ్చినప్పుడు లేదా సర్వర్ మళ్లీ ప్రారంభమైనప్పుడు అవి తొలగిపోతాయి.',
    privacyExtra: 'ప్రదేశాల సూచనలు మా పట్టణాల జాబితా నుంచి వస్తాయి. “ఆన్‌లైన్‌లో వెతకండి” ఎంచుకున్నప్పుడే ప్రదేశం పేరును మ్యాప్ సేవకు పంపుతాం. ఐచ్ఛిక ఏఐ నివేదికను ఎంచుకుంటే గ్రహస్థితులు, భాష, మైనర్ అవునా కాదా అన్న సమాచారం, నివేదికలో కొంత భాగం Geminiకి పంపుతాం. పేరు, జన్మ వివరాలు పంపము.',
    sections: [
      {
        label: 'జాతక చక్రం',
        description: 'మీరు పుట్టిన తేదీ, ఖచ్చితమైన సమయం, ప్రదేశం నమోదు చేసి అప్పటి గ్రహ స్థానాలను చూడండి. మీ లగ్నం, జన్మ నక్షత్రం తెలుసుకుని, ఏ గ్రహ దశ ఎప్పుడు వస్తుందో గమనించండి.',
        points: ['పంచాంగం, వర్గ చక్రాలు', 'గ్రహబలాలు, యోగాలు, దశలు', 'మీరు ఎంచుకున్న భాషలో పీడీఎఫ్ నివేదిక'],
        action: 'జన్మ కుండలి రూపొందించండి',
      },
      {
        label: 'వివాహ పొంతన',
        description: 'సంప్రదాయ పద్ధతిలో పొంతన చూడడానికి ఈ బ్రౌజర్‌లో భద్రపరచిన రెండు జాతకాలను ఎంచుకోండి. ఇద్దరి చంద్ర రాశులు, జన్మ నక్షత్రాల ఆధారంగా ఎనిమిది కూటాలకు లభించిన గుణాలు, ప్రతి కూటానికి చిన్న వివరణ చూడండి.',
        points: ['36కి వచ్చిన గుణాలు', 'ఎనిమిది కూటాల వివరాలు', 'కుజ దోషం, దోష భంగ పరిశీలన'],
        action: 'రెండు జాతకాలు పోల్చండి',
      },
      {
        label: 'గ్రహ సంచారం',
        description: 'జాతకాన్ని తెరిచి, ఒక తేదీని ఎంచుకుని ఆ రోజు గ్రహాలు ఎక్కడ ఉన్నాయో చూడండి. మీ జన్మ రాశి, లగ్నంతో ఆ గ్రహ స్థానాలను పోల్చి గోచార సారాంశాన్ని చదవండి.',
        points: ['గ్రహాల రాశులు, వక్ర గతి', 'చంద్రుడు, లగ్నం నుంచి భావాలు', 'జన్మకాల గ్రహాలతో యుతులు'],
        action: 'గోచారం చూడండి',
      },
      {
        label: 'శుభ సమయాలు',
        description: 'వివాహం, గృహప్రవేశం, ప్రయాణం లేదా మరో సందర్భానికి ప్రదేశం, తేదీల పరిధి ఎంచుకోండి. ప్రతి గంటకు సూర్యచంద్రుల స్థానాలతో లెక్కించిన పంచాంగంలోని ఐదు అంశాల ఆధారంగా స్థానిక సమయాలను పోల్చండి.',
        points: ['90 రోజుల వరకు తేదీల పరిధి', 'స్థానిక సమయం ప్రకారం గంటల వారీగా ఎంపికలు', 'సందర్భానికి తగిన స్కోర్లు'],
        action: 'ముహూర్తం వెతకండి',
      },
    ],
  },
  sa: {
    privacyLink: 'कुण्डल्यः अस्मिन्नेव विचरके सञ्चीयन्ते',
    privacyTitle: 'कुण्डल्यः कुत्र सञ्चीयन्ते?',
    privacyBody: 'अस्य उपकरणस्य अस्मिन्नेव विचरके कुण्डल्यः सञ्चीयन्ते। जालस्थलस्य दत्तांशान् अपाकरोति चेत् कुण्डल्योऽपि नश्यन्ति। स्थायी दत्तांशसङ्ग्रहो नास्ति। सेवकयन्त्रस्य स्मृतौ अधिकतमं शतं नूतनतमाः कुण्डल्यः तासां प्रतिवेदनानि च तिष्ठन्ति। अपसारणे, अन्यकुण्डलीभिः प्रतिस्थापने वा सेवकयन्त्रस्य पुनरारम्भे वा तानि नश्यन्ति।',
    privacyExtra: 'स्थानानि अस्माकं नगरसूच्याः प्रदर्श्यन्ते। “अन्तर्जाले अन्विष्यतु” इति विकल्पे चिते एव स्थाननाम मानचित्रसेवायै प्रेष्यते। कृत्रिमबुद्ध्या निर्मितं प्रतिवेदनं वृणोति चेत् ग्रहस्थितिः, भाषा, अल्पवयस्कत्वसूचना, प्रतिवेदनस्य केचन अंशाश्च Gemini इत्यस्मै प्रेष्यन्ते। नाम जन्मविवरणं च न प्रेष्येते।',
    sections: [
      {
        label: 'जन्मपत्रिका',
        description: 'जन्मकालीनां ग्रहस्थितिं द्रष्टुं जन्मदिनं यथार्थं जन्मसमयं जन्मस्थानं च लिखतु। स्वकीयं लग्नं जन्मनक्षत्रं च जानातु, ग्रहदशानां कालक्रमं च पश्यतु।',
        points: ['पञ्चाङ्गं वर्गचक्राणि च', 'ग्रहबलं योगाः दशाश्च', 'चयनितभाषायां पीडीएफ्-प्रतिवेदनम्'],
        action: 'जन्मकुण्डलीं रचयतु',
      },
      {
        label: 'दाम्पत्यानुकूल्यम्',
        description: 'पारम्परिकमेलनाय अस्मिन् विचरके सञ्चिते द्वे जन्मकुण्डल्यौ चिनोतु। उभयोश्चन्द्रराशिं जन्मनक्षत्रं च आधृत्य प्रत्येकस्य कूटस्य गुणान् सङ्क्षिप्तं विवरणं च पश्यतु।',
        points: ['षट्त्रिंशति गुणेषु प्राप्तगुणाः', 'अष्टानां कूटानां विवरणम्', 'मङ्गलदोषस्य तद्भङ्गस्य च परीक्षा'],
        action: 'कुण्डल्योर्मेलनं करोतु',
      },
      {
        label: 'ग्रहसञ्चारः',
        description: 'जन्मकुण्डलीम् उद्घाट्य दिनं चिनोतु, तद्दिनस्य ग्रहस्थितिं च पश्यतु। जन्मराशेर्लग्नाच्च ग्रहस्थानानि निरीक्ष्य गोचरस्य सारांशं पठतु।',
        points: ['ग्रहाणां राशयो वक्रगतिश्च', 'चन्द्राल्लग्नाच्च भावाः', 'जन्मकालीनग्रहैः सह युतयः'],
        action: 'गोचरं पश्यतु',
      },
      {
        label: 'शुभसमयाः',
        description: 'विवाहाय गृहप्रवेशाय यात्रायै अन्यकार्याय वा स्थानं कालावधिं च चिनोतु। प्रतिघण्टं सूर्यचन्द्रस्थित्या गणितैः पञ्चाङ्गस्य अङ्गैः स्थानीयसमयान् तुलयतु।',
        points: ['नवतिदिनपर्यन्तं कालावधिः', 'स्थानीयसमयानुसारं प्रतिघण्टं विकल्पाः', 'कार्यानुसारं गुणाः'],
        action: 'मुहूर्तम् अन्विष्यतु',
      },
    ],
  },
};
