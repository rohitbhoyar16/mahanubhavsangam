// Demo: the whole app with made-up people, kept in this browser tab only. Nothing is uploaded.
const id = () => crypto.randomUUID();
const ago = m => new Date(Date.now() - m * 60000).toISOString();
const svg = s => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800">${s}</svg>`);

const SKIES = [['#F6D9A8','#C8563B'],['#CFE3D4','#3E7C6B'],['#F3C9B5','#8E3B5B'],['#D7DDF0','#4C5C96'],['#FBE6B0','#D08A2E'],['#E7D2E6','#7A4B86']];
function portrait(n, woman, close) {
  const [a, b] = SKIES[n % 6], skin = ['#C98F63','#B87A50','#D9A67C','#A96C45'][n % 4], hair = ['#1E1412','#2A1A15','#120D0D'][n % 3];
  const cloth = ['#8C1D2B','#1F6E63','#B8862B','#3B4A8C','#A8436B','#F1E7D3'][(n * 5 + 1) % 6], trim = ['#E6BE62','#F4E3B8'][n % 2];
  const z = close ? 'translate(-150 -130) scale(1.5)' : 'translate(0 30)';
  const back = `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="600" height="800" fill="url(#g)"/><circle cx="${n % 2 ? 460 : 140}" cy="190" r="70" fill="#fff" opacity=".28"/><path d="M0 560q150-90 300-40t300-60v340H0z" fill="${b}" opacity=".55"/>`;
  const face = `<path d="M262 430h76v90h-76z" fill="${skin}"/><path d="M262 452q38 34 76 0v24q-38 30-76 0z" opacity=".16"/><ellipse cx="300" cy="350" rx="88" ry="112" fill="${skin}"/>`;
  const eyes = `<g fill="none" stroke="${hair}" stroke-width="6" stroke-linecap="round"><path d="M246 340q16-12 32 0M322 340q16-12 32 0"/><path d="M242 314q18-12 38-4M320 310q20-8 38 4" stroke-width="5"/><path d="M300 350q-8 26 4 30" stroke-width="4" opacity=".4"/></g><path d="M268 404q32 ${woman ? 26 : 20} 64 0" fill="none" stroke="#7E2F2C" stroke-width="7" stroke-linecap="round"/>`;
  const w = `<path d="M186 350q-10-160 114-164t114 164l22 220H164z" fill="${hair}"/><path d="M90 800q10-250 170-290h80q160 40 170 290z" fill="${cloth}"/>${face}<path d="M212 330q10-110 88-116 78 6 88 116-30-70-88-84-58 14-88 84z" fill="${hair}"/><path d="M262 505q-60 110 20 295h-110q-20-190 60-290z" fill="${trim}" opacity=".85"/><circle cx="300" cy="288" r="8" fill="#8C1D2B"/>${eyes}<circle cx="211" cy="388" r="8" fill="${trim}"/><circle cx="389" cy="388" r="8" fill="${trim}"/>`;
  const m = `<path d="M80 800q10-240 180-290h80q170 50 180 290z" fill="${cloth}"/><path d="M262 506l38 74 38-74 16 8-54 130-54-130z" fill="${trim}"/>${face}<path d="M208 340q-14-150 92-154t92 154q-12-70-36-84-60-22-112 0-24 14-36 84z" fill="${hair}"/>${n % 3 ? `<path d="M214 372q4 92 86 96 82-4 86-96 4 60-30 80-8-60-56-58-48-2-56 58-34-20-30-80z" fill="${hair}" opacity=".85"/>` : ''}<path d="M262 388q38-20 76 0" stroke="${hair}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M297 262h6v30h-6z" fill="#D9A02E"/>${eyes}`;
  return svg(`${back}<g transform="${z}">${woman ? w : m}</g>`);
}
function place(n) {
  const [a, b] = SKIES[(n + 2) % 6];
  return svg(`<rect width="600" height="800" fill="${a}"/><circle cx="${200 + n * 37 % 240}" cy="230" r="80" fill="#fff" opacity=".5"/><path d="M0 470l150-150 120 110 130-170 200 210v330H0z" fill="${b}" opacity=".45"/><path d="M210 640V470h180v170zM230 470q70-150 140 0zM294 380h12v-60h-12z" fill="${b}"/><path d="M306 322l46 14-46 16z" fill="#D9A02E"/><path d="M270 640v-80q30-40 60 0v80z" fill="${a}"/><path d="M0 640h600v160H0z" fill="${b}" opacity=".8"/><path d="M60 700h160M260 740h220M420 690h120" stroke="#fff" stroke-width="5" opacity=".4" stroke-linecap="round"/>`);
}

