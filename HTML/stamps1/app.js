// stamps1. A stamp is a small record: { seed, country, price, scene, inks, mark }. The same record
// always draws the same stamp, so the album keeps records and no pictures.
'use strict';

const KEY = 'html-library1.stamps1';
const FULL = 24; // stamps the album holds
const $ = (id) => document.getElementById(id);

const FONTS = [
  'Futura, sans-serif',
  'Rockwell, serif',
  'Optima, sans-serif',
  'Didot, serif',
  "'Gill Sans', sans-serif",
];
const PAPER = '#fbf8ef';

// The stamp is 300 by 372; its picture is 244 by 250.
const W = 300;
const H = 372;
const PW = 244;
const PH = 250;

/** Random numbers that come out the same for the same seed. */
function dice(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    between: (lo, hi) => lo + next() * (hi - lo),
    whole: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
  };
}

const f = (n) => n.toFixed(1);
const circle = (x, y, r, fill) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}"/>`;
const shape = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const strokes = (d, color, width = 1.5) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;

/** Rows of little waves from y down to the bottom of the picture. */
function waves(r, y, c) {
  let d = '';
  for (let row = y + 12; row < PH; row += 13)
    for (let x = r.between(-30, 0); x < PW; x += r.between(34, 60)) d += `M${f(x)} ${row}q6 -5 12 0t12 0`;
  return `<rect y="${y}" width="${PW}" height="${PH - y}" fill="${c.near}"/>${strokes(d, c.sky)}`;
}

/** Short level lines across the sky, like an engraving. */
function engraved(r, y, c) {
  let d = '';
  for (let row = 8; row < y; row += 7) d += `M${f(r.between(0, 60))} ${row}H${f(r.between(120, PW))}`;
  return `<g opacity=".45">${strokes(d, PAPER, 1)}</g>`;
}

