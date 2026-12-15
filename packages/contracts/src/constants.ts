import type { BirthInput, PlanetName, ReportLanguage, SevenPlanetName } from './types.js';

export const EXAMPLE_CHART_NAMES = {
  en: 'Example Kundali',
  hi: 'उदाहरण कुंडली',
  te: 'ఉదాహరణ జాతకం',
  sa: 'उदाहरणकुण्डली',
} as const;

export const NEWBORN_CHART_NAMES = {
  en: 'Baby Ananya', hi: 'बालिका अनन्या', te: 'చిన్నారి అనన్య', sa: 'बालिका अनन्या',
} as const;

export function chartDisplayName(input: BirthInput, language: ReportLanguage): string {
  if (!input.isExample) return input.fullName;
  return (input.exampleKind === 'newborn' ? NEWBORN_CHART_NAMES : EXAMPLE_CHART_NAMES)[language];
}

export type RashiElement = 'Agni (Fire)' | 'Prithvi (Earth)' | 'Vayu (Air)' | 'Jala (Water)';
export type RashiModality = 'Chara (Movable)' | 'Sthira (Fixed)' | 'Dwiswabhava (Dual)';
export type RashiPolarity = 'Odd (Male)' | 'Even (Female)';

export interface RashiDefinition {
  index: number; // 1..12
  sanskritName: string;
  englishName: string;
  ruler: SevenPlanetName;
  element: RashiElement;
  modality: RashiModality;
  polarity: RashiPolarity;
}

/** Table 4.1.1: The 12 Rashis (Zodiac Signs) */
export const RASHIS: readonly RashiDefinition[] = [
  { index: 1, sanskritName: 'Mesha', englishName: 'Aries', ruler: 'Mars', element: 'Agni (Fire)', modality: 'Chara (Movable)', polarity: 'Odd (Male)' },
  { index: 2, sanskritName: 'Vrishabha', englishName: 'Taurus', ruler: 'Venus', element: 'Prithvi (Earth)', modality: 'Sthira (Fixed)', polarity: 'Even (Female)' },
  { index: 3, sanskritName: 'Mithuna', englishName: 'Gemini', ruler: 'Mercury', element: 'Vayu (Air)', modality: 'Dwiswabhava (Dual)', polarity: 'Odd (Male)' },
  { index: 4, sanskritName: 'Karka', englishName: 'Cancer', ruler: 'Moon', element: 'Jala (Water)', modality: 'Chara (Movable)', polarity: 'Even (Female)' },
  { index: 5, sanskritName: 'Simha', englishName: 'Leo', ruler: 'Sun', element: 'Agni (Fire)', modality: 'Sthira (Fixed)', polarity: 'Odd (Male)' },
  { index: 6, sanskritName: 'Kanya', englishName: 'Virgo', ruler: 'Mercury', element: 'Prithvi (Earth)', modality: 'Dwiswabhava (Dual)', polarity: 'Even (Female)' },
  { index: 7, sanskritName: 'Tula', englishName: 'Libra', ruler: 'Venus', element: 'Vayu (Air)', modality: 'Chara (Movable)', polarity: 'Odd (Male)' },
  { index: 8, sanskritName: 'Vrishchika', englishName: 'Scorpio', ruler: 'Mars', element: 'Jala (Water)', modality: 'Sthira (Fixed)', polarity: 'Even (Female)' },
  { index: 9, sanskritName: 'Dhanu', englishName: 'Sagittarius', ruler: 'Jupiter', element: 'Agni (Fire)', modality: 'Dwiswabhava (Dual)', polarity: 'Odd (Male)' },
  { index: 10, sanskritName: 'Makara', englishName: 'Capricorn', ruler: 'Saturn', element: 'Prithvi (Earth)', modality: 'Chara (Movable)', polarity: 'Even (Female)' },
  { index: 11, sanskritName: 'Kumbha', englishName: 'Aquarius', ruler: 'Saturn', element: 'Vayu (Air)', modality: 'Sthira (Fixed)', polarity: 'Odd (Male)' },
  { index: 12, sanskritName: 'Meena', englishName: 'Pisces', ruler: 'Jupiter', element: 'Jala (Water)', modality: 'Dwiswabhava (Dual)', polarity: 'Even (Female)' },
] as const;

