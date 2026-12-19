# The MICO website

MICO is a fantasy console: an honest 8-bit machine with 1.5 KB of RAM, and cartridges that bring a 3D chip,
a voice, a bigger screen and a second core. This is its website: https://yakuzet.github.io/mico-site/

- Static HTML, CSS and JavaScript. No build step, no libraries, no web fonts.
- The console on the front page is CSS 3D: every part is a box of six divs, shaded from its real direction
  as it turns (`js/scene.js`).
- Log in and sign up use MICO accounts (Supabase Auth) with the project's public anon key (`config.json`).
  Micoin and console licenses change only inside the server's own functions (`me`, `redeem_code`,
  `buy_license`).
- Micoin is MICO's own coin. It is not real money, and the prices are not real.

The app and the SDK: https://github.com/Yakuzet/mico
