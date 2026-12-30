// Birth time and zodiac signs, partner expectations, and how well two people fit each other
import { S, height } from './state.js';
import { t, lang, locale } from './i18n.js';
import { $, html, put, icon, toast, busy, pickFrom, sheet } from './ui.js';
import { label, INCOME } from './data.js';

// ───────── Birth time and signs. The database works out both signs; nobody types them in. ─────────
export function birthBox(el, d, changed = () => {}) {
  let z = {}, run = 0;
  const cell = (name, v) => html`<div><small>${name}</small><b>${v}</b></div>`;
  const paint = () => {
    $('input[type=time]', el).disabled = !!d.birth_unknown;
    const pick = !d.birth_time && z.options;
    put($('.signs', el), z.sun && html`<div class="two-signs">${cell(t('Sun sign (Western)'), label('sun_sign', z.sun))}${cell(t('Moon sign (Rashi)'), label('moon_sign', z.moon || (pick && d.moon_pick)) || (d.birth_unknown ? t('Not known') : t('Needs the time')))}</div>
      ${pick && d.birth_unknown && html`<p>${t('The Moon changed sign on this date. Do you know which one is yours?')}</p><div class="chips">${z.options.map(o => html`<button type="button" class="chip" data-moon="${o}" aria-pressed="${d.moon_pick === o}">${label('moon_sign', o)}</button>`)}<button type="button" class="chip" data-moon="" aria-pressed="${!d.moon_pick}">${t('Not sure')}</button></div>`}`);
  };
  const refresh = async () => {
    const me = ++run; if (!d.dob) { z = {}; return paint(); }
    try { const got = await S.api.call('zodiac', { p_dob: d.dob, p_time: d.birth_time || null }); if (me !== run) return; z = got || {}; } catch { if (me === run) z = {}; }
    if (d.moon_pick && !z.options?.includes(d.moon_pick)) d.moon_pick = null;
    if (el.isConnected) paint();
  };
  put(el, html`<div class="field"><label for="f-birth_time">${t('Time of birth')}<b class="req" aria-hidden="true">*</b></label><input id="f-birth_time" type="time" value="${(d.birth_time || '').slice(0, 5)}"><small>${t('Indian time. We use it only to work out your moon sign. Others see the signs, never the time.')}</small></div>
    <label class="check"><input type="checkbox" ${d.birth_unknown ? 'checked' : ''}> <span>${t('I do not know the time')}</span></label><div class="signs" aria-live="polite"></div>`);
  el.addEventListener('input', e => { e.stopPropagation();
    if (e.target.type === 'checkbox') { d.birth_unknown = e.target.checked; if (d.birth_unknown) { d.birth_time = null; $('input[type=time]', el).value = ''; } }
    else { d.birth_time = e.target.value || null; if (d.birth_time) d.moon_pick = null; }
    changed(); paint(); refresh(); });
  el.addEventListener('click', e => { const b = e.target.closest('[data-moon]'); if (b) { d.moon_pick = b.dataset.moon || null; changed(); paint(); $(`[data-moon="${b.dataset.moon}"]`, el)?.focus(); } });
  paint(); refresh(); return refresh;
}

