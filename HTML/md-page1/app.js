// md-page1's page: gets the Markdown, shows it and keeps the contents list in step with the scroll.
'use strict';

const FILE = 'data/page.md'; // the file it opens with
const $ = (id) => document.getElementById(id);
let picked; // a file chosen from the Mac, if any
let spy;

function show(text, name) {
  const { html, headings } = toHtml(text, FILE.slice(0, FILE.lastIndexOf('/') + 1));
  $('article').innerHTML = html;
  $('raw').textContent = text;
  const words = $('article').textContent.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu)?.length ?? 0;
  $('file').textContent = name;
  const size = document.createElement('span');
  size.textContent = `${words.toLocaleString()} words, ${Math.max(1, Math.round(words / 230))} min`;
  $('file').append(size);
  document.title = headings[0]?.text ?? name;

  // The contents: every level 2 and 3 heading.
  $('contents').replaceChildren(
    ...headings
      .filter((h) => h.level === 2 || h.level === 3)
      .map((h) => {
        const a = document.createElement('a');
        a.href = `#${encodeURIComponent(h.id)}`;
        a.textContent = h.text;
        if (h.level === 3) a.className = 'deep';
        return a;
      }),
  );
  spy?.disconnect();
  spy = new IntersectionObserver(mark, { rootMargin: '-80px 0px -60% 0px' });
  for (const h of $('article').querySelectorAll('h2, h3')) spy.observe(h);
  mark();
  document.querySelector('.page').classList.remove('blank');
  $('say').textContent = '';
}

/** Marks the last heading that has reached the top of the window. */
function mark() {
  let here = '';
  for (const h of $('article').querySelectorAll('h2, h3'))
    if (h.getBoundingClientRect().top < innerHeight * 0.4) here = h.id;
  for (const a of $('contents').children) {
    if (decodeURIComponent(a.hash.slice(1)) === here) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  }
}

function blank(message) {
  document.querySelector('.page').classList.add('blank');
  $('say').textContent = message;
}
async function load() {
  if (picked) {
    try {
      return show(await picked.text(), picked.name);
    } catch {
      // Browsers drop a chosen file once it changes on disk.
      $('say').textContent = `${picked.name} has changed. Open it again to see the new version.`;
      return;
    }
  }
  if (location.protocol === 'file:')
    return blank(
      `The browser won't let a double-clicked page read ${FILE}. Press Open a file and choose it, or drop it here.`,
    );
  try {
    const answer = await fetch(FILE, { cache: 'no-store' });
    if (!answer.ok) return blank(`${FILE} isn't there (error ${answer.status}). Check its name, or open another file.`);
    show(await answer.text(), FILE);
  } catch {
    blank(`${FILE} couldn't be read. Check that the server is running, or open another file.`);
  }
}

function choose(file) {
  if (!file) return;
  picked = file;
  scrollTo(0, 0);
  load();
}
function toggleSource() {
  const open = $('raw').hidden;
  $('raw').hidden = !open;
  $('source').setAttribute('aria-pressed', open);
  document.querySelector('.page').classList.toggle('both', open);
}

$('again').addEventListener('click', load);
$('source').addEventListener('click', toggleSource);
$('open').addEventListener('click', () => $('pick').click());
$('pick').addEventListener('change', (e) => {
  choose(e.target.files[0]);
  e.target.value = '';
});
addEventListener('dragover', (e) => {
  e.preventDefault();
  document.body.classList.add('over');
});
addEventListener('dragleave', (e) => {
  if (!e.relatedTarget) document.body.classList.remove('over');
});
addEventListener('drop', (e) => {
  e.preventDefault();
  document.body.classList.remove('over');
  choose(e.dataTransfer.files[0]);
});
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
  if (e.key === 'r') load();
  if (e.key === 'm') toggleSource();
  if (e.key === 'o') $('pick').click();
});

load().then(() => {
  // The article arrives after the page, so go to the linked heading by hand.
  if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
});
