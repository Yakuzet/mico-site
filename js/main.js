// The MICO website: the sections under the scroll story, and the account dialog.
'use strict';
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Number(n).toLocaleString('en-US');
  const Acct = window.MicoAccount;

  // ------------------------------------------------------------ chips
  const ICON = {
    res: '<svg viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges"><path d="M1 1h5v2H3v3H1zM10 1h5v5h-2V3h-3zM1 10h2v3h3v2H1zM13 10h2v5h-5v-2h3z"/></svg>',
    fx: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="currentColor" d="M8 1l6 3.5v7L8 15l-6-3.5v-7z" opacity=".35"/><path fill="currentColor" d="M8 1l6 3.5L8 8 2 4.5z"/><path fill="currentColor" d="M8 8l6-3.5v7L8 15z" opacity=".7"/></svg>',
    speech: '<svg viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges"><path d="M4 2h5v1h1v1h1v3h1v1h-1v2h-1v1H8v3H4v-3H3V9H2V4h1V3h1z"/><path d="M13 5h1v6h-1zM15 3h1v10h-1z" opacity=".6"/></svg>',
    boost: '<svg viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges"><path d="M9 0L3 9h4l-1 7 7-10H9l1-6z"/></svg>',
    battery: '<svg viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges"><path d="M1 3h14v10H1zM3 5v4h10V5zM4 6h2v2H4zM10 6h2v2h-2zM6 10h4v1H6z" fill-rule="evenodd"/></svg>',
    rom: '<svg viewBox="0 0 16 16" fill="currentColor" shape-rendering="crispEdges"><path d="M3 3h10v10H3zM5 5v6h6V5z" fill-rule="evenodd"/><path d="M4 0h1v3H4zM7 0h1v3H7zM10 0h1v3h-1zM4 13h1v3H4zM7 13h1v3H7zM10 13h1v3h-1zM0 4h3v1H0zM0 7h3v1H0zM0 10h3v1H0zM13 4h3v1h-3zM13 7h3v1h-3zM13 10h3v1h-3z" opacity=".6"/></svg>',
  };
  const CHIPS = [
    { i: 'res', c: '#3fd0ff', t: 'Resolution Expander', d: 'A huge 384 × 320 screen with a 64 × 64 tile world and 9-bit scrolling. 50% more sprites per line, and sprites up to 32 × 32.', s: ['.cart resx', '384 × 320', '12 units / line'] },
    { i: 'fx', c: '#ff9a3d', t: '3D chip', d: 'A little graphics processor on the cartridge: it transforms vertices and draws flat and shaded triangles into its own two framebuffers.', s: ['.cart fx', '49,152 cycles / frame', '4× the CPU'] },
    { i: 'speech', c: '#ff4596', t: 'Speech chip', d: 'A clear voice for PREMIUM games, and a simple one for every other game. Words are lists of phonemes, and talking costs the CPU nothing.', s: ['.cart speech', '.cart voice', '41 phonemes', 'pitch control'] },
    { i: 'boost', c: '#2fe46c', t: 'Clock Booster', d: 'Doubles the frame rate to 60 fps and adds a second CPU core in parallel: four times the CPU time for the game.', s: ['.cart boost', '60 fps', '2 cores'] },
    { i: 'battery', c: '#ffc83d', t: 'Battery save', d: 'Up to 128 KB of cart RAM, kept when the console is off. Your progress is waiting next time.', s: ['.cart ram 8, battery', 'up to 128 KB'] },
    { i: 'rom', c: '#9b7bff', t: 'Big ROM', d: 'Cartridges from 1 KB up to 1 MB. The console sees 8 KB at a time and swaps 4 KB banks in a single write.', s: ['1 KB – 1 MB', '4 KB banks', 'cart VRAM up to 64 KB'] },
  ];
  $('#chipCards').innerHTML = CHIPS.map(c => `
    <article class="card rv" style="--c:${c.c}">
      <div class="ico">${ICON[c.i]}</div>
      <h3>${esc(c.t)}</h3>
      <p>${esc(c.d)}</p>
      <div class="spec">${c.s.map(s => `<span>${esc(s)}</span>`).join('')}</div>
    </article>`).join('');

  // ------------------------------------------------------------ screens
  const resFig = $('#resFigure');
  resFig.dataset.res = '2';
  $$('.res-keys button').forEach(b => b.addEventListener('click', () => {
    $$('.res-keys button').forEach(x => x.classList.toggle('on', x === b));
    resFig.dataset.res = b.dataset.res;
  }));
  $$('.res-keys button').forEach(x => x.classList.toggle('on', x.dataset.res === '2'));

  // ------------------------------------------------------------ games
  const GAMES = [
    { lic: '53d3a9a202f4d88e0d586696a909cad3', game: 'Last Delivery', img: 'delivery', genre: 'Rhythm roguelike', developer: 'Yakuzet', tier: 'legacy', price: 60, spine: '#2c2a5c' },
    { lic: 'a775d9e81cd17afd0e2547cc8adb47c0', game: 'Kito', img: 'kito', genre: 'Platformer', developer: 'Yakuzet', tier: 'legacy', price: 50, spine: '#b8803a' },
    { lic: '7bb790e5662f4a1427f042ed61930241', game: 'Tech Showcase', img: 'showcase', genre: 'Demo', developer: 'MICO Team', tier: 'premium', price: 0, spine: '#2a2440' },
    { lic: '7d5c653476313390d4bef1a084a6aa31', game: 'Beat Post (Remastered)', img: 'beatpost-remastered', genre: 'Rhythm action', developer: 'keasuma', tier: 'legacy', price: 60, spine: '#1c1830' },
    { lic: '83c96921bf4ef9dc61b12683e4dafc36', game: 'Hello', img: 'hello', genre: 'Demo', developer: 'MICO Team', tier: 'legacy', price: 0, everyone: true, spine: '#30304a' },
  ];
  function renderGames() {
    $('#gameRail').innerHTML = GAMES.filter(g => g.developer !== 'MICO Team').map(g => `
      <a class="game" href="#download" style="--spine:${esc(g.spine || '#333')}" title="${esc(g.game)}">
        <div class="boxart"><img src="${esc(g.src || `img/games/${g.img}.png`)}" alt="${esc(g.game)} box art" width="300" height="450" loading="lazy"></div>
        <h3>${esc(g.game)}</h3>
        <div class="meta">
          <span>${esc(g.genre)}</span>
          ${g.tier === 'premium' ? '<span class="badge premium">PREMIUM</span>' : g.tier === 'legacy' ? '<span class="badge">LEGACY</span>' : ''}
          <span class="price ${g.price ? '' : 'free'}">${g.everyone ? 'Every account' : g.price ? num(g.price) + ' Micoin' : 'Free'}</span>
        </div>
        <div class="meta"><span>${esc(g.developer)}</span></div>
      </a>`).join('');
  }
  renderGames();
  // the live store: prices from the catalog, and games the site has no art for from the public store-art bucket
  (async () => {
    try {
      const rows = await Acct.catalog();
      if (!Array.isArray(rows)) return;
      let changed = false;
      for (const r of rows) {
        const g = GAMES.find(x => x.lic === r.lic);
        if (g) { Object.assign(g, { price: r.price, tier: r.tier, game: r.game, genre: r.genre || g.genre, everyone: !!r.for_everyone }); changed = true; continue; }
        const art = await Acct.storeArt(r.lic);
        const f = art && art.files || {};
        let meta = {}; try { meta = JSON.parse(atob(f['cart.json'] || '') || '{}'); } catch { /* */ }
        const front = meta.art && meta.art.front && f[String(meta.art.front).replace(/^\.\//, '')];
        if (!front) continue;
        GAMES.push({ lic: r.lic, game: r.game, src: 'data:image/png;base64,' + front, genre: r.genre, developer: r.developer, tier: r.tier, price: r.price, everyone: !!r.for_everyone, spine: meta.shell || '#333' });
        changed = true;
      }
      if (changed) { renderGames(); $('#gamesNote').textContent = 'Prices in Micoin, live from the MICO Store.'; }
    } catch { /* the bundled list stays */ }
  })();

  // ------------------------------------------------------------ licenses
  let PRICES = null;
  const TIER_INFO = {
    basic: { look: 'grey', lines: [['LEGACY games', 1], ['Standard games', 0], ['PREMIUM games and chips', 0]], tag: 'Classic 192 × 160 carts' },
    standard: { look: 'rainbow', lines: [['LEGACY games', 1], ['Standard games', 1], ['PREMIUM games and chips', 0]], tag: 'Adds the 256 × 240 screen' },
    premium: { look: 'gold', lines: [['LEGACY games', 1], ['Standard games', 1], ['PREMIUM games and chips', 1]], tag: 'Every game. The gold logo.', best: true },
  };
  // the Developer add-on: on top of any tier, its own price (never a difference)
  const DEV_INFO = { lines: [['The Dev tab: assembler, CPU meter, manual', 1], ['Publish your games in the Store', 1], ['Your sales Dashboard', 1]], tag: 'On top of any license' };
  const IDS = ['none', 'basic', 'standard', 'premium'];
  const tierName = t => t > 0 ? (IDS[t] || 'premium').toUpperCase() : 'none';
  const isDev = me => !!me && (me.developer || me.tier === 4);
  const priceOf = id => PRICES && PRICES.licenses ? Number(PRICES.licenses[id]) || 0 : 0;
  let armed = null, note = null;   // note: { idx, text, kind } under a tier's button

  function renderTiers() {
    if (!PRICES) return;
    const me = Acct.me;
    const have = me ? Math.min(me.tier, 3) : 0;
    $('#tiers').innerHTML = PRICES.tiers.filter(t => t.id !== 'developer').map((t, i) => {
      const idx = i + 1, info = TIER_INFO[t.id] || { lines: [], look: 'rainbow' };
      const full = priceOf(t.id), cost = Math.max(0, full - (have > 0 ? priceOf(IDS[have]) : 0));
      let btn;
      if (!me) btn = `<button class="btn ${info.best ? '' : 'btn-ghost'}" data-buy="${idx}">Log in to buy</button>`;
      else if (have === idx) btn = `<button class="btn owned" disabled>Your license</button>`;
      else if (have > idx) btn = `<button class="btn btn-ghost" disabled>Included in ${tierName(have)}</button>`;
      else if (me.balance < cost) btn = `<button class="btn btn-ghost" data-short="${cost - me.balance}">Need ${num(cost - me.balance)} more Micoin</button>`;
      else if (armed === idx) btn = `<button class="btn" data-buy="${idx}" data-go="1">Confirm: pay ${num(cost)} Micoin</button>`;
      else btn = `<button class="btn ${info.best ? '' : 'btn-ghost'}" data-buy="${idx}">${have ? 'Upgrade' : 'Buy'} for ${num(cost)} Micoin</button>`;
      return `
      <article class="tier rv in ${info.best ? 'best' : ''}">
        ${info.best ? '<span class="flag">EVERY GAME</span>' : ''}
        <span class="logo" data-look="${info.look}" data-h="22"></span>
        <h3>${esc(t.name)}</h3>
        <div class="price"><b>${num(full)}</b><span>Micoin</span></div>
        <div class="up">${me && have > 0 && have < idx ? `Upgrade from ${tierName(have)}: ${num(cost)}` : esc(info.tag || '')}</div>
        <ul>${info.lines.map(([l, ok]) => `<li class="${ok ? '' : 'no'}">${esc(l)}</li>`).join('')}</ul>
        ${btn}
        <p class="msg ${note && note.idx === idx ? note.kind : ''}" data-msg="${idx}">${note && note.idx === idx ? esc(note.text) : ''}</p>
      </article>`;
    }).join('') + devCard(me);
    MicoLogo.mount($('#tiers'));
  }
  function devCard(me) {
    const cost = priceOf('developer'), idx = 'dev';
    let btn;
    if (!me) btn = `<button class="btn btn-ghost" data-buy="dev">Log in to buy</button>`;
    else if (isDev(me)) btn = `<button class="btn owned" disabled>You have it</button>`;
    else if (me.balance < cost) btn = `<button class="btn btn-ghost" data-short="${cost - me.balance}">Need ${num(cost - me.balance)} more Micoin</button>`;
    else if (armed === idx) btn = `<button class="btn" data-buy="dev" data-go="1">Confirm: pay ${num(cost)} Micoin</button>`;
    else btn = `<button class="btn btn-ghost" data-buy="dev">Add for ${num(cost)} Micoin</button>`;
    return `
      <article class="tier rv in dev">
        <span class="flag dev">ADD-ON</span>
        <span class="dev-tag">DEV</span>
        <h3>+ DEVELOPER</h3>
        <div class="price"><b>${num(cost)}</b><span>Micoin</span></div>
        <div class="up">${esc(DEV_INFO.tag)}</div>
        <ul>${DEV_INFO.lines.map(([l, ok]) => `<li class="${ok ? '' : 'no'}">${esc(l)}</li>`).join('')}</ul>
        ${btn}
        <p class="msg ${note && note.idx === idx ? note.kind : ''}" data-msg="dev">${note && note.idx === idx ? esc(note.text) : ''}</p>
      </article>`;
  }
  $('#tiers').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.short) { openAcct(); $('#meMsg').className = 'msg'; $('#meMsg').textContent = 'Redeem a Micoin code to top up.'; return; }
    const idx = b.dataset.buy === 'dev' ? 'dev' : Number(b.dataset.buy); if (!idx) return;
    if (!Acct.me) { openAcct('login'); return; }
    if (!b.dataset.go) { armed = idx; renderTiers(); clearTimeout(renderTiers.t); renderTiers.t = setTimeout(() => { armed = null; renderTiers(); }, 5000); return; }
    armed = null; b.disabled = true; b.textContent = 'Buying…';
    try {
      note = null;
      const r = idx === 'dev' ? await Acct.buyDeveloper() : await Acct.buyLicense(idx);
      note = { idx, kind: 'ok', text: `Done: ${idx === 'dev' ? 'the Developer add-on' : tierName(r.tier)} is yours. ${num(r.balance)} Micoin left.` };
    } catch (err) { note = { idx, kind: 'err', text: err.message }; }
    renderTiers();
  });
  (async () => {
    try { PRICES = await (await fetch('data/prices.json')).json(); } catch { PRICES = null; }
    if (PRICES) { $('#disclaimerText').textContent = PRICES.disclaimer; renderTiers(); }
    try {   // the server's own prices are the ones buy_license charges
      const live = await Acct.prices();
      if (live && live.licenses && PRICES) {
        for (const id of Object.keys(PRICES.licenses)) if (live.licenses[id] && live.licenses[id].micoin) PRICES.licenses[id] = live.licenses[id].micoin;
        if (live.disclaimer) $('#disclaimerText').textContent = live.disclaimer;
        renderTiers();
      }
    } catch { /* the bundled prices stay */ }
  })();

  // ------------------------------------------------------------ download: the setup is served by this site
  // (download/latest.json, written by tools/mksetup.js: the version and the files, GitHub release shape)
  (async () => {
    try {
      const r = await fetch('download/latest.json', { cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json();
      const setup = (j.assets || []).find(x => x.name === 'MICO-Setup.exe');
      const app = (j.assets || []).find(x => x.name === 'MICO-win-x64.zip');
      if (setup) $('#dlNote').textContent = `MICO ${j.tag_name} · Windows 10 and 11 · setup ${Math.max(1, Math.round(setup.size / 1024))} KB` + (app ? `, downloads ${(app.size / 1048576).toFixed(0)} MB` : '');
    } catch { /* the plain note stays */ }
  })();

  // ------------------------------------------------------------ the account dialog
  const dlg = $('#acct');
  let mode = 'login';
  function setMode(m) {
    mode = m;
    $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === m));
    $$('.f-signup').forEach(f => { f.hidden = m !== 'signup'; });
    $('#authGo').textContent = m === 'signup' ? 'Create account' : 'Log in';
    $('[name=password]').autocomplete = m === 'signup' ? 'new-password' : 'current-password';
    say($('#authMsg'), '');
  }
  function say(el, t, kind = '') { el.className = 'msg ' + kind; el.textContent = t; }
  function openAcct(m) {
    const me = Acct.me;
    $('#paneAuth').hidden = !!me; $('#paneMe').hidden = !me;
    if (!me && m) setMode(m);
    if (!dlg.open) dlg.showModal();
  }
  $$('.tabs button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.tab)));
  $('#acctBtn').addEventListener('click', () => openAcct());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

  $('#authForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, msg = $('#authMsg');
    const email = f.email.value.trim(), password = f.password.value, username = f.username.value.trim();
    if (!email.includes('@')) return say(msg, 'Enter your email address.', 'err');
    if (password.length < 6) return say(msg, 'The password needs at least 6 characters.', 'err');
    if (mode === 'signup' && !/^[A-Za-z0-9_]{3,24}$/.test(username)) return say(msg, 'The username is 3 to 24 letters, digits or _.', 'err');
    const go = $('#authGo'); go.disabled = true; say(msg, mode === 'signup' ? 'Creating your account…' : 'Logging in…');
    try {
      if (mode === 'signup') {
        const r = await Acct.signUp(email, password, username);
        if (!r.session) { setMode('login'); say(msg, 'Almost there: open the link we sent to your email, then log in here.', 'ok'); return; }
      } else await Acct.logIn(email, password);
      f.password.value = '';
      openAcct();
      say($('#meMsg'), mode === 'signup' ? 'Welcome to MICO! Download the app and log in with the same account.' : '', 'ok');
    } catch (err) { say(msg, err.message, 'err'); }
    finally { go.disabled = false; }
  });

  $('#redeemForm').addEventListener('submit', async e => {
    e.preventDefault();
    const code = e.target.code.value.trim(), msg = $('#meMsg');
    if (!code) return say(msg, 'Type the code first.', 'err');
    try {
      const r = await Acct.redeem(code);
      e.target.code.value = '';
      const bits = [];
      if (r.micoin) bits.push(`${num(r.micoin)} Micoin`);
      if (r.tier) bits.push(`the ${tierName(r.tier)} license`);
      if (r.developer || r.tier === 4) bits.push('the Developer add-on');
      say(msg, `Redeemed: ${bits.join(' and ') || 'done'}.`, 'ok');
    } catch (err) { say(msg, err.message, 'err'); }
  });
  $('#logout').addEventListener('click', async () => { await Acct.logOut(); dlg.close(); });
  $('#meLic').addEventListener('click', () => dlg.close());

  function paintAccount(me) {
    const b = $('#acctBtn');
    if (me) {
      b.innerHTML = `<span>${esc(me.username)}</span><span class="coin-s">${num(me.balance)} ◎</span>${me.tier ? `<span class="tier-s t${Math.min(me.tier, 3)}">${tierName(me.tier)}</span>` : ''}${isDev(me) ? '<span class="tier-s dev">DEV</span>' : ''}`;
      b.setAttribute('aria-label', `${me.username}: ${me.balance} Micoin, ${tierName(me.tier)} license`);
      $('#meName').textContent = me.username;
      $('#meCoin').textContent = num(me.balance);
      $('#meTier').textContent = tierName(me.tier) + (isDev(me) ? ' + Developer' : '');
    } else { b.textContent = 'Log in'; b.removeAttribute('aria-label'); }
    if (dlg.open) { $('#paneAuth').hidden = !!me; $('#paneMe').hidden = !me; }
    renderTiers();
  }
  Acct.on(paintAccount);

  Acct.config().then(c => { if (!c) { $('#acctBtn').hidden = true; } });
  Acct.start().then(h => {
    if (h && h.error) { openAcct('login'); say($('#authMsg'), h.error, 'err'); }
    else if (h && h.confirmed) { openAcct(); say($('#meMsg'), 'Your email is confirmed. Welcome to MICO!', 'ok'); }
  });

  // ------------------------------------------------------------ logos and reveals
  MicoLogo.mount();
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.section .big, .section .sub, .section .eyebrow, .tile, .card, .compare, .res-figure').forEach(el => { el.classList.add('rv'); io.observe(el); });
})();
