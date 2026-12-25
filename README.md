# The MICO website

MICO is a fantasy console: an honest 8-bit machine with 1.5 KB of RAM, and cartridges that bring a 3D chip,
a voice, a bigger screen and a second core. This is its website.

- Static HTML, CSS and JavaScript. No build step, no libraries, no web fonts.
- The console on the front page is the MICO's 3D model (`data/mico3d.bin`, the same file as in the app), drawn
  with plain WebGL (`js/mico3d.js`) and moved by the scroll (`js/scene.js`). `img/console.webp` stands in for it
  while it loads and where there is no WebGL.
- Log in and sign up use MICO accounts (Supabase Auth) with the project's public anon key (`config.json`).
  Micoin and console licenses change only inside the server's own functions (`me`, `redeem_code`,
  `buy_license`).
- Micoin is MICO's own coin: players earn it by playing. Licenses and games cost Micoin.
- `pay.html` is the payment page the app opens; it stays "not open yet" while `config.json` has no payment token.

The app and the SDK: https://github.com/Yakuzet/mico
