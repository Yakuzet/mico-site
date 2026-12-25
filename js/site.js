// The parts of the website that config.json switches on: the legal pages in the footer and the packs ("legalReady"),
// and one ad place ("ads"). Everything is off by default; no script of an ad network loads before the visitor says yes.
'use strict';
(() => {
  const $ = s => document.querySelector(s), ASK = 'mico.ads';
  const saved = v => { try { if (v === undefined) return localStorage.getItem(ASK); if (v) localStorage.setItem(ASK, v); else localStorage.removeItem(ASK); } catch { /* private mode */ } return null; };

  // ------------------------------------------------------------ one ad place (Google AdSense: client "ca-pub-...", slot "123...")
  function ads(a) {
    const box = $('#ad'); if (!box) return;
    if (!a || a.on !== true || !/^ca-pub-\d{10,20}$/.test(a.client || '') || !/^\d{6,20}$/.test(a.slot || '')) return;
    const ask = $('#adAsk'), place = $('#adPlace'), change = $('#adChange');
    const fill = () => {
      ask.hidden = true; box.hidden = false; place.hidden = false;
      const ins = Object.assign(document.createElement('ins'), { className: 'adsbygoogle' });
      ins.style.display = 'block'; Object.assign(ins.dataset, { adClient: a.client, adSlot: a.slot, adFormat: 'auto', fullWidthResponsive: 'true' }); place.append(ins);
      const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + a.client;
      s.onerror = () => { box.hidden = true; }; document.head.append(s);
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    };
    change.hidden = false;
    change.addEventListener('click', () => { saved(null); location.reload(); });
    if (saved() === 'yes') return fill();
    if (saved() === 'no') return;
    box.hidden = false; ask.hidden = false;
    $('#adYes').addEventListener('click', () => { saved('yes'); fill(); });
    $('#adNo').addEventListener('click', () => { saved('no'); box.hidden = true; });
  }

  // ------------------------------------------------------------ the packs, from the server
  async function packs(c) {
    const box = $('#packs'); if (!box) return;
    const headers = { apikey: c.anonKey, 'Content-Type': 'application/json' }; if (String(c.anonKey).startsWith('eyJ')) headers.Authorization = 'Bearer ' + c.anonKey;
    const r = await fetch(String(c.url).replace(/\/+$/, '') + '/rest/v1/rpc/economy', { method: 'POST', headers, body: '{}' });
    const e = r.ok ? await r.json() : null; if (!e || !Array.isArray(e.nova_packs) || !e.nova_packs.length) return;
    $('#packsName').textContent = e.nova_name || 'Nova';
    $('#packsOpen').textContent = e.nova && e.nova.open === 1 ? 'You buy a pack inside the MICO app; the payment opens in your browser.' : 'Not on sale yet.';
    $('#packList').replaceChildren(...e.nova_packs.map(([cents, n]) => {
      const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span');
      b.textContent = `${Number(n).toLocaleString('en-US')} ${e.nova_name || 'Nova'}`; s.textContent = '$' + (cents / 100).toFixed(2); d.append(b, s); return d;
    }));
    box.hidden = false;
  }

  (async () => {
    let c; try { c = await (await fetch('config.json', { cache: 'no-store' })).json(); } catch { return; }
    // the old GitHub address after a move: only the downloads stay there, visitors go to the new one
    if (/\.github\.io$/.test(location.hostname) && /^https:\/\//.test(c.site || '') && new URL(c.site).hostname !== location.hostname) return location.replace(c.site + location.search + location.hash);
    const legal = c.legalReady === true;
    document.querySelectorAll('[data-legal]').forEach(x => { x.hidden = !legal; });
    ads(c.ads);
    if (legal) packs(c).catch(() => { /* the part stays hidden */ });
  })();
})();