export interface BhavaDefinition {
  house: number;
  sanskritName: string;
  keyLifeDomains: string;
  structuralGroupings: readonly ('Kendra' | 'Trikona' | 'Panapara' | 'Apoklima' | 'Upachaya' | 'Dusthana' | 'Maraka')[];
}

/** Table 4.1.2: The 12 Bhavas (Houses) & Classifications */
export const BHAVAS: readonly BhavaDefinition[] = [
  { house: 1, sanskritName: 'Tanu', keyLifeDomains: 'Self, Vitality, Physicality, Appearance', structuralGroupings: ['Kendra', 'Trikona'] },
  { house: 2, sanskritName: 'Dhana', keyLifeDomains: 'Speech, Wealth, Family Assets, Early Learning', structuralGroupings: ['Panapara', 'Maraka'] },
  { house: 3, sanskritName: 'Sahaja', keyLifeDomains: 'Siblings, Courage, Communication, Fine Skills', structuralGroupings: ['Apoklima', 'Upachaya'] },
  { house: 4, sanskritName: 'Sukha', keyLifeDomains: 'Mother, Home, Vehicles, Emotional Foundations', structuralGroupings: ['Kendra'] },
  { house: 5, sanskritName: 'Putra', keyLifeDomains: 'Intelligence, Progeny, Past Karma (Purva Punya)', structuralGroupings: ['Trikona', 'Panapara'] },
  { house: 6, sanskritName: 'Ari', keyLifeDomains: 'Obstacles, Health, Debts, Service, Competition', structuralGroupings: ['Dusthana', 'Upachaya', 'Apoklima'] },
  { house: 7, sanskritName: 'Yuvati', keyLifeDomains: 'Spouse, Long-Term Partnerships, Trade', structuralGroupings: ['Kendra', 'Maraka'] },
  { house: 8, sanskritName: 'Randhra', keyLifeDomains: 'Longevity, Transformation, Unearned Assets', structuralGroupings: ['Dusthana', 'Panapara'] },
  { house: 9, sanskritName: 'Dharma', keyLifeDomains: 'Grace, Father, Higher Learning, Philosophy', structuralGroupings: ['Trikona', 'Apoklima'] },
  { house: 10, sanskritName: 'Karma', keyLifeDomains: 'Profession, Public Life, Status, Actions', structuralGroupings: ['Kendra', 'Upachaya'] },
  { house: 11, sanskritName: 'Labha', keyLifeDomains: 'Gains, Networks, Aspirations, Elder Siblings', structuralGroupings: ['Upachaya', 'Panapara'] },
  { house: 12, sanskritName: 'Vyaya', keyLifeDomains: 'Losses, Liberation (Moksha), Solitude, Overseas', structuralGroupings: ['Dusthana', 'Apoklima'] },
] as const;

export interface NakshatraDefinition {
  index: number; // 1..27
  name: string;
  dashaLord: PlanetName;
  padas: readonly [string, string, string, string];
  gana: 'Deva' | 'Manushya' | 'Rakshasa';
  nadi: 'Adi' | 'Madhya' | 'Antya';
}

