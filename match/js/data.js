// Dropdown choices: [value stored in the database, Hindi, Marathi]. Marathi falls back to Hindi.
// Anything a member adds through "Other" is kept in the database table "directory" and joins these lists.
import { lang } from './i18n.js';

export const OPTIONS = {
  gender: [['Woman','महिला','स्त्री'],['Man','पुरुष','पुरुष'],['Other','अन्य','इतर']],
  marital_status: [['Never married','अविवाहित'],['Divorced','तलाकशुदा','घटस्फोटित'],['Widowed','विधवा / विधुर'],['Separated','अलग रह रहे हैं','विभक्त'],['Annulled','विवाह निरस्त','विवाह रद्द']],
  religion: [['Hindu','हिंदू'],['Jain','जैन'],['Buddhist','बौद्ध'],['Sikh','सिख','शीख'],['Muslim','मुस्लिम'],['Christian','ईसाई','ख्रिश्चन'],['Prefer not to say','बताना नहीं चाहते','सांगू इच्छित नाही']],
  category: [['Open / General','खुला / सामान्य','खुला प्रवर्ग'],['OBC','ओबीसी'],['SEBC','एसईबीसी'],['EWS','ईडब्ल्यूएस'],['SC','अनुसूचित जाति (SC)','अनुसूचित जाती (SC)'],['ST','अनुसूचित जनजाति (ST)','अनुसूचित जमाती (ST)'],['VJ / DT (NT-A)','विमुक्त जाति (NT-A)','विमुक्त जाती (NT-A)'],['NT-B','एनटी-बी'],['NT-C','एनटी-सी'],['NT-D','एनटी-डी'],['SBC','एसबीसी','विशेष मागास प्रवर्ग (SBC)'],['Prefer not to say','बताना नहीं चाहते','सांगू इच्छित नाही']],
  caste: [['Agri','आगरी'],['Banjara','बंजारा'],['Bari','बारी'],['Beldar','बेलदार'],['Bhandari','भंडारी'],['Bhavsar','भावसार'],['Bhoyar','भोयर'],['Brahmin','ब्राह्मण'],['Chambhar','चांभार'],['Dhangar','धनगर'],['Dhor','ढोर'],['Gawli','गवली','गवळी'],['Gond','गोंड'],['Gosavi','गोसावी'],['Gujar','गुर्जर','गुजर'],['Gurav','गुरव'],['Halba','हलबा'],['Jangam','जंगम'],['Kalar','कलार'],['Kasar','कासार'],['Khatik','खटीक','खाटीक'],['Kirar','किरार'],['Koli','कोली','कोळी'],['Koshti','कोष्टी'],['Kumbhar','कुम्हार','कुंभार'],['Kunbi','कुनबी','कुणबी'],['Leva Patil','लेवा पाटील'],['Lingayat','लिंगायत'],['Lodhi','लोधी'],['Lohar','लोहार'],['Mahar','महार'],['Mali','माली','माळी'],['Mana','माना'],['Maratha','मराठा'],['Matang','मातंग'],['Nhavi','नाई','न्हावी'],['Parit','परीट'],['Powar / Pawar','पोवार / पवार'],['Rajput','राजपूत'],['Rangari','रंगारी'],['Sali','साली','साळी'],['Shimpi','शिंपी'],['Sonar','सोनार'],['Sutar','सुतार'],['Teli','तेली'],['Vanjari','वंजारी'],['Vani','वाणी'],['Caste no bar','जाति का बंधन नहीं','जातीचे बंधन नाही'],['Prefer not to say','बताना नहीं चाहते','सांगू इच्छित नाही']],
  mother_tongue: [['Marathi','मराठी'],['Hindi','हिंदी'],['Varhadi','वऱ्हाडी'],['Ahirani','अहिराणी'],['Gujarati','गुजराती'],['Punjabi','पंजाबी'],['Kannada','कन्नड़','कन्नड'],['Telugu','तेलुगु','तेलुगू'],['Konkani','कोंकणी'],['Marwari','मारवाड़ी','मारवाडी'],['Powari','पोवारी'],['Gondi','गोंडी'],['English','अंग्रेज़ी','इंग्रजी']],
  diet: [['Pure veg','शुद्ध शाकाहारी'],['Pure veg, no onion or garlic','शुद्ध शाकाहारी, बिना प्याज-लहसुन','शुद्ध शाकाहारी, कांदा-लसूण नाही'],['Vegan','वीगन','व्हीगन'],['Eggetarian','अंडा खाते हैं','अंडे खातो / खाते'],['Non-veg','मांसाहारी']],
  smoking: [['Never','कभी नहीं','कधीच नाही'],['Sometimes','कभी-कभी','कधीकधी'],['Regularly','नियमित','नियमित']],
  drinking: [['Never','कभी नहीं','कधीच नाही'],['Sometimes','कभी-कभी','कधीकधी'],['Regularly','नियमित','नियमित']],
  education: [['Up to 10th','दसवीं तक','दहावीपर्यंत'],['12th pass','बारहवीं पास','बारावी पास'],['ITI','आईटीआई','आयटीआय'],['Diploma','डिप्लोमा'],['BA','बीए'],['BCom','बीकॉम'],['BSc','बीएससी'],['BCA','बीसीए'],['BBA','बीबीए'],['BE / BTech','बीई / बीटेक'],['BEd','बीएड'],['BPharm','बीफार्म'],['LLB','एलएलबी'],['MBBS','एमबीबीएस'],['BAMS / BHMS','बीएएमएस / बीएचएमएस'],['BDS','बीडीएस'],['Nursing','नर्सिंग'],['MA','एमए'],['MCom','एमकॉम'],['MSc','एमएससी'],['MCA','एमसीए'],['MBA','एमबीए'],['ME / MTech','एमई / एमटेक'],['MD / MS','एमडी / एमएस'],['CA / CS','सीए / सीएस'],['PhD','पीएचडी']],
  occupation_type: [['Private job','निजी नौकरी','खासगी नोकरी'],['Government job','सरकारी नौकरी','सरकारी नोकरी'],['Business','व्यवसाय'],['Self-employed','स्वरोजगार','स्वयंरोजगार'],['Farming','खेती','शेती'],['Doctor / medical','डॉक्टर / चिकित्सा','डॉक्टर / वैद्यकीय'],['Teacher / professor','शिक्षक / प्राध्यापक'],['Lawyer','वकील'],['Defence / police','सेना / पुलिस','सैन्य / पोलीस'],['Student','विद्यार्थी'],['Homemaker','गृहिणी'],['Not working now','अभी काम नहीं कर रहे','सध्या काम करत नाही']],
  family_type: [['Joint family','संयुक्त परिवार','एकत्र कुटुंब'],['Nuclear family','एकल परिवार','विभक्त कुटुंब']],
  upadesh: [['Yes','हाँ','हो'],['Not yet','अभी नहीं','अजून नाही'],['My family has','परिवार ने लिया है','कुटुंबाने घेतला आहे']],
  guru_place: [['Riddhapur','रिद्धपुर','रिद्धपूर'],['Phaltan','फलटण'],['Mahur','माहूर'],['Domegram','डोमेग्राम'],['Paithan','पैठण'],['Jalicha Dev','जाळीचा देव'],['Nashik','नासिक','नाशिक'],['Amravati','अमरावती'],['Nagpur','नागपुर','नागपूर'],['Pune','पुणे']],
  interests: [['Kirtan','कीर्तन'],['Pravachan','प्रवचन'],['Reading granths','ग्रंथ पढ़ना','ग्रंथ वाचन'],['Pilgrimage','तीर्थयात्रा'],['Seva','सेवा'],['Meditation','ध्यान'],['Yoga','योग'],['Reading','पढ़ना','वाचन'],['Writing','लेखन'],['Music','संगीत'],['Singing','गायन'],['Dancing','नृत्य'],['Cooking','खाना बनाना','स्वयंपाक'],['Travel','यात्रा','प्रवास'],['Trekking','ट्रेकिंग'],['Photography','फोटोग्राफी'],['Films','फिल्में','चित्रपट'],['Theatre','नाटक'],['Cricket','क्रिकेट'],['Kabaddi','कबड्डी'],['Fitness','फिटनेस'],['Gardening','बागवानी'],['Farming','खेती','शेती'],['Art','कला'],['Technology','तकनीक','तंत्रज्ञान'],['Gaming','गेमिंग'],['Fashion','फैशन','फॅशन'],['Animals','पशु प्रेम','प्राणीप्रेम'],['Volunteering','समाजसेवा'],['Business','व्यवसाय']],
};

