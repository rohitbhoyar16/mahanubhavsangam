import { S, hydrate, photo, openProfile, ago, clock, day, block, report } from './state.js';
import { t } from './i18n.js';
import { $, $$, html, put, make, icon, toast, busy, errorText, sheet, confirmBox, dots } from './ui.js';
import { compressImage, compressVideo, recordVoice, canRecord } from './media.js';

const EMOJI = { '😊': '😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😋 😛 😜 🤪 🤗 🤭 🤫 🤔 😐 😶 😏 😒 🙄 😬 😔 😴 🤒 🥳 😎 🤓 😕 😟 🙁 😮 😯 😲 😳 🥺 😢 😭 😤 😠 😱 😰 😥 😓 🥱', '🙏': '🙏 👍 👎 👌 ✌️ 🤞 🤝 👏 🙌 👋 🤚 ✋ 💪 🫶 👉 👈 👆 👇 ☝️ 🙋‍♀️ 🙋‍♂️ 🙇‍♀️ 🙇‍♂️ 🤷‍♀️ 🤷‍♂️ 🤦‍♀️ 🤦‍♂️ 💃 🕺 👨‍👩‍👧 👰 🤵 👶 👵 👴', '❤️': '❤️ 🧡 💛 💚 💙 💜 🤎 🖤 🤍 💔 💕 💞 💓 💗 💖 💘 💝 💯 💢 💫 ✨ ⭐ 🌟 🔥 🎉 🎊 🎁 🎂 💐 🌹 🌺 🌸 🌼 🌻 🪷 🪔', '🍛': '🍛 🍚 🫓 🥘 🍲 🥗 🍿 🥭 🍎 🍌 🍊 🍇 🍉 🥥 🌶️ 🍅 🍆 🥕 🌽 🍪 🍩 🍫 🍬 🍨 🍵 ☕ 🥛 🧃', '🌄': '🌄 🌅 🌙 ☀️ ⛅ 🌧️ 🌈 🌳 🌴 🌿 🍃 🐄 🐘 🦚 🦜 🐕 🐈 🚗 🏍️ 🚌 🚂 ✈️ 🏠 🏡 🛕 🚩 📚 📖 🎵 🎶 🏏 🏆 📷 📱 💻 💼 ⏰ 📅 📍' };
const QUICK = ['❤️', '🙏', '😂', '👍', '😮', '😢'];

const who = {};            // matchId -> 'typing' | 'recording'
const threads = new Map(); // matchId -> { list, more, draft }
let open = null;           // the thread on screen

export function onSignal(id, state) {
  clearTimeout(who[id]?.timer); if (state === 'idle') delete who[id]; else who[id] = { state, timer: setTimeout(() => onSignal(id, 'idle'), 6000) };
  paintList(); open?.id === id && open.status();
}
const doing = id => who[id] && (who[id].state === 'recording' ? t('recording voice…') : t('typing…'));

const tick = m => m._state === 'sending' ? html`<span class="tk" title="${t('Sending')}">${raw('M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z')}</span>`
  : m._state === 'failed' ? html`<span class="tk bad" title="${t('Not sent')}">!</span>`
  : html`<span class="tk ${m.read_at ? 'seen' : ''}" title="${m.read_at ? t('Seen') : m.delivered_at ? t('Delivered') : t('Sent')}">${raw(m.delivered_at || m.read_at ? 'M1.5 13l4.5 4.5L15 7M10.5 16.5l1 1L21.5 7' : 'M5 13l4.5 4.5L19 7')}</span>`;
function raw(d) { const x = html`<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`; return x; }
const mmss = s => `${Math.floor((s || 0) / 60)}:${String(Math.floor((s || 0) % 60)).padStart(2, '0')}`;
const glimpse = m => !m ? '' : m.kind === 'deleted' ? t('Message deleted') : m.kind === 'image' ? '📷 ' + (m.body || t('Photo')) : m.kind === 'video' ? '🎬 ' + (m.body || t('Video')) : m.kind === 'voice' ? '🎤 ' + t('Voice message') + ' ' + mmss(m.meta?.duration) : m.body;
const mine = m => m.sender === S.api.uid;

