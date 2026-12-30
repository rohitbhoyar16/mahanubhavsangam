// Discover (swipe), For You, and filters
import { S, hydrate, photo, details, openProfile, where, work, income, height } from './state.js';
import { t } from './i18n.js';
import { $, $$, html, put, make, icon, toast, busy, errorText, pickFrom, dots, sheet } from './ui.js';
import { label, INCOME } from './data.js';
import { fitFlags, hasMust } from './partner.js';

let deck = [], last = null, loading;
export const resetDeck = () => { deck = []; };

const gate = () => !S.me.naam?.has ? html`<div class="empty"><div class="seal" aria-hidden="true">${[0, 1, 2, 3, 4].map(() => html`<i></i>`)}</div><h2>${t('One step left')}</h2><p>${t('Record your Pancha-Naama-Smarana to meet other members. Until then your profile shows “Names not recorded”.')}</p><a class="btn" href="#naam">${t('Record now')}</a></div>`
  : S.me.hidden ? html`<div class="empty"><h2>${t('Your profile is being reviewed')}</h2><p>${t('Several members reported it, so it is hidden for now. Write to us if this is a mistake.')}</p><a class="btn ghost" href="mailto:mahanubhavsangam@gmail.com">mahanubhavsangam@gmail.com</a></div>` : null;

const loosen = () => hasMust() && html`<p>${t('Your “Must match” expectations also hide people.')}</p><a class="btn ghost" href="#partner">${t('Change expectations')}</a>`;

const card = p => html`<article class="card" data-id="${p.id}"><div class="pics">${(p.photos || []).map((_, i) => photo(p, i, i ? '' : 'on'))}</div>
  ${p.photos?.length > 1 && html`<div class="ticks">${p.photos.map((_, i) => html`<i class="${i ? '' : 'on'}"></i>`)}</div>`}
  <span class="stamp yes">${t('Like')}</span><span class="stamp no">${t('Pass')}</span>
  <div class="cap"><div class="flags">${p.is_new && html`<span class="new">${t('New here')}</span>`}${fitFlags(p)}</div><h2>${p.name}, ${p.age}</h2><p>${icon('pin', 17)} ${where(p)}</p>${work(p) && html`<p>${icon('work', 17)} ${work(p)}</p>`}<p class="tags"><span>${label('caste', p.caste)}</span><span>${label('education', p.education)}</span><span>${label('diet', p.diet)}</span></p>${dots(p.naam)}
  <button class="ib info" aria-label="${t('See full profile')}">${icon('info', 26)}</button></div></article>`;

