import { t } from './i18n.js';
import { choices, label, addToDirectory } from './data.js';

// html`...` escapes every value unless it is html itself, so member text can never run as code
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const out = v => v instanceof Safe ? v.s : Array.isArray(v) ? v.map(out).join('') : v === false || v == null ? '' : esc(v);
export const html = (s, ...v) => new Safe(s.reduce((a, x, i) => a + out(v[i - 1]) + x));
export const $ = (q, r = document) => r.querySelector(q);
export const $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const put = (el, h) => { el.innerHTML = out(h); return el; };
export const make = h => { const d = document.createElement('template'); d.innerHTML = out(h).trim(); return d.content.firstElementChild; };

const P = {
  bell: 'M6 16.5V11a6 6 0 0112 0v5.5l1.5 2h-15zM10 21.5h4', dash: 'M6 12h12',
  spark: 'M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z',
  cards: 'M8 4h9a2 2 0 012 2v12a2 2 0 01-2 2H8a2 2 0 01-2-2V6a2 2 0 012-2zM3 7v10M21.5 7v10',
  chat: 'M4 5h16v11H9l-5 4z', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4.4 3.6-7 8-7s8 2.6 8 7',
  filter: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4', x: 'M6 6l12 12M18 6L6 18',
  heart: 'M12 20.5S3.5 15.6 3.5 9.3A4.7 4.7 0 0112 6.6a4.7 4.7 0 018.5 2.7c0 6.3-8.5 11.2-8.5 11.2z',
  undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 016 6v1', back: 'M15 5l-7 7 7 7', more: 'M12 5.5v.01M12 12v.01M12 18.5v.01',
  send: 'M4 12l16-8-6 16-3-7z', mic: 'M12 15a3.5 3.5 0 003.5-3.5v-5a3.5 3.5 0 00-7 0v5A3.5 3.5 0 0012 15zM5.5 11.5a6.5 6.5 0 0013 0M12 18v3.5',
  clip: 'M4 6h16v13H4zM4 16l5-5 4 4 2-2 5 5M15.5 9.5v.01', smile: 'M12 21a9 9 0 100-18 9 9 0 000 18zM8.5 14.2c1.8 2.3 5.2 2.3 7 0M9 9.5v.01M15 9.5v.01',
  play: 'M8 5.5v13l11-6.5z', pause: 'M8 5v14M16 5v14', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5', down: 'M6 9l6 6 6-6', pin: 'M12 21s7-6.2 7-11.5A7 7 0 005 9.5C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  work: 'M4 8h16v11H4zM9 8V5h6v3', edu: 'M2.5 9L12 4.5 21.5 9 12 13.5zM6.5 11v5c3 2.5 8 2.5 11 0v-5', leaf: 'M5 19c0-9 5-14 15-14 0 10-5 15-14 14M5 19c2-4 5-7 9-9',
  shield: 'M12 3l8 3v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6z', cam: 'M3 7h12v10H3zM15 11l6-3v8l-6-3z', reply: 'M10 7L5 12l5 5M5 12h9a5 5 0 015 5v1',
  copy: 'M9 9h11v11H9zM15 9V4H4v11h5', info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5.5M12 7.5v.01', gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16.5 16.5L21 21', pen: 'M4 20l1-5L16 4l4 4L9 19z', flag: 'M5 21V4h13l-3 4.5 3 4.5H5', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3', out: 'M10 4H4v16h6M15 8l4 4-4 4M19 12H9',
};
export const icon = (n, size = 22) => new Safe(`<svg class="i i-${n}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`);

// Badge on every profile: has this member recorded the names or not. Matches' confirmations stand beside it.
export function dots(naam, big) {
  const has = !!naam?.has, yes = naam?.yes || 0, no = naam?.no || 0;
  const note = !has ? '' : no ? t('{yes} of {all} matches say correct', { yes, all: yes + no }) : yes === 1 ? t('Endorsed by 1 match') : yes ? t('Endorsed by {n} matches', { n: yes }) : big ? t('Not yet endorsed') : '';
  return html`<span class="naam ${big ? 'big' : ''}"><span class="nrec ${has ? 'on' : 'off'}">${icon(has ? 'check' : 'x', 16)}${t(has ? 'Names recorded' : 'Names not recorded')}</span>${note && html`<span>${note}</span>`}</span>`;
}

export function toast(msg, action, fn) {
  $('.toast')?.remove();
  const el = make(html`<div class="toast" role="status"><span>${msg}</span>${action && html`<button>${action}</button>`}</div>`);
  if (action) $('button', el).onclick = () => { el.remove(); fn(); };
  document.body.append(el); setTimeout(() => el.remove(), 4500);
}

