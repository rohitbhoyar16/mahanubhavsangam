// The app talks to Supabase through this small set of calls. demo.js offers the same set with sample people.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

export const configured = !!(SUPABASE_URL && SUPABASE_KEY);

// Is Google sign-in switched on in Supabase? The sign-in button waits for this.
export async function googleReady() {
  try { const r = await fetch(SUPABASE_URL + '/auth/v1/settings', { headers: { apikey: SUPABASE_KEY }, signal: AbortSignal.timeout?.(6000) }); return !r.ok || !!(await r.json()).external?.google; }
  catch { return true; }
}

function loadScript(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); }); }

export async function supabaseApi() {
  if (!window.supabase) await loadScript(new URL('../vendor/supabase.js', import.meta.url).href);
  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { flowType: 'pkce' } });
  const cache = new Map(), rooms = new Map();
  let session = (await db.auth.getSession()).data.session;
  db.auth.onAuthStateChange((_e, s) => { session = s; });

  const api = {
    get uid() { return session?.user.id; },
    get name() { return session?.user.user_metadata?.full_name || ''; },
    async signIn() {
      const { error } = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
      if (error) throw error;
    },
    async signOut() { await db.auth.signOut(); },
    async call(fn, args = {}) { const { data, error } = await db.rpc(fn, args); if (error) throw error; return data; },

    // XMLHttpRequest because it reports upload progress
    async upload(bucket, path, blob, onProgress = () => {}) {
      const { data } = await db.auth.getSession();
      await new Promise((ok, no) => {
        const x = new XMLHttpRequest();
        x.open('POST', `${SUPABASE_URL}/storage/v1/object/${bucket}/${path}`);
        x.setRequestHeader('Authorization', 'Bearer ' + data.session?.access_token); x.setRequestHeader('apikey', SUPABASE_KEY);
        x.setRequestHeader('Content-Type', blob.type.split(';')[0]); x.setRequestHeader('cache-control', 'max-age=31536000');
        x.upload.onprogress = e => e.lengthComputable && onProgress(e.loaded / e.total);
        x.onload = () => x.status < 300 ? ok() : no(new Error(x.status === 413 ? 'too_big' : 'upload ' + x.status));
        x.onerror = () => no(new Error('network')); x.send(blob);
      });
      return path;
    },
    async urls(bucket, paths) {
      const now = Date.now(), need = [...new Set(paths)].filter(p => p && !(cache.get(bucket + p)?.until > now));
      if (need.length) {
        const { data, error } = await db.storage.from(bucket).createSignedUrls(need, 7200); if (error) throw error;
        for (const r of data) if (r.signedUrl) cache.set(bucket + r.path, { url: r.signedUrl, until: now + 6600e3 });
      }
      return Object.fromEntries(paths.map(p => [p, cache.get(bucket + p)?.url || '']));
    },
    async remove(bucket, paths) { if (paths.length) await db.storage.from(bucket).remove(paths); },

    // Live updates. If the connection drops, the app checks every few seconds instead.
    live(on) {
      let joined = false;
      const ch = db.channel('sangam-' + session.user.id)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, e => on.message(e.new))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'reactions' }, e => on.reaction(e.new))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, e => on.match(e.new))
        .subscribe(s => { const was = joined; joined = s === 'SUBSCRIBED'; if (joined && !was) on.refresh(); });
      const timer = setInterval(() => { if (!joined) on.refresh(); }, 6000);
      return () => { clearInterval(timer); db.removeChannel(ch); };
    },
    room(id, onSignal) {
      if (rooms.has(id)) return;
      const ch = db.channel(id, { config: { private: true, broadcast: { self: false } } });
      ch.on('broadcast', { event: 'state' }, m => onSignal(id, m.payload.state)).subscribe(); rooms.set(id, ch);
    },
    signal(id, state) { rooms.get(id)?.send({ type: 'broadcast', event: 'state', payload: { state } }); },
    leaveRooms() { rooms.forEach(c => db.removeChannel(c)); rooms.clear(); },
  };
  return api;
}