// ───────── List of chats, most recent on top ─────────
let find = '';
function listHtml() {
  const fresh = S.matches.filter(m => !m.last), rows = S.matches.filter(m => find || m.last).filter(m => !find || m.person.name.toLowerCase().includes(find.toLowerCase()));
  return html`${fresh.length && !find ? html`<div class="fresh"><h2>${t('New matches')}</h2><div>${fresh.map(m => html`<a href="#chat/${m.id}">${photo(m.person)}<span>${m.person.name}</span></a>`)}</div></div>` : ''}
    <ul class="rows">${rows.map(m => html`<li><a href="#chat/${m.id}" class="${open?.id === m.id ? 'on' : ''} ${m.unread ? 'un' : ''}"><span class="av">${photo(m.person)}${m.presence?.online && html`<i class="live" title="${t('online')}"></i>`}</span>
      <span class="mid"><b>${m.person.name}</b><span class="last">${doing(m.id) ? html`<em>${doing(m.id)}</em>` : m.last ? html`${mine(m.last) && m.last.kind !== 'deleted' && tick(m.last)}<span>${glimpse(m.last)}</span>` : html`<span>${t('Say hello to your new match')}</span>`}</span></span>
      <span class="end"><time>${day(m.last_at) === t('Today') ? clock(m.last_at) : day(m.last_at)}</time>${m.unread > 0 && html`<b class="badge">${m.unread}</b>`}</span></a></li>`)}</ul>
    ${!S.matches.length && html`<div class="empty"><h2>${t('No chats yet')}</h2><p>${t('When you and someone else both like each other, your chat starts here.')}</p><a class="btn" href="#discover">${t('Start discovering')}</a></div>`}`;
}
export function paintList() { const el = $('.chatlist .scroll'); if (!el) return; const y = el.scrollTop; const old = new Map($$('img', el).map(i => [i.dataset.key, i.src])); put(el, listHtml());
  for (const i of $$('img[data-src]', el)) { i.dataset.key = i.dataset.src; if (old.get(i.dataset.src)) { i.src = old.get(i.dataset.src); i.removeAttribute('data-src'); } } hydrate(el); el.scrollTop = y; }

export function chats(root, id) {
  closeThread();
  put(root, html`<div class="chat ${id ? 'has' : ''}"><div class="chatlist"><h1>${t('Chats')}</h1><div class="search">${icon('search', 18)}<input type="search" placeholder="${t('Search your matches')}" aria-label="${t('Search your matches')}" value="${find}"></div><div class="scroll"></div></div><div class="thread">${!id && html`<div class="empty"><div class="seal" aria-hidden="true">${[0, 1, 2, 3, 4].map(() => html`<i></i>`)}</div><p>${t('Choose a chat to start talking.')}</p></div>`}</div></div>`);
  $('.search input', root).oninput = e => { find = e.target.value; paintList(); };
  if (id) openThread($('.thread', root), id);
  paintList();
}

// ───────── One conversation ─────────
const thread = id => threads.get(id) || threads.set(id, { list: [], more: true, draft: '' }).get(id);
const merge = (T, m) => { const i = T.list.findIndex(x => x.id === m.id); if (i < 0) { T.list.push(m); T.list.sort((a, b) => new Date(a.created_at) - new Date(b.created_at)); } else { const o = T.list[i]; T.list[i] = { ...o, ...m, reactions: m.reactions || o.reactions || {}, _state: undefined, _p: undefined }; } };

export function onMessage(m) { if (!m?.id) return; const T = threads.get(m.match_id), known = T?.list.some(x => x.id === m.id); if (T) merge(T, m);
  if (open?.id === m.match_id) { open.paint(!known); if (!mine(m) && !known) open.read(); open.presence(); } return !known && !mine(m); }
export function onReaction(r) { const T = threads.get(r.match_id), m = T?.list.find(x => x.id === r.message_id); if (!m) return; m.reactions ??= {}; if (r.emoji) m.reactions[r.user_id] = r.emoji; else delete m.reactions[r.user_id]; open?.id === r.match_id && open.paint(); }
export const refreshThread = () => open?.load();
export function closeThread() { open?.close(); open = null; }
export const openId = () => open?.id;

