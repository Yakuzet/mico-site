// The MICO in 3D: reads data/mico3d.bin (the same model the app shows) and draws it with plain WebGL. No library.
// The file is gzip: a JSON list of parts (millimetres, z up, the front looks towards -y), then their triangles.
'use strict';
window.Mico3D = (() => {
  const VS = `attribute vec3 p; attribute vec3 n; attribute vec2 t; uniform mat4 vp, m; uniform vec3 lo, sp; varying vec3 vn; varying vec2 vt;
    void main() { vn = mat3(m) * n; vt = t; gl_Position = vp * m * vec4(lo + p * sp, 1.); }`;
  const FS = `precision mediump float; varying vec3 vn; varying vec2 vt; uniform vec3 color, glow; uniform float a, tex; uniform sampler2D pic;
    void main() {
      if (tex > .5) { gl_FragColor = vec4(texture2D(pic, vt).rgb * glow, 1.) * a; return; }
      vec3 n = normalize(vn);
      float l = .455 + .57 * max(0., dot(n, vec3(-.445, -.596, .667))) + .18 * max(0., dot(n, vec3(.883, -.331, .331))) + .29 * max(0., dot(n, vec3(.207, .83, .518)));
      gl_FragColor = vec4(color * l + glow, 1.) * a;
    }`;

  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);

  async function load(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error('no model');
    const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n = new DataView(b).getUint32(0, true);
    return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), b, at: 4 + n };
  }

  async function create(canvas, url) {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl || typeof DecompressionStream === 'undefined') throw new Error('no WebGL');
    const { head, b, at } = await load(url);
    const pr = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(pr, sh); }
    ['p', 'n', 't'].forEach((a, i) => gl.bindAttribLocation(pr, i, a));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('no shader');
    gl.useProgram(pr);
    const u = {}; for (const k of ['vp', 'm', 'lo', 'sp', 'color', 'glow', 'a', 'tex', 'pic']) u[k] = gl.getUniformLocation(pr, k);
    const buf = (t, d) => { const o = gl.createBuffer(); gl.bindBuffer(t, o); gl.bufferData(t, d, gl.STATIC_DRAW); return o; };
    const parts = {};
    for (const p of head.parts) parts[p.id] = {
      id: p.id, rest: p.m, docked: p.d, lo: p.lo, sp: p.sp, m: p.m, a: 1, glow: 0,
      g: p.g.map(g => ({ c: hex(g.c), n: g.ni, v: buf(gl.ARRAY_BUFFER, new Uint8Array(b, at + g.v, g.nv * 10)), i: buf(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(b, at + g.i, g.ni * 2)) })),
    };
    // the picture on the curved glass
    const { nx, nz, p: sp } = head.screen, sv = [], si = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i; sv.push(sp[k * 3], sp[k * 3 + 1], sp[k * 3 + 2], i / nx, j / nz);
      if (i < nx && j < nz) si.push(k, k + nx + 1, k + nx + 2, k, k + nx + 2, k + 1);
    }
    const screen = { v: buf(gl.ARRAY_BUFFER, new Float32Array(sv)), i: buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(si)), n: si.length, on: 0, pic: null };
    const pics = {};
    function picture(name, src) {
      const img = new Image();
      img.onload = () => {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        pics[name] = t; api.onchange && api.onchange();
      };
      img.src = src;
    }

    // cam: { az, el, dist, t: [x, y, z], sx, sy }: degrees, millimetres, sx/sy move the picture (-1..1 = half a canvas)
    function draw(cam) {
      const w = canvas.clientWidth, h = canvas.clientHeight, q = Math.min(devicePixelRatio || 1, 2);
      const W = Math.round(w * q), H = Math.round(h * q);
      if (!W || !H) return;
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
      const a = cam.az * Math.PI / 180, e = cam.el * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(e), se = Math.sin(e);
      const R = [ca, sa, 0], F = [-sa * ce, ca * ce, -se], U = [-sa * se, ca * se, ce];
      const P = cam.t.map((x, i) => x - F[i] * cam.dist), dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
      const view = [R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, -dot(R, P), -dot(U, P), dot(F, P), 1];
      const f = 1 / Math.tan(.26), N = 40, Z = 7000;
      const proj = [f * h / w, 0, 0, 0, 0, f, 0, 0, -(cam.sx || 0), -(cam.sy || 0), (Z + N) / (N - Z), -1, 0, 0, 2 * Z * N / (N - Z), 0];
      gl.uniformMatrix4fv(u.vp, false, mul(proj, view));
      gl.enableVertexAttribArray(0);
      const pass = p => {
        gl.uniformMatrix4fv(u.m, false, p.m); gl.uniform3fv(u.lo, p.lo); gl.uniform3fv(u.sp, p.sp); gl.uniform1f(u.a, p.a);
        for (const g of p.g) {
          gl.uniform3fv(u.color, g.c); gl.uniform3f(u.glow, g.c[0] * p.glow, g.c[1] * p.glow, g.c[2] * p.glow);
          gl.bindBuffer(gl.ARRAY_BUFFER, g.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.i);
          gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 10, 0); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 10, 6);
          gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0);
        }
      };
      gl.enableVertexAttribArray(1); gl.disableVertexAttribArray(2); gl.uniform1f(u.tex, 0); gl.disable(gl.BLEND);
      const all = Object.values(parts).filter(p => p.a > .004);
      for (const p of all) if (p.a > .996) pass(p);
      const tube = parts.picture_tube;
      if (screen.on > 0 && pics[screen.pic] && tube.a > .996) {
        gl.uniform1f(u.tex, 1); gl.uniform1f(u.a, 1); gl.uniform3f(u.glow, screen.on, screen.on, screen.on);
        gl.uniformMatrix4fv(u.m, false, tube.m); gl.uniform3f(u.lo, 0, 0, 0); gl.uniform3f(u.sp, 1, 1, 1);
        gl.bindTexture(gl.TEXTURE_2D, pics[screen.pic]); gl.disableVertexAttribArray(1); gl.enableVertexAttribArray(2);
        gl.bindBuffer(gl.ARRAY_BUFFER, screen.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, screen.i);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 20, 12);
        gl.disable(gl.CULL_FACE); gl.drawElements(gl.TRIANGLES, screen.n, gl.UNSIGNED_SHORT, 0); gl.enable(gl.CULL_FACE);
        gl.uniform1f(u.tex, 0); gl.enableVertexAttribArray(1); gl.disableVertexAttribArray(2);
      }
      const soft = all.filter(p => p.a <= .996);
      if (soft.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); soft.forEach(pass); }
    }
    const api = { parts, screen, picture, draw, mul, onchange: null };
    return api;
  }
  return { create };
})();
