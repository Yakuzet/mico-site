// The scroll story: the MICO takes a cartridge, opens up, the cartridge opens too, and the Expansion Pack plugs in.
// The model is js/mico3d.js + data/mico3d.bin, the same one as in the app. Without WebGL a still picture stays.
'use strict';
(() => {
  const canvas = document.getElementById('model');
  const story = document.getElementById('story');
  if (!canvas || !story) return;
  const still = document.getElementById('modelStill');
  const stage = story.querySelector('.stage');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let model = null;

  const CHIPS = [
    { id: 'chip_rom', n: 'ROM', s: 'up to 1 MB', c: '#ffc83d' },
    { id: 'chip_ram', n: 'CART RAM', s: 'up to 128 KB', c: '#3fd0ff' },
    { id: 'chip_battery', n: 'BATTERY', s: 'keeps your save', c: '#d9d4e6' },
    { id: 'chip_vram', n: 'VRAM', s: 'up to 64 KB', c: '#9b7bff' },
    { id: 'chip_speech', n: 'SPEECH', s: '41 phonemes', c: '#ff4596' },
    { id: 'chip_fx', n: '3D CHIP', s: 'triangles', c: '#ff9a3d' },
    { id: 'chip_res', n: 'RES EXP', s: '384 × 320', c: '#3fd0ff' },
    { id: 'chip_boost', n: 'CLOCK BOOSTER', s: '60 fps · 2 cores', c: '#2fe46c' },
  ];
  const chipList = document.getElementById('chipList');
  if (chipList) chipList.innerHTML = CHIPS.map(o => `<li style="--c:${o.c}">${o.n}<span>${o.s}</span></li>`).join('');
  const listItems = chipList ? [...chipList.children] : [];

  // ---------------------------------------------------------------- the timeline
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const seg = (p, a, b) => ease(clamp((p - a) / (b - a)));
  const lerp = (a, b, t) => a + (b - a) * t;
  // keyframes of the camera: [p, azimuth, elevation, distance (mm), target x, y, z, side (0 = centre, 1 = beside the caption)]
  const CAMK = [
    [0.00, -30, 13, 1000, 0, 0, 122, 0],
    [0.07, -30, 13, 1000, 0, 0, 122, 0],
    [0.14, -34, 20, 1060, 0, -60, 105, 1],
    [0.23, -22, 12, 960, 0, -20, 120, 1],
    [0.34, -16, 44, 960, 0, -60, 60, 1],
    [0.45, -4, 56, 560, 0, 15, 25, 1],
    [0.56, 14, 38, 560, 0, 15, 40, 1],
    [0.66, 0, 6, 560, 0, -250, 130, 1],
    [0.82, 0, 6, 560, 0, -250, 130, 1],
    [0.90, -30, 16, 1180, 40, -40, 105, 1],
    [1.00, -38, 18, 1130, 40, -50, 105, 1],
  ];
  function camAt(p) {
    let i = 0; while (i < CAMK.length - 2 && p > CAMK[i + 1][0]) i++;
    const a = CAMK[i], b = CAMK[i + 1], t = ease(clamp((p - a[0]) / (b[0] - a[0])));
    return a.slice(1).map((v, k) => lerp(v, b[k + 1], t));
  }

  let vw = innerWidth, vh = innerHeight, mobile = false, heroY = 0, heroK = 1, stillAt = 0;
  function measure() {
    vw = stage.clientWidth || innerWidth; vh = stage.clientHeight || innerHeight;
    mobile = innerWidth <= 820;
    // on the hero the console sits in the room under the text, as big as that room allows
    const cap = story.querySelector('.cap-hero');
    const below = cap.offsetTop + cap.offsetHeight + 12;
    const room = Math.max(vh - below - 12, vh * 0.3);
    heroK = Math.max(1, vh * 0.76 / room, vh * 0.72 / (vw * 0.92));
    heroY = 1 - 2 * (below + room / 2) / vh - 0.07;
    stillAt = below + room / 2;
    if (still) { still.style.top = `${below}px`; still.style.height = `${room}px`; }
  }

  const BACK = ['shell_back', 'rear_sockets', 'screws'], TOP = ['shell_front', 'bezel', 'picture_tube', 'badge', 'speaker'];
  const FRONT = ['control_panel', 'lamp', 'button_power', 'button_eject', 'slot_bay'];
  const BOARD = ['mb_cpu', 'mb_ram', 'mb_boot', 'mb_video', 'mb_screen_ram', 'mb_sound', 'mb_clock'];
  const PACK = ['pack', 'cooler', 'fan_left', 'fan_right', 'pack_cart_back', 'pack_cart_front'];
  const CART = ['cart_back', 'cart_front', 'cart_board', ...CHIPS.map(c => c.id)];
  const move = (m, x, y, z) => { const o = Float32Array.from(m); o[12] += x; o[13] += y; o[14] += z; return o; };

  let idle = 0;
  function pose(p) {
    const { parts, screen } = model;
    // 1) the cartridge goes in (0.10-0.21) and the console starts, 2) the shell opens (0.27-0.38), 3) the chips rise
    const drop = seg(p, 0.10, 0.20), up = seg(p, 0.27, 0.40) - seg(p, 0.80, 0.86), lift = seg(p, 0.45, 0.52) - seg(p, 0.55, 0.60);
    // 4) the cartridge comes forward and opens (0.58-0.76), 5) the console closes and the Pack plugs in (0.84-0.95)
    const out = seg(p, 0.57, 0.67), open = seg(p, 0.67, 0.74) - seg(p, 0.81, 0.85), gone = seg(p, 0.82, 0.87), dock = seg(p, 0.86, 0.95);
    const away = seg(p, 0.58, 0.66) - seg(p, 0.82, 0.88);        // the console steps back while the cartridge is in front
    for (const id in parts) {
      const q = parts[id];
      let x = 0, y = 0, z = 0; q.a = 1; q.glow = 0;
      if (BACK.includes(id)) y = 320 * up;
      if (TOP.includes(id)) z = 420 * up;
      if (BACK.includes(id) || TOP.includes(id)) q.a = 1 - clamp(up * 3 - 2);
      if (FRONT.includes(id)) y = -215 * up;
      const b = BOARD.indexOf(id);
      if (b >= 0) { z = lift * (22 + (b % 3) * 16); q.glow = 0.25 * seg(p, 0.36, 0.42) * (1 - out); }
      q.m = move(q.rest, x, y - 0, z - 700 * away);
    }
    const lit = clamp((p - 0.205) / 0.02) * (p < 0.30 ? 1 : 0) + (p < 0.095 ? 1 : 0) + clamp((p - 0.945) / 0.015);
    screen.on = lit; screen.pic = p > 0.8 ? 'pack' : 'game';
    parts.lamp.glow = lit > 0 ? 1.4 : 0;

    // the cartridge: seated -> in front of the slot -> standing in front of the camera, label forward
    const r = parts.cart_back.rest, seat = [r[12], r[13], r[14]];
    const pull = p < 0.3 ? (p < 0.095 ? 0 : 1 - drop) : 0;
    const t = out * Math.PI / 2, s = out * Math.PI, ct = Math.cos(t), st = Math.sin(t), cs = Math.cos(s), ss = Math.sin(s);
    // Ry(s) * Rx(t): stands up while it turns its title to the top
    const rot = [cs, 0, -ss, 0, ss * st, ct, cs * st, 0, ss * ct, -st, cs * ct, 0, 0, 0, 0, 1];
    const at = [lerp(seat[0], 0, out), lerp(seat[1] - 215 * up * (1 - out), -250, out) - 190 * pull, lerp(seat[2], 130, out) + 26 * pull - 480 * gone];
    const wide = mobile ? 66 : 74;
    CART.forEach(id => {
      const q = parts[id], front = id === 'cart_front', c = CHIPS.findIndex(o => o.id === id);
      const m = Float32Array.from(rot);
      let dx = front ? -wide * open : wide * open, dy = front ? -70 * Math.sin(open * Math.PI) - 10 * open : 0;
      q.a = gone > 0.98 ? 0 : 1;
      if (c >= 0) {
        // the first chip is in every cartridge; the others land one by one
        const land = c === 0 ? 1 : ease(clamp((p - 0.715 - c * 0.006) / 0.03));
        if (land < 0.02 || (c > 0 && p < 0.7)) q.a = 0;
        dy -= (1 - land) * 60;
        const on = land > 0.9 && p > 0.70 && p < 0.99;
        if (listItems[c]) listItems[c].classList.toggle('on', on);
      }
      m[12] = at[0] + dx; m[13] = at[1] + dy; m[14] = at[2];
      q.m = m;
    });

    // the Expansion Pack: comes in from the right, then into the slot
    PACK.forEach(id => {
      const q = parts[id], i = clamp((dock - 0.55) / 0.45), k = clamp(dock / 0.55), e = ease(k);
      q.a = dock > 0.001 ? 1 : 0;
      const m = Float32Array.from(q.rest).map((v, n) => n < 12 ? lerp(v, q.docked[n], e) : v);
      m[12] = lerp(q.rest[12] + 420, q.docked[12], e); m[13] = lerp(q.rest[13] - 60, q.docked[13] - 130, e) + 130 * ease(i); m[14] = lerp(q.rest[14], q.docked[14], e);
      q.m = m;
    });
  }

  function render(p) {
    if (model) {
      const [az, el, dist, x, y, z, side] = camAt(p);
      const wob = reduce ? 0 : Math.sin(idle) * 5 * (1 - seg(p, 0.02, 0.1)), hero = 1 - seg(p, 0.03, 0.13);
      pose(p);
      // the model gets the right side on a wide screen, and the room above the captions on a phone
      const fit = mobile ? Math.max(1.45, 1.25 * vh / vw) : Math.max(1, 1.9 * vh / vw);
      model.draw({ az: az + wob, el, t: [x, y, z], dist: dist * lerp(fit, heroK, hero), sx: mobile ? 0 : 0.42 * side, sy: lerp(mobile ? 0.36 : 0, heroY, hero) });
    }
    // captions
    for (const cap of caps) {
      const a = cap.a, b = cap.b, f = 0.02;
      const o = clamp(Math.min((p - a) / f + (a === 0 ? 1 : 0), (b - p) / f + (b >= 1 ? 1 : 0)));
      if (o !== cap.o) {
        cap.o = o;
        cap.el.style.opacity = o.toFixed(3);
        cap.el.style.transform = `translateY(${((1 - o) * (p < a + f ? 24 : -24)).toFixed(1)}px)`;
        cap.el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
      }
    }
    // without the model the picture still steps aside for the captions
    if (still && !model) { const k = seg(p, 0.03, 0.13); still.style.transform = `translate(calc(-50% + ${(mobile ? 0 : 0.21 * vw * k).toFixed(1)}px), ${(((mobile ? 0.32 : 0.5) * vh - stillAt) * k).toFixed(1)}px)`; }
    if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
  }

  const caps = [...story.querySelectorAll('.cap')].map(el => ({ el, a: +el.dataset.a, b: +el.dataset.b, o: -1 }));
  const bar = document.getElementById('progressBar');

  // ---------------------------------------------------------------- scroll loop (smoothed)
  let target = 0, cur = 0, running = false, visible = true;
  function readScroll() {
    const r = story.getBoundingClientRect();
    target = clamp(-r.top / ((r.height - vh) || 1));
  }
  let last = 0;
  function tick(now) {
    const dt = Math.min(250, last ? now - last : 16); last = now;
    const d = target - cur;
    // time-based easing: the same feel at 30, 60 or 120 frames a second
    cur = Math.abs(d) < 0.0004 || reduce ? target : cur + d * (1 - Math.exp(-dt / 110));
    if (cur < 0.1 && !reduce) idle += dt * 0.0007;
    render(cur);
    if (visible && (cur !== target || (model && cur < 0.1 && !reduce))) requestAnimationFrame(tick); else { running = false; last = 0; }
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(tick); } }
  addEventListener('scroll', () => { readScroll(); kick(); }, { passive: true });
  addEventListener('resize', () => { measure(); readScroll(); kick(); });
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(story);

  measure(); readScroll(); cur = target; render(cur); kick();
  canvas.addEventListener('webglcontextlost', () => { model = null; story.classList.remove('has-model'); kick(); });
  (window.Mico3D ? Mico3D.create(canvas, 'data/mico3d.bin') : Promise.reject(new Error('no model'))).then(m => {
    model = m; m.onchange = kick;
    m.picture('game', 'img/screen-kito.png'); m.picture('pack', 'img/screen-expansion.png');
    story.classList.add('has-model'); measure(); kick();
  }).catch(() => { /* the still picture stays */ });
  window.MicoScene = { render, get p() { return cur; } };
})();
