// Creating and editing a profile, and recording the Pancha-Naama-Smarana
import { S, hydrate, height, income } from './state.js';
import { t } from './i18n.js';
import { $, $$, html, put, icon, toast, busy, errorText, pickFrom, dots } from './ui.js';
import { label, cityPoint, INCOME, OPTIONS } from './data.js';
import { compressImage, openCamera, recordCamera, canRecord } from './media.js';
import { birthBox, partnerForm } from './partner.js';

const GROUPS = () => [
  { id: 'basics', title: t('About you'), fields: [
    { k: 'name', label: t('Full name'), req: 1, max: 60 }, { k: 'dob', label: t('Date of birth'), type: 'date', req: 1, lock: 1, hint: t('Only your age is shown. This cannot be changed later.') },
    { k: 'birth_time', label: t('Time of birth'), type: 'birth', req: 1 },
    { k: 'gender', label: t('I am a'), type: 'seg', req: 1, lock: 1 }, { k: 'height_cm', label: t('Height'), type: 'height', req: 1 }, { k: 'marital_status', label: t('Marital status'), type: 'pick', req: 1 }] },
  { id: 'photos', title: t('Your photos'), text: t('Add 1 to 6 clear photos. The first one is your main photo.') },
  { id: 'community', title: t('Community'), text: t('If your answer is not in a list, choose Other and add it. It then appears for everyone.'), fields: [
    { k: 'religion', label: t('Religion'), type: 'pick', add: 1, req: 1 }, { k: 'category', label: t('Category'), type: 'pick', add: 1, req: 1 }, { k: 'caste', label: t('Caste'), type: 'pick', add: 1, req: 1 },
    { k: 'subcaste', label: t('Subcaste'), type: 'pick', add: 1, parent: 'caste' }, { k: 'gotra', label: t('Gotra'), max: 60 }, { k: 'mother_tongue', label: t('Mother tongue'), type: 'pick', add: 1, req: 1 }] },
  { id: 'place', title: t('Home and family'), fields: [
    { k: 'city', label: t('City or nearest city'), type: 'pick', add: 1, req: 1 }, { k: 'gps', type: 'gps' }, { k: 'village', label: t('Village or area'), max: 60 }, { k: 'native_place', label: t('Native place'), max: 60 }, { k: 'family_type', label: t('Family type'), type: 'pick', add: 1 }] },
  { id: 'work', title: t('Education and work'), fields: [
    { k: 'education', label: t('Highest education'), type: 'pick', add: 1, req: 1 }, { k: 'occupation_type', label: t('Type of work'), type: 'pick', add: 1, req: 1 }, { k: 'job_title', label: t('Job title'), max: 60 }, { k: 'company', label: t('Company or workplace'), max: 60 },
    { k: 'income_lpa', label: t('Yearly income'), type: 'income', hint: t('You can hide this from others on your Profile page.') }] },
  { id: 'life', title: t('Your way of life'), fields: [
    { k: 'diet', label: t('Diet'), type: 'pick', add: 1, req: 1 }, { k: 'smoking', label: t('Smoking'), type: 'pick', req: 1 }, { k: 'drinking', label: t('Drinking'), type: 'pick', req: 1 },
    { k: 'interests', label: t('Interests (up to 12)'), type: 'multi', add: 1, req: 1 }, { k: 'about', label: t('A few lines about you'), type: 'area', max: 600 }] },
  { id: 'guru', title: t('Your faith'), text: t('These answers appear on your profile, so other members can see your roots in the Panth.'), fields: [
    { k: 'guru_name', label: t('Name of your Guru'), req: 1, max: 80 }, { k: 'guru_place', label: t('Place of your Guru'), type: 'pick', add: 1, req: 1 }, { k: 'upadesh', label: t('Have you taken upadesh?'), type: 'pick', req: 1 }, { k: 'last_sthan', label: t('Last sthan you visited'), max: 60 }] },
];