// Zodiac signs. In English the moon sign shows its Indian name first, such as Kanya (Virgo).
OPTIONS.sun_sign = OPTIONS.moon_sign = [['Aries','मेष'],['Taurus','वृषभ'],['Gemini','मिथुन'],['Cancer','कर्क'],['Leo','सिंह'],['Virgo','कन्या'],['Libra','तुला','तूळ'],['Scorpio','वृश्चिक'],['Sagittarius','धनु'],['Capricorn','मकर'],['Aquarius','कुंभ'],['Pisces','मीन']];
const RASHI = { Aries: 'Mesha', Taurus: 'Vrishabha', Gemini: 'Mithuna', Cancer: 'Karka', Leo: 'Simha', Virgo: 'Kanya', Libra: 'Tula', Scorpio: 'Vrishchika', Sagittarius: 'Dhanu', Capricorn: 'Makara', Aquarius: 'Kumbha', Pisces: 'Meena' };

export const SUBCASTE = {
  Kunbi: [['Tirole','तिरोले','तिरळे'],['Khaire','खैरे'],['Khedule','खेडुले'],['Dhanoje','धनोजे'],['Bawane','बावने'],['Jhade','झाडे'],['Ghatole','घाटोले','घाटोळे'],['Leva','लेवा'],['Lonari','लोणारी'],['Wandhekar','वांढेकर']],
  Maratha: [['96 Kuli','९६ कुली','९६ कुळी'],['Deshmukh','देशमुख'],['Maratha-Kunbi','मराठा-कुनबी','मराठा-कुणबी']],
  Mali: [['Phul Mali','फूल माली','फुलमाळी'],['Kosare','कोसरे'],['Jire','जीरे','जिरे'],['Halde','हल्दे','हळदे'],['Vanmali','वनमाली','वनमाळी'],['Kacha Mali','काच माली','काच माळी'],['Lingayat Mali','लिंगायत माली','लिंगायत माळी']],
  Teli: [['Tirale','तिरले','तिराळे'],['Ekbaili','एकबैली'],['Dobaili','दोबैली'],['Savji','सावजी'],['Erandel','एरंडेल']],
  Dhangar: [['Hatkar','हटकर'],['Khutekar','खुटेकर'],['Ahir','अहीर'],['Mendhe','मेंढे']],
  Brahmin: [['Deshastha','देशस्थ'],['Konkanastha','कोंकणस्थ','कोकणस्थ'],['Karhade','कऱ्हाडे'],['Saraswat','सारस्वत'],['Yajurvedi','यजुर्वेदी']],
  Vanjari: [['Ravjin','रावजीन'],['Ladjin','लाडजीन'],['Mathurajin','मथुराजीन'],['Bhusarjin','भुसारजीन']],
  Sonar: [['Lad','लाड'],['Ahir','अहीर'],['Daivadnya','दैवज्ञ'],['Vaishya','वैश्य']],
  Koshti: [['Halba Koshti','हलबा कोष्टी'],['Lad Koshti','लाड कोष्टी'],['Salewar','सालेवार','साळेवार'],['Devang','देवांग']],
  Vani: [['Lad Vani','लाड वाणी'],['Kunkari','कुंकारी'],['Lingayat Vani','लिंगायत वाणी']],
};

