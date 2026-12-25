// The payment page: pay.html#order=<order id>&price=<price id>, opened by MICO (start_order on the server).
// The payment window is Paddle Billing's overlay (Paddle.js v2, always from Paddle's own address). Its script is
// loaded only when config.json has a "pay" token and the order looks right; else nothing of a third party loads.
// The page never decides anything: the server gives the Nova when Paddle's signed message arrives
// (supabase/functions/mico-pay), with the order id from customData.
'use strict';
(() => {
  const PADDLE = 'https://cdn.paddle.com/paddle/v2/paddle.js';
  const ORDER = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/, PRICE = /^pri_[a-z\d]{26}$/, TOKEN = /^(test|live)_[a-zA-Z0-9]{27}$/;
  const box = document.getElementById('pay'), all = s => [...box.querySelectorAll(s)];
  const show = s => { box.dataset.state = s; all('[data-s]').forEach(x => { x.hidden = x.dataset.s !== s; }); };
  const fill = (f, t) => all(`[data-f="${f}"]`).forEach(x => { x.textContent = t; });
  const fail = why => { fill('why', why); show('failed'); };
  window.MicoLogo && window.MicoLogo.mount();

  // paid orders of this browser, so a reload does not ask for the money again
  const KEY = 'mico.paid';
  const paidList = () => { try { const l = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
  const remember = o => { try { localStorage.setItem(KEY, JSON.stringify([o, ...paidList().filter(x => x !== o)].slice(0, 20))); } catch { /* private mode */ } };

  let cfg = null, order = '', price = '', ready = false, paid = false, troubled = false, timer = 0;

  function onEvent(e) {
    const name = e && e.name;
    if (name === 'checkout.loaded') { clearTimeout(timer); if (!paid) show('open'); }
    else if (name === 'checkout.completed') { clearTimeout(timer); paid = true; if (order) remember(order); show('done'); }
    else if (name === 'checkout.payment.initiated') troubled = false;
    else if (name === 'checkout.payment.failed' || name === 'checkout.payment.error') troubled = true;   // the window stays open for another try
    else if (name === 'checkout.closed') { if (paid || box.dataset.state === 'failed') return; clearTimeout(timer); if (troubled) fail('The payment did not go through. Nothing was paid. Try again, or use another way to pay.'); else show('cancelled'); }
    else if (name === 'checkout.error') { if (!paid) { clearTimeout(timer); fail('The payment window could not be opened. Nothing was paid. Try again in a few minutes.'); } }
  }
  const load = () => new Promise((yes, no) => {
    if (window.Paddle) return yes();
    const s = document.createElement('script'); s.src = PADDLE; s.onload = () => window.Paddle ? yes() : no(new Error('empty')); s.onerror = () => { s.remove(); no(new Error('blocked')); };
    document.head.append(s);
  });
  async function start() {   // Paddle.Initialize may run only once on a page
    if (ready) return;
    await load();
    if (cfg.environment === 'sandbox') window.Paddle.Environment.set('sandbox');
    window.Paddle.Initialize({ token: cfg.token, eventCallback: onEvent, checkout: { settings: { displayMode: 'overlay', theme: 'dark', variant: 'one-page', showAddDiscounts: false } } });
    ready = true;
  }
  async function open() {
    show('wait'); troubled = false; clearTimeout(timer);
    try {
      await start();
      timer = setTimeout(() => { if (box.dataset.state === 'wait') fail('The payment window did not open. Nothing was paid. An ad blocker can be in its way.'); }, 20000);
      window.Paddle.Checkout.open({ items: [{ priceId: price, quantity: 1 }], customData: { order } });
    } catch { clearTimeout(timer); fail('The payment window could not be loaded. Nothing was paid. Check your connection, and switch off ad blockers for this page.'); }
  }

  /** The packs and the name as the server has them (public, no account). */
  async function economy(j) {
    const headers = { apikey: j.anonKey, 'Content-Type': 'application/json' };
    if (String(j.anonKey).startsWith('eyJ')) headers.Authorization = 'Bearer ' + j.anonKey;
    const r = await fetch(String(j.url).replace(/\/+$/, '') + '/rest/v1/rpc/economy', { method: 'POST', headers, body: '{}' });
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }

  let run = 0;
  async function begin() {
    const me = ++run; show('wait'); clearTimeout(timer);
    let site = null; try { site = await (await fetch('config.json', { cache: 'no-store' })).json(); } catch { /* closed */ }
    if (me !== run) return;
    // the old GitHub address after a move: go on at the new one, with the same order
    if (site && /\.github\.io$/.test(location.hostname) && /^https:\/\//.test(site.site || '') && new URL(site.site).hostname !== location.hostname) return location.replace(site.site + 'pay.html' + location.search + location.hash);
    all('[data-legal]').forEach(x => { x.hidden = !(site && site.legalReady === true); });
    cfg = site && site.pay || {};
    const t = TOKEN.exec(cfg.token || '');
    if (!t || (t[1] === 'test') !== (cfg.environment === 'sandbox')) return show('closed');
    document.getElementById('payTest').hidden = cfg.environment !== 'sandbox';

    // a link from one of Paddle's own emails (?_ptxn=txn_...): Paddle.js opens that payment by itself
    if (/^txn_[a-z\d]{26}$/.test(new URLSearchParams(location.search).get('_ptxn') || '')) {
      all('.pay-pack, [data-go]').forEach(x => { x.hidden = true; });
      try { await start(); } catch { fail('The payment window could not be loaded. Check your connection, and switch off ad blockers for this page.'); }
      return;
    }
    const h = new URLSearchParams(location.hash.slice(1)), o = (h.get('order') || '').toLowerCase(), p = h.get('price') || '';
    if (!ORDER.test(o) || !PRICE.test(p) || h.getAll('order').length !== 1 || h.getAll('price').length !== 1) return show('link');
    order = o; price = p; paid = false;
    let e; try { e = await economy(site); } catch { if (me === run) fail('MICO does not answer right now. Nothing was paid. Try again in a few minutes.'); return; }
    if (me !== run) return;
    const cents = Object.keys(e.pay_prices || {}).find(c => e.pay_prices[c] === price), pack = (e.nova_packs || []).find(x => String(x[0]) === cents), name = e.nova_name || 'Nova';
    fill('name', name);
    if (paidList().includes(order)) { paid = true; return show('done'); }
    if (!e.nova || e.nova.open !== 1) return show('closed');
    if (!pack) return show('link');
    fill('amount', `${Number(pack[1]).toLocaleString('en-US')} ${name}`); fill('price', '$' + (pack[0] / 100).toFixed(2));
    open();
  }
  all('[data-go]').forEach(b => b.addEventListener('click', () => { if (order && price && ready) open(); else begin(); }));
  addEventListener('hashchange', begin);
  begin();
})();