/** Table 4.1.3: 27 Nakshatras & 108 Namakarana Syllables */
export const NAKSHATRAS: readonly NakshatraDefinition[] = [
  { index: 1, name: 'Ashwini', dashaLord: 'Ketu', padas: ['Chu', 'Che', 'Cho', 'La'], gana: 'Deva', nadi: 'Adi' },
  { index: 2, name: 'Bharani', dashaLord: 'Venus', padas: ['Li', 'Lu', 'Le', 'Lo'], gana: 'Manushya', nadi: 'Madhya' },
  { index: 3, name: 'Krittika', dashaLord: 'Sun', padas: ['A', 'I', 'U', 'E'], gana: 'Rakshasa', nadi: 'Antya' },
  { index: 4, name: 'Rohini', dashaLord: 'Moon', padas: ['O', 'Va', 'Vi', 'Vu'], gana: 'Manushya', nadi: 'Antya' },
  { index: 5, name: 'Mrigashira', dashaLord: 'Mars', padas: ['Ve', 'Vo', 'Ka', 'Ki'], gana: 'Deva', nadi: 'Madhya' },
  { index: 6, name: 'Ardra', dashaLord: 'Rahu', padas: ['Ku', 'Gha', 'Ng', 'Chha'], gana: 'Manushya', nadi: 'Adi' },
  { index: 7, name: 'Punarvasu', dashaLord: 'Jupiter', padas: ['Ke', 'Ko', 'Ha', 'Hi'], gana: 'Deva', nadi: 'Adi' },
  { index: 8, name: 'Pushya', dashaLord: 'Saturn', padas: ['Hu', 'He', 'Ho', 'Da'], gana: 'Deva', nadi: 'Madhya' },
  { index: 9, name: 'Ashlesha', dashaLord: 'Mercury', padas: ['Di', 'Du', 'De', 'Do'], gana: 'Rakshasa', nadi: 'Antya' },
  { index: 10, name: 'Magha', dashaLord: 'Ketu', padas: ['Ma', 'Mi', 'Mu', 'Me'], gana: 'Rakshasa', nadi: 'Antya' },
  { index: 11, name: 'Purva Phalguni', dashaLord: 'Venus', padas: ['Mo', 'Ta', 'Ti', 'Tu'], gana: 'Manushya', nadi: 'Madhya' },
  { index: 12, name: 'Uttara Phalguni', dashaLord: 'Sun', padas: ['Te', 'To', 'Pa', 'Pi'], gana: 'Manushya', nadi: 'Adi' },
  { index: 13, name: 'Hasta', dashaLord: 'Moon', padas: ['Pu', 'Sha', 'Na', 'Tha'], gana: 'Deva', nadi: 'Adi' },
  { index: 14, name: 'Chitra', dashaLord: 'Mars', padas: ['Pe', 'Po', 'Ra', 'Ri'], gana: 'Rakshasa', nadi: 'Madhya' },
  { index: 15, name: 'Swati', dashaLord: 'Rahu', padas: ['Ru', 'Re', 'Ro', 'Ta'], gana: 'Deva', nadi: 'Antya' },
  { index: 16, name: 'Vishakha', dashaLord: 'Jupiter', padas: ['Ti', 'Tu', 'Te', 'To'], gana: 'Rakshasa', nadi: 'Antya' },
  { index: 17, name: 'Anuradha', dashaLord: 'Saturn', padas: ['Na', 'Ni', 'Nu', 'Ne'], gana: 'Deva', nadi: 'Madhya' },
  { index: 18, name: 'Jyeshtha', dashaLord: 'Mercury', padas: ['No', 'Ya', 'Yi', 'Yu'], gana: 'Rakshasa', nadi: 'Adi' },
  { index: 19, name: 'Mula', dashaLord: 'Ketu', padas: ['Ye', 'Yo', 'Bha', 'Bhi'], gana: 'Rakshasa', nadi: 'Adi' },
  { index: 20, name: 'Purva Ashadha', dashaLord: 'Venus', padas: ['Bhu', 'Dha', 'Pha', 'Dha'], gana: 'Manushya', nadi: 'Madhya' },
  { index: 21, name: 'Uttara Ashadha', dashaLord: 'Sun', padas: ['Bhe', 'Bho', 'Ja', 'Ji'], gana: 'Manushya', nadi: 'Antya' },
  { index: 22, name: 'Shravana', dashaLord: 'Moon', padas: ['Khi', 'Khu', 'Khe', 'Kho'], gana: 'Deva', nadi: 'Antya' },
  { index: 23, name: 'Dhanishta', dashaLord: 'Mars', padas: ['Ga', 'Gi', 'Gu', 'Ge'], gana: 'Rakshasa', nadi: 'Madhya' },
  { index: 24, name: 'Shatabhisha', dashaLord: 'Rahu', padas: ['Go', 'Sa', 'Si', 'Su'], gana: 'Rakshasa', nadi: 'Adi' },
  { index: 25, name: 'Purva Bhadrapada', dashaLord: 'Jupiter', padas: ['Se', 'So', 'Da', 'Di'], gana: 'Manushya', nadi: 'Adi' },
  { index: 26, name: 'Uttara Bhadrapada', dashaLord: 'Saturn', padas: ['Du', 'Tha', 'Jha', 'Jna'], gana: 'Manushya', nadi: 'Madhya' },
  { index: 27, name: 'Revati', dashaLord: 'Mercury', padas: ['De', 'Do', 'Cha', 'Chi'], gana: 'Deva', nadi: 'Antya' },
] as const;

