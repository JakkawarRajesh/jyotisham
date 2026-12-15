import { chartDisplayName, type ChartSnapshot, type ReportLanguage } from '@jyotisham/contracts';
import { DateTime } from 'luxon';

export function pdfTitle(language: ReportLanguage): string {
  return { en: 'Janma Kundali', hi: 'जन्म कुंडली', te: 'జన్మ కుండలి', sa: 'जन्मकुण्डली' }[language];
}

export function pdfPersonName(chart: ChartSnapshot, language: ReportLanguage): string {
  return chartDisplayName(chart.birthInput, language);
}

// A search alias can be a historical name or a district, so use known display
// forms only. Modern proper names often have the same spelling in Devanagari.
const place = (hi: string, te: string, sa = hi) => ({ hi, te, sa });
const indianPlaces = new Map(Object.entries({
  India: place('भारत', 'భారతదేశం', 'भारतम्'),
  'Andaman and Nicobar': place('अंडमान और निकोबार', 'అండమాన్ మరియు నికోబార్', 'अण्डमाननिकोबारद्वीपाः'),
  'Andhra Pradesh': place('आंध्र प्रदेश', 'ఆంధ్ర ప్రదేశ్', 'आन्ध्रप्रदेशः'),
  'Arunachal Pradesh': place('अरुणाचल प्रदेश', 'అరుణాచల్ ప్రదేశ్', 'अरुणाचलप्रदेशः'),
  Assam: place('असम', 'అస్సాం', 'असमः'),
  Bihar: place('बिहार', 'బిహార్', 'बिहारः'),
  Chandigarh: place('चंडीगढ़', 'చండీగఢ్', 'चण्डीगढम्'),
  Chhattisgarh: place('छत्तीसगढ़', 'ఛత్తీస్‌గఢ్', 'छत्तीसगढम्'),
  'Dadra and Nagar Haveli and Daman and Diu': place('दादरा और नगर हवेली और दमन और दीव', 'దాద్రా నగర్ హవేలీ మరియు దమన్ దీయూ', 'दादरा नगरहवेली दमनं दीवश्च'),
  Delhi: place('दिल्ली', 'ఢిల్లీ', 'देहली'),
  Goa: place('गोवा', 'గోవా'),
  Gujarat: place('गुजरात', 'గుజరాత్', 'गुजरातम्'),
  Haryana: place('हरियाणा', 'హర్యానా'),
  'Himachal Pradesh': place('हिमाचल प्रदेश', 'హిమాచల్ ప్రదేశ్', 'हिमाचलप्रदेशः'),
  'Jammu and Kashmir': place('जम्मू और कश्मीर', 'జమ్మూ మరియు కశ్మీర్', 'जम्मूकाश्मीरम्'),
  Jharkhand: place('झारखंड', 'ఝార్ఖండ్', 'झारखण्डः'),
  Karnataka: place('कर्नाटक', 'కర్ణాటక', 'कर्णाटकम्'),
  Kerala: place('केरल', 'కేరళ', 'केरलम्'),
  Ladakh: place('लद्दाख', 'లద్దాఖ్'),
  Lakshadweep: place('लक्षद्वीप', 'లక్షద్వీప్', 'लक्षद्वीपाः'),
  'Madhya Pradesh': place('मध्य प्रदेश', 'మధ్య ప్రదేశ్', 'मध्यप्रदेशः'),
  Maharashtra: place('महाराष्ट्र', 'మహారాష్ట్ర', 'महाराष्ट्रम्'),
  Manipur: place('मणिपुर', 'మణిపూర్', 'मणिपुरम्'),
  Meghalaya: place('मेघालय', 'మేఘాలయ', 'मेघालयः'),
  Mizoram: place('मिज़ोरम', 'మిజోరాం', 'मिजोरम्'),
  Nagaland: place('नागालैंड', 'నాగాలాండ్', 'नागालैण्ड्'),
  Odisha: place('ओडिशा', 'ఒడిశా'),
  Puducherry: place('पुदुचेरी', 'పుదుచ్చేరి'),
  Punjab: place('पंजाब', 'పంజాబ్', 'पञ्जाबः'),
  Rajasthan: place('राजस्थान', 'రాజస్థాన్', 'राजस्थानम्'),
  Sikkim: place('सिक्किम', 'సిక్కిం', 'सिक्किम्'),
  'Tamil Nadu': place('तमिलनाडु', 'తమిళనాడు', 'तमिलनाडुः'),
  Telangana: place('तेलंगाना', 'తెలంగాణ', 'तेलङ्गाना'),
  Tripura: place('त्रिपुरा', 'త్రిపుర'),
  'Uttar Pradesh': place('उत्तर प्रदेश', 'ఉత్తర ప్రదేశ్', 'उत्तरप्रदेशः'),
  Uttarakhand: place('उत्तराखंड', 'ఉత్తరాఖండ్', 'उत्तराखण्डः'),
  'West Bengal': place('पश्चिम बंगाल', 'పశ్చిమ బెంగాల్', 'पश्चिमबङ्गः'),

  Ahmedabad: place('अहमदाबाद', 'అహ్మదాబాద్', 'अहमदाबाद्'),
  Amaravati: place('अमरावती', 'అమరావతి'),
  Anantapur: place('अनंतपुर', 'అనంతపురం', 'अनन्तपुरम्'),
  Bengaluru: place('बेंगलुरु', 'బెంగళూరు', 'बेङ्गलूरु'),
  Bhopal: place('भोपाल', 'భోపాల్', 'भोपालम्'),
  Chennai: place('चेन्नई', 'చెన్నై', 'चेन्नै'),
  Guntur: place('गुंटूर', 'గుంటూరు', 'गुण्टूरु'),
  Hyderabad: place('हैदराबाद', 'హైదరాబాద్', 'हैदराबाद्'),
  Jaipur: place('जयपुर', 'జైపూర్', 'जयपुरम्'),
  Kadapa: place('कडपा', 'కడప'),
  Kakinada: place('काकीनाडा', 'కాకినాడ'),
  Karimnagar: place('करीमनगर', 'కరీంనగర్', 'करीमनगरम्'),
  Khammam: place('खम्मम', 'ఖమ్మం', 'खम्मम्'),
  Kochi: place('कोच्चि', 'కొచ్చి'),
  Kolkata: place('कोलकाता', 'కోల్‌కతా'),
  Kurnool: place('कर्नूल', 'కర్నూలు', 'कर्नूलु'),
  Lucknow: place('लखनऊ', 'లక్నో'),
  Mumbai: place('मुंबई', 'ముంబై', 'मुम्बई'),
  Mysuru: place('मैसूरु', 'మైసూరు'),
  Nagpur: place('नागपुर', 'నాగపూర్', 'नागपुरम्'),
  Nellore: place('नेल्लोर', 'నెల్లూరు', 'नेल्लूरु'),
  'New Delhi': place('नई दिल्ली', 'న్యూఢిల్లీ', 'नवदेहली'),
  Nizamabad: place('निज़ामाबाद', 'నిజామాబాద్', 'निजामाबाद्'),
  Patna: place('पटना', 'పట్నా'),
  Pune: place('पुणे', 'పుణె'),
  Rajahmundry: place('राजमुंदरी', 'రాజమండ్రి', 'राजमहेन्द्रवरम्'),
  Secunderabad: place('सिकंदराबाद', 'సికింద్రాబాద్', 'सिकन्दराबाद्'),
  Surat: place('सूरत', 'సూరత్', 'सूरतम्'),
  Tirupati: place('तिरुपति', 'తిరుపతి', 'तिरुपतिः'),
  Varanasi: place('वाराणसी', 'వారాణసి'),
  Vijayawada: place('विजयवाड़ा', 'విజయవాడ', 'विजयवाडा'),
  Visakhapatnam: place('विशाखापत्तनम', 'విశాఖపట్నం', 'विशाखपट्टणम्'),
  Warangal: place('वारंगल', 'వరంగల్', 'वारङ्गल्'),
}));

export function pdfPlaceName(chart: ChartSnapshot, language: ReportLanguage): string {
  const { placeName, ianaTimezone } = chart.birthInput;
  if (language === 'en' || !['Asia/Kolkata', 'Asia/Calcutta'].includes(ianaTimezone)) return placeName;
  return placeName.split(',').map(part => indianPlaces.get(part.trim())?.[language] ?? part.trim()).join(', ');
}

export function pdfDate(iso: string, zone: string, language: ReportLanguage, long = false): string {
  const date = DateTime.fromISO(iso, { zone });
  // The Gregorian date in the birthplace's time zone is what the charts use.
  // Numeric dates avoid relying on Sanskrit month names in the host's ICU data.
  if (language === 'sa') return date.toFormat('dd-MM-yyyy', { locale: 'en' });
  return date.toFormat(long ? 'd MMMM yyyy' : 'd MMM yyyy', { locale: language });
}