export function birthSheet({ later, done = () => {} } = {}) {
  const { dob, birth_time, birth_unknown, moon_pick } = S.me, x = { dob, birth_time, birth_unknown, moon_pick };
  const date = new Date(dob + 'T00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
  const d = sheet(html`<p>${t('Profiles now show the sun sign and moon sign, worked out from the date and time of birth. We have your date of birth: {d}. Please add the time.', { d: date })}</p><div class="fields gap" data-birth></div>`,
    { title: t('Your zodiac signs'), foot: html`<button class="btn ghost" data-x>${later ? t('Later') : t('Cancel')}</button><button class="btn" data-save>${t('Save')}</button>`, onClose: () => done(saved) });
  let saved = false; birthBox($('[data-birth]', d), x);
  $('[data-save]', d).onclick = e => { if (!x.birth_time && !x.birth_unknown) { toast(t('Please add the time, or tick that you do not know it.')); return $('#f-birth_time', d).focus(); }
    busy(e.currentTarget, async () => { S.me = await S.api.call('save_birth', { p_time: x.birth_time || null, p_moon: x.moon_pick || null }); saved = true; d.close(); toast(t('Your signs are saved.')); }); };
}

// ───────── Partner expectations ─────────
export const NAMES = () => ({ age: t('Age'), height: t('Height'), income: t('Yearly income'), marital_status: t('Marital status'), education: t('Education'), occupation_type: t('Type of work'), city: t('City'),
  religion: t('Religion'), category: t('Category'), caste: t('Caste'), mother_tongue: t('Mother tongue'), upadesh: t('Upadesh taken'), moon_sign: t('Moon sign (Rashi)'), diet: t('Diet'), smoking: t('Smoking'), drinking: t('Drinking'), family_type: t('Family type') });
const SECTIONS = () => [[t('Basics'), ['age', 'height', 'marital_status', 'city']], [t('Education and work'), ['education', 'occupation_type', 'income']], [t('Community'), ['upadesh', 'religion', 'category', 'caste', 'mother_tongue', 'moon_sign']], [t('Your way of life together'), ['diet', 'smoking', 'drinking', 'family_type']]];
const RANGE = ['age', 'height', 'income'], NO_ANSWER = ['Prefer not to say', 'Caste no bar'];
const feet = cm => height(cm).split(' ')[0], money = n => n >= 100 ? t('₹1 crore') : t('₹{n} lakh', { n });

// One expectation in words, such as "24 to 30" or "BE / BTech, MBA"
export function want(k, v) {
  if (v.in) return v.in.map(x => label(k, x)).join(', ');
  const f = k === 'height' ? feet : k === 'income' ? money : x => x;
  return v.max == null ? t('{a} or more', { a: f(v.min) }) : v.min == null ? t('up to {b}', { b: f(v.max) }) : t('{a} to {b}', { a: f(v.min), b: f(v.max) });
}
export const wants = e => Object.keys(e || {}).filter(k => k !== 'note');
export const hasMust = () => wants(S.me?.partner).some(k => S.me.partner[k].must);

export function partnerForm(root, done, { bar = '', cancel } = {}) {
  const e = structuredClone(S.me.partner || {}), must = {}; for (const k of wants(e)) must[k] = !!e[k].must;
  const opt = (v, cur, text) => html`<option value="${v}" ${cur === v ? 'selected' : ''}>${text}</option>`;
  const pair = (k, list, f) => html`<div class="pairs"><select data-r="${k}|min" aria-label="${t('From')}"><option value="">${t('No minimum')}</option>${list.map(n => opt(n, e[k]?.min, f(n)))}</select>${k !== 'income' && html`<select data-r="${k}|max" aria-label="${t('To')}"><option value="">${t('No maximum')}</option>${list.map(n => opt(n, e[k]?.max, f(n)))}</select>`}</div>`;
  const ages = Array.from({ length: 53 }, (_, i) => 18 + i), hs = Array.from({ length: 34 }, (_, i) => Math.round((52 + i) * 2.54));
  const row = (k, name) => html`<div class="want" data-w="${k}">${RANGE.includes(k) ? html`<div class="wname">${name}</div>${k === 'age' ? pair(k, ages, x => x) : k === 'height' ? pair(k, hs, height) : pair(k, INCOME.slice(1), money)}`
    : html`<button type="button" class="frow" data-k="${k}"><span>${name}</span><em>${e[k] ? want(k, e[k]) : t('Any')}</em>${icon('down', 18)}</button>`}
    ${e[k] && html`<div class="seg slim" role="group" aria-label="${name}">${[[false, t('Preferred')], [true, t('Must match')]].map(([v, l]) => html`<button type="button" data-m="${k}|${v ? 1 : ''}" aria-pressed="${!!must[k] === v}">${l}</button>`)}</div>`}</div>`;
  const paint = k => { const n = document.createElement('template'); n.innerHTML = String(row(k, NAMES()[k])); $(`[data-w="${k}"]`, root).replaceWith(n.content); };
  const draw = () => { const names = NAMES();
    put(root, html`<form class="setup" novalidate>${bar}<h1>${t('Who are you looking for?')}</h1><p class="lead">${t('Fill in only what matters to you. Everything else stays open.')}</p>
      <ul class="legend"><li><b>${t('Must match')}</b>${t('People who do not meet it are not shown to you.')}</li><li><b>${t('Preferred')}</b>${t('Raises the match percentage. Nobody is hidden.')}</li></ul>
      ${SECTIONS().map(([h, ks]) => html`<section class="wants"><h2>${h}</h2>${ks.map(k => row(k, names[k]))}</section>`)}
      <div class="field"><label for="w-note">${t('Anything else (optional)')}</label><textarea id="w-note" rows="3" maxlength="400" placeholder="${t('For example, the nature or values you hope for')}">${e.note || ''}</textarea></div>
      <p class="hint">${icon('info', 16)} ${t('Members who open your profile can see these expectations.')}</p>
      <div class="bar">${cancel && html`<button type="button" class="btn ghost" data-back>${t('Cancel')}</button>`}<button class="btn wide">${cancel ? t('Save') : t('Continue')}</button></div></form>`);
    const form = $('form', root); if (cancel) $('[data-back]', root).onclick = cancel;
    form.oninput = ev => { if (ev.target.id === 'w-note') e.note = ev.target.value; };
    form.onchange = ev => { if (!ev.target.dataset.r) return; const [k, side] = ev.target.dataset.r.split('|'), v = ev.target.value === '' ? null : +ev.target.value, x = { ...e[k] };
      if (v == null) delete x[side]; else x[side] = v;
      if (x.min != null && x.max != null && x.min > x.max) x[side === 'min' ? 'max' : 'min'] = v;
      if (x.min == null && x.max == null) delete e[k]; else e[k] = x; paint(k); $(`[data-r="${k}|${side}"]`, root).focus(); };
    form.onclick = async ev => { const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.k) { const k = b.dataset.k, v = await pickFrom({ kind: k, title: NAMES()[k], value: e[k]?.in, multi: true, skip: NO_ANSWER, api: S.api }); if (!v) return; if (v.length) e[k] = { in: v }; else delete e[k]; paint(k); $(`[data-k="${k}"]`, root).focus(); }
      else if (b.dataset.m) { const [k, v] = b.dataset.m.split('|'); must[k] = !!v; paint(k); $(`[data-m="${b.dataset.m}"]`, root).focus(); } };
    form.onsubmit = ev => { ev.preventDefault(); busy($('.btn.wide', root), async () => {
      const out = {}; for (const k of wants(e)) out[k] = { ...e[k], must: !!must[k] }; if (e.note?.trim()) out.note = e.note.trim();
      S.me = await S.api.call('save_partner', { p: out }); done(); }); }; };
  draw(); return { redraw: draw };
}