function field(f, d, editing) {
  const v = d[f.k], id = 'f-' + f.k, star = f.req ? html`<b class="req" aria-hidden="true">*</b>` : '';
  if (f.lock && editing) return '';
  const wrap = x => html`<div class="field"><label for="${id}">${f.label}${star}</label>${x}${f.hint && html`<small>${f.hint}</small>`}</div>`;
  switch (f.type) {
    case 'date': return wrap(html`<input id="${id}" name="${f.k}" type="date" value="${v || ''}" min="1930-01-01" max="${new Date(Date.now() - 18 * 31557600000).toISOString().slice(0, 10)}">`);
    case 'seg': return html`<fieldset class="field"><legend>${f.label}${star}</legend><div class="seg">${OPTIONS.gender.map(([g]) => html`<label><input type="radio" name="${f.k}" value="${g}" ${v === g ? 'checked' : ''}><span>${label('gender', g)}</span></label>`)}</div>${f.hint && html`<small>${f.hint}</small>`}</fieldset>`;
    case 'height': return wrap(html`<select id="${id}" name="${f.k}"><option value="">${t('Choose')}</option>${Array.from({ length: 34 }, (_, i) => Math.round((52 + i) * 2.54)).map(c => html`<option value="${c}" ${+v === c ? 'selected' : ''}>${height(c)}</option>`)}</select>`);
    case 'income': return wrap(html`<select id="${id}" name="${f.k}"><option value="">${t('Prefer not to say')}</option>${INCOME.map(n => html`<option value="${n}" ${v != null && v !== '' && +v === n ? 'selected' : ''}>${income(n)}</option>`)}</select>`);
    case 'pick': return wrap(html`<button type="button" id="${id}" class="select ${v ? '' : 'empty'}" data-pick="${f.k}">${v ? label(f.k, v) : t('Choose')}${icon('down', 18)}</button>`);
    case 'multi': return wrap(html`<div class="chips edit">${(v || []).map(x => html`<span class="chip">${label(f.k, x)}</span>`)}<button type="button" id="${id}" class="chip add" data-pick="${f.k}">${icon('plus', 16)} ${t('Choose')}</button></div>`);
    case 'area': return wrap(html`<textarea id="${id}" name="${f.k}" rows="4" maxlength="${f.max}">${v || ''}</textarea>`);
    case 'birth': return html`<div class="birth" data-birth></div>`;
    case 'gps': return html`<div class="field"><button type="button" class="btn ghost small" data-gps>${icon('pin', 18)} ${d.lat && d.gps ? t('Location added') : t('Use my location for better distances')}</button><small>${t('We keep only a rough area of about 5 km, never your exact spot.')}</small></div>`;
    default: return wrap(html`<input id="${id}" name="${f.k}" value="${v || ''}" maxlength="${f.max}" autocomplete="off">`);
  }
}

const photoGrid = d => html`<div class="photo-grid">${Array.from({ length: 6 }, (_, i) => d.photos?.[i]
  ? html`<div class="ph"><img data-src="photos|${d.photos[i]}" alt="${t('Photo {n}', { n: i + 1 })}">${i ? html`<button type="button" class="main" data-main="${i}">${t('Make main')}</button>` : html`<span class="main">${t('Main photo')}</span>`}<button type="button" class="ib" data-del="${i}" aria-label="${t('Remove photo')}">${icon('x', 18)}</button></div>`
  : html`<label class="ph empty ${i === (d.photos?.length || 0) ? 'next' : ''}">${icon('plus', 26)}<span class="sr">${t('Add photo')}</span><input type="file" accept="image/*" multiple></label>`)}</div>
  <p class="hint">${icon('shield', 16)} ${t('Photos are made smaller without visible loss, and hidden location data is removed.')}</p>`;