// [value, Hindi/Marathi name, latitude, longitude]: the coordinates power the distance filter
export const CITIES = [['Achalpur','अचलपुर',21.257,77.509],['Ahilyanagar (Ahmednagar)','अहिल्यानगर',19.095,74.738],['Akola','अकोला',20.700,77.008],['Akot','अकोट',21.096,77.058],['Amravati','अमरावती',20.937,77.780],['Arvi','आर्वी',20.995,78.230],['Baramati','बारामती',18.152,74.577],['Beed','बीड',18.990,75.753],['Bengaluru','बेंगलुरु',12.972,77.594],['Betul','बैतूल',21.905,77.902],['Bhandara','भंडारा',21.167,79.650],['Bhopal','भोपाल',23.260,77.413],['Bhusawal','भुसावल',21.044,75.788],['Buldhana','बुलढाणा',20.529,76.184],['Burhanpur','बुरहानपुर',21.311,76.230],['Chandrapur','चंद्रपुर',19.961,79.296],['Chhatrapati Sambhajinagar','छत्रपति संभाजीनगर',19.877,75.343],['Chhindwara','छिंदवाड़ा',22.057,78.938],['Darwha','दारव्हा',20.310,77.770],['Delhi','दिल्ली',28.614,77.209],['Dharashiv (Osmanabad)','धाराशिव',18.186,76.042],['Dhule','धुले',20.902,74.775],['Digras','दिग्रस',20.103,77.717],['Gadchiroli','गडचिरोली',20.184,80.000],['Gondia','गोंदिया',21.460,80.196],['Hinganghat','हिंगणघाट',20.549,78.840],['Hingoli','हिंगोली',19.717,77.149],['Hyderabad','हैदराबाद',17.385,78.487],['Indore','इंदौर',22.720,75.858],['Jalgaon','जलगांव',21.008,75.563],['Jalna','जालना',19.841,75.886],['Kalyan-Dombivli','कल्याण-डोंबिवली',19.235,73.130],['Karanja Lad','कारंजा लाड',20.483,77.486],['Katol','काटोल',21.273,78.586],['Khamgaon','खामगांव',20.707,76.568],['Khandwa','खंडवा',21.834,76.352],['Kolhapur','कोल्हापुर',16.705,74.243],['Latur','लातूर',18.408,76.560],['Mahur','माहूर',19.848,77.924],['Malegaon','मालेगांव',20.555,74.526],['Malkapur','मलकापुर',20.886,76.202],['Mehkar','मेहकर',20.151,76.573],['Morshi','मोर्शी',21.320,78.013],['Mumbai','मुंबई',19.076,72.878],['Murtizapur','मुर्तिजापुर',20.731,77.369],['Nagpur','नागपुर',21.146,79.088],['Nanded','नांदेड',19.138,77.321],['Nandurbar','नंदुरबार',21.370,74.240],['Nashik','नासिक',19.998,73.790],['Navi Mumbai','नवी मुंबई',19.033,73.030],['Paithan','पैठण',19.477,75.385],['Palghar','पालघर',19.697,72.765],['Pandhurna','पांढुर्णा',21.596,78.524],['Parbhani','परभणी',19.268,76.771],['Phaltan','फलटण',17.985,74.432],['Pimpri-Chinchwad','पिंपरी-चिंचवड',18.630,73.800],['Pulgaon','पुलगांव',20.726,78.319],['Pune','पुणे',18.520,73.857],['Pusad','पुसद',19.912,77.572],['Raigad (Alibag)','रायगढ़ (अलीबाग)',18.641,72.872],['Raipur','रायपुर',21.251,81.630],['Ramtek','रामटेक',21.394,79.327],['Ratnagiri','रत्नागिरी',16.990,73.312],['Riddhapur','रिद्धपुर',21.236,77.859],['Sangli','सांगली',16.852,74.581],['Satara','सातारा',17.680,73.999],['Shegaon','शेगांव',20.794,76.694],['Sindhudurg','सिंधुदुर्ग',16.120,73.690],['Solapur','सोलापुर',17.660,75.906],['Surat','सूरत',21.170,72.831],['Thane','ठाणे',19.218,72.978],['Umred','उमरेड',20.854,79.325],['Vasai-Virar','वसई-विरार',19.392,72.840],['Wani','वणी',20.056,78.953],['Wardha','वर्धा',20.745,78.602],['Warora','वरोरा',20.230,79.003],['Warud','वरुड',21.471,78.268],['Washim','वाशिम',20.111,77.133],['Yavatmal','यवतमाल',20.389,78.130]];
const MR_CITY = { Achalpur:'अचलपूर', Bengaluru:'बंगळुरू', Bhusawal:'भुसावळ', Burhanpur:'बुऱ्हाणपूर', Chandrapur:'चंद्रपूर', Chhindwara:'छिंदवाडा', Dhule:'धुळे', Jalgaon:'जळगाव', Khamgaon:'खामगाव', Kolhapur:'कोल्हापूर', Malegaon:'मालेगाव', Malkapur:'मलकापूर', Murtizapur:'मूर्तिजापूर', Nagpur:'नागपूर', Nashik:'नाशिक', Pulgaon:'पुलगाव', Raipur:'रायपूर', Riddhapur:'रिद्धपूर', Shegaon:'शेगाव', Solapur:'सोलापूर', Yavatmal:'यवतमाळ', Indore:'इंदूर', Betul:'बैतुल', 'Raigad (Alibag)':'रायगड (अलिबाग)', 'Chhatrapati Sambhajinagar':'छत्रपती संभाजीनगर', Surat:'सुरत' };
OPTIONS.city = CITIES.map(([v, hi]) => [v, hi, MR_CITY[v]]);