/** Traditional Indian birth-name examples keyed by Namakarana Pada Akshara */
export const NAMAKARANA_NAME_SUGGESTIONS: Record<string, readonly string[]> = {
  Chu: ['Chudamani', 'Chudala', 'Chudeshwar'],
  Che: ['Chetan', 'Chetana', 'Chetanesh'],
  Cho: ['Cholan', 'Chokkanath', 'Choleshwari'],
  La: ['Lakshmi', 'Lakshman', 'Lavanya', 'Lalit'],
  Li: ['Likhita', 'Likhit', 'Lila', 'Lingesh'],
  Lu: ['Luv', 'Luvkush', 'Lumbini'],
  Le: ['Lekha', 'Lekhan', 'Lekhika'],
  Lo: ['Lokesh', 'Lopamudra', 'Lohit', 'Lochana'],
  A: ['Aarav', 'Ananya', 'Aditya', 'Aditi'],
  I: ['Ishaan', 'Indira', 'Ishwari', 'Indrajit'],
  U: ['Uday', 'Uma', 'Ujjwal', 'Urvi'],
  E: ['Ekansh', 'Ekta', 'Esha', 'Ekambaram'],
  O: ['Omkar', 'Ojas', 'Ojaswini', 'Omprakash'],
  Va: ['Varun', 'Vani', 'Vasudev', 'Vaishnavi'],
  Vi: ['Vikram', 'Vidya', 'Vishnu', 'Vibha'],
  Vu: ['Vupendra', 'Vrunda', 'Vrishabh'],
  Ve: ['Vedant', 'Veda', 'Venkatesh', 'Veni'],
  Vo: ['Vodana', 'Vohit', 'Vyomesh'],
  Ka: ['Karthik', 'Kavya', 'Kalyan', 'Kalpana'],
  Ki: ['Kiran', 'Kirti', 'Kishore', 'Kinnari'],
  Ku: ['Kunal', 'Kumari', 'Kushal', 'Kunjal'],
  Gha: ['Ghanashyam', 'Ghanendra', 'Ghatotkach'],
  Ng: ['Ngangom', 'Nganba', 'Ngairang'],
  Chha: ['Chhaya', 'Chhatrapati', 'Chhavi'],
  Ke: ['Keshav', 'Ketaki', 'Kedar', 'Keerti'],
  Ko: ['Komal', 'Kotesh', 'Koushik', 'Koyel'],
  Ha: ['Harish', 'Harini', 'Hanumanth', 'Hamsa'],
  Hi: ['Himanshu', 'Hima', 'Hitesh', 'Himani'],
  Hu: ['Hukum', 'Hulasa', 'Huvishka'],
  He: ['Hemant', 'Hema', 'Hemadri', 'Hemalatha'],
  Ho: ['Hotri', 'Homesh', 'Hoysala'],
  Da: ['Darshan', 'Damayanti', 'Dattatreya', 'Daksha'],
  Di: ['Divya', 'Dinesh', 'Dipika', 'Digvijay'],
  Du: ['Durga', 'Dushyant', 'Durgaprasad'],
  De: ['Devansh', 'Devika', 'Devesh', 'Devaki'],
  Do: ['Dola', 'Dolendra', 'Domini'],
  Ma: ['Madhav', 'Madhuri', 'Manoj', 'Manasa'],
  Mi: ['Mihir', 'Mithun', 'Mitali', 'Minakshi'],
  Mu: ['Mukund', 'Murari', 'Mugdha', 'Muktika'],
  Me: ['Meghna', 'Meghnad', 'Menaka', 'Medha'],
  Mo: ['Mohan', 'Mohini', 'Mounika', 'Mokshith'],
  Ta: ['Tarun', 'Tanvi', 'Tapan', 'Tara'],
  Ti: ['Tilak', 'Tirtha', 'Tisha', 'Tirumal'],
  Tu: ['Tushar', 'Tulasi', 'Tulsi', 'Tuhin'],
  Te: ['Tejas', 'Tejaswini', 'Tejashree', 'Tejendra'],
  To: ['Toshit', 'Toral', 'Toran', 'Toshani'],
  Pa: ['Pranav', 'Padma', 'Parth', 'Pavani'],
  Pi: ['Piyush', 'Pinaki', 'Piyali', 'Pitambar'],
  Pu: ['Puneet', 'Puja', 'Purushottam', 'Purnima'],
  Sha: ['Shankar', 'Shalini', 'Shashank', 'Sharada'],
  Na: ['Narayan', 'Nandini', 'Nagaraj', 'Nalini'],
  Tha: ['Thakur', 'Tharun', 'Tharika'],
  Pe: ['Perumal', 'Pemraj', 'Pema'],
  Po: ['Poonam', 'Pournami', 'Poshan', 'Potana'],
  Ra: ['Raghav', 'Radha', 'Rajesh', 'Ramya'],
  Ri: ['Rishi', 'Ritu', 'Rishabh', 'Riddhi'],
  Ru: ['Rudra', 'Rukmini', 'Rupesh', 'Ruchira'],
  Re: ['Revati', 'Renuka', 'Revanth', 'Rekha'],
  Ro: ['Rohan', 'Rohini', 'Rohit', 'Roshni'],
  Ni: ['Nikhil', 'Niharika', 'Nitin', 'Nitya'],
  Nu: ['Nutan', 'Nupur', 'Nupura'],
  Ne: ['Neeraj', 'Neha', 'Nethra', 'Neela'],
  No: ['Nokesh', 'Nolini', 'Nohar'],
  Ya: ['Yash', 'Yamini', 'Yashwant', 'Yamuna'],
  Yi: ['Yitesh', 'Yishaan', 'Yindira'],
  Yu: ['Yuvraj', 'Yudhishthir', 'Yukta', 'Yugandhar'],
  Ye: ['Yeshwant', 'Yellappa', 'Yeshaswini'],
  Yo: ['Yogesh', 'Yogita', 'Yogananda', 'Yojana'],
  Bha: ['Bhaskar', 'Bhavana', 'Bharath', 'Bhavani'],
  Bhi: ['Bhishma', 'Bhimsen', 'Bhima'],
  Bhu: ['Bhuvan', 'Bhumika', 'Bhupendra', 'Bhuvana'],
  Dha: ['Dhanush', 'Dhanalakshmi', 'Dharma', 'Dhanya'],
  Pha: ['Phalgun', 'Phalguni', 'Phanishwar', 'Phani'],
  Bhe: ['Bheru', 'Bheshaj', 'Bherunda'],
  Bho: ['Bhojraj', 'Bhoomi', 'Bholanath'],
  Ja: ['Jayant', 'Janaki', 'Jagadish', 'Jaya'],
  Ji: ['Jitendra', 'Jigna', 'Jignesh', 'Jivika'],
  Khi: ['Khirad', 'Khilendra', 'Khitish'],
  Khu: ['Khushal', 'Khushi', 'Khushwant', 'Khushbu'],
  Khe: ['Khemraj', 'Khema', 'Khetan'],
  Kho: ['Khogen', 'Khogesh', 'Khosla'],
  Ga: ['Ganesh', 'Gayatri', 'Gaurav', 'Ganga'],
  Gi: ['Girish', 'Gitanjali', 'Giridhar', 'Gita'],
  Gu: ['Gurudev', 'Gunjan', 'Guna', 'Gunavati'],
  Ge: ['Geeta', 'Geetanjali', 'Geetesh', 'Gehna'],
  Go: ['Gopal', 'Gowri', 'Govind', 'Godavari'],
  Sa: ['Sandeep', 'Saraswati', 'Surya', 'Sahana'],
  Si: ['Siddharth', 'Sindhu', 'Sita', 'Simran'],
  Su: ['Subhash', 'Sunita', 'Suresh', 'Suhasini'],
  Se: ['Seshadri', 'Seema', 'Seetha', 'Senapati'],
  So: ['Somnath', 'Sonia', 'Somashekar', 'Soumya'],
  Jha: ['Jhansi', 'Jhanak', 'Jhankar'],
  Jna: ['Jnana', 'Jnaneshwar', 'Jnanadeva', 'Jnanavi'],
  Cha: ['Chandan', 'Chandrika', 'Charan', 'Chaitanya'],
  Chi: ['Chirag', 'Chitra', 'Chidambaram', 'Chinmayi'],
} as const;