const SCENES = {
  Mountains(r, c) {
    let out = engraved(r, 130, c) + circle(r.between(50, 194), r.between(44, 80), r.between(20, 32), c.pop);
    for (const [base, color, snow] of [
      [150, c.far, 1],
      [205, c.near, 1],
      [240, c.ink, 0],
    ]) {
      let d = `M-40 ${PH}`;
      let caps = '';
      for (let x = r.between(-40, -5); x < PW + 60;) {
        const half = r.between(34, 62);
        const top = base - half * r.between(0.9, 1.5);
        const peak = x + half;
        d += `L${f(x)} ${base}L${f(peak)} ${f(top)}`;
        if (snow) {
          const k = 0.26;
          const drop = (base - top) * k;
          caps += `M${f(peak)} ${f(top)}L${f(peak + half * k)} ${f(top + drop)}L${f(peak + half * 0.08)} ${f(top + drop * 0.7)}L${f(peak - half * 0.06)} ${f(top + drop * 1.15)}L${f(peak - half * k)} ${f(top + drop)}Z`;
        }
        x += half * 2;
        d += `L${f(x)} ${base}`;
      }
      out += shape(`${d}L${PW + 80} ${PH}Z`, color) + shape(caps, PAPER);
    }
    return out;
  },
  Lighthouse(r, c) {
    const x = r.between(80, 164);
    const top = r.between(54, 78);
    const sea = 192;
    let out = engraved(r, sea, c);
    out += `<g opacity=".75">${shape(`M${f(x)} ${f(top)}L-20 ${f(top - 34)}V${f(top + 30)}ZM${f(x)} ${f(top)}L${PW + 20} ${f(top - 34)}V${f(top + 30)}Z`, PAPER)}</g>`;
    out += waves(r, sea, c) + shape(`M${f(x - 72)} 214Q${f(x - 46)} 176 ${f(x)} 178T${f(x + 78)} 214Z`, c.ink);
    const wide = (y) => 13 + ((y - top) / (182 - top)) * 10;
    const bands = r.whole(4, 6);
    const step = (182 - top - 14) / bands;
    for (let i = 0; i < bands; i++) {
      const a = top + 14 + i * step;
      const b = a + step + 0.5;
      out += shape(
        `M${f(x - wide(a))} ${f(a)}H${f(x + wide(a))}L${f(x + wide(b))} ${f(b)}H${f(x - wide(b))}Z`,
        i % 2 ? PAPER : c.pop,
      );
    }
    out += `<rect x="${f(x - 10)}" y="${f(top - 8)}" width="20" height="20" fill="${PAPER}"/>${circle(x, top + 1, 6, c.pop)}`;
    out += shape(
      `M${f(x - 17)} ${f(top + 11)}h34v5h-34ZM${f(x - 14)} ${f(top - 7)}L${f(x)} ${f(top - 22)}L${f(x + 14)} ${f(top - 7)}Z`,
      c.ink,
    );
    return out;
  },
  'Sailing ship'(r, c) {
    const x = PW / 2 + r.between(-14, 14);
    let out = engraved(r, 190, c) + circle(r.pick([46, 200]), r.between(44, 66), r.between(17, 26), c.pop);
    const masts = r.whole(2, 3);
    const gap = 110 / masts;
    for (let i = 0; i < masts; i++) {
      const m = x + (i - (masts - 1) / 2) * gap;
      const tall = 120 + (i === 1 ? 18 : 0) + r.between(-8, 8);
      out += strokes(`M${f(m)} 186V${f(182 - tall)}`, c.ink, 3.5);
      const sails = 3;
      for (let s = 0; s < sails; s++) {
        const half = (gap / 2 - 1) * (0.62 + s * 0.17);
        const y = 190 - tall + s * ((tall - 22) / sails);
        const h = (tall - 34) / sails;
        out += shape(
          `M${f(m - half)} ${f(y)}H${f(m + half)}Q${f(m + half + 9)} ${f(y + h / 2)} ${f(m + half)} ${f(y + h)}H${f(m - half)}Q${f(m - half + 9)} ${f(y + h / 2)} ${f(m - half)} ${f(y)}Z`,
          s === 1 ? PAPER : c.far,
        );
      }
      out += shape(`M${f(m)} ${f(182 - tall)}l20 6l-20 6Z`, c.pop);
    }
    out += shape(`M${f(x - 82)} 178L${f(x + 74)} 178L${f(x + 96)} 168L${f(x + 62)} 212H${f(x - 62)}Z`, c.ink);
    return out + strokes(`M${f(x - 72)} 188H${f(x + 72)}`, c.pop, 3) + waves(r, 204, c);
  },
  Flower(r, c) {
    const x = PW / 2;
    const y = r.between(94, 108);
    const petals = r.whole(6, 13);
    const long = r.between(50, 66);
    const fat = Math.min(26, 190 / petals);
    let out = `<rect width="${PW}" height="${PH}" fill="${r.pick([c.sky, c.near])}"/>`;
    out += strokes(`M${x} ${f(y)}Q${f(x + r.between(-24, 24))} 190 ${x} ${PH}`, c.ink, 5);
    for (const side of [-1, 1]) {
      const at = r.between(188, 222);
      out += shape(
        `M${x} ${f(at + 22)}Q${x + side * 22} ${f(at - 30)} ${x + side * 84} ${f(at - 26)}Q${x + side * 66} ${f(at + 20)} ${x} ${f(at + 22)}Z`,
        c.far,
      );
      out += strokes(`M${x} ${f(at + 22)}Q${x + side * 34} ${f(at - 4)} ${x + side * 70} ${f(at - 20)}`, c.ink);
    }
    for (const [size, color, turn] of [
      [1, c.pop, 0],
      [0.66, PAPER, 0.5],
    ])
      for (let i = 0; i < petals; i++)
        out += `<ellipse cx="${x}" cy="${f(y - long * size * 0.62)}" rx="${f(fat * size)}" ry="${f(long * size * 0.62)}" fill="${color}" stroke="${c.ink}" stroke-width="1.2" transform="rotate(${f(((i + turn) / petals) * 360)} ${x} ${f(y)})"/>`;
    out += circle(x, y, 15, c.ink);
    for (let i = 0; i < 12; i++)
      out += circle(x + Math.cos(i * 2.4) * Math.sqrt(i) * 3.3, y + Math.sin(i * 2.4) * Math.sqrt(i) * 3.3, 1.5, c.sky);
    return out;
  },
  Fish(r, c) {
    const x = PW / 2 - 12;
    const y = r.between(112, 136);
    const long = r.between(72, 84);
    const deep = r.between(34, 52);
    let out = waves(r, -6, c);
    for (let i = 0; i < 5; i++) {
      const w = r.between(0, PW);
      out += strokes(`M${f(w)} ${PH}q${f(r.between(-24, 24))} -30 0 -${f(r.between(44, 74))}`, c.far, 6);
    }
    out += shape(`M${f(x + long - 14)} ${f(y)}l46 -${f(deep * 0.8)}q-14 ${f(deep * 0.8)} 0 ${f(deep * 1.6)}Z`, c.pop);
    out += shape(`M${f(x - 20)} ${f(y - deep * 0.7)}q26 -38 62 -12l-12 24Z`, c.pop);
    const body = `M${f(x - long)} ${f(y)}Q${f(x - 20)} ${f(y - deep * 1.9)} ${f(x + long)} ${f(y)}Q${f(x - 20)} ${f(y + deep * 1.9)} ${f(x - long)} ${f(y)}Z`;
    out += shape(body, c.sky);
    let scales = '';
    for (let col = 0; col < 6; col++) {
      const sx = x - 24 + col * 14;
      const room = deep * 0.82 * (1 - Math.abs(sx + 8 - x) / long);
      for (let sy = -room; sy <= room; sy += 11) scales += `M${f(sx)} ${f(y + sy - 5)}q9 5 0 10`;
    }
    out +=
      strokes(scales, c.near) +
      strokes(`M${f(x - 38)} ${f(y - deep * 0.62)}q16 ${f(deep * 0.62)} 0 ${f(deep * 1.24)}`, c.near, 2.5);
    out += circle(x - long * 0.64, y - 7, 6.5, PAPER) + circle(x - long * 0.64, y - 7, 3.2, c.ink);
    for (let i = 0; i < 4; i++)
      out += `<circle cx="${f(x - long - 8 - i * 3)}" cy="${f(y - 18 - i * 19)}" r="${f(r.between(2.5, 6))}" fill="none" stroke="${PAPER}" stroke-width="1.8"/>`;
    return out;
  },
  Balloon(r, c) {
    const x = r.between(94, 150);
    const y = r.between(78, 92);
    const R = r.between(52, 60);
    let out = engraved(r, 200, c);
    const cloud = (cx, cy, s) =>
      circle(cx, cy, 12 * s, PAPER) +
      circle(cx + 15 * s, cy - 6 * s, 15 * s, PAPER) +
      circle(cx + 32 * s, cy, 11 * s, PAPER) +
      `<rect x="${f(cx)}" y="${f(cy)}" width="${f(32 * s)}" height="${f(12 * s)}" fill="${PAPER}"/>`;
    out += cloud(r.between(6, 26), r.between(120, 160), 1) + cloud(r.between(176, 196), r.between(44, 120), 0.8);
    const foot = y + R * 1.5;
    const gores = r.pick([5, 7]);
    for (let i = 0; i < gores; i++) {
      // Each stripe is a narrower balloon laid over the last.
      const k = 1 - (2 * i) / (gores + 1);
      if (k <= 0) break;
      const w = R * 1.32 * k;
      out += shape(
        `M${f(x)} ${f(y - R)}C${f(x + w)} ${f(y - R)} ${f(x + w)} ${f(y + R * 0.5)} ${f(x + 8 * k)} ${f(foot)}H${f(x - 8 * k)}C${f(x - w)} ${f(y + R * 0.5)} ${f(x - w)} ${f(y - R)} ${f(x)} ${f(y - R)}Z`,
        i % 2 ? PAPER : c.pop,
      );
    }
    out += strokes(
      `M${f(x - 8)} ${f(foot)}L${f(x - 7)} ${f(foot + 16)}M${f(x + 8)} ${f(foot)}L${f(x + 7)} ${f(foot + 16)}`,
      c.ink,
    );
    out += `<rect x="${f(x - 9)}" y="${f(foot + 15)}" width="18" height="13" rx="2" fill="${c.ink}"/>`;
    const hill = (h, color) =>
      shape(
        `M-10 ${PH}V${f(h)}Q${f(r.between(40, 90))} ${f(h - 34)} ${PW / 2} ${f(h)}T${PW + 10} ${f(h - 6)}V${PH}Z`,
        color,
      );
    return out + hill(218, c.far) + hill(236, c.near);
  },
};

