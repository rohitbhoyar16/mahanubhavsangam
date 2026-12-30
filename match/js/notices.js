// Notification centre, and the pop-ups that ask members for information that is still missing.
// Updates come from the database table "notices". What is missing comes from private.needs() in setup/schema.sql;
// to ask for something new, add it there and describe it in NEEDS below.
import { S, ago } from './state.js';
import { t, lang } from './i18n.js';
import { $, $$, html, put, icon, sheet, errorText } from './ui.js';
import { birthSheet } from './partner.js';

const NEEDS = () => ({
  birth: { title: t('Add your time of birth'), text: t('It completes the zodiac signs on your profile.'), open: o => birthSheet(o) },
  partner: { title: t('Tell us who you are looking for'), text: t('Add your partner expectations. You then see how well each person fits, and they see how well you do.'),
    open({ later, done }) { let go = false;
      if (!later) return void (location.hash = '#partner');
      const d = sheet(html`<p>${t('You can now say what you expect from a partner, such as age, education or city, and mark what must match. Each profile then shows how well you fit each other.')}</p>`,
        { title: t('Who are you looking for?'), cls: 'small', foot: html`<button class="btn ghost" data-x>${t('Later')}</button><button class="btn" data-go>${t('Add now')}</button>`, onClose: () => { done(go); if (go) location.hash = '#partner'; } });
      $('[data-go]', d).onclick = () => { go = true; d.close(); }; } },
});
let news = { needs: [], items: [] }, later = new Set(), open = false, away = 0;
const needs = () => (S.me?.needs || []).filter(k => NEEDS()[k]);

export const newsCount = () => needs().length + news.items.filter(x => x.fresh).length;
export async function loadNews() { try { news = await S.api.call('my_notices') || news; S.me.needs = news.needs; } catch (e) { console.error(e); } S.badge(); }
export function forgetNews() { news = { needs: [], items: [] }; later = new Set(); away = 0; }

// One pop-up after another, each time the member opens the app, until everything is answered
export function nag() {
  if (open || !S.me || document.querySelector('dialog[open]') || /^#(partner|edit|naam|news|chat\/)/.test(location.hash)) return;
  const k = needs().find(x => !later.has(x)); if (!k) return;
  open = true; NEEDS()[k].open({ later: true, done(ok) { open = false; if (!ok) later.add(k); S.badge(); if (!ok || k !== 'partner') setTimeout(nag, 350); } });
}
// Coming back after half an hour counts as opening the app again
export function returned(visible) { if (!visible) { away = Date.now(); return; } if (away && Date.now() - away > 18e5) { later = new Set(); loadNews().then(nag); } }

export async function newsPage(root) {
  put(root, html`<div class="empty wait"><span class="spin"></span></div>`);
  try { news = await S.api.call('my_notices'); S.me.needs = news.needs; } catch (e) { return put(root, html`<div class="empty"><h2>${errorText(e)}</h2></div>`); }
  if (!root.isConnected) return;
  const all = NEEDS(), in3 = (n, k) => n[`${k}_${lang()}`] || n[`${k}_en`];
  const button = { partner: t('Partner expectations'), birth: t('Time of birth'), edit: t('Edit profile'), naam: t('Record now'), discover: t('Discover'), foryou: t('For you'), me: t('Profile') };
  put(root, html`<div class="news"><h1>${t('Notifications')}</h1>
    ${needs().length ? html`<section><h2>${t('Needs your attention')}</h2>${needs().map(k => html`<article class="todo"><h3>${all[k].title}</h3><p>${all[k].text}</p><button class="btn small" data-need="${k}">${t('Add now')}</button></article>`)}</section>` : ''}
    <section>${needs().length && news.items.length ? html`<h2>${t('Updates')}</h2>` : ''}${news.items.map(n => html`<article class="${n.fresh ? 'fresh-n' : ''}"><small>${n.fresh && html`<b class="new">${t('New')}</b>`} ${ago(n.created_at)}</small><h3>${in3(n, 'title')}</h3>${in3(n, 'body') && html`<p>${in3(n, 'body')}</p>`}${button[n.action] && html`<button class="btn ghost small" data-act="${n.action}">${button[n.action]}</button>`}</article>`)}</section>
    ${!needs().length && !news.items.length && html`<div class="empty">${icon('bell', 40)}<h2>${t('No notifications yet')}</h2><p>${t('When Sangam Match gets something new, you will see it here.')}</p></div>`}</div>`);
  root.onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.need || b.dataset.act;
    if (k === 'birth') birthSheet({ done: ok => { S.badge(); if (ok) newsPage(root); } }); else if (k) location.hash = '#' + k; };
  if (news.items.some(n => n.fresh)) S.api.call('seen_notices').then(() => { news.items = news.items.map(n => ({ ...n, fresh: false })); S.badge(); }).catch(() => {}); else S.badge();
}