export function getNamakaranaNameSuggestions(syllable: string): string[] {
  const exact = NAMAKARANA_NAME_SUGGESTIONS[syllable];
  if (exact && exact.length > 0) {
    return [...exact];
  }
  const normalized = syllable.trim();
  const match = Object.entries(NAMAKARANA_NAME_SUGGESTIONS).find(
    ([key]) => key.toLowerCase() === normalized.toLowerCase(),
  );
  if (match) {
    return [...match[1]];
  }
  return [`${normalized}dev`, `${normalized}priya`, `${normalized}nand`];
}

export const TITHI_NAMES: readonly string[] = [
  'Pratipada',
  'Dwitiya',
  'Tritiya',
  'Chaturthi',
  'Panchami',
  'Shashthi',
  'Saptami',
  'Ashtami',
  'Navami',
  'Dashami',
  'Ekadashi',
  'Dwadashi',
  'Trayodashi',
  'Chaturdashi',
  'Purnima',
  'Pratipada',
  'Dwitiya',
  'Tritiya',
  'Chaturthi',
  'Panchami',
  'Shashthi',
  'Saptami',
  'Ashtami',
  'Navami',
  'Dashami',
  'Ekadashi',
  'Dwadashi',
  'Trayodashi',
  'Chaturdashi',
  'Amavasya',
] as const;