const link = s => { const parts = String(s ?? '').split(/(https?:\/\/[^\s<]+)/g); return parts.map((p, i) => i % 2 ? html`<a href="${p}" target="_blank" rel="noopener noreferrer nofollow">${p}</a>` : p); };
const thumb = m => /^data:image\/jpeg;base64,[\w+/=]+$/.test(m.meta?.thumb || '') ? m.meta.thumb : '';
const box = m => { const w = +m.meta?.w || 4, h = +m.meta?.h || 3, k = Math.min(280 / w, 340 / h); return `width:${Math.max(120, Math.round(w * k))}px;aspect-ratio:${w}/${h}`; };

function bubble(m, T, first) {
  const re = m.reply_to && T.list.find(x => x.id === m.reply_to), emo = Object.values(m.reactions || {}), big = m.kind === 'text' && /^(\p{Extended_Pictographic}|\p{Emoji_Component}|\s){1,12}$/u.test(m.body || '') && !/\d/.test(m.body);
  const src = m._local ? html`src="${m._local}"` : html`data-src="chat|${m.media_path}"`;
  const load = m._state === 'sending' && m._p != null && html`<span class="prog"><i style="--p:${Math.round(m._p * 100)}"></i>${m._stage === 'press' ? t('Compressing') : t('Sending')}</span>`;
  return html`<div class="msg ${mine(m) ? 'me' : ''} ${first ? 'first' : ''} ${big ? 'jumbo' : ''} k-${m.kind}" data-id="${m.id}"><div class="bub">
    ${re && html`<button class="quote" data-jump="${re.id}"><b>${mine(re) ? t('You') : open.m.person.name}</b>${glimpse(re)}</button>`}
    ${m.kind === 'image' && html`<button class="pic" data-view style="${box(m)}"><img ${src} alt="${t('Photo')}">${load}</button>`}
    ${m.kind === 'video' && html`<button class="pic vid" data-view style="${box(m)}">${thumb(m) && html`<img src="${thumb(m)}" alt="${t('Video')}">`}${load || html`<span class="pl">${icon('play', 28)}</span><small>${mmss(m.meta?.duration)}</small>`}</button>`}
    ${m.kind === 'voice' && html`<div class="voice"><button class="pl" data-voice aria-label="${t('Play voice message')}">${icon('play', 20)}</button><span class="wave">${(Array.isArray(m.meta?.wave) ? m.meta.wave.slice(0, 48) : Array(36).fill(.3)).map(v => html`<i style="height:${Math.round(Math.min(1, Math.max(.08, +v || 0)) * 100)}%"></i>`)}</span><small>${mmss(m.meta?.duration)}</small></div>`}
    ${m.kind === 'deleted' ? html`<p class="del">${t('Message deleted')}</p>` : m.body && html`<p>${link(m.body)}</p>`}
    <span class="meta"><time>${clock(m.created_at)}</time>${mine(m) && m.kind !== 'deleted' && tick(m)}</span>
    ${emo.length > 0 && html`<span class="emo">${[...new Set(emo)]}${emo.length > 1 && html`<small>${emo.length}</small>`}</span>`}</div>
    ${m._state === 'failed' ? html`<button class="retry" data-retry>${t('Not sent. Tap to try again')}</button>` : m.kind !== 'deleted' && html`<button class="ib menu" data-menu aria-label="${t('Message options')}">${icon('more', 18)}</button>`}</div>`;
}

let audio, playing;
async function playVoice(m) {
  // Look the bubble up each time: it is redrawn when its ticks change
  const el = () => $(`.msg[data-id="${m.id}"]`) || document.createElement('div'), bars = () => $$('.wave i', el()), time = s => { const x = $('.voice small', el()); if (x) x.textContent = mmss(s); };
  if (playing === m.id) { audio.paused ? audio.play() : audio.pause(); return; }
  audio?.pause(); const src = m._local || (await S.api.urls('chat', [m.media_path]))[m.media_path];
  const a = audio = new Audio(src); playing = m.id; const total = +m.meta?.duration || 1;
  const face = p => { const b = $('[data-voice]', el()); if (b) put(b, icon(p ? 'pause' : 'play', 20)); };
  a.onplay = () => face(true); a.onpause = () => face(false);
  a.ontimeupdate = () => { if (!a.paused) face(true); bars().forEach((b, i, l) => b.classList.toggle('on', i / l.length < a.currentTime / total)); time(a.currentTime); };
  a.onended = () => { playing = null; bars().forEach(b => b.classList.remove('on')); time(total); face(false); };
  a.onerror = () => { playing = null; toast(t('This voice message cannot be played here.')); };
  a.play().catch(() => {});
}