const W = 'Woman', M = 'Man';
// name, gender, age, city, km, education, work type, job, lakh/yr, category, caste, subcaste, tongue, interests, guru place, votes yes/no, about
const PEOPLE = [
  ['Sakshi', W, 26, 'Amravati', 137, 'BE / BTech', 'Private job', 'Software tester', 7, 'OBC', 'Kunbi', 'Tirole', 'Marathi', ['Kirtan','Travel','Reading','Cooking'], 'Riddhapur', 4, 0, 'I grew up five minutes from the ashram and still go every Sunday. Looking for someone calm, honest and fond of long drives.'],
  ['Gauri', W, 28, 'Pune', 617, 'MBA', 'Private job', 'HR manager', 14, 'Open / General', 'Maratha', '96 Kuli', 'Marathi', ['Trekking','Photography','Pravachan'], 'Phaltan', 2, 0, 'Weekdays in Pune, weekends on a Sahyadri trail. Family means everything to me.'],
  ['Prachi', W, 25, 'Nagpur', 6, 'BSc', 'Teacher / professor', 'School teacher', 4, 'OBC', 'Mali', 'Phul Mali', 'Marathi', ['Reading granths','Singing','Gardening','Kirtan'], 'Riddhapur', 5, 0, 'I teach class 7 science and sing at our sthan. Tea over coffee, always.'],
  ['Rutuja', W, 30, 'Nashik', 556, 'BAMS / BHMS', 'Doctor / medical', 'Ayurvedic doctor', 11, 'NT-D', 'Vanjari', 'Ladjin', 'Marathi', ['Yoga','Seva','Travel'], 'Nashik', 0, 0, 'Running my own small clinic. I like simple people and good conversation.'],
  ['Ankita', W, 27, 'Wardha', 66, 'MCom', 'Government job', 'Bank officer', 9, 'OBC', 'Teli', 'Tirale', 'Marathi', ['Cooking','Films','Pilgrimage'], 'Mahur', 1, 1, 'Posted in Wardha, home is Yavatmal. I make a very good puran poli.'],
  ['Shruti', W, 24, 'Yavatmal', 131, 'BCA', 'Student', 'MCA student', 0, 'OBC', 'Kunbi', 'Dhanoje', 'Marathi', ['Technology','Dancing','Animals'], 'Riddhapur', 0, 0, 'Finishing my MCA this year. I want to keep working after marriage.'],
  ['Mayuri', W, 29, 'Mumbai', 688, 'CA / CS', 'Self-employed', 'Chartered accountant', 18, 'Open / General', 'Maratha', 'Deshmukh', 'Marathi', ['Fitness','Theatre','Business'], 'Phaltan', 3, 0, 'Numbers all week, natak on Saturday.'],
  ['Komal', W, 26, 'Chandrapur', 134, 'MA', 'Homemaker', '', 0, 'SBC', 'Koshti', 'Halba Koshti', 'Varhadi', ['Art','Cooking','Meditation'], 'Riddhapur', 1, 0, 'I paint, I cook, and I keep every Ekadashi.'],
  ['Rohan', M, 28, 'Nagpur', 4, 'BE / BTech', 'Private job', 'Data engineer', 13, 'OBC', 'Kunbi', 'Khaire', 'Marathi', ['Cricket','Technology','Kirtan'], 'Riddhapur', 3, 0, 'Engineer by day, dholki player at the sthan by evening.'],
  ['Aniket', M, 31, 'Pune', 617, 'MBA', 'Business', 'Runs a printing unit', 22, 'Open / General', 'Maratha', '96 Kuli', 'Marathi', ['Travel','Business','Fitness'], 'Phaltan', 2, 0, 'Second-generation business. I believe in partnership at home and at work.'],
  ['Saurabh', M, 27, 'Akola', 224, 'BPharm', 'Self-employed', 'Pharmacist', 8, 'OBC', 'Mali', 'Jire', 'Marathi', ['Seva','Films','Farming'], 'Jalicha Dev', 0, 0, 'We run a medical store in Akola. Pure veg family, all of us naamdharak.'],
  ['Vaibhav', M, 29, 'Amravati', 137, 'MSc', 'Farming', 'Orange orchard', 10, 'OBC', 'Bhoyar', '', 'Marathi', ['Farming','Trekking','Photography'], 'Riddhapur', 4, 0, 'I left a lab job to grow oranges with my father. Best decision so far.'],
  ['Tejas', M, 32, 'Nashik', 556, 'LLB', 'Lawyer', 'Advocate', 15, 'NT-C', 'Dhangar', 'Hatkar', 'Marathi', ['Reading','Theatre','Pravachan'], 'Nashik', 1, 0, 'I argue for a living, so I promise to be quiet at home.'],
  ['Nikhil', M, 26, 'Bhandara', 62, 'Diploma', 'Government job', 'Railway technician', 6, 'OBC', 'Powar / Pawar', '', 'Powari', ['Kabaddi','Music','Travel'], 'Mahur', 0, 0, 'Simple life, early mornings, good food.'],
].map((r, i) => {
  const [name, gender, age, city, distance_km, education, occupation_type, job_title, income_lpa, category, caste, subcaste, mother_tongue, interests, guru_place, yes, no, about] = r;
  return { id: 'p' + i, name, gender, age, city, distance_km, education, occupation_type, job_title, income_lpa, category, caste, subcaste, mother_tongue, interests, guru_place, about,
    guru_name: 'Sample Guru', upadesh: 'Yes', last_sthan: 'Riddhapur', religion: 'Hindu', diet: 'Pure veg', smoking: 'Never', drinking: 'Never', marital_status: 'Never married', family_type: i % 2 ? 'Joint family' : 'Nuclear family',
    height_cm: gender === W ? 155 + i * 2 : 160 + i, naam: i % 5 === 1 ? { has: false, yes: 0, no: 0 } : { has: true, yes, no }, is_new: i % 4 === 1,
    photos: [`d:${i}:0`, `d:${i}:1`, `d:${i}:2`] };
});
// The same sums as the database, for the demo only
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
function zodiac(dob, time) {
  if (!dob) return {};
  const at = ms => { const c = (ms / 1000 + 65 - 946728000) / 3155760000, sin = x => Math.sin(x * Math.PI / 180), sign = x => SIGNS[Math.floor(((x % 360) + 360) % 360 / 30)];
    const d = 297.8502 + 445267.1114 * c, m = 357.5291 + 35999.0503 * c, n = 134.9634 + 477198.8675 * c, f = 93.2721 + 483202.0175 * c;
    return { sun: sign(280.46646 + 36000.76983 * c + 1.9146 * sin(m) + .02 * sin(2 * m) - .0057), moon: sign(218.3165 + 481267.8812 * c + 6.2888 * sin(n) + 1.274 * sin(2 * d - n) + .6583 * sin(2 * d) + .2136 * sin(2 * n) - .1851 * sin(m) - .1143 * sin(2 * f) + .0588 * sin(2 * d - 2 * n) + .0571 * sin(2 * d - m - n) + .0533 * sin(2 * d + n) - 23.8571 - 1.397 * c) }; };
  const day = Date.parse(dob + 'T00:00:00+05:30'); if (time) return at(Date.parse(`${dob}T${time.slice(0, 5)}:00+05:30`));
  const a = at(day).moon, b = at(day + 864e5).moon, { sun } = at(day + 432e5); return a === b ? { sun, moon: a } : { sun, options: [a, b] };
}
const fit = (e, p) => Object.entries(e || {}).filter(([k]) => k !== 'note').map(([k, v]) => { const x = { k, must: !!v.must }, n = k === 'age' ? p.age : k === 'height' ? p.height_cm : k === 'income' ? (p.show_income === false ? null : p.income_lpa) : p[k];
  if (n != null && !['', 'Prefer not to say', 'Caste no bar'].includes(n)) x.ok = v.in ? v.in.includes(n) : n >= (v.min ?? 0) && n <= (v.max ?? 999); return x; }).sort((a, b) => b.must - a.must || (a.k < b.k ? -1 : 1));
