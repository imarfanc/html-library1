// stamps1's inks. This small file runs before the page is drawn and picks the first stamp's inks, so the
// page starts in the right color. app.js does the rest. Palettes live in data/inks.js.
'use strict';

const FIRST_INKS = Object.keys(INKS)[Math.floor(Math.random() * Object.keys(INKS).length)];
document.documentElement.style.setProperty('--sky', INKS[FIRST_INKS].sky);
document.documentElement.style.setProperty('--ink', INKS[FIRST_INKS].ink);