async function openThread(root, id) {
  let m = S.matches.find(x => x.id === id); if (!m) { await S.refreshMatches(); m = S.matches.find(x => x.id === id); } if (!m) { location.hash = '#chats'; return; }
  if (!root.isConnected) return;
  const T = thread(id), p = m.person; let reply = null, busyLoad = false, rec, typedAt = 0, idle, stopped = false;
  put(root, html`<header class="top"><a class="ib back" href="#chats" aria-label="${t('Back')}">${icon('back')}</a><button class="who" data-profile>${photo(p)}<span><b>${p.name}</b><small class="status" aria-live="polite"></small></span></button><button class="ib" data-more aria-label="${t('More')}">${icon('more')}</button></header>
    <div class="ask" hidden></div><div class="msgs" tabindex="0" aria-label="${t('Messages')}"><div class="inner"></div></div><button class="ib jump" hidden aria-label="${t('Newest messages')}">${icon('down')}</button>
    <div class="re" hidden></div><div class="emoji" hidden></div>
    <form class="compose"><button type="button" class="ib" data-emoji aria-label="${t('Emojis')}">${icon('smile', 25)}</button><label class="ib" title="${t('Photo or video')}">${icon('clip', 24)}<span class="sr">${t('Photo or video')}</span><input type="file" accept="image/*,video/*" multiple></label>
      <textarea rows="1" maxlength="4000" placeholder="${t('Message')}" aria-label="${t('Message')}"></textarea><div class="recbar" hidden><button type="button" class="ib" data-cancel aria-label="${t('Delete recording')}">${icon('trash')}</button><i class="dot"></i><time>0:00</time><span class="lv">${Array(24).fill(0).map(() => html`<i></i>`)}</span></div>
      <button class="round go" aria-label="${t('Send')}">${icon('send', 22)}</button><button type="button" class="round mic" data-mic aria-label="${t('Record voice message')}">${icon('mic', 22)}</button></form>`);
  hydrate(root);
  const scroll = $('.msgs', root), inner = $('.inner', root), input = $('textarea', root), form = $('form', root), emo = $('.emoji', root), re = $('.re', root), jump = $('.jump', root), ask = $('.ask', root);
  const bottom = smooth => scroll.scrollTo({ top: scroll.scrollHeight, behavior: smooth ? 'smooth' : 'instant' });
  const near = () => scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 120;

  // Only bubbles that changed are redrawn, so playing audio and loaded photos stay put
  const paint = added => {
    const stick = near(), items = []; let d = '', prev;
    for (const x of T.list) { const k = day(x.created_at); if (k !== d) { d = k; prev = null; items.push(['d-' + k, html`<div class="date"><span>${k}</span></div>`]); }
      items.push([x.id, bubble(x, T, !prev || prev.sender !== x.sender || new Date(x.created_at) - new Date(prev.created_at) > 3e5)]); prev = x; }
    const lastMine = T.list.at(-1); if (lastMine && mine(lastMine) && lastMine.read_at) items.push(['seen', html`<div class="seen">${t('Seen {a}', { a: ago(lastMine.read_at) })}</div>`]);
    if (doing(id)) items.push(['typing', html`<div class="msg first"><div class="bub dots3"><i></i><i></i><i></i></div></div>`]);
    if (!T.list.length && !T.more) items.push(['none', html`<div class="hello">${photo(p)}<p>${t('You matched with {n}. Say hello!', { n: p.name })}</p><div class="chips">${['Dandavat pranam 🙏', t('Hello! How are you?'), t('Where is your family from?')].map(s => html`<button class="chip" data-say="${s}">${s}</button>`)}</div></div>`]);
    const have = new Map([...inner.children].map(e => [e.dataset.key, e])); let at = inner.firstElementChild;
    for (const [k, h] of items) { const sig = String(h); let el = have.get(k); have.delete(k);
      if (!el || el._sig !== sig) { const n = make(h); n.dataset.key = k; n._sig = sig; for (const i of $$('img[data-src]', n)) { const o = el && $('.pic img', el); if (o?.src && !o.src.startsWith('data:')) { i.src = o.src; i.removeAttribute('data-src'); } }
        if (el) { if (at === el) at = n; el.replaceWith(n); } el = n; }
      if (el !== at) inner.insertBefore(el, at); else at = at.nextElementSibling; }
    have.forEach(e => e.remove()); hydrate(inner); if (playing) audio?.ontimeupdate?.();
    if (stick || (added && mine(T.list.at(-1) || {}))) bottom(added && stick); else if (added) { jump.hidden = false; jump.classList.add('new'); }
  };
  const status = () => { const s = $('.status', root), x = S.matches.find(q => q.id === id)?.presence || m.presence, a = doing(id); s.className = 'status ' + (a || x?.online ? 'live' : '');
    s.textContent = a || (!x?.visible ? '' : x.online ? t('online') : x.last_seen ? t('last seen {a}', { a: ago(x.last_seen) }) : ''); paint(); };
  const read = () => { if (document.visibilityState !== 'visible' || stopped) return; const q = S.matches.find(x => x.id === id); if (q) q.unread = 0; S.badge?.(); S.api.call('mark_read', { p_match: id }).catch(() => {}); };
  const load = async before => { if (busyLoad || stopped) return; busyLoad = true; try { const got = await S.api.call('get_messages', { p_match: id, p_before: before || null, lim: 40 }); if (stopped) return;
      const h = scroll.scrollHeight, y = scroll.scrollTop, first = !T.list.length; got.forEach(x => merge(T, x)); if (before || first) T.more = got.length === 40; paint(); if (before) scroll.scrollTop = y + scroll.scrollHeight - h; else if (first) bottom(); read(); }
    catch (e) { if (/not_your_match/.test(e.message)) { toast(errorText(e)); location.hash = '#chats'; } else toast(errorText(e)); } finally { busyLoad = false; } };
  const presence = async () => { try { const x = await S.api.call('get_presence', { p_match: id }), q = S.matches.find(z => z.id === id); if (q) q.presence = x; if (!stopped) status(); } catch { /* next time */ } };
  const timer = setInterval(presence, 15000); let soon;
  const signal = s => { if (S.me.show_online !== false) S.api.signal(id, s); };

  open = { id, m, paint, status, read, load, presence() { clearTimeout(soon); soon = setTimeout(presence, 400); }, close() { stopped = true; clearInterval(timer); clearTimeout(idle); T.draft = input.value; rec?.stop(); rec = null; signal('idle'); audio?.pause(); playing = null; } };

  const setReply = x => { reply = x; re.hidden = !x; if (x) { put(re, html`<div><b>${mine(x) ? t('You') : p.name}</b><span>${glimpse(x)}</span></div><button class="ib" aria-label="${t('Cancel reply')}">${icon('x', 18)}</button>`); $('button', re).onclick = () => setReply(null); input.focus(); } };
  const size = () => { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 130) + 'px'; form.classList.toggle('full', !!input.value.trim()); };

  function post(kind, { body = null, file, clip } = {}) {
    const x = { id: crypto.randomUUID(), match_id: id, sender: S.api.uid, kind, body, media_path: null, meta: clip ? { duration: clip.duration, wave: clip.wave } : {}, reply_to: reply?.id || null, created_at: new Date().toISOString(), reactions: {}, _state: 'sending' };
    if (file || clip) { x._local = URL.createObjectURL(file || clip.blob); x._p = 0; }
    setReply(null); T.list.push(x); paint(true); bottom(true);
    let ready = clip && clip.blob, up = false;
    const again = async () => { x._state = 'sending'; try {
        if (file && !ready) { x._stage = 'press'; const r = kind === 'image' ? await compressImage(file) : await compressVideo(file, q => { x._p = q; paint(); });
          ready = r.blob; x.meta = { w: r.w, h: r.h, ...(kind === 'video' && { duration: r.duration, thumb: r.thumb }) }; console.info(`${kind}: ${(r.before / 1048576).toFixed(2)} MB → ${(r.blob.size / 1048576).toFixed(2)} MB`); }
        if (ready && !up) { x._stage = 'send'; x._p = 0; paint(); const ty = ready.type.split(';')[0], ext = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'audio/mp4': 'm4a', 'audio/webm': 'weba', 'audio/ogg': 'ogg' }[ty] || 'bin';
          x.media_path = `${id}/${S.api.uid}/${x.id}.${ext}`; await S.api.upload('chat', x.media_path, ready, q => { x._p = q; paint(); }); up = true; }
        const s = await S.api.call('send_message', { p_id: x.id, p_match: id, p_kind: kind, p_body: body, p_media: x.media_path, p_meta: x.meta, p_reply: x.reply_to });
        const cur = T.list.find(q => q.id === x.id); merge(T, { ...s, delivered_at: cur?.delivered_at || s.delivered_at, read_at: cur?.read_at || s.read_at }); if (open?.id === id) paint(); S.refreshMatches();
      } catch (e) { console.error(e); const c = T.list.find(q => q.id === x.id); if (['too_big', 'too_long', 'bad_image', 'bad_video'].includes(e.message)) T.list = T.list.filter(q => q.id !== x.id); else c._state = 'failed'; toast(errorText(e)); paint(); } };
    T.retry ??= {}; T.retry[x.id] = () => { const c = T.list.find(q => q.id === x.id); c._state = 'sending'; paint(); again(); }; again();
  }
  form.onsubmit = e => { e.preventDefault(); if (rec) return sendVoice(); const v = input.value.trim(); if (!v) return; input.value = ''; T.draft = ''; size(); clearTimeout(idle); signal('idle'); post('text', { body: v }); if (!matchMedia('(pointer:coarse)').matches) input.focus(); };
  input.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); form.requestSubmit(); } if (e.key === 'Escape') { emo.hidden = true; setReply(null); } };
  input.oninput = () => { size(); if (Date.now() - typedAt > 2500) { typedAt = Date.now(); signal('typing'); } clearTimeout(idle); idle = setTimeout(() => { typedAt = 0; signal('idle'); }, 3500); };
  input.onpaste = e => { const f = [...e.clipboardData.files].filter(x => /^(image|video)\//.test(x.type)); if (f.length) { e.preventDefault(); attach(f); } };
  const attach = files => { for (const f of [...files].slice(0, 10)) if (f.type.startsWith('video/')) post('video', { file: f }); else if (f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name)) post('image', { file: f }); else toast(t('Only photos and videos can be sent.')); };
  $('input[type=file]', form).onchange = e => { attach(e.target.files); e.target.value = ''; };
  root.ondragover = e => e.preventDefault(); root.ondrop = e => { e.preventDefault(); attach(e.dataTransfer.files); };

  const recUi = on => { $('.recbar', form).hidden = !on; form.classList.toggle('rec', on); };
  const sendVoice = async () => { const r = rec; rec = null; recUi(false); signal('idle'); const clip = await r.stop(); if (clip.duration < .8) return toast(t('Too short. Tap the mic, speak, then tap send.')); post('voice', { clip }); };
  $('[data-mic]', form).onclick = e => busy(e.currentTarget, async () => { if (!canRecord()) throw { name: 'NotFoundError' }; const lv = $$('.lv i', form), hist = Array(lv.length).fill(0); let beat = 0;
    rec = await recordVoice((l, s) => { hist.push(l); hist.shift(); lv.forEach((b, i) => { b.style.height = Math.max(8, hist[i] * 100) + '%'; }); $('.recbar time', form).textContent = mmss(s); if (s - beat > 3) { beat = s; signal('recording'); } if (s >= 300 && rec) sendVoice(); });
    if (stopped) { rec.stop(); return; } recUi(true); signal('recording'); });
  $('[data-cancel]', form).onclick = () => { rec?.stop(); rec = null; recUi(false); signal('idle'); };

  let tab = Object.keys(EMOJI)[0]; const drawEmoji = () => put(emo, html`<div class="tabs">${Object.keys(EMOJI).map(k => html`<button type="button" class="${k === tab ? 'on' : ''}" data-tab="${k}">${k}</button>`)}</div><div class="grid">${EMOJI[tab].split(' ').map(x => html`<button type="button" data-e="${x}">${x}</button>`)}</div>`);
  $('[data-emoji]', form).onclick = () => { emo.hidden = !emo.hidden; if (!emo.hidden) { drawEmoji(); if (near()) bottom(); } };
  emo.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tab) { tab = b.dataset.tab; return drawEmoji(); } const s = input.selectionStart ?? input.value.length; input.value = input.value.slice(0, s) + b.dataset.e + input.value.slice(input.selectionEnd ?? s); input.selectionStart = input.selectionEnd = s + b.dataset.e.length; size(); };

  scroll.onscroll = () => { if (near()) { jump.hidden = true; jump.classList.remove('new'); } else jump.hidden = false; if (scroll.scrollTop < 80 && T.more && T.list.length) load(T.list[0].created_at); };
  jump.onclick = () => bottom(true);

  const menu = x => {
    const d = sheet(html`<div class="react">${QUICK.map(q => html`<button data-r="${q}" class="${x.reactions?.[S.api.uid] === q ? 'on' : ''}">${q}</button>`)}</div><div class="acts-list"><button data-a="reply">${icon('reply')} ${t('Reply')}</button>${x.body && html`<button data-a="copy">${icon('copy')} ${t('Copy')}</button>`}${mine(x) ? html`<button data-a="del" class="red">${icon('trash')} ${t('Delete for both')}</button>` : html`<button data-a="rep" class="red">${icon('flag')} ${t('Report')}</button>`}</div>${mine(x) && html`<p class="info-line">${x.read_at ? t('Seen {a}', { a: ago(x.read_at) }) : x.delivered_at ? t('Delivered {a}', { a: ago(x.delivered_at) }) : t('Sent')}</p>`}`, { cls: 'small menu' });
    d.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; d.close();
      try { if (b.dataset.r) { const v = x.reactions?.[S.api.uid] === b.dataset.r ? null : b.dataset.r; onReaction({ match_id: id, message_id: x.id, user_id: S.api.uid, emoji: v }); await S.api.call('react', { p_id: x.id, p_emoji: v }); }
        else if (b.dataset.a === 'reply') setReply(x); else if (b.dataset.a === 'copy') { await navigator.clipboard.writeText(x.body); toast(t('Copied')); } else if (b.dataset.a === 'rep') report(p, id);
        else if (b.dataset.a === 'del') { const path = await S.api.call('delete_message', { p_id: x.id }); if (path) S.api.remove('chat', [path]); merge(T, { ...x, kind: 'deleted', body: null, media_path: null, meta: {}, _local: null }); paint(); S.refreshMatches(); } } catch (err) { toast(errorText(err)); } });
  };
  const get = e => { const el = e.target.closest('.msg[data-id]'); return el && [T.list.find(q => q.id === el.dataset.id), el]; };
  inner.onclick = async e => { const say = e.target.closest('[data-say]'); if (say) return post('text', { body: say.dataset.say }); const b = e.target.closest('button'), g = get(e); if (!b || !g) return; const [x, el] = g;
    if ('menu' in b.dataset) menu(x); else if ('retry' in b.dataset) T.retry[x.id]?.(); else if ('voice' in b.dataset) playVoice(x);
    else if (b.dataset.jump) { const q = $(`.msg[data-id="${b.dataset.jump}"]`, inner); q?.scrollIntoView({ block: 'center', behavior: 'smooth' }); q?.classList.add('hit'); setTimeout(() => q?.classList.remove('hit'), 1200); }
    else if ('view' in b.dataset && x._state !== 'sending') { const src = x._local || (await S.api.urls('chat', [x.media_path]))[x.media_path]; sheet(x.kind === 'image' ? html`<img src="${src}" alt="${t('Photo')}">` : html`<video src="${src}" controls autoplay playsinline></video>`, { cls: 'light', title: clock(x.created_at) }); } };
  inner.oncontextmenu = e => { const g = get(e); if (g && g[0].kind !== 'deleted' && !g[0]._state) { e.preventDefault(); if (!$('dialog[open]')) menu(g[0]); } };
  inner.ondblclick = e => { const g = get(e); if (g && g[0].kind !== 'deleted') setReply(g[0]); };
  let press; inner.onpointerdown = e => { if (e.pointerType !== 'touch') return; const g = get(e); press = setTimeout(() => { if (g && g[0].kind !== 'deleted' && !g[0]._state && !$('dialog[open]')) { navigator.vibrate?.(12); menu(g[0]); } }, 450); }; inner.onpointerup = inner.onpointercancel = inner.onpointermove = () => clearTimeout(press);

  const votes = () => { const v = S.matches.find(q => q.id === id)?.my_vote; ask.hidden = !(p.naam?.has && v == null); if (!ask.hidden) put(ask, html`<button data-naam>${icon('cam', 20)}<span>${t('Watch {n}’s Pancha-Naama-Smarana and confirm the names', { n: p.name })}</span>${icon('play', 20)}</button>`); };
  votes(); root.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('naam' in b.dataset) naamView(id, p, votes); else if ('profile' in b.dataset) openProfile(p, { match: id });
    else if ('more' in b.dataset) { const d = sheet(html`<div class="acts-list"><button data-a="p">${icon('user')} ${t('View profile')}</button>${p.naam?.has && html`<button data-a="n">${icon('cam')} ${t('Pancha-Naama-Smarana video')}</button>`}<button data-a="r">${icon('flag')} ${t('Report')}</button><button data-a="b">${icon('lock')} ${t('Block')}</button><button data-a="u" class="red">${icon('x')} ${t('Unmatch')}</button></div>`, { title: p.name, cls: 'small menu' });
      d.addEventListener('click', async ev => { const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return; d.close(); if (a === 'p') openProfile(p, { match: id }); if (a === 'n') naamView(id, p, votes); if (a === 'r') report(p, id); if (a === 'b') block(p);
        if (a === 'u' && await confirmBox(t('Unmatch {n}?', { n: p.name }), t('The chat will close for both of you. This cannot be undone.'), t('Unmatch'), true)) try { await S.api.call('unmatch', { p_match: id }); threads.delete(id); await S.refreshMatches(); location.hash = '#chats'; } catch (err) { toast(errorText(err)); } }); } };
  input.value = T.draft; size(); status(); bottom(); await load(); presence();
}