// Bottom sheet on phones, dialog on bigger screens
export function sheet(body, { cls = '', title, foot, onClose } = {}) {
  const d = document.createElement('dialog'); d.className = 'sheet ' + cls;
  put(d, html`<div class="sheet-in">${title && html`<header><h2>${title}</h2><button class="ib" data-x aria-label="${t('Close')}">${icon('x')}</button></header>`}
    <div class="sheet-body">${body}</div>${foot && html`<footer>${foot}</footer>`}</div>`);
  document.body.append(d);
  d.addEventListener('close', () => { d.remove(); onClose?.(); });
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); });
  d.showModal(); return d;
}
export const confirmBox = (title, text, yes, danger) => new Promise(ok => {
  let v = false;
  const d = sheet(html`<p>${text}</p>`, { title, cls: 'small', foot: html`<button class="btn ghost" data-x>${t('Cancel')}</button><button class="btn ${danger ? 'danger' : ''}" data-y>${yes}</button>`, onClose: () => ok(v) });
  $('[data-y]', d).onclick = () => { v = true; d.close(); };
});

// Searchable dropdown with "Other". New entries go to the shared directory.
export function pickFrom({ kind, parent = '', title, value, multi, max = 99, canAdd, skip = [], api }) {
  return new Promise(done => {
    let chosen = new Set(multi ? value || [] : value ? [value] : []), result;
    const list = () => choices(kind, parent).filter(v => !skip.includes(v));
    const d = sheet(html`<div class="search">${icon('search', 18)}<input type="search" placeholder="${t('Search')}" aria-label="${t('Search')}" autocomplete="off"></div><div class="opts" role="listbox"></div>`,
      { title, cls: 'picker', foot: multi && html`<button class="btn ghost" data-clear>${t('Clear')}</button><button class="btn" data-ok>${t('Done')}</button>`, onClose: () => done(result) });
    const q = $('input', d), box = $('.opts', d);
    let typing = false;
    const show = () => {
      const s = q.value.trim().toLowerCase();
      const hit = list().concat([...chosen].filter(v => !list().includes(v))).filter(v => !s || v.toLowerCase().includes(s) || String(label(kind, v)).toLowerCase().includes(s));
      put(box, html`${hit.map(v => html`<button role="option" aria-selected="${chosen.has(v)}" data-v="${v}">${label(kind, v)}${chosen.has(v) && icon('check', 18)}</button>`)}
        ${!hit.length && !canAdd && html`<p class="none">${t('Nothing found')}</p>`}
        ${canAdd && (typing ? html`<form class="other"><label>${t('Type it here and it will be added to the list for everyone')}<input maxlength="60" minlength="2" required value="${q.value.trim()}"></label><button class="btn">${t('Add')}</button></form>`
          : html`<button class="other-btn" data-other>${icon('plus', 18)} ${s && !hit.length ? t('Not listed? Add “{v}”', { v: q.value.trim() }) : t('Other (not in this list)')}</button>`)}`);
      $('.other input', d)?.focus();
    };
    const choose = v => { if (multi) { chosen.has(v) ? chosen.delete(v) : chosen.size < max ? chosen.add(v) : toast(t('You can pick up to {n}', { n: max })); show(); } else { result = v; d.close(); } };
    q.oninput = () => { typing = false; show(); };
    d.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.v !== undefined) choose(b.dataset.v);
      else if ('other' in b.dataset) { typing = true; show(); }
      else if ('clear' in b.dataset) { chosen.clear(); show(); }
      else if ('ok' in b.dataset) { result = [...chosen]; d.close(); }
    });
    d.addEventListener('submit', async e => {
      e.preventDefault(); const v = $('input', e.target).value.trim().replace(/\s+/g, ' ');
      if (v.length < 2) return;
      const same = list().find(o => o.toLowerCase() === v.toLowerCase() || String(label(kind, o)) === v);
      let final = same;
      if (!same) try { final = await api.call('add_option', { p_kind: kind, p_value: v, p_parent: parent }); addToDirectory({ kind, value: final, parent }); }
        catch (err) { return toast(errorText(err)); }
      typing = false; q.value = ''; choose(final);
    });
    show(); if (matchMedia('(min-width:900px)').matches) q.focus();
  });
}

export function errorText(e) {
  const m = String(e?.message || e), map = {
    too_young: t('Members must be 18 or older (21 for men), the legal marriage age.'), photo_needed: t('Please add at least one photo.'), guru_needed: t('Please enter your Guru’s name and place.'),
    bad_option: t('Please type only the name, without links or numbers.'), slow_down: t('That was a lot at once. Please wait a minute.'), under_review: t('Your profile is being reviewed after reports.'),
    video_needed: t('Record your Pancha-Naama-Smarana first.'), too_big: t('This file is too big, even after compression.'), too_long: t('Please choose a video under 5 minutes.'), bad_image: t('This photo type cannot be opened here. Try a JPG or PNG.'), bad_video: t('This video cannot be opened here. Try an MP4.'),
    not_your_match: t('This chat has ended.'), not_available: t('This profile is no longer available.'), cancelled: t('Cancelled') };
  for (const k in map) if (m.includes(k)) return map[k];
  if (e?.name === 'NotAllowedError') return t('Please allow the camera and microphone in your browser settings.');
  if (e?.name === 'NotFoundError') return t('No camera or microphone was found.');
  return navigator.onLine ? t('Something went wrong. Please try again.') : t('You are offline.');
}

export const busy = async (btn, fn) => { btn.disabled = true; btn.classList.add('busy'); try { return await fn(); } catch (e) { console.error(e); toast(errorText(e)); } finally { btn.disabled = false; btn.classList.remove('busy'); } };