// Connects inputs inside `root` to the draft object
function wire(root, d, fields, redraw) {
  const birth = $('[data-birth]', root), signs = birth && birthBox(birth, d, () => keep(d));
  root.oninput = e => { const n = e.target.name; if (!n) return; d[n] = ['height_cm', 'income_lpa'].includes(n) ? (e.target.value === '' ? null : +e.target.value) : e.target.value; keep(d); if (n === 'dob') signs?.(); };
  root.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.pick) {
      const f = fields.find(x => x.k === b.dataset.pick), multi = f.type === 'multi';
      if (f.parent && !d[f.parent]) return toast(t('Choose the caste first.'));
      const v = await pickFrom({ kind: f.k, parent: f.parent ? d[f.parent] : '', title: f.label, value: d[f.k], multi, max: 12, canAdd: f.add, api: S.api });
      if (v === undefined) return;
      if (f.k === 'caste' && v !== d.caste) d.subcaste = null;
      if (f.k === 'city') { const c = cityPoint(v); if (!d.gps) { d.lat = c?.lat ?? null; d.lng = c?.lng ?? null; } }
      d[f.k] = v; keep(d); redraw(); $('#f-' + f.k)?.focus();
    } else if ('gps' in b.dataset) {
      b.disabled = true; navigator.geolocation.getCurrentPosition(p => { d.lat = p.coords.latitude; d.lng = p.coords.longitude; d.gps = true; keep(d); redraw(); },
        () => { b.disabled = false; toast(t('Location is off. Your city will be used instead.')); }, { timeout: 12000 });
    } else if (b.dataset.del) { const [p] = d.photos.splice(+b.dataset.del, 1); if (!S.me?.photos?.includes(p)) S.api.remove('photos', [p]); keep(d); redraw(); }
    else if (b.dataset.main) { d.photos.unshift(...d.photos.splice(+b.dataset.main, 1)); keep(d); redraw(); }
  };
  root.onchange = async e => {
    if (e.target.type !== 'file') return;
    d.photos ??= []; const files = [...e.target.files].slice(0, 6 - d.photos.length), cell = e.target.closest('.ph'); cell.classList.add('busy');
    for (const f of files) try {
      const r = await compressImage(f, { max: 2048 }), path = `${S.api.uid}/${crypto.randomUUID()}.${r.blob.type === 'image/webp' ? 'webp' : 'jpg'}`;
      if (r.blob.type === 'image/gif') throw new Error('bad_image');
      await S.api.upload('photos', path, r.blob); d.photos.push(path);
    } catch (err) { toast(errorText(err)); }
    keep(d); redraw();
  };
}
const keep = d => { if (!S.me) try { sessionStorage.sangamDraft = JSON.stringify(d); } catch { /* private mode */ } };

function missing(fields, d, editing) {
  for (const f of fields || []) if (f.type === 'birth') { if (!d.birth_time && !d.birth_unknown) return f; } else if (f.req && !(f.lock && editing) && (Array.isArray(d[f.k]) ? !d[f.k].length : d[f.k] == null || String(d[f.k]).trim() === '')) return f;
}
const clean = d => { const { gps, ...rest } = d; return { ...rest, birth_time: d.birth_time || null }; };
const ask = m => { toast(m.type === 'birth' ? t('Please add the time, or tick that you do not know it.') : t('Please fill in: {f}', { f: m.label })); $('#f-' + m.k)?.focus(); };