export async function naamView(id, p, after = () => {}) {
  let v; try { v = await S.api.call('naam_view', { p_match: id }); } catch (e) { return toast(errorText(e)); }
  const src = v.path && (await S.api.urls('naam', [v.path]))[v.path];
  const d = sheet(html`<div class="naam-vote"><div class="lens review">${src ? html`<video src="${src}" controls playsinline></video>` : html`<div class="nodemo">${t('In the demo there is no real video. In the live app it plays here.')}</div>`}</div><p>${t('Did {n} say all five names correctly?', { n: p.name })}</p><div class="pairs"><button class="btn ghost" data-v="0">${icon('x')} ${t('Not correct')}</button><button class="btn" data-v="1">${icon('check')} ${t('Correct')}</button></div><p class="hint">${src ? t('Watch the video first. Your vote is counted on their profile without your name, and you can change it later.') : t('Your vote is counted on their profile without your name, and you can change it later.')}</p><div class="tally">${dots(v, true)}</div></div>`, { title: t('Pancha-Naama-Smarana'), cls: 'small' });
  const btns = $$('[data-v]', d), vid = $('video', d), mark = () => btns.forEach(b => b.classList.toggle('chosen', v.my_vote != null && (b.dataset.v === '1') === v.my_vote)); mark();
  if (vid && v.my_vote == null) { btns.forEach(b => { b.disabled = true; }); const ok = () => btns.forEach(b => { b.disabled = false; }); vid.onended = ok; vid.ontimeupdate = () => { if (vid.duration && vid.currentTime / vid.duration > .8) ok(); }; vid.onerror = ok; }
  btns.forEach(b => { b.onclick = () => busy(b, async () => { v = { ...v, ...await S.api.call('naam_vote', { p_match: id, p_correct: b.dataset.v === '1' }) }; p.naam = { has: true, yes: v.yes, no: v.no }; const q = S.matches.find(x => x.id === id); if (q) { q.my_vote = v.my_vote; q.person.naam = p.naam; } mark(); put($('.tally', d), dots(p.naam, true)); after(); toast(t('Thank you. Your vote is saved.')); }); });
}
