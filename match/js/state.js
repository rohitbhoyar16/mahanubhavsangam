import { $$ , html, icon, dots, sheet, toast, busy, errorText, confirmBox, $, put } from './ui.js';
import { t, locale } from './i18n.js';
import { label, INCOME } from './data.js';
import { fitBox } from './partner.js';

export const S = { api: null, me: null, matches: [], render: () => {}, refreshMatches: async () => {} };

// <img data-src="bucket|path"> gets a private, expiring link
export async function hydrate(root = document) {
  const by = {};
  for (const el of $$('[data-src]', root)) { const [b, p] = el.dataset.src.split(/\|(.*)/); (by[b] ??= []).push([el, p]); el.removeAttribute('data-src'); }
  await Promise.all(Object.entries(by).map(async ([b, list]) => {
    try { const u = await S.api.urls(b, list.map(x => x[1])); for (const [el, p] of list) if (u[p]) el.src = u[p]; } catch (e) { console.error(e); }
  }));
}
export const photo = (p, i = 0, cls = '') => p.photos?.[i] ? html`<img class="${cls}" data-src="photos|${p.photos[i]}" alt="${t('Photo of {n}', { n: p.name })}" draggable="false">` : html`<span class="${cls} blank">${(p.name || '?')[0]}</span>`;

export const income = v => v == null ? '' : +v === 0 ? t('No income yet') : +v >= 100 ? t('₹1 crore or more a year') : t('₹{r} lakh a year', { r: v + '–' + (INCOME.find(x => x > v) ?? 100) });
export const height = cm => { const i = Math.round(cm / 2.54); return `${Math.floor(i / 12)}′${i % 12}″ (${cm} cm)`; };

export function ago(iso) {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return t('just now'); if (s < 3600) return t('{n} min ago', { n: Math.floor(s / 60) });
  if (s < 86400) return t('{n} h ago', { n: Math.floor(s / 3600) }); if (s < 604800) return t('{n} d ago', { n: Math.floor(s / 86400) });
  return new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' });
}
export const clock = iso => new Date(iso).toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
export function day(iso) {
  const d = new Date(iso), diff = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 864e5);
  return diff <= 0 ? t('Today') : diff === 1 ? t('Yesterday') : d.toLocaleDateString(locale(), { weekday: diff < 7 ? 'long' : undefined, day: diff < 7 ? undefined : 'numeric', month: diff < 7 ? undefined : 'short', year: diff > 300 ? 'numeric' : undefined });
}

export const where = p => [label('city', p.city), p.distance_km != null && t('{n} km away', { n: p.distance_km })].filter(Boolean).join(' · ');
export const work = p => [p.job_title || label('occupation_type', p.occupation_type), p.company].filter(Boolean).join(', ');

export function details(p, { photos = true } = {}) {
  const row = (k, v) => v && html`<div><dt>${k}</dt><dd>${v}</dd></div>`;
  return html`<div class="details">
    ${dots(p.naam, true)}
    ${p.about && html`<p class="about">${p.about}</p>`}
    ${fitBox(p)}
    <section><h3>${t('Faith')}</h3><dl>${row(t('Guru'), p.guru_name)}${row(t('Place of Guru'), label('guru_place', p.guru_place))}${row(t('Upadesh taken'), label('upadesh', p.upadesh))}${row(t('Last sthan visited'), p.last_sthan)}</dl></section>
    ${photos && p.photos?.[1] && photo(p, 1, 'wide')}
    <section><h3>${t('Basics')}</h3><dl>${row(t('Height'), p.height_cm && height(p.height_cm))}${row(t('Marital status'), label('marital_status', p.marital_status))}${row(t('Mother tongue'), label('mother_tongue', p.mother_tongue))}${row(t('Sun sign (Western)'), label('sun_sign', p.sun_sign))}${row(t('Moon sign (Rashi)'), label('moon_sign', p.moon_sign))}${row(t('Diet'), label('diet', p.diet))}${row(t('Smoking'), label('smoking', p.smoking))}${row(t('Drinking'), label('drinking', p.drinking))}</dl></section>
    <section><h3>${t('Education and work')}</h3><dl>${row(t('Education'), label('education', p.education))}${row(t('Type of work'), label('occupation_type', p.occupation_type))}${row(t('Job'), [p.job_title, p.company].filter(Boolean).join(', '))}${row(t('Income'), income(p.income_lpa))}</dl></section>
    ${photos && p.photos?.[2] && photo(p, 2, 'wide')}
    <section><h3>${t('Community and family')}</h3><dl>${row(t('Religion'), label('religion', p.religion))}${row(t('Category'), label('category', p.category))}${row(t('Caste'), label('caste', p.caste))}${row(t('Subcaste'), label('subcaste', p.subcaste))}${row(t('Gotra'), p.gotra)}${row(t('Family'), label('family_type', p.family_type))}${row(t('Lives in'), [p.village, label('city', p.city)].filter(Boolean).join(', '))}${row(t('Native place'), p.native_place)}</dl></section>
    ${p.interests?.length ? html`<section><h3>${t('Interests')}</h3><div class="chips">${p.interests.map(i => html`<span class="chip ${S.me?.interests?.includes(i) ? 'same' : ''}">${label('interests', i)}</span>`)}</div></section>` : ''}
    ${photos && (p.photos || []).slice(3).map((_, i) => photo(p, i + 3, 'wide'))}</div>`;
}