const passes = (e, p) => !fit(e, p).some(x => x.must && x.ok === false);
const score = l => { const k = l.filter(x => 'ok' in x), w = x => x.must ? 2 : 1, all = k.reduce((a, x) => a + w(x), 0); return all ? Math.round(100 * k.filter(x => x.ok).reduce((a, x) => a + w(x), 0) / all) : null; };
PEOPLE.forEach((p, i) => { p.sun_sign = SIGNS[(i * 5) % 12]; p.moon_sign = i % 6 === 4 ? null : SIGNS[(i * 7 + 3) % 12];
  p.partner = i % 4 === 3 ? null : i % 4 === 2 ? { age: { min: 26, max: 34, must: false }, income: { min: 12, must: true }, diet: { in: ['Pure veg'], must: true } }
    : { age: { min: p.age - 2, max: p.age + 6, must: false }, diet: { in: ['Pure veg', 'Pure veg, no onion or garlic'], must: true }, education: { in: ['BE / BTech', 'MBA', 'MCA', 'CA / CS'], must: false }, city: { in: ['Nagpur', 'Amravati', 'Pune'], must: false }, note: 'Someone kind, who respects both families.' }; });

const REPLIES = ['Dandavat pranam! 🙏', 'That sounds lovely. Where is your family from?', 'Haha, true 😄', 'I will be at Riddhapur next month. Do you go often?', 'My parents would like to speak with yours, if you are comfortable.', 'Yes! Tell me more.', 'Good question… let me think 🤔'];

