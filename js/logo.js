// The MICO pixel logo (the app's Shell/MicoLogo.cs glyphs and colour ramps), drawn as crisp SVG.
'use strict';
window.MicoLogo = (() => {
  const L = {
    M: ['11000000011', '11100000111', '11110001111', '11011011011', '11001110011', '11000100011', '11000000011', '11000000011', '11000000011'],
    I: ['111111', '001100', '001100', '001100', '001100', '001100', '001100', '001100', '111111'],
    C: ['001111110', '011111111', '111000011', '110000000', '110000000', '110000000', '111000011', '011111111', '001111110'],
    O: ['001111100', '011111110', '111000111', '110000011', '110000011', '110000011', '111000111', '011111110', '001111100'],
  };
  const RAMPS = {
    rainbow: { M: ['#ffe0f0', '#ff8cc4', '#ff4596', '#e0206f', '#a8104f'], I: ['#fff6c0', '#ffdf55', '#ffb21e', '#f08800', '#b35a00'],
      C: ['#ddffd6', '#82ff90', '#2fe46c', '#14a64e', '#0a6e36'], O: ['#d8f6ff', '#74dcff', '#2fa8ff', '#1a6fe0', '#1444a6'] },
    gold: ['#fff4c2', '#ffd966', '#f2b630', '#c98a12', '#8a5a06'],
    grey: ['#f2f2f2', '#c8c8cc', '#a0a0a6', '#76767c', '#4c4c52'],
  };
  function svg(look = 'rainbow', shadow = true) {
    let x0 = 0, rects = '', sh = '';
    for (const ch of 'MICO') {
      const rows = L[ch];
      const ramp = look === 'rainbow' ? RAMPS.rainbow[ch] : RAMPS[look];
      rows.forEach((r, y) => {
        const col = ramp[Math.min(4, Math.floor(y * 5 / 9))];
        for (let x = 0; x < r.length; x++) if (r[x] === '1') {
          let w = 1; while (r[x + w] === '1') w++;
          rects += `<rect x="${x0 + x}" y="${y}" width="${w}" height="1" fill="${col}"/>`;
          if (shadow) sh += `<rect x="${x0 + x}" y="${y + 0.6}" width="${w}" height="1"/>`;
          x += w - 1;
        }
      });
      x0 += rows[0].length + 2;
    }
    const W = x0 - 2;
    return `<svg viewBox="0 0 ${W} 10" shape-rendering="crispEdges" role="img" aria-label="MICO"><g fill="rgba(0,0,0,.45)">${sh}</g>${rects}</svg>`;
  }
  function mount(root = document) {
    for (const el of root.querySelectorAll('.logo')) {
      if (el.dataset.done) continue;
      el.innerHTML = svg(el.dataset.look || 'rainbow');
      el.style.height = (el.dataset.h || 20) + 'px';
      el.dataset.done = '1';
    }
  }
  return { svg, mount };
})();