export async function discover(root) {
  const g = gate(); if (g) return put(root, g);
  put(root, html`<div class="discover"><div class="deck"><div class="empty wait"><span class="spin"></span></div></div>
    <div class="acts"><button class="round" data-undo aria-label="${t('Undo last swipe')}">${icon('undo', 24)}</button><button class="round big no" data-no aria-label="${t('Pass')}">${icon('x', 32)}</button><button class="round big yes" data-yes aria-label="${t('Like')}">${icon('heart', 32)}</button><button class="round ${filterCount() ? 'set' : ''}" data-filter aria-label="${t('Filters')}">${icon('filter', 24)}</button></div><aside class="side"></aside></div>`);
  const box = $('.deck', root), side = $('.side', root); let moving = false;

  const load = async () => { if (loading) return loading; loading = (async () => { const got = await S.api.call('discover', { f: S.me.filters || {}, lim: 20 }); for (const p of got) if (!deck.some(x => x.id === p.id)) deck.push(p); })().finally(() => { loading = null; }); return loading; };
  const show = () => {
    if (!box.isConnected) return;
    $('.discover', root).classList.toggle('none', !deck.length);
    if (!deck.length) { put(side, ''); return put(box, html`<div class="empty"><h2>${t('That is everyone for now')}</h2><p>${t('New members join all the time. Widening your filters can bring more people.')}</p><button class="btn" data-filter>${t('Change filters')}</button>${loosen()}</div>`); }
    put(box, html`${deck.slice(0, 3).reverse().map(card)}`); hydrate(box);
    if (matchMedia('(min-width:1100px)').matches) { put(side, html`<h2>${t('About {n}', { n: deck[0].name })}</h2>${details(deck[0], { photos: false })}`); side.scrollTop = 0; }
    drag(box.lastElementChild);
  };
  const go = async (liked, el = box.lastElementChild) => {
    if (moving || !deck.length || !el?.dataset.id) return; moving = true;
    const p = deck[0]; el.classList.add('fly'); el.style.transform = `translate(${liked ? 130 : -130}%, 8%) rotate(${liked ? 22 : -22}deg)`; $(liked ? '.stamp.yes' : '.stamp.no', el).style.opacity = 1;
    try { const wait = new Promise(r => setTimeout(r, 260)), r = await S.api.call('swipe', { p_target: p.id, p_liked: liked }); await wait; deck.shift(); last = r.match_id ? null : p;
      if (r.match_id) { matched(p, r.match_id); S.refreshMatches(); }
      if (deck.length < 5) { const l = load().catch(() => {}); if (!deck.length) await l; }
    } catch (e) { toast(errorText(e)); if (/not_available/.test(e.message)) deck.shift(); }
    moving = false; show();
  };
  function drag(el) {
    let x0, y0, dx = 0, t0, on = false, pic = 0;
    el.onpointerdown = e => { if (e.target.closest('.info') || e.button) return; on = true; x0 = e.clientX; y0 = e.clientY; dx = 0; t0 = e.timeStamp; el.setPointerCapture(e.pointerId); el.classList.add('held'); };
    el.onpointermove = e => { if (!on) return; dx = e.clientX - x0; const dy = (e.clientY - y0) * .25; el.style.transform = `translate(${dx}px,${dy}px) rotate(${dx / 18}deg)`; $('.stamp.yes', el).style.opacity = Math.max(0, dx / 110); $('.stamp.no', el).style.opacity = Math.max(0, -dx / 110); };
    const end = e => { if (!on) return; on = false; el.classList.remove('held'); const v = dx / Math.max(1, e.timeStamp - t0);
      if (Math.abs(dx) > Math.min(130, el.offsetWidth * .3) || (Math.abs(v) > .55 && Math.abs(dx) > 40)) return go(dx > 0, el);
      el.style.transform = ''; $$('.stamp', el).forEach(s => { s.style.opacity = 0; });
      if (Math.abs(dx) < 6 && e.type === 'pointerup') { const pics = $$('.pics>*', el); if (pics.length < 2) return; const r = el.getBoundingClientRect(); pic = Math.min(pics.length - 1, Math.max(0, pic + (e.clientX - r.left > r.width / 2 ? 1 : -1))); pics.forEach((p, i) => p.classList.toggle('on', i === pic)); $$('.ticks i', el).forEach((p, i) => p.classList.toggle('on', i === pic)); } };
    el.onpointerup = end; el.onpointercancel = end;
    $('.info', el).onclick = () => openProfile(deck[0], { swipe: go });
  }
  root.onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if ('yes' in b.dataset) go(true); else if ('no' in b.dataset) go(false); else if ('filter' in b.dataset) filters();
    else if ('undo' in b.dataset) busy(b, async () => { const id = last && await S.api.call('undo_swipe'); if (!id) return toast(t('Nothing to undo.')); const p = last; last = null; if (id === p.id) deck.unshift(p); show(); }); };
  document.onkeydown = e => { if (!box.isConnected || $('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.key === 'ArrowRight') go(true); if (e.key === 'ArrowLeft') go(false); };
  try { if (deck.length < 5) await load(); show(); } catch (e) { put(box, html`<div class="empty"><h2>${errorText(e)}</h2><button class="btn" data-retry>${t('Try again')}</button></div>`); $('[data-retry]', box).onclick = () => discover(root); }
}

export function matched(p, id) {
  const d = sheet(html`<div class="match"><div class="pair">${photo(S.me)}${photo(p)}</div><h2>${t('It’s a match!')}</h2><p>${t('You and {n} like each other. You can now watch each other’s Pancha-Naama-Smarana and talk.', { n: p.name })}</p><a class="btn wide" href="#chat/${id}" data-x>${t('Say hello')}</a><button class="btn ghost wide" data-x>${t('Keep looking')}</button></div>`, { cls: 'matchbox' });
  hydrate(d);
}

const why = r => { const [k, n] = r.split(':'); return { fit: t('{n}% match', { n }), guru_place: t('Same place of Guru'), interests: n === '1' ? t('1 shared interest') : t('{n} shared interests', { n }), city: t('Same city'), near: t('Lives nearby'), education: t('Same education'), tongue: t('Same mother tongue'), diet: t('Same diet') }[k]; };

export async function forYou(root) {
  const g = gate(); if (g) return put(root, g);
  put(root, html`<div class="empty wait"><span class="spin"></span></div>`);
  let r; try { r = await S.api.call('for_you'); } catch (e) { return put(root, html`<div class="empty"><h2>${errorText(e)}</h2></div>`); }
  if (!root.isConnected || !location.hash.startsWith('#foryou')) return;
  const used = new Set(), take = (f, n) => { const l = r.people.filter(p => !used.has(p.id) && f(p)).slice(0, n); l.forEach(p => used.add(p.id)); return l; };
  const has = k => p => p.reasons.some(x => x.startsWith(k));
  const rows = [[t('Best for you'), take(() => true, 4)], [t('From the same place of Guru'), take(has('guru_place'), 6)], [t('Shares your interests'), take(has('interests'), 6)], [t('Close to home'), take(p => has('city')(p) || has('near')(p), 6)], [t('New members'), take(p => p.is_new, 6)], [t('More people to meet'), take(() => true, 12)]].filter(x => x[1].length);
  const small = p => html`<article class="tile" data-id="${p.id}"><button class="open" aria-label="${t('See full profile')}: ${p.name}">${photo(p)}<div class="cap"><h3>${p.name}, ${p.age}</h3><p>${where(p)}</p></div></button><div class="why">${p.reasons.slice(0, 2).map(x => html`<span>${why(x)}</span>`)}${!p.reasons.length && html`<span>${work(p)}</span>`}</div><div class="tnaam">${dots({ has: p.naam?.has })}</div><div class="two"><button data-no aria-label="${t('Pass')}">${icon('x')}</button><button data-yes aria-label="${t('Like')}">${icon('heart')}</button></div></article>`;
  put(root, html`<div class="foryou"><h1>${t('For you')}</h1>${r.likes > 0 && html`<a class="likes" href="#discover">${icon('heart', 26)}<span><b>${r.likes === 1 ? t('1 person has liked you') : t('{n} people have liked you', { n: r.likes })}</b>${t('They appear early in Discover. Like them back to match.')}</span></a>`}
    ${rows.map(([h, l]) => html`<section><h2>${h}</h2><div class="tiles">${l.map(small)}</div></section>`)}
    ${!rows.length && html`<div class="empty"><h2>${t('That is everyone for now')}</h2><p>${t('New members join all the time. Widening your filters can bring more people.')}</p>${loosen()}</div>`}</div>`);
  hydrate(root);
  root.onclick = e => { const b = e.target.closest('button'), a = e.target.closest('.tile'); if (!b || !a) return; const p = r.people.find(x => x.id === a.dataset.id);
    const go = liked => busy(b, async () => { const x = await S.api.call('swipe', { p_target: p.id, p_liked: liked }); deck = deck.filter(q => q.id !== p.id); a.classList.add('gone'); setTimeout(() => a.remove(), 250); if (x.match_id) { matched(p, x.match_id); S.refreshMatches(); } else if (liked) toast(t('You liked {n}.', { n: p.name })); });
    if ('yes' in b.dataset) go(true); else if ('no' in b.dataset) go(false); else openProfile(p, { swipe: go }); };
}

export function filters() {
  const f = structuredClone(S.me.filters || {}); let who = S.me.looking_for;
  const lists = [['city', t('City')], ['religion', t('Religion')], ['category', t('Category')], ['caste', t('Caste')], ['subcaste', t('Subcaste')], ['mother_tongue', t('Mother tongue')], ['education', t('Education')], ['occupation_type', t('Job, business or other')], ['interests', t('Interests')], ['diet', t('Diet')], ['marital_status', t('Marital status')], ['family_type', t('Family type')], ['smoking', t('Smoking')], ['drinking', t('Drinking')]];
  const row = ([k, l]) => html`<button class="frow" data-k="${k}"><span>${l}</span><em>${f[k]?.length ? (f[k].length > 2 ? t('{n} chosen', { n: f[k].length }) : f[k].map(v => label(k, v)).join(', ')) : t('Any')}</em>${icon('down', 18)}</button>`;
  const opt = (v, cur, text) => html`<option value="${v}" ${cur != null && +cur === v ? 'selected' : ''}>${text}</option>`;
  const hs = Array.from({ length: 34 }, (_, i) => Math.round((52 + i) * 2.54));
  const money = n => n >= 100 ? t('₹1 crore') : t('₹{n} lakh', { n });
  const body = () => html`<div class="filters">
    <fieldset class="field"><legend>${t('Show me')}</legend><div class="seg">${[['Woman', t('Women')], ['Man', t('Men')], ['All', t('Everyone')]].map(([v, l]) => html`<label><input type="radio" name="who" value="${v}" ${who === v ? 'checked' : ''}><span>${l}</span></label>`)}</div></fieldset>
    <div class="field"><div class="lab"><span>${t('Age')}</span><output data-age></output></div><div class="dual"><i></i><input type="range" min="18" max="70" value="${f.age_min ?? 18}" name="age_min" aria-label="${t('Youngest age')}"><input type="range" min="18" max="70" value="${f.age_max ?? 70}" name="age_max" aria-label="${t('Oldest age')}"></div></div>
    <div class="field"><div class="lab"><span>${t('Distance')}</span><output data-dist></output></div><input type="range" class="one" min="10" max="1010" step="10" value="${f.distance ?? 1010}" name="distance" aria-label="${t('Distance')}"></div>
    <div class="field"><div class="lab"><span>${t('Salary expectation (a year)')}</span></div><div class="pairs"><select name="income_min" aria-label="${t('Lowest salary')}"><option value="">${t('No minimum')}</option>${INCOME.slice(1).map(n => opt(n, f.income_min, money(n)))}</select><select name="income_max" aria-label="${t('Highest salary')}"><option value="">${t('No maximum')}</option>${INCOME.slice(1).map(n => opt(n, f.income_max, money(n)))}</select></div></div>
    <div class="field"><div class="lab"><span>${t('Height')}</span></div><div class="pairs"><select name="height_min" aria-label="${t('Shortest height')}"><option value="">${t('No minimum')}</option>${hs.map(n => opt(n, f.height_min, height(n)))}</select><select name="height_max" aria-label="${t('Tallest height')}"><option value="">${t('No maximum')}</option>${hs.map(n => opt(n, f.height_max, height(n)))}</select></div></div>
    <div class="frows">${lists.map(row)}</div>
    <label class="switch"><span>${t('Only people whose smarana is endorsed by matches')}</span><input type="checkbox" name="endorsed" ${f.endorsed ? 'checked' : ''}><i></i></label></div>`;
  const d = sheet(body(), { title: t('Filters'), cls: 'tall', foot: html`<button class="btn ghost" data-reset>${t('Reset')}</button><button class="btn" data-go>${t('Show people')}</button>` });
  const box = $('.sheet-body', d);
  const paint = () => { const a = $('[name=age_min]', d), b = $('[name=age_max]', d), c = $('[name=distance]', d);
    $('[data-age]', d).textContent = `${a.value} – ${+b.value === 70 ? '70+' : b.value}`; $('.dual i', d).style.cssText = `left:${(a.value - 18) / .52}%;right:${100 - (b.value - 18) / .52}%`; $('[data-dist]', d).textContent = +c.value > 1000 ? t('Any distance') : t('up to {n} km', { n: c.value }); };
  paint();
  d.addEventListener('input', e => { const { name: n, value: v, checked } = e.target; if (!n) return;
    if (n === 'who') who = v; else if (n === 'endorsed') f.endorsed = checked;
    else if (n === 'age_min') { f.age_min = Math.min(+v, f.age_max ?? 70); e.target.value = f.age_min; } else if (n === 'age_max') { f.age_max = Math.max(+v, f.age_min ?? 18); e.target.value = f.age_max; if (f.age_max === 70) delete f.age_max; }
    else if (n === 'distance') { if (+v > 1000) delete f.distance; else f.distance = +v; } else if (v === '') delete f[n]; else f[n] = +v; paint(); });
  d.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.k) { const k = b.dataset.k, l = lists.find(x => x[0] === k)[1], v = await pickFrom({ kind: k, title: l, value: f[k], multi: true, api: S.api }); if (v) { if (v.length) f[k] = v; else delete f[k]; b.replaceWith(make(row([k, l]))); } }
    else if ('reset' in b.dataset) { for (const k in f) delete f[k]; put(box, body()); paint(); }
    else if ('go' in b.dataset) busy(b, async () => { S.me = await S.api.call('save_settings', { d: { filters: f, looking_for: who } }); deck = []; d.close(); S.render(); }); });
}
export const filterCount = () => Object.values(S.me?.filters || {}).filter(v => Array.isArray(v) ? v.length : v != null && v !== false).length;
