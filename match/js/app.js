import { S, hydrate, photo, details } from './state.js';
import { t, lang, setLang, LANGS } from './i18n.js';
import { $, $$, html, put, icon, toast, busy, errorText, confirmBox, sheet, dots } from './ui.js';
import { setDirectory } from './data.js';
import { configured, googleReady, supabaseApi } from './api.js';
import { onboarding, editProfile, naamRecorder } from './setup.js';
import { discover, forYou, resetDeck } from './discover.js';
import { chats, paintList, onMessage, onReaction, onSignal, refreshThread, closeThread, openId } from './chat.js';

const app = $('#app'), demo = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('demo');   // for testing on your own computer only
let ready = demo;
const logo = '../mahanubhav-logo.png';
const langs = () => html`<div class="langs" role="group" aria-label="${t('Language')}">${LANGS.map(([k, s, full]) => html`<button data-lang="${k}" class="${k === lang() ? 'on' : ''}" aria-pressed="${k === lang()}" title="${full}" lang="${k}">${s}</button>`)}</div>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (!b || b.dataset.lang === lang()) return; setLang(b.dataset.lang); if (S.me) S.api.call('save_settings', { d: { lang: lang() } }).catch(() => {}); redraw(); });

let view = 'loading', current;       // current: the onboarding or edit screen, which keeps its own draft
function redraw() { document.title = t('Sangam Match'); if (view === 'signin') signin(); else if (view === 'setup') { frame(); current?.redraw(); } else if (view === 'app') { shell(); S.render(true); } }

function signin(note) {
  view = 'signin';
  put(app, html`<main class="welcome"><div class="wtop"><a href="../index.html" class="brand"><img src="${logo}" alt=""><b>${t('Mahanubhav Sangam')}</b></a>${langs()}</div>
    <div class="wmid"><div class="seal big" aria-hidden="true">${[0, 1, 2, 3, 4].map(() => html`<i></i>`)}</div><h1>${t('Meet someone who knows the five names by heart.')}</h1><p>${t('Sangam Match is for people of the Mahanubhav Panth looking for a life partner. Every member records the Pancha-Naama-Smarana, and matches vouch for one another.')}</p>
    ${ready ? html`<button class="btn google" data-in><svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.5c0-1.6-.2-3.1-.4-4.5H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.5z"/><path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 010-9.2l-8-6.2a24 24 0 000 21.6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z"/></svg>${demo ? t('Try the demo') : t('Continue with Google')}</button>` : html`<p class="soon">${t('Opening soon.')}</p>`}
    <p class="fine">${demo ? t('Demo with made-up people. Nothing leaves this browser.') : html`${t('For adults of legal marriage age only.')} <a href="../privacy.html">${t('Privacy Policy')}</a> · <a href="../child-safety-standards.html">${t('Child safety')}</a>`}</p>${note && html`<p class="fine">${note}</p>`}</div></main>`);
  const b = $('[data-in]', app); if (b) b.onclick = () => busy(b, async () => { S.api ??= await makeApi(); await S.api.signIn(); if (S.api.demo) await enter(); });
}
const makeApi = async () => demo ? (await import('./demo.js')).demoApi() : supabaseApi();

function frame() { put(app, html`<div class="setup-frame"><header class="wtop"><span class="brand"><img src="${logo}" alt=""><b>${t('Sangam Match')}</b></span>${langs()}</header><main id="setup"></main></div>`); }
function startSetup() { view = 'setup'; frame();
  const root = $('#setup'), run = onboarding(root, () => { current = null; startApp(); });
  // Changing the language rebuilds the frame, so move the live form into the new one
  current = { redraw() { $('#setup').replaceWith(root); run.redraw(); } }; }

const TABS = () => [['foryou', 'spark', t('For you')], ['discover', 'cards', t('Discover')], ['chats', 'chat', t('Chats')], ['me', 'user', t('Profile')]];
function shell() {
  put(app, html`<div class="shell"><nav class="rail"><a href="#discover" class="brand"><img src="${logo}" alt=""><b>${t('Sangam Match')}</b></a><div class="tabs">${TABS().map(([k, i, l]) => html`<a href="#${k}" data-tab="${k}">${icon(i, 24)}<span>${l}</span><b class="badge" hidden></b></a>`)}</div><div class="rail-foot">${langs()}</div></nav>
    <header class="bar-top"><span class="brand"><img src="${logo}" alt=""><b>${t('Sangam Match')}</b></span>${langs()}</header>${S.api.demo && html`<p class="demo">${t('Demo with made-up people')}</p>`}<main id="view"></main></div>`);
  S.badge();
}
S.badge = () => { const n = S.matches.reduce((a, m) => a + (m.unread || 0), 0); $$('[data-tab=chats] .badge').forEach(b => { b.hidden = !n; b.textContent = n > 99 ? '99+' : n; }); document.title = (n ? `(${n}) ` : '') + t('Sangam Match'); };
S.refreshMatches = async () => { S.matches = await S.api.call('my_matches') || []; S.matches.slice(0, 15).forEach(m => S.api.room(m.id, onSignal)); S.badge(); paintList();
  if (S.matches.some(m => m.last && m.last.sender !== S.api.uid && !m.last.delivered_at)) S.api.call('mark_delivered').catch(() => {}); };

let cleanup = () => {}, shown;
S.render = force => {
  const [tab, id] = (location.hash.slice(1) || 'discover').split('/'), root = $('#view'); if (!root) return;
  if (!force && shown === location.hash && openId()) return; shown = location.hash;
  cleanup(); cleanup = () => {}; closeThread(); root.onclick = null; $$('.sheet').forEach(d => d.close());
  const on = tab === 'chat' ? 'chats' : ['edit', 'naam', 'settings'].includes(tab) ? 'me' : tab; $$('[data-tab]').forEach(a => { a.classList.toggle('on', a.dataset.tab === on); a.toggleAttribute('aria-current', a.dataset.tab === on); });
  $('.shell').dataset.view = tab; root.scrollTop = 0; put(root, '');
  const fresh = document.createElement('div'); fresh.className = 'page'; root.append(fresh);
  if (tab === 'foryou') forYou(fresh); else if (tab === 'chats' || tab === 'chat') chats(fresh, id); else if (tab === 'me') me(fresh); else if (tab === 'edit') editProfile(root, () => { location.hash = '#me'; });
  else if (tab === 'naam') { put(fresh, html`<div class="setup"><h1>${t('Pancha-Naama-Smarana')}</h1><div id="naam"></div><a class="link" href="#me">${t('Back')}</a></div>`); cleanup = naamRecorder($('#naam', fresh), () => { resetDeck(); location.hash = '#discover'; }); }
  else discover(fresh);
};

async function me(root) {
  const m = S.me, sw = (k, l, s) => html`<label class="switch"><span>${l}${s && html`<small>${s}</small>`}</span><input type="checkbox" data-set="${k}" ${m[k] ? 'checked' : ''}><i></i></label>`;
  put(root, html`<div class="mepage"><section class="mecard">${photo(m)}<div><h1>${m.name}, ${m.age}</h1>${dots(m.naam)}<div class="row"><a class="btn small" href="#edit">${icon('pen', 18)} ${t('Edit profile')}</a><button class="btn ghost small" data-preview>${t('See how others see me')}</button></div></div></section>
    <section class="panel"><h2>${t('Pancha-Naama-Smarana')}</h2><p>${m.naam.has ? (m.naam.yes + m.naam.no ? t('{yes} of {all} matches say your names are correct.', { yes: m.naam.yes, all: m.naam.yes + m.naam.no }) : t('Your video is saved. Your matches can now confirm it.')) : t('Record it to appear in Discover.')}</p><a class="btn ghost small" href="#naam">${icon('cam', 18)} ${m.naam.has ? t('Record again') : t('Record now')}</a>${m.naam.has && html`<small>${t('A new video starts again with no votes.')}</small>`}</section>
    <section class="panel"><h2>${t('Privacy')}</h2>${sw('show_online', t('Show when I am online and last seen'), t('If you turn this off, you also cannot see others’ status.'))}${sw('show_receipts', t('Show when I have seen a message'), t('If you turn this off, blue ticks are off for both sides.'))}${sw('show_income', t('Show my income'))}${sw('show_distance', t('Show my distance'))}${sw('paused', t('Pause my profile'), t('You leave Discover. Your chats stay.'))}<button class="frow" data-blocked><span>${t('Blocked people')}</span>${icon('down', 18)}</button></section>
    <section class="panel"><h2>${t('Language')}</h2>${langs()}</section>
    <section class="panel plain"><a href="../privacy.html" target="_blank">${t('Privacy Policy')}</a><a href="../child-safety-standards.html" target="_blank">${t('Child safety')}</a><a href="mailto:mahanubhavsangam@gmail.com">${t('Help')}</a><button data-out>${icon('out', 18)} ${t('Sign out')}</button><button class="red" data-del>${icon('trash', 18)} ${t('Delete my account')}</button></section></div>`);
  hydrate(root);
  root.onchange = async e => { const k = e.target.dataset.set; if (!k) return; try { S.me = await S.api.call('save_settings', { d: { [k]: e.target.checked } }); S.refreshMatches(); } catch (x) { e.target.checked = !e.target.checked; toast(errorText(x)); } };
  root.onclick = async e => { const b = e.target.closest('button'); if (!b) return;
    if ('preview' in b.dataset) hydrate(sheet(html`<div class="hero-photo">${photo(m)}<div class="cap"><h2>${m.name}, ${m.age}</h2></div></div>${details({ ...m, income_lpa: m.show_income ? m.income_lpa : null })}`, { cls: 'profile', title: t('How others see me') }));
    if ('blocked' in b.dataset) { const l = await S.api.call('my_blocks'), d = sheet(html`${l.map(x => html`<div class="frow"><span>${x.name}</span><button class="btn ghost small" data-u="${x.id}">${t('Unblock')}</button></div>`)}${!l.length && html`<p>${t('You have not blocked anyone.')}</p>`}`, { title: t('Blocked people'), cls: 'small' }); d.addEventListener('click', ev => { const u = ev.target.closest('[data-u]'); if (u) busy(u, async () => { await S.api.call('unblock_user', { p_target: u.dataset.u }); u.closest('.frow').remove(); }); }); }
    if ('out' in b.dataset) busy(b, async () => { await S.api.call('heartbeat', { p_online: false }); await leave(); });
    if ('del' in b.dataset && await confirmBox(t('Delete your account?'), t('Your profile, photos, smarana video, matches and messages are erased for good.'), t('Delete everything'), true)) busy(b, async () => {
      await S.api.remove('photos', S.me.photos); if (S.me.naam_path) await S.api.remove('naam', [S.me.naam_path]);
      for (const x of S.matches) { let before = null, got; do { got = await S.api.call('get_messages', { p_match: x.id, p_before: before, lim: 100 }); await S.api.remove('chat', got.filter(q => q.sender === S.api.uid && q.media_path).map(q => q.media_path)); before = got[0]?.created_at; } while (got.length === 100); }
      await S.api.call('delete_my_account'); await leave(); signin(t('Your account is deleted.')); }); };
}

let stopLive = () => {}, beats;
async function leave() { stopLive(); clearInterval(beats); S.api.leaveRooms(); closeThread(); await S.api.signOut(); S.me = null; S.matches = []; resetDeck(); history.replaceState(null, '', location.pathname + location.search); signin(); }

async function startApp() {
  view = 'app'; if (S.me.lang && !demo) setLang(S.me.lang); shell();
  let soon; const later = () => { clearTimeout(soon); soon = setTimeout(() => S.refreshMatches().catch(() => {}), 250); };
  stopLive(); stopLive = S.api.live({
    message(m) { const isNew = onMessage(m); if (isNew && openId() !== m.match_id) S.api.call('mark_delivered').catch(() => {}); if (isNew && openId() !== m.match_id && m.kind !== 'deleted' && !location.hash.startsWith('#chat')) { const q = S.matches.find(x => x.id === m.match_id); if (q) toast(t('New message from {n}', { n: q.person.name }), t('Open'), () => { location.hash = '#chat/' + m.match_id; }); } later(); },
    reaction: onReaction, match: later, refresh() { later(); refreshThread(); } });
  const beat = () => S.api.call('heartbeat', { p_online: document.visibilityState === 'visible' }).catch(() => {}); clearInterval(beats); beats = setInterval(() => { if (document.visibilityState === 'visible') { beat(); later(); } }, 25000);
  document.onvisibilitychange = () => { if (view !== 'app') return; beat(); if (document.visibilityState === 'visible') { S.api.call('mark_delivered').catch(() => {}); later(); refreshThread(); } }; beat();
  S.api.call('mark_delivered').catch(() => {});
  await S.refreshMatches().catch(e => toast(errorText(e))); S.render(true);
}
window.addEventListener('hashchange', () => view === 'app' && S.render());

async function enter() {
  const [m, dir] = await Promise.all([S.api.call('get_me'), S.api.call('get_directory')]); setDirectory(dir); S.me = m;
  if (S.me) return startApp(); startSetup();
}
(async () => {
  setLang(lang()); if (!demo) ready = configured && await googleReady(); if (!ready && !demo) return signin();
  try { S.api = await makeApi(); if (S.api.uid) await enter(); else signin(); } catch (e) { console.error(e); signin(errorText(e)); }
})();