const escape = (s) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

/** The teeth: half circles bitten out of all four edges. */
function perforated() {
  const bite = (n) => Array.from({ length: n }, (_, i) => i);
  const across = 20;
  const down = 25;
  return (
    bite(across + 1)
      .map(
        (i) =>
          `<circle cx="${f((i * W) / across)}" cy="0" r="4.6"/><circle cx="${f((i * W) / across)}" cy="${H}" r="4.6"/>`,
      )
      .join('') +
    bite(down + 1)
      .map(
        (i) =>
          `<circle cx="0" cy="${f((i * H) / down)}" r="4.6"/><circle cx="${W}" cy="${f((i * H) / down)}" r="4.6"/>`,
      )
      .join('')
  );
}

let drawn = 0; // keeps the ids inside each picture its own
function draw(s) {
  const r = dice(s.seed);
  const c = INKS[s.inks];
  const font = r.pick(FONTS);
  const priceLeft = r.pick([true, false]);
  const id = `s${++drawn}`;
  const size = Math.min(27, 178 / Math.max(1, s.country.length * 0.56));
  const days = ['3 MAR', '19 APR', '7 JUN', '22 AUG', '11 OCT', '30 NOV'];
  const turn = r.between(-24, 18);
  const date = r.pick(days);
  const year = r.whole(1921, 1968);
  const town = r.pick(['HARBOR ST', 'OLD QUAY', 'NORTH HILL', 'MILL END']);
  const mark = s.mark
    ? `<g transform="translate(${priceLeft ? 214 : 92} 86) rotate(${f(turn)})" fill="none" stroke="#1b1b22" stroke-width="2.4" opacity=".78">
        <circle r="45"/><circle r="30" stroke-width="1.4"/>
        <path d="M48 -20q14 -7 28 0t28 0t28 0M50 -6q14 -7 28 0t28 0t28 0M50 8q14 -7 28 0t28 0t28 0M48 22q14 -7 28 0t28 0t28 0" ${priceLeft ? 'transform="scale(-1 1)"' : ''}/>
        <g fill="#1b1b22" stroke="none" text-anchor="middle" font-family="'Gill Sans', sans-serif" font-size="11" font-weight="600">
          <text y="-2">${date}</text><text y="12">${year}</text>
          <path id="${id}t" d="M-33.5 0A33.5 33.5 0 0 1 33.5 0" fill="none"/>
          <text font-size="9.5" letter-spacing="1"><textPath href="#${id}t" startOffset="50%">${town}</textPath></text>
        </g>
      </g>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escape(`${s.country || 'Unnamed'}, ${s.price || 'no price'}, ${s.scene.toLowerCase()}`)}">
    <defs>
      <mask id="${id}m"><rect width="${W}" height="${H}" fill="#fff"/><g fill="#000">${perforated()}</g></mask>
      <clipPath id="${id}c"><rect width="${PW}" height="${PH}"/></clipPath>
    </defs>
    <g mask="url(#${id}m)">
      <rect width="${W}" height="${H}" fill="${PAPER}"/>
      <rect x="22" y="22" width="256" height="328" fill="none" stroke="${c.ink}" stroke-width="1.5"/>
      <g transform="translate(28 28)" clip-path="url(#${id}c)"><rect width="${PW}" height="${PH}" fill="${c.sky}"/>${SCENES[s.scene](r, c)}</g>
      <g font-family="${font}" fill="${c.ink}">
        <text x="${priceLeft ? 272 : 28}" y="322" text-anchor="${priceLeft ? 'end' : 'start'}" font-size="${f(size)}">${escape(s.country)}</text>
        <text x="${priceLeft ? 28 : 272}" y="326" text-anchor="${priceLeft ? 'start' : 'end'}" font-size="${s.price.length > 3 ? 27 : 38}" font-weight="700" fill="${c.near}">${escape(s.price)}</text>
      </g>
      ${mark}
    </g>
  </svg>`;
}