export function onboarding(root, done) {
  let d = { name: S.api.name || '', photos: [], interests: [] }, step = S.me ? 9 : 0;
  try { Object.assign(d, JSON.parse(sessionStorage.sangamDraft || '{}')); } catch { /* start fresh */ }
  let stop = () => {}, shown;
  const draw = () => {
    stop(); stop = () => {}; if (shown !== step) { shown = step; scrollTo(0, 0); }
    const groups = GROUPS(), g = groups[step - 1];
    const bar = step > 0 && html`<div class="steps" role="progressbar" aria-valuemin="1" aria-valuemax="9" aria-valuenow="${step}">${groups.concat(0, 0).map((_, i) => html`<i class="${i < step ? 'on' : ''}"></i>`)}</div>`;
    if (step === 0) {
      put(root, html`<form class="setup"><h1>${t('Before we begin')}</h1>
        <label class="check"><input type="checkbox" required> <span>${t('I am of legal marriage age: 18 or older for women, 21 or older for men.')}</span></label>
        <label class="check"><input type="checkbox" required> <span>${t('I follow, or my family follows, the Mahanubhav Panth.')}</span></label>
        <label class="check"><input type="checkbox" required> <span>${t('I agree that my profile, including religion and caste, is shown to other members as described in the')} <a href="../privacy.html" target="_blank">${t('Privacy Policy')}</a>.</span></label>
        <div class="bar"><button class="btn wide">${t('Continue')}</button></div>
        ${S.api.demo && html`<button type="button" class="btn ghost wide" data-sample>${t('Demo: use a sample profile and skip this')}</button>`}</form>`);
      $('form', root).onsubmit = e => { e.preventDefault(); step = 1; draw(); };
      if (S.api.demo) $('[data-sample]', root).onclick = async e => busy(e.target, async () => {
        S.me = await S.api.call('save_profile', { d: { name: 'Sample Member', dob: '1997-04-12', gender: 'Man', height_cm: 173, marital_status: 'Never married', photos: ['me:m'], religion: 'Hindu', category: 'OBC', caste: 'Kunbi', subcaste: 'Tirole', mother_tongue: 'Marathi', city: 'Nagpur', education: 'BE / BTech', occupation_type: 'Business', job_title: 'Studio owner', income_lpa: 8, diet: 'Pure veg', smoking: 'Never', drinking: 'Never', interests: ['Kirtan', 'Travel', 'Films', 'Technology'], guru_name: 'Sample Guru', guru_place: 'Riddhapur', upadesh: 'Yes', about: 'This is a sample profile for the demo.' } });
        await S.api.call('naam_save', { p_path: 'demo' }); S.me = await S.api.call('get_me'); Object.assign(S.me.naam, { yes: 2 }); done(); });
      return;
    }
    if (step === 8) { partnerForm(root, () => { step = 9; draw(); }, { bar }); return; }
    if (step === 9) {
      put(root, html`<div class="setup">${bar}<h1>${t('Pancha-Naama-Smarana')}</h1><div id="naam"></div><button class="link" data-later>${t('Do this later')}</button></div>`);
      stop = naamRecorder($('#naam', root), done); $('[data-later]', root).onclick = () => { stop(); done(); };
      return;
    }
    put(root, html`<form class="setup" novalidate>${bar}<h1>${g.title}</h1>${g.text && html`<p class="lead">${g.text}</p>`}
      <div class="fields">${g.id === 'photos' ? photoGrid(d) : g.fields.map(f => field(f, d))}</div>
      <div class="bar"><button type="button" class="btn ghost" data-back>${t('Back')}</button><button class="btn wide">${t('Continue')}</button></div></form>`);
    hydrate(root); wire($('.fields', root), d, g.fields || [], draw);
    $('[data-back]', root).onclick = () => { step--; draw(); };
    $('form', root).onsubmit = e => { e.preventDefault();
      if (g.id === 'photos' && !d.photos.length) return toast(t('Please add at least one photo.'));
      const m = missing(g.fields, d); if (m) return ask(m);
      if (g.id === 'basics') { const y = Math.floor((Date.now() - new Date(d.dob)) / 31556952000); if (y < (d.gender === 'Man' ? 21 : 18)) return toast(errorText('too_young')); }
      if (g.id !== 'guru') { step++; return draw(); }
      busy($('.btn.wide', root), async () => { S.me = await S.api.call('save_profile', { d: clean(d) }); try { sessionStorage.removeItem('sangamDraft'); } catch { /* fine */ } step = 8; draw(); });
    };
  };
  draw(); return { redraw: draw, stop: () => stop() };
}

