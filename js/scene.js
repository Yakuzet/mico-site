// The scroll story: a CSS 3D MICO console that takes itself apart as you scroll.
// No library: every part is a box of six divs. Each face is shaded from its real direction (DOMMatrix, the same
// maths the browser uses for the CSS transforms), so the light stays put while the console turns.
'use strict';
(() => {
  const camera = document.getElementById('camera');
  const story = document.getElementById('story');
  if (!camera || !story) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- building blocks
  const parts = [];       // { el, parent, tf, m, faces: [{ el, m }] }
  const FACE_TF = {
    front: (w, h, d) => `translateZ(${d / 2}px)`,
    back: (w, h, d) => `rotateY(180deg) translateZ(${d / 2}px)`,
    right: (w, h, d) => `rotateY(90deg) translateZ(${w / 2}px)`,
    left: (w, h, d) => `rotateY(-90deg) translateZ(${w / 2}px)`,
    top: (w, h, d) => `rotateX(90deg) translateZ(${h / 2}px)`,
    bottom: (w, h, d) => `rotateX(-90deg) translateZ(${h / 2}px)`,
  };
  const FACE_SIZE = { front: (w, h) => [w, h], back: (w, h) => [w, h], right: (w, h, d) => [d, h], left: (w, h, d) => [d, h], top: (w, h, d) => [w, d], bottom: (w, h, d) => [w, d] };

  function part(parent, cls = '') {
    const el = document.createElement('div');
    el.className = 'p3 ' + cls;
    (parent ? parent.el : camera).appendChild(el);
    const p = { el, parent, tf: '', m: new DOMMatrix(), faces: [] };
    parts.push(p);
    return p;
  }
  // a box w × h × d centred on its part; faces: { front: 'class' | {cls, html}, ... } (left out = no face)
  function box(parent, w, h, d, faces, cls = '') {
    const p = part(parent, cls);
    for (const [k, v] of Object.entries(faces)) {
      if (v === false) continue;
      const f = document.createElement('div');
      const spec = typeof v === 'string' ? { cls: v } : v;
      const [fw, fh] = FACE_SIZE[k](w, h, d);
      f.className = `f3 f-${k} ${spec.cls || ''}`;
      f.style.cssText = `width:${fw}px;height:${fh}px;margin:${-fh / 2}px 0 0 ${-fw / 2}px;transform:${FACE_TF[k](w, h, d)}`;
      if (spec.html) f.innerHTML = spec.html;
      p.el.appendChild(f);
      p.faces.push({ el: f, m: new DOMMatrix(FACE_TF[k](w, h, d)), lit: spec.lit !== false });
    }
    return p;
  }
  const all = (c) => ({ front: c, back: c, left: c, right: c, top: c, bottom: c });
  function set(p, tf, o) {
    if (tf !== p.tf) { p.tf = tf; p.el.style.transform = tf; p.m = new DOMMatrix(tf || 'none'); }
    if (o !== undefined && o !== p.o) { p.o = o; p.el.style.setProperty('--o', o.toFixed(3)); }
  }

  // ---------------------------------------------------------------- the console
  const W = 560, D = 360, BASE_H = 46, LID_H = 34;
  const consoleG = part(null, 'g-console');
  const shadow = part(consoleG, 'shadow');
  shadow.el.innerHTML = '<i></i>';
  set(shadow, `translateY(${BASE_H + 1}px) rotateX(90deg)`);

  const base = box(consoleG, W, BASE_H, D, {
    front: { cls: 'base-front', html: '<span class="port"></span><span class="port"></span><span class="led"></span><span class="btn-p">POWER</span><span class="btn-r">RESET</span>' },
    back: 'base', left: 'base base-side', right: 'base base-side', bottom: 'base-under',
  });
  set(base, `translateY(${BASE_H / 2}px)`);

  // the mainboard and its chips
  const BW = 528, BD = 332;
  const board = box(consoleG, BW, 6, BD, { top: { cls: 'pcb-top', html: '<span class="silk">MICO MAINBOARD · REV 6.0</span>' }, front: 'pcb-edge', back: 'pcb-edge', left: 'pcb-edge', right: 'pcb-edge' });
  set(board, 'translateY(-3px)');

  const boardChips = [];
  function chipTop(name, sub, color) { return `<b>${name}</b>${sub ? `<small>${sub}</small>` : ''}<i class="dot"></i>`; }
  function boardChip(name, sub, color, x, z, w, d, h = 10, extra = '') {
    const c = box(board, w, h, d, {
      top: { cls: `chip-top ${extra}`, html: chipTop(name, sub) },
      front: 'chip-side pins-x', back: 'chip-side pins-x', left: 'chip-side pins-z', right: 'chip-side pins-z',
    }, 'chip');
    c.el.style.setProperty('--c', color);
    c.x = x; c.z = z; c.h = h;
    boardChips.push(c);
    return c;
  }
  boardChip('CPU', '6502-style', '#ff4596', -150, 10, 118, 118, 12);
  boardChip('RAM', '1.5 KB', '#3fd0ff', -10, -18, 92, 52);
  boardChip('BOOT ROM', 'license check', '#ffc83d', -10, 54, 92, 50);
  boardChip('VIDEO', 'tiles · sprites', '#3fd0ff', 146, 10, 130, 118, 12);
  boardChip('SOUND', '5 channels', '#ff9a3d', -176, 122, 104, 46);
  boardChip('SCREEN RAM', 'names + attributes', '#9b7bff', 140, 124, 120, 42);
  const xtal = boardChip('369 kHz', '', '#d9d4e6', -8, 122, 74, 26, 9, 'xtal');
  const slot = box(board, 268, 18, 34, {
    top: 'slot-top', front: 'slot-front', back: 'slot-side', left: 'slot-side', right: 'slot-side',
  });
  slot.x = 0; slot.z = -112; slot.h = 18;

  // the lid (no bottom face: it is never seen and would fight with the board)
  const lid = box(consoleG, W, LID_H, D, {
    top: { cls: 'lid-top', html: '<span class="slot-hole"></span><span class="logo" data-h="26"></span><span class="vents"></span><span class="lid-word">8-BIT FANTASY CONSOLE</span>' },
    front: { cls: 'lid-front', html: '<span class="lid-line"></span>' }, back: 'lid', left: 'lid lid-side', right: 'lid lid-side',
  });

  // ---------------------------------------------------------------- the cartridge
  const CW = 240, CH = 172, CD = 34, SH = 12;
  const cart = part(null, 'g-cart');
  const shellBack = box(cart, CW, CH, SH, all('shell'), 'shell-g');
  shellBack.faces.forEach(f => { if (f.el.classList.contains('f-back')) f.el.classList.add('shell-back'); });
  const pcb = box(cart, CW - 14, CH - 10, 4, { front: { cls: 'cart-pcb', html: '<span class="contacts"></span>' }, back: 'pcb-edge', top: 'pcb-edge', bottom: 'pcb-edge', left: 'pcb-edge', right: 'pcb-edge' });
  const shellFront = box(cart, CW, CH, SH, {
    front: { cls: 'shell shell-front', html: '<span class="label"><img src="img/games/showcase-label.png" alt=""></span><span class="grip"></span>' },
    back: 'shell', left: 'shell shell-side', right: 'shell shell-side', top: 'shell shell-top', bottom: 'shell',
  }, 'shell-g');

  const CHIPS = [
    { n: 'ROM', s: 'up to 1 MB', c: '#ffc83d', x: -40, y: -48, w: 132, h: 40 },
    { n: 'CR2032', s: 'battery', c: '#d9d4e6', x: 76, y: -48, w: 54, h: 54, round: true },
    { n: 'CART RAM', s: 'up to 128 KB', c: '#3fd0ff', x: -74, y: 4, w: 68, h: 36 },
    { n: 'VRAM', s: 'up to 64 KB', c: '#9b7bff', x: 0, y: 4, w: 68, h: 36 },
    { n: 'SPEECH', s: '41 phonemes', c: '#ff4596', x: 74, y: 4, w: 68, h: 36 },
    { n: '3D CHIP', s: 'triangles', c: '#ff9a3d', x: -74, y: 44, w: 68, h: 32 },
    { n: 'RES EXP', s: '384 × 320', c: '#3fd0ff', x: 0, y: 44, w: 68, h: 32 },
    { n: 'BOOSTER', s: '60 fps · 2 cores', c: '#2fe46c', x: 74, y: 44, w: 68, h: 32 },
  ];
  const cartChips = CHIPS.map(o => {
    const t = 8;
    const c = box(pcb, o.w, o.h, t, {
      front: { cls: `chip-top ${o.round ? 'round' : ''}`, html: chipTop(o.n, o.s) },
      top: o.round ? false : 'chip-side pins-x', bottom: o.round ? false : 'chip-side pins-x', left: o.round ? false : 'chip-side pins-z2', right: o.round ? false : 'chip-side pins-z2',
    }, 'chip');
    c.el.style.setProperty('--c', o.c);
    Object.assign(c, o);
    return c;
  });
  const chipList = document.getElementById('chipList');
  if (chipList) chipList.innerHTML = CHIPS.filter(o => !o.round).map(o => `<li style="--c:${o.c}">${o.n === 'BOOSTER' ? 'CLOCK BOOSTER' : o.n}<span>${o.s}</span></li>`).join('');
  const listItems = chipList ? [...chipList.children] : [];

  window.MicoLogo && MicoLogo.mount(camera);

  // ---------------------------------------------------------------- lighting
  const LIGHT = (() => { const v = [-0.45, -0.8, 0.55]; const n = Math.hypot(...v); return v.map(x => x / n); })();
  let CAM = new DOMMatrix();
  function light() {
    // parts are made parents first, so one pass in order gives every world matrix
    for (const p of parts) {
      const wm = p.wm = (p.parent ? p.parent.wm : CAM).multiply(p.m);
      for (const f of p.faces) {
        if (!f.lit) continue;
        const m = wm.multiply(f.m);
        // the face's normal is its local +z
        const nx = m.m31, ny = m.m32, nz = m.m33;
        const len = Math.hypot(nx, ny, nz) || 1;
        const dot = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / len;
        const dark = 0.62 - 0.62 * Math.max(0, dot);   // 0 = full light, .62 = in shade
        const v = dark.toFixed(2);
        if (v !== f.v) { f.v = v; f.el.style.setProperty('--d', v); }
      }
    }
  }

  // ---------------------------------------------------------------- the timeline
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const seg = (p, a, b) => ease(clamp((p - a) / (b - a)));
  const lerp = (a, b, t) => a + (b - a) * t;
  // keyframes of the camera: [p, rotX, rotY, scale, shiftX (fraction of the free side), shiftY]
  const CAMK = [
    [0.00, -24, -32, 0.92, 0.00, 0.20],
    [0.09, -24, -32, 0.92, 0.00, 0.20],
    [0.20, -26, -22, 1.00, 1.00, 0.04],
    [0.33, -42, -14, 1.05, 1.00, 0.06],
    [0.47, -50, -6, 1.10, 1.00, 0.06],
    [0.62, -48, 10, 1.08, 1.00, 0.08],
    [0.72, -16, -26, 1.45, 1.00, -0.02],
    [0.86, -10, -38, 1.55, 1.00, -0.03],
    [1.00, -12, -30, 1.55, 1.00, -0.03],
  ];
  function camAt(p) {
    let i = 0; while (i < CAMK.length - 2 && p > CAMK[i + 1][0]) i++;
    const a = CAMK[i], b = CAMK[i + 1], t = ease(clamp((p - a[0]) / (b[0] - a[0])));
    return a.slice(1).map((v, k) => lerp(v, b[k + 1], t));
  }

  let vw = innerWidth, vh = innerHeight, unit = 1, sideShift = 0, mobile = false;
  function measure() {
    vw = innerWidth; vh = story.querySelector('.stage').clientHeight || innerHeight;
    mobile = vw < 820;
    // the console is 560 wide: fit it to the room the captions leave
    const room = mobile ? Math.min(vw * 0.95, vh * 0.8) : Math.min(vw * 0.52, vh * 1.05);
    unit = clamp(room / 720, 0.42, 1.25);
    sideShift = mobile ? 0 : vw * 0.2;
    // on the hero the console sits in the room under the buttons, as big as that room allows
    const cta = story.querySelector('.cap-hero .cta');
    const below = cta ? cta.getBoundingClientRect().bottom - story.querySelector('.stage').getBoundingClientRect().top + 24 : vh * 0.6;
    const space = Math.max(vh - below, vh * 0.28);
    heroUnit = Math.min(unit, space / 380);
    heroTy = below + space * 0.42 - vh * (mobile ? 0.40 : 0.55);
  }
  let heroUnit = 1, heroTy = 0;

  let idle = 0;
  function render(p) {
    const [cx, cy, sc, sx, sy] = camAt(p);
    const wob = reduce ? 0 : Math.sin(idle) * 6 * (1 - seg(p, 0.02, 0.1));
    const cartStage = seg(p, 0.62, 0.74);
    const hero = 1 - seg(p, 0.03, 0.14);
    const tx = sx * sideShift;
    const ty = lerp(mobile ? (sy - 0.13 + 0.12 * cartStage) * vh : sy * vh, heroTy, hero);
    const k = lerp((mobile ? sc * (1 + 0.3 * cartStage) : sc) * unit, sc * heroUnit, hero);
    const camTf = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${k.toFixed(4)}) rotateX(${cx.toFixed(2)}deg) rotateY(${(cy + wob).toFixed(2)}deg)`;
    const camChanged = camTf !== camera.style.transform;
    if (camChanged) { camera.style.transform = camTf; CAM = new DOMMatrix(`rotateX(${cx}deg) rotateY(${cy + wob}deg)`); }

    // 1) the cartridge drops into the slot (0.10-0.22), 2) the lid lifts and goes (0.26-0.46)
    const drop = seg(p, 0.10, 0.22);
    const lidUp = seg(p, 0.26, 0.44);
    const lidGo = seg(p, 0.38, 0.47);
    set(lid, `translate3d(${lerp(0, 40, lidUp)}px,${lerp(-LID_H / 2, -360, lidUp)}px,${lerp(0, -60, lidUp)}px) rotateX(${lerp(0, 18, lidUp)}deg) rotateZ(${lerp(0, -6, lidUp)}deg)`, 1 - lidGo);

    // 3) the board's chips rise and settle (0.48-0.66): an exploded view
    const lift = seg(p, 0.47, 0.56) - seg(p, 0.60, 0.68);
    boardChips.forEach((c, i) => {
      const up = lift * (64 + (i % 3) * 34);
      set(c, `translate3d(${c.x}px,${-3 - c.h / 2 - up}px,${c.z}px)`);
      c.el.classList.toggle('lit', p > 0.30 && p < 0.68);
    });
    set(slot, `translate3d(0,${-3 - slot.h / 2 - lift * 40}px,${slot.z}px)`);
    set(board, `translateY(${-3 - lift * 14}px)`);

    // 4) the cartridge comes out and opens (0.64-0.90); the console steps back
    const out = seg(p, 0.63, 0.73);
    const open = seg(p, 0.72, 0.82);
    const fan = clamp((p - 0.76) / 0.14);
    const step = seg(p, 0.62, 0.72);
    set(consoleG, `translate3d(0,${lerp(0, 330, step)}px,${lerp(0, -120, step)}px) scale(${lerp(1, 0.8, step)})`, lerp(1, 0.12, step));
    const yIn = -3 - 18 - CH / 2 + 8;                 // seated in the slot connector
    const cy0 = lerp(-1300, yIn, drop);
    const cyOut = lerp(cy0, -70, out);
    set(cart, `translate3d(0,${cyOut.toFixed(1)}px,${lerp(-112, 40, out).toFixed(1)}px) rotateY(${lerp(0, 0, out)}deg)`, 1);
    cart.el.style.visibility = p > 0.04 ? '' : 'hidden';
    set(shellFront, `translate3d(${lerp(0, -60, open)}px,${lerp(0, -70, open)}px,${lerp(CD / 2 - SH / 2, 260, open)}px) rotateX(${lerp(0, -24, open)}deg) rotateY(${lerp(0, -18, open)}deg)`, clamp(1 - open * 1.25));
    set(shellBack, `translate3d(0,0,${lerp(-(CD / 2 - SH / 2), -110, open)}px)`, lerp(1, 0.55, open));
    set(pcb, `translateZ(0)`);
    cartChips.forEach((c, i) => {
      const t = ease(clamp((fan - i * 0.075) / 0.4));
      set(c, `translate3d(${c.x}px,${c.y}px,${(2 + 4 + t * (34 + (i % 3) * 18)).toFixed(1)}px)`);
      const on = t > 0.6 && p < 0.99;
      c.el.classList.toggle('lit', on);
      if (listItems.length) { const li = listItems[i - (i > 1 ? 1 : 0)]; if (li && !c.round) li.classList.toggle('on', on); }
    });

    light();

    // captions
    for (const cap of caps) {
      const a = cap.a, b = cap.b, f = 0.025;
      const o = clamp(Math.min((p - a) / f + (a === 0 ? 1 : 0), (b - p) / f));
      if (o !== cap.o) {
        cap.o = o;
        cap.el.style.opacity = o.toFixed(3);
        cap.el.style.transform = `translateY(${((1 - o) * (p < a + f ? 24 : -24)).toFixed(1)}px)`;
        cap.el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
      }
    }
    if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
  }

  const caps = [...story.querySelectorAll('.cap')].map(el => ({ el, a: +el.dataset.a, b: +el.dataset.b, o: -1 }));
  const bar = document.getElementById('progressBar');

  // ---------------------------------------------------------------- scroll loop (smoothed)
  let target = 0, cur = 0, running = false, visible = true;
  function readScroll() {
    const r = story.getBoundingClientRect();
    const span = r.height - vh;
    target = clamp(-r.top / (span || 1));
  }
  let last = 0;
  function tick(now) {
    const dt = Math.min(250, last ? now - last : 16); last = now;
    const d = target - cur;
    // time-based easing: the same feel at 30, 60 or 120 frames a second
    cur = Math.abs(d) < 0.0004 || reduce ? target : cur + d * (1 - Math.exp(-dt / 110));
    if (cur < 0.1 && !reduce) idle += dt * 0.0007;
    render(cur);
    if (visible && (cur !== target || (cur < 0.1 && !reduce))) requestAnimationFrame(tick); else { running = false; last = 0; }
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(tick); } }
  addEventListener('scroll', () => { readScroll(); kick(); }, { passive: true });
  addEventListener('resize', () => { measure(); readScroll(); camera.style.transform = ''; kick(); });
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(story);

  measure(); readScroll(); cur = target; render(cur); kick();
  window.MicoScene = { render, get p() { return cur; } };
})();