export function openProfile(p, { swipe, match } = {}) {
  const d = sheet(html`<div class="hero-photo">${photo(p)}<div class="cap"><h2>${p.name}, ${p.age}</h2><p>${where(p)}</p></div></div>${details(p)}
      <div class="quiet-row"><button data-report>${icon('flag', 18)} ${t('Report')}</button><button data-block>${icon('lock', 18)} ${t('Block')}</button></div>`,
    { cls: 'profile', foot: swipe && html`<button class="btn ghost" data-no>${icon('x')} ${t('Pass')}</button><button class="btn" data-yes>${icon('heart')} ${t('Like')}</button>` });
  d.prepend(Object.assign(document.createElement('button'), { className: 'ib float-x', innerHTML: String(icon('x')), ariaLabel: t('Close') })); $('.float-x', d).dataset.x = '';
  hydrate(d);
  if (swipe) { $('[data-no]', d).onclick = () => { d.close(); swipe(false); }; $('[data-yes]', d).onclick = () => { d.close(); swipe(true); }; }
  $('[data-report]', d).onclick = () => report(p, match, () => d.close());
  $('[data-block]', d).onclick = () => block(p, () => d.close());
}

export async function block(p, after = () => {}) {
  if (!await confirmBox(t('Block {n}?', { n: p.name }), t('You will not see each other again and any chat will close. They are not told.'), t('Block'), true)) return;
  try { await S.api.call('block_user', { p_target: p.id }); after(); toast(t('{n} is blocked.', { n: p.name })); await S.refreshMatches(); if (location.hash.startsWith('#chat/')) location.hash = '#chats'; else S.render(); }
  catch (e) { toast(errorText(e)); }
}
export function report(p, match, after = () => {}) {
  const reasons = { fake: t('Fake profile or someone else’s photos'), not_community: t('Not from the Mahanubhav Panth'), underage: t('Seems to be under age'), rude: t('Rude, sexual or threatening'), money: t('Asking for money'), other: t('Something else') };
  const d = sheet(html`<form id="rep" class="stack">${Object.entries(reasons).map(([k, v], i) => html`<label class="radio"><input type="radio" name="r" value="${k}" required> ${v}</label>`)}
    <label>${t('Details (optional)')}<textarea name="d" rows="3" maxlength="1000"></textarea></label></form>`, { title: t('Report {n}', { n: p.name }), cls: 'small', foot: html`<button class="btn ghost" data-x>${t('Cancel')}</button><button class="btn danger" form="rep">${t('Send report')}</button>` });
  $('#rep', d).onsubmit = e => { e.preventDefault(); const f = new FormData(e.target);
    busy($('footer .danger', d), async () => { await S.api.call('report_user', { p_target: p.id, p_reason: f.get('r'), p_details: f.get('d') || null, p_match: match || null }); d.close(); after(); toast(t('Thank you. The report is with our team.'), t('Block too'), () => block(p)); }); };
}