export function editProfile(root, done) {
  const d = structuredClone(S.me), draw = () => {
    const y = root.scrollTop, groups = GROUPS();
    put(root, html`<form class="setup edit" novalidate><h1>${t('Edit profile')}</h1><div class="fields">${groups.map(g => html`<section><h2>${g.title}</h2>${g.id === 'photos' ? photoGrid(d) : g.fields.map(f => field(f, d, true))}</section>`)}</div>
      <div class="bar"><button type="button" class="btn ghost" data-back>${t('Cancel')}</button><button class="btn wide">${t('Save')}</button></div></form>`);
    hydrate(root); wire($('.fields', root), d, groups.flatMap(g => g.fields || []), draw); root.scrollTop = y;
    $('[data-back]', root).onclick = done;
    $('form', root).onsubmit = e => { e.preventDefault(); const m = groups.map(g => missing(g.fields, d, true)).find(Boolean);
      if (m) return ask(m);
      busy($('.btn.wide', root), async () => { const old = S.me.photos, { filters, naam, naam_path, age, needs, ...rest } = d; S.me = await S.api.call('save_profile', { d: clean(rest) });
        S.api.remove('photos', old.filter(p => !S.me.photos.includes(p))); toast(t('Profile saved.')); done(); }); };
  };
  draw(); return { redraw: draw };
}

export function naamRecorder(root, done) {
  let stream, rec, clip, timer, url, gone = false;
  const off = () => { clearInterval(timer); stream?.getTracks().forEach(x => x.stop()); stream = null; if (url) URL.revokeObjectURL(url); url = null; };
  const intro = () => { off(); put(root, html`<div class="naam-box"><div class="seal" aria-hidden="true">${[0, 1, 2, 3, 4].map(() => html`<i></i>`)}</div>
      <p>${t('Look into the camera and say the five sacred names, clearly and one after another.')}</p>
      <ul><li>${icon('lock', 18)} ${t('Only people you match with can watch it.')}</li><li>${icon('check', 18)} ${t('Each match can confirm that the names are correct. The count shows on your profile as a public endorsement.')}</li><li>${icon('cards', 18)} ${t('Your profile appears in Discover once the video is saved.')}</li></ul>
      <button class="btn wide" data-cam>${icon('cam')} ${t('Open camera')}</button></div>`);
    $('[data-cam]', root).onclick = e => busy(e.currentTarget, async () => { if (!canRecord()) throw { name: 'NotFoundError' }; stream = await openCamera(); if (gone) return off(); ready(); }); };
  const ready = () => { put(root, html`<div class="naam-box cam"><div class="lens"><video autoplay muted playsinline></video><span class="count" hidden></span></div><p>${t('Keep your face inside the frame, in good light.')}</p><button class="btn wide rec" data-go>${t('Start recording')}</button></div>`);
    $('video', root).srcObject = stream;
    $('[data-go]', root).onclick = e => { const b = e.currentTarget;
      if (rec) return finish();
      rec = recordCamera(stream); let s = 0; const c = $('.count', root); c.hidden = false; c.textContent = '0:00 / 0:30'; b.textContent = t('Stop'); b.classList.add('on');
      timer = setInterval(() => { c.textContent = `0:${String(++s).padStart(2, '0')} / 0:30`; if (s >= 30) finish(); }, 1000); }; };
  const finish = async () => { clearInterval(timer); const r = rec; rec = null; clip = await r.stop(); if (gone) return;
    if (clip.duration < 2.5) { toast(t('That was too short. Please say all five names.')); return intro(); }
    url = URL.createObjectURL(clip.blob);
    put(root, html`<div class="naam-box cam"><div class="lens review"><video src="${url}" controls playsinline></video></div><p>${t('Listen once. Can you hear all five names clearly?')}</p><div class="up" hidden><i></i></div><div class="bar"><button class="btn ghost" data-again>${t('Record again')}</button><button class="btn wide" data-use>${t('Use this video')}</button></div></div>`);
    $('[data-again]', root).onclick = intro;
    $('[data-use]', root).onclick = e => busy(e.currentTarget, async () => { const up = $('.up', root); up.hidden = false;
      const path = `${S.api.uid}/${crypto.randomUUID()}.${clip.blob.type.includes('mp4') ? 'mp4' : 'webm'}`;
      await S.api.upload('naam', path, clip.blob, p => { $('i', up).style.width = p * 100 + '%'; });
      const old = await S.api.call('naam_save', { p_path: path }); if (old) S.api.remove('naam', [old]);
      S.me = await S.api.call('get_me'); off(); toast(t('Your smarana is saved.')); done(); }); };
  intro(); return () => { gone = true; off(); };
}