export const NITYA_YOGA_NAMES: readonly string[] = [
  'Vishkambha',
  'Priti',
  'Ayushman',
  'Saubhagya',
  'Shobhana',
  'Atiganda',
  'Sukarma',
  'Dhriti',
  'Shoola',
  'Ganda',
  'Vriddhi',
  'Dhruva',
  'Vyaghata',
  'Harshana',
  'Vajra',
  'Siddhi',
  'Vyatipata',
  'Variyan',
  'Parigha',
  'Shiva',
  'Siddha',
  'Sadhya',
  'Shubha',
  'Shukla',
  'Brahma',
  'Indra',
  'Vaidhriti',
] as const;

export const MOVABLE_KARANAS: readonly string[] = [
  'Bava',
  'Balava',
  'Kaulava',
  'Taitila',
  'Gara',
  'Vanija',
  'Vishti',
] as const;

export const FIXED_KARANAS: readonly string[] = [
  'Shakuni',
  'Chatushpada',
  'Naga',
  'Kimstughna',
] as const;

export const VARA_DEFINITIONS: readonly {
  english: string;
  sanskrit: string;
  planetRuler: SevenPlanetName;
}[] = [
  { english: 'Sunday', sanskrit: 'Ravivara', planetRuler: 'Sun' },
  { english: 'Monday', sanskrit: 'Somavara', planetRuler: 'Moon' },
  { english: 'Tuesday', sanskrit: 'Mangalavara', planetRuler: 'Mars' },
  { english: 'Wednesday', sanskrit: 'Budhavara', planetRuler: 'Mercury' },
  { english: 'Thursday', sanskrit: 'Guruvara', planetRuler: 'Jupiter' },
  { english: 'Friday', sanskrit: 'Shukravara', planetRuler: 'Venus' },
  { english: 'Saturday', sanskrit: 'Shanivara', planetRuler: 'Saturn' },
] as const;

