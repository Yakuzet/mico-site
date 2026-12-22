// MICO accounts on the website: Supabase Auth and the MICO RPCs over plain fetch (no library).
// Only the public anon key is used (config.json): everything that touches Micoin or tiers runs in the server's
// own functions (me, redeem_code, buy_license, buy_developer), which check the caller themselves.
'use strict';
window.MicoAccount = (() => {
  const KEY = 'mico.session';
  let cfg = null, session = null, me = null;
  const listeners = new Set();

  async function config() {
    if (cfg) return cfg;
    try {
      const r = await fetch('config.json', { cache: 'no-store' });
      const j = await r.json();
      if (j && j.url && j.anonKey && !/YOUR-/.test(j.url + j.anonKey)) cfg = { url: j.url.replace(/\/+$/, ''), key: j.anonKey };
    } catch { /* no accounts */ }
    return cfg;
  }

  class AccountError extends Error {}
  function friendly(status, j) {
    const m = (j && (j.msg || j.error_description || j.message || j.error)) || `The MICO server answered ${status}.`;
    if (/Database error saving new user/i.test(m)) return 'That username is taken. Try another one.';
    if (/Invalid login credentials/i.test(m)) return 'Wrong email or password.';
    if (/Email not confirmed/i.test(m)) return 'Confirm your email first: we sent you a link.';
    if (/User already registered/i.test(m)) return 'There is already an account with this email. Log in instead.';
    if (/JWT expired|invalid JWT/i.test(m)) return 'Your session ran out. Log in again.';
    return m;
  }
  async function call(path, { method = 'POST', body, auth = false, query = '' } = {}) {
    const c = await config();
    if (!c) throw new AccountError('MICO accounts are not switched on for this site yet.');
    const headers = { apikey: c.key, 'Content-Type': 'application/json' };
    if (auth) {
      await fresh();
      if (!session) throw new AccountError('Log in first.');
      headers.Authorization = 'Bearer ' + session.access_token;
    } else if (c.key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + c.key;
    let r;
    try { r = await fetch(c.url + path + query, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }); }
    catch { throw new AccountError('The MICO server cannot be reached. Check your connection.'); }
    const text = await r.text();
    let j = null; try { j = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
    if (!r.ok) throw new AccountError(friendly(r.status, j));
    return j;
  }

  // ------------------------------------------------------------ the session
  function keep(t) {
    if (!t || !t.access_token) return;
    session = { access_token: t.access_token, refresh_token: t.refresh_token, expires_at: t.expires_at || (Math.floor(Date.now() / 1000) + (Number(t.expires_in) || 3600)) };
    try { localStorage.setItem(KEY, JSON.stringify(session)); } catch { /* private mode */ }
  }
  function drop() { session = null; me = null; try { localStorage.removeItem(KEY); } catch { /* */ } emit(); }
  async function fresh() {
    if (!session) return;
    if (session.expires_at - 60 > Date.now() / 1000) return;
    try {
      const c = await config();
      const r = await fetch(c.url + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: c.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: session.refresh_token }) });
      if (!r.ok) { drop(); return; }
      keep(await r.json());
    } catch { /* offline: keep the old one */ }
  }
  function emit() { for (const f of listeners) try { f(me); } catch (e) { console.error(e); } }

  // the link in a confirmation email comes back as #access_token=...&refresh_token=...
  function fromHash() {
    if (!location.hash || !/access_token=|error_description=/.test(location.hash)) return null;
    const h = new URLSearchParams(location.hash.slice(1));
    history.replaceState(null, '', location.pathname + location.search);
    if (h.get('error_description')) return { error: h.get('error_description').replace(/\+/g, ' ') };
    keep({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_in: h.get('expires_in'), expires_at: Number(h.get('expires_at')) || undefined });
    return { confirmed: h.get('type') === 'signup' };
  }

  async function refreshMe() {
    if (!session) { me = null; emit(); return null; }
    try { me = await call('/rest/v1/rpc/me', { auth: true, body: {} }); }
    catch (e) { if (!session) return null; throw e; }
    emit();
    return me;
  }

  // ------------------------------------------------------------ the public face
  return {
    AccountError,
    on(f) { listeners.add(f); return () => listeners.delete(f); },
    get me() { return me; },
    get loggedIn() { return !!session; },
    config,
    async start() {
      try { session = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { session = null; }
      const h = fromHash();
      if (session) { try { await refreshMe(); } catch { /* shown on use */ } }
      return h;
    },
    async signUp(email, password, username) {
      // the server's own rules first: countries MICO is not available in, and names it does not allow
      let region = null, named = true;
      try {
        region = await call('/rest/v1/rpc/region_open', { body: {} });
        named = await call('/rest/v1/rpc/name_allowed', { body: { p_text: username } });
      } catch { /* a server without these checks */ }
      if (region && region.open === false) throw new AccountError(region.message || 'MICO is not available in your country.');
      if (named === false) throw new AccountError('This username is not allowed on MICO. Pick another one.');
      const back = location.origin + location.pathname;
      const t = await call('/auth/v1/signup', { query: '?redirect_to=' + encodeURIComponent(back), body: { email, password, data: { username, display_name: username } } });
      if (t && t.access_token) { keep(t); await refreshMe(); return { session: true }; }
      return { session: false };   // the project asks for an email confirmation first
    },
    async logIn(email, password) {
      keep(await call('/auth/v1/token', { query: '?grant_type=password', body: { email, password } }));
      return refreshMe();
    },
    async logOut() {
      try { if (session) await call('/auth/v1/logout', { auth: true }); } catch { /* gone anyway */ }
      drop();
    },
    refreshMe,
    async redeem(code) {
      const r = await call('/rest/v1/rpc/redeem_code', { auth: true, body: { p_code: code } });
      await refreshMe();
      return r;
    },
    async buyLicense(tier) {
      const r = await call('/rest/v1/rpc/buy_license', { auth: true, body: { p_tier: tier } });
      await refreshMe();
      return r;
    },
    async buyDeveloper() {
      const r = await call('/rest/v1/rpc/buy_developer', { auth: true, body: {} });
      await refreshMe();
      return r;
    },
    // public, no account: the price rules and the store catalog as the server has them
    async prices() { const r = await call('/rest/v1/prices', { method: 'GET', query: '?select=data&id=eq.current' }); return r && r[0] ? r[0].data : null; },
    async catalog() { return call('/rest/v1/store_catalog', { method: 'GET', query: '?select=lic,game,developer,genre,tier,price,featured,for_everyone' }); },
    async storeArt(lic) {
      const c = await config(); if (!c || !/^[0-9a-f]{32}$/.test(lic)) return null;
      try { const r = await fetch(`${c.url}/storage/v1/object/public/store-art/${lic}.json`); return r.ok ? r.json() : null; } catch { return null; }
    },
  };
})();