export const cityPoint = name => { const c = CITIES.find(c => c[0] === name); return c && { lat: c[2], lng: c[3] }; };

let extra = [];
export const setDirectory = rows => { extra = rows || []; };
export const addToDirectory = row => { extra.push(row); };

export function choices(kind, parent = '') {
  const base = kind === 'subcaste' ? (SUBCASTE[parent] || (parent ? [] : Object.values(SUBCASTE).flat())) : (OPTIONS[kind] || []);
  const seen = new Set(), out = [];
  for (const [v] of base) if (!seen.has(v)) { seen.add(v); out.push(v); }
  for (const r of extra) if (r.kind === kind && (kind !== 'subcaste' || !parent || r.parent === parent) && !seen.has(r.value)) { seen.add(r.value); out.push(r.value); }
  return out;
}

let index;
export function label(kind, value) {
  if (value == null || value === '') return value;
  if (lang() === 'en') return kind === 'moon_sign' && RASHI[value] ? `${RASHI[value]} (${value})` : value;
  if (!index) { index = {}; for (const [k, rows] of [...Object.entries(OPTIONS), ['subcaste', Object.values(SUBCASTE).flat()]])
    for (const r of rows) index[k + '|' + r[0]] = r; }
  const r = index[kind + '|' + value];
  return r ? (lang() === 'mr' ? r[2] || r[1] : r[1]) : value;
}

export const INCOME = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100];