export const VIMSHOTTARI_SEQUENCE: readonly { lord: PlanetName; years: number }[] = [
  { lord: 'Ketu', years: 7 },
  { lord: 'Venus', years: 20 },
  { lord: 'Sun', years: 6 },
  { lord: 'Moon', years: 10 },
  { lord: 'Mars', years: 7 },
  { lord: 'Rahu', years: 18 },
  { lord: 'Jupiter', years: 16 },
  { lord: 'Saturn', years: 19 },
  { lord: 'Mercury', years: 17 },
] as const;

export const MINIMUM_SHADBALA_RUPAS: Record<SevenPlanetName, number> = {
  Sun: 6.5,
  Moon: 6.0,
  Mars: 5.0,
  Mercury: 7.0,
  Jupiter: 6.5,
  Venus: 5.5,
  Saturn: 5.0,
};

export const NAKSHATRA_SPAN_DEG = 360 / 27; // 13.333333333333334
export const PADA_SPAN_DEG = 360 / 108; // 3.3333333333333335

// ─── Ashtottari Dasha (108-year cycle, BPHS Ch. 46) ─────────────────────────

export const ASHTOTTARI_SEQUENCE: readonly { lord: Exclude<PlanetName, 'Ketu'>; years: number }[] = [
  { lord: 'Sun', years: 6 },
  { lord: 'Moon', years: 15 },
  { lord: 'Mars', years: 8 },
  { lord: 'Mercury', years: 17 },
  { lord: 'Saturn', years: 10 },
  { lord: 'Jupiter', years: 19 },
  { lord: 'Rahu', years: 12 },
  { lord: 'Venus', years: 21 },
] as const;

/**
 * Maps nakshatra index (1..27) to Ashtottari Dasha lord (BPHS Ch. 46).
 * 8-lord 108-year cycle: Sun(6-9), Moon(10-12), Mars(13-16), Mercury(17-19),
 * Saturn(20-22), Jupiter(23-25), Rahu(26-27,1-2), Venus(3-5).
 */
export const ASHTOTTARI_NAKSHATRA_LORD: Record<number, Exclude<PlanetName, 'Ketu'>> = {
  1: 'Rahu',    // Ashwini
  2: 'Rahu',    // Bharani
  3: 'Venus',   // Krittika
  4: 'Venus',   // Rohini
  5: 'Venus',   // Mrigashira
  6: 'Sun',     // Ardra
  7: 'Sun',     // Punarvasu
  8: 'Sun',     // Pushya
  9: 'Sun',     // Ashlesha
  10: 'Moon',   // Magha
  11: 'Moon',   // Purva Phalguni
  12: 'Moon',   // Uttara Phalguni
  13: 'Mars',   // Hasta
  14: 'Mars',   // Chitra
  15: 'Mars',   // Swati
  16: 'Mars',   // Vishakha
  17: 'Mercury',// Anuradha
  18: 'Mercury',// Jyeshtha
  19: 'Mercury',// Mula
  20: 'Saturn', // Purva Ashadha
  21: 'Saturn', // Uttara Ashadha
  22: 'Saturn', // Shravana
  23: 'Jupiter',// Dhanishta
  24: 'Jupiter',// Shatabhisha
  25: 'Jupiter',// Purva Bhadrapada
  26: 'Rahu',   // Uttara Bhadrapada
  27: 'Rahu',   // Revati
} as const;