const any = (list) => list[Math.floor(Math.random() * list.length)];
const others = (list, now) => list.filter((x) => x !== now);
/** A new stamp, never with the same picture or inks as the one before. */
const invent = (last = {}) => ({
  seed: Math.floor(Math.random() * 2 ** 32),
  country: any(others(COUNTRIES, last.country)),
  price: any(PRICES),
  scene: any(others(Object.keys(SCENES), last.scene)),
  inks: any(others(Object.keys(INKS), last.inks)),
  mark: Math.random() < 0.35,
});

const real = (s) =>
  s &&
  Number.isInteger(s.seed) &&
  typeof s.country === 'string' &&
  typeof s.price === 'string' &&
  Object.hasOwn(SCENES, s.scene) &&
  Object.hasOwn(INKS, s.inks);
let album = [];
try {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem('htmls-library1.stamps1'));
  if (Array.isArray(saved)) album = saved.filter(real).slice(0, FULL);
} catch {}
let stamp = { ...invent(), inks: FIRST_INKS };

function show(fresh = false) {
  $('stamp').innerHTML = draw(stamp);
  $('stamp').classList.toggle('fresh', fresh);
  for (const id of ['country', 'price', 'scene', 'inks']) if ($(id).value !== stamp[id]) $(id).value = stamp[id];
  $('mark').checked = stamp.mark;
  document.documentElement.style.setProperty('--sky', INKS[stamp.inks].sky);
  document.documentElement.style.setProperty('--ink', INKS[stamp.inks].ink);
}
function showAlbum() {
  $('empty').hidden = album.length > 0;
  $('album').innerHTML = album
    .map(
      (s, i) =>
        `<li><button type="button" data-open="${i}" title="Bring it back">${draw(s)}</button><button type="button" data-remove="${i}" aria-label="Remove ${escape(s.country)}">Remove</button></li>`,
    )
    .join('');
}
function store() {
  try {
    localStorage.setItem(KEY, JSON.stringify(album));
    return true;
  } catch {
    return false;
  }
}