// ───────── How well two people fit ─────────
const missed = p => (p.fit?.theirs || []).filter(x => x.must && x.ok === false).length;
export const fitFlags = p => html`${p.fit?.score != null && html`<span class="fit">${t('{n}% match', { n: p.fit.score })}</span>`}${missed(p) > 0 && html`<span class="miss">${missed(p) === 1 ? t('1 must-have not met') : t('{n} must-haves not met', { n: missed(p) })}</span>`}`;

export function fitBox(p) {
  const names = NAMES(), all = k => ({ k, must: p.partner[k].must });
  const line = (x, e) => e?.[x.k] && html`<li class="${x.ok === true ? 'y' : x.ok === false ? 'n' : 'u'}">${p.fit && icon(x.ok === true ? 'check' : x.ok === false ? 'x' : 'dash', 18)}<span><b>${names[x.k]}</b> ${want(x.k, e[x.k])}${x.must && html` <em>${t('Must match')}</em>`}${p.fit && x.ok == null && html` <small>${t('Not shared')}</small>`}<span class="sr">${x.ok === true ? t('Matches') : x.ok === false ? t('Does not match') : ''}</span></span></li>`;
  const mine = p.fit?.mine || [], theirs = p.fit?.theirs || wants(p.partner).map(all), note = p.partner?.note;
  if (!mine.length && !theirs.length && !note) return p.fit && S.me && !wants(S.me.partner).length ? html`<section class="fitbox"><h3>${t('Compatibility')}</h3><p>${t('Add your partner expectations to see how well you match.')} <a href="#partner">${t('Add now')}</a></p></section>` : '';
  return html`<section class="fitbox">${p.fit && html`<h3>${t('Compatibility')}</h3>`}
    ${p.fit?.score != null && html`<div class="meter"><b>${p.fit.score}%</b><i><u style="width:${p.fit.score}%"></u></i></div>`}
    ${mine.length ? html`<h4>${t('What you are looking for')}</h4><ul>${mine.map(x => line(x, S.me.partner))}</ul>` : p.fit && html`<p>${t('Add your partner expectations to see how well you match.')} <a href="#partner">${t('Add now')}</a></p>`}
    ${(theirs.length || note) && html`<h4>${t('What {n} is looking for', { n: p.name })}</h4>${theirs.length ? html`<ul>${theirs.map(x => line(x, p.partner))}</ul>` : ''}${note && html`<p class="note">${note}</p>`}`}</section>`;
}