export function demoApi() {
  const files = new Map(), dir = [], msgs = new Map(), swiped = new Map(), blocked = new Set(), votes = new Map();
  const NEWS = [{ id: 2, title_en: 'Zodiac signs are here', title_hi: 'अब राशियाँ भी', title_mr: 'आता राशीही', body_en: 'Profiles now show the sun sign and moon sign.', action: 'birth', created_at: ago(60) }, { id: 1, title_en: 'Tell us who you are looking for', body_en: 'Add your partner expectations.', action: 'partner', created_at: ago(1500) }];
  let seen = false, me = null, live = {}, matches = [], onSignal = () => {}, signedIn = false, n = 0;
  const st = { online: new Set(['p2', 'p8', 'p0']), seen: { p0: ago(3), p1: ago(42), p2: ago(1), p8: ago(1), p9: ago(190) } };
  const person = pid => PEOPLE.find(p => p.id === pid);
  const later = (ms, f) => setTimeout(f, ms);
  const msg = (match_id, sender, kind, body, o = {}) => ({ id: id(), match_id, sender, kind, body, media_path: null, meta: {}, reply_to: null, created_at: new Date().toISOString(), delivered_at: null, read_at: null, reactions: {}, ...o });
  const push = m => { const l = msgs.get(m.match_id); const i = l.findIndex(x => x.id === m.id); i < 0 ? l.push(m) : l[i] = m; live.message?.({ ...m }); };
  const pres = pid => me?.show_online === false ? { visible: false } : { visible: true, online: st.online.has(pid), last_seen: st.seen[pid] || ago(600) };
  function addMatch(pid, seed) {
    const m = { id: 'm-' + pid, person: person(pid), created_at: ago(seed ? 3000 : 0) }; matches.push(m); msgs.set(m.id, []);
    return m;
  }
  function seed() {
    const ids = PEOPLE.filter(p => me.looking_for === 'All' || p.gender === me.looking_for).map(p => p.id);
    const [a, b, c] = ids;
    let m = addMatch(a, true); msgs.get(m.id).push(
      msg(m.id, a, 'text', 'Dandavat pranam 🙏', { created_at: ago(1500), delivered_at: ago(1500), read_at: ago(1499) }),
      msg(m.id, 'me', 'text', 'Dandavat pranam! I saw you like kirtan. Do you sing?', { created_at: ago(1490), delivered_at: ago(1490), read_at: ago(1488) }),
      msg(m.id, a, 'text', 'A little, mostly at our Sunday gathering. This is from last week.', { created_at: ago(64), delivered_at: ago(64), read_at: ago(60) }),
      msg(m.id, a, 'image', null, { media_path: 'place:1', meta: { w: 600, h: 800 }, created_at: ago(63), delivered_at: ago(63), read_at: ago(60) }),
      msg(m.id, 'me', 'text', 'Beautiful place!', { created_at: ago(58), delivered_at: ago(58), read_at: ago(5), reactions: { [a]: '❤️' } }));
    m = addMatch(c, true); msgs.get(m.id).push(msg(m.id, 'me', 'text', 'Hello! How was your week?', { created_at: ago(20), delivered_at: ago(20), read_at: ago(16) }), msg(m.id, c, 'text', 'Busy but good 😊 And yours?', { created_at: ago(4), delivered_at: ago(4) }));
    m = addMatch(b, true); msgs.get(m.id).push(msg(m.id, 'me', 'text', 'Hi, nice to match with you.', { created_at: ago(240) }));
    [a, b, c].forEach(x => swiped.set(x, true));
  }
  const reads = {};
  const pool = (f, strict) => PEOPLE.filter(p => !swiped.has(p.id) && !blocked.has(p.id) && (me.looking_for === 'All' || p.gender === me.looking_for)
    && p.age >= (f.age_min || 18) && p.age <= (f.age_max || 100) && (!strict || (
      ['city','religion','category','caste','subcaste','mother_tongue','diet','education','occupation_type','marital_status','smoking','drinking','family_type'].every(k => !f[k]?.length || f[k].includes(p[k]))
      && (!f.interests?.length || p.interests.some(x => f.interests.includes(x))) && (f.height_min == null || p.height_cm >= f.height_min) && (f.height_max == null || p.height_cm <= f.height_max)
      && (f.income_min == null || p.income_lpa >= f.income_min) && (f.income_max == null || p.income_lpa <= f.income_max) && (f.distance == null || p.distance_km <= f.distance) && (!f.endorsed || p.naam.yes > p.naam.no)))).filter(p => passes(me.partner, p)).map(p => { const mine = fit(me.partner, p), theirs = fit(p.partner, me); return { ...p, fit: { mine, theirs, score: score([...mine, ...theirs]) } }; });

  function answer(matchId) {
    const pid = matchId.slice(2); if (n > 40) return;
    st.online.add(pid);
    later(900, () => { for (const m of msgs.get(matchId) || []) if (m.sender === 'me' && !m.delivered_at) push({ ...m, delivered_at: new Date().toISOString() }); live.refresh?.(); });
    later(1900, () => { for (const m of msgs.get(matchId) || []) if (m.sender === 'me' && !m.read_at) push({ ...m, read_at: me.show_receipts ? new Date().toISOString() : null }); });
    later(2600, () => onSignal(matchId, 'typing'));
    later(5200, () => { onSignal(matchId, 'idle'); if (msgs.has(matchId)) push(msg(matchId, pid, 'text', REPLIES[n++ % REPLIES.length], { delivered_at: new Date().toISOString() })); });
  }
  const signs = () => { const z = zodiac(me.dob, me.birth_time); if (me.birth_time) { me.birth_unknown = false; me.moon_pick = null; } if (!z.options?.includes(me.moon_pick)) me.moon_pick = null; me.sun_sign = z.sun; me.moon_sign = z.moon || me.moon_pick || null;
    me.needs = [!me.birth_time && !me.birth_unknown && 'birth', !me.partner && 'partner'].filter(Boolean); return me; };
  const F = {
    zodiac: a => zodiac(a.p_dob, a.p_time), save_birth: a => { Object.assign(me, { birth_time: a.p_time, birth_unknown: !a.p_time, moon_pick: a.p_moon }); return signs(); }, save_partner: a => { me.partner = a.p; return signs(); },
    my_notices: () => ({ needs: me.needs, items: NEWS.map(x => ({ ...x, fresh: !seen })) }), seen_notices: () => { seen = true; },
    get_me: () => me, get_directory: () => dir,
    add_option: a => { const old = dir.find(d => d.kind === a.p_kind && d.value.toLowerCase() === a.p_value.toLowerCase()); if (old) return old.value; dir.push({ kind: a.p_kind, value: a.p_value, parent: a.p_parent || '' }); return a.p_value; },
    save_profile: ({ d }) => {
      const first = !me, y = d.dob ? Math.floor((Date.now() - new Date(d.dob)) / 31557600000) : me.age;
      if (y < ((d.gender || me?.gender) === M ? 21 : 18)) throw new Error('too_young');
      const { lat, lng, ...rest } = d;
      me = { id: 'me', show_online: true, show_receipts: true, show_income: true, show_distance: true, paused: false, filters: {}, naam: { has: false, yes: 0, no: 0 }, looking_for: d.gender === W ? M : d.gender === M ? W : 'All', ...me, ...rest, age: y, has_location: true };
      signs(); if (first) seed(); return me; },
    save_settings: ({ d }) => (me = { ...me, ...d }), delete_my_account: () => { me = null; signedIn = false; },
    discover: ({ f }) => pool(f || {}, true), get_profile: ({ p_id }) => person(p_id),
    for_you: () => ({ likes: 3, people: pool({ age_min: me.filters.age_min, age_max: me.filters.age_max }, false).map(p => {
      const shared = p.interests.filter(x => me.interests?.includes(x)).length, r = p.fit.score >= 80 && passes(p.partner, me) ? ['fit:' + p.fit.score] : [];
      if (p.guru_place === me.guru_place) r.push('guru_place'); if (shared) r.push('interests:' + shared);
      if (p.city === me.city) r.push('city'); else if (p.distance_km <= 100) r.push('near');
      if (p.education === me.education) r.push('education'); if (p.mother_tongue === me.mother_tongue) r.push('tongue');
      return { ...p, reasons: r, s: r.length * 2 + shared + (p.fit.score ?? 50) / 20 }; }).sort((a, b) => b.s - a.s) }),
    swipe: ({ p_target, p_liked }) => { swiped.set(p_target, p_liked); if (!p_liked || !['p2','p3','p5','p7','p10','p11','p13'].includes(p_target)) return { match_id: null }; const m = addMatch(p_target); live.match?.(m); return { match_id: m.id }; },
    undo_swipe: () => { const k = [...swiped.keys()].pop(); if (!k || matches.some(m => m.person.id === k)) return null; swiped.delete(k); return k; },
    my_matches: () => matches.map(m => { const l = msgs.get(m.id), last = l.at(-1); return { ...m, last_at: last?.created_at || m.created_at, last, presence: pres(m.person.id), my_vote: votes.get(m.person.id) ?? null,
      unread: l.filter(x => x.sender !== 'me' && x.kind !== 'deleted' && x.created_at > (reads[m.id] || (l.length > 2 ? ago(10) : ago(15)))).length }; }).sort((a, b) => a.last_at < b.last_at ? 1 : -1),
    get_messages: ({ p_match, p_before }) => (msgs.get(p_match) || []).filter(m => !p_before || m.created_at < p_before).map(m => ({ ...m })),
    send_message: a => { const m = msg(a.p_match, 'me', a.p_kind, a.p_body, { id: a.p_id, media_path: a.p_media, meta: a.p_meta || {}, reply_to: a.p_reply }); msgs.get(a.p_match).push(m); answer(a.p_match); return { ...m }; },
    delete_message: ({ p_id }) => { for (const l of msgs.values()) for (const m of l) if (m.id === p_id) { Object.assign(m, { kind: 'deleted', body: null, media_path: null }); live.message?.({ ...m }); } return null; },
    react: ({ p_id, p_emoji }) => { for (const l of msgs.values()) for (const m of l) if (m.id === p_id) { if (p_emoji) m.reactions.me = p_emoji; else delete m.reactions.me; } },
    mark_delivered: () => {}, mark_read: ({ p_match }) => { reads[p_match] = new Date().toISOString(); }, heartbeat: () => {}, get_presence: ({ p_match }) => pres(p_match.slice(2)),
    unmatch: ({ p_match }) => { matches = matches.filter(m => m.id !== p_match); msgs.delete(p_match); },
    naam_save: ({ p_path }) => { me.naam = { has: true, yes: 0, no: 0 }; me.naam_path = p_path; return null; },
    naam_view: ({ p_match }) => { const p = person(p_match.slice(2)); return { ...p.naam, path: null, demo: true, my_vote: votes.get(p.id) ?? null }; },
    naam_vote: ({ p_match, p_correct }) => { const p = person(p_match.slice(2)), old = votes.get(p.id); if (old != null) p.naam[old ? 'yes' : 'no']--; p.naam[p_correct ? 'yes' : 'no']++; votes.set(p.id, p_correct); return { ...p.naam, my_vote: p_correct }; },
    block_user: ({ p_target }) => { blocked.add(p_target); matches = matches.filter(m => m.person.id !== p_target); }, unblock_user: ({ p_target }) => { blocked.delete(p_target); },
    my_blocks: () => [...blocked].map(b => ({ id: b, name: person(b).name })), report_user: () => {},
  };
  return {
    demo: true, get uid() { return signedIn ? 'me' : null; }, name: '',
    async signIn() { signedIn = true; }, async signOut() { signedIn = false; },
    async call(fn, a = {}) { await new Promise(r => setTimeout(r, 60)); return structuredClone(F[fn](a)); },
    async upload(_b, path, blob, p = () => {}) { for (let i = 1; i <= 4; i++) { await new Promise(r => setTimeout(r, 90)); p(i / 4); } files.set(path, URL.createObjectURL(blob)); return path; },
    async urls(_b, paths) { return Object.fromEntries(paths.filter(Boolean).map(p => { const d = /^d:(\d+):(\d)/.exec(p);
      return [p, d ? (d[2] === '1' ? place(+d[1]) : portrait(+d[1], PEOPLE[d[1]].gender === W, d[2] === '2')) : p.startsWith('place:') ? place(+p.slice(6)) : p.startsWith('me:') ? portrait(3, p === 'me:w') : files.get(p) || '']; })); },
    async remove() {}, live(on) { live = on; return () => { live = {}; }; }, room(_i, f) { onSignal = f; }, signal() {}, leaveRooms() {},
  };
}