function print() {
  stamp = invent(stamp);
  $('say').textContent = '';
  show(true);
}
function keep() {
  const same = JSON.stringify(stamp);
  if (album.some((s) => JSON.stringify(s) === same)) $('say').textContent = 'This one is already in the album.';
  else if (album.length >= FULL) $('say').textContent = `The album holds ${FULL}. Remove one first.`;
  else {
    album.unshift({ ...stamp });
    $('say').textContent = store()
      ? 'Kept in the album.'
      : "Kept until you close this page. The browser won't save it.";
    showAlbum();
  }
}
function postmark() {
  stamp = { ...stamp, mark: !stamp.mark };
  show();
}
function save() {
  const name =
    stamp.country
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '') || 'stamp';
  const svg = draw(stamp).replace('<svg ', `<svg width="${W * 4}" height="${H * 4}" `);
  const picture = new Image();
  picture.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = W * 4;
    canvas.height = H * 4;
    canvas.getContext('2d').drawImage(picture, 0, 0);
    canvas.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${name}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
  };
  picture.onerror = () => {
    $('say').textContent = "The picture couldn't be made. Try another stamp.";
  };
  picture.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

for (const [id, list] of [
  ['scene', SCENES],
  ['inks', INKS],
])
  $(id).innerHTML = Object.keys(list)
    .map((n) => `<option>${n}</option>`)
    .join('');
for (const id of ['country', 'price', 'scene', 'inks'])
  $(id).addEventListener('input', (e) => {
    stamp = { ...stamp, [id]: e.target.value };
    $('say').textContent = '';
    show();
  });
$('mark').addEventListener('change', postmark);
$('new').addEventListener('click', print);
$('keep').addEventListener('click', keep);
$('save').addEventListener('click', save);
$('form').addEventListener('submit', (e) => e.preventDefault());
$('album').addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  if (button.dataset.open) {
    stamp = { ...album[button.dataset.open] };
    $('say').textContent = '';
    show(true);
    $('stamp').scrollIntoView({ block: 'nearest' });
  } else {
    album.splice(button.dataset.remove, 1);
    store();
    showAlbum();
  }
});
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.target.matches('input:not([type=checkbox]), select')) return;
  if (e.key === 'n') print();
  if (e.key === 'p') postmark();
  if (e.key === 'k') keep();
  if (e.key === 's') save();
});

show();
showAlbum();
