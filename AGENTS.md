# html-library1

Run `python3 serve.py` from the repository root on macOS. Use Python 3.9 or later and the system Ruby YAML parser. The local server is read-only and binds to loopback. Use only public sample data, including in screenshots and test fixtures.

Each app should open independently without a build or external network requests. Set colors, fonts and layout before the first paint.

## Where files go

Keep apps, groups and loose HTML pages under [HTML/](HTML/). Keep the server, library template, root YAML configuration, and _tools beside HTML. Store shared assets in HTML/_shared. Store an app at HTML/app1/index.html or HTML/group1/app1/index.html. Link to shared assets with ../_shared/ from an app, ../../_shared/ from a grouped app or _shared/ from a loose page in HTML so Finder previews work. Keep sibling app links relative.

Use /HTML/app1/ or /HTML/group1/app1/ for index pages and /HTML/name.html for loose pages. The browser library is at /. Native clients use [the catalog contract](CATALOG.md) at /catalog.json and follow each returned url. Old short paths are not served. Run tests from the root with `python3 -m unittest _tools.test_library`.

## What a page is made of

A page is a folder named after its id: lowercase, with hyphens, ending in a number, like `drawer1`. Use a `_group.yaml` like [test1/_group.yaml](HTML/test1/_group.yaml) to give a folder of apps its own library filter. Each child app needs its own manifest.

| Kind | Files | Copy from |
| --- | --- | --- |
| One file | `index.html`, `_app.yaml` | [metronome1](HTML/metronome1/index.html) |
| Separate files | also `app.css` and `app.js` | [stamps1](HTML/stamps1/index.html) |
| Reads a file | also `data/` | [md-page1](HTML/md-page1/index.html) |

Use one file unless I ask for separate ones.

**Double-clicking must work.** Chrome limits a page opened from Finder in two ways:

- It won't load `<script type="module" src="app.js">`. Use `<script src="app.js" defer>`. A module written inside the page is fine.
- It won't let a page `fetch` a file beside it. md-page1 can't read `data/page.md` that way, so it says so and offers **Open a file**. Do the same for any page that reads a file.

To try such a page in full, run `python3 serve.py` in this folder and open `http://localhost:8123/HTML/md-page1/`.

## The first paint

- Put `charset`, `viewport`, `color-scheme` and a real `<title>` at the top of the head, then the styles.
- Set the page's background and text color in CSS. If a script picks them, run that part in a small script in the head, as stamps1 does with [inks.js](HTML/stamps1/inks.js). Otherwise the page shows one color and then another.
- Read saved choices that change the look, like an open side panel, in that same head script. Other scripts wait with `defer` or sit at the end of the body.
- Use fonts that come with the Mac, with a fallback, like `Futura, 'Century Gothic', sans-serif`. They need no loading, so the text never jumps.
- Give pictures and canvases a size in CSS or HTML, and leave room for anything that arrives late.
- If a page grows past the window after it loads, give `html` both `overflow-y: scroll` and `scrollbar-gutter: stable`. Otherwise the new scrollbar pushes everything sideways. The second one alone didn't hold the space in Chrome.
- If the words arrive after the page does, check that a reload and a `#section` link both land in the right place.

## Structure and style

- Use `header`, `nav`, `main`, `section` and `footer` where they fit. Have one `h1`, then `h2` and `h3` in order.
- Name each color once on `:root`, as in `--ink: light-dark(#14264a, #e6eefc)`. Follow the Mac's light or dark setting. Add a theme button only if I ask.
- A page with one look on purpose, like the night sky in night-windows1, still says so with `color-scheme: dark`.
- Give each page a look that comes from its subject. Don't reuse another page's colors and fonts.
- Start the HTML with a short comment that says what the page is and anything surprising about how it works.

## Everyone can use it

- Body text needs a contrast of at least 4.5 to 1 in light and in dark. Large text needs 3 to 1.
- Every control works from the keyboard and shows a `:focus-visible` ring.
- Every button and box has a name. A button with only an icon gets an `aria-label`. If a slider's label also shows its value in an `<output>`, write `<label for="…">`, or the name goes to the `<output>` instead.
- If dragging or drawing is the main thing to do, offer a button that does something similar, like **Add a planet** in orbits1.
- Keep decoration still when the Mac asks for less motion, with `prefers-reduced-motion`.
- Ignore single-key shortcuts while I'm typing in a box, and never take ⌘K or ⌘B.

## Saving

- Save small things in `localStorage` under one name, `html-library1.<id>`. In `_app.yaml` the same place is written `{site}.<id>`.
- Put every read and write in `try`, check what comes back, and fall back to a default. The page must still work when the browser refuses to save.
- Never commit private data, credentials, personal links or machine-specific paths.
- Show words from a person or a file as text, with `textContent` or by escaping them. Never run them as HTML.

## `_app.yaml`

Keep the app release in `app.version` (for example, `1.0.0`). Store a matching favicon in `svgs/favicon.svg` and link it in both HTML and YAML. Keep reusable datasets in `data/`.

Copy [the version 2 template](_app.yaml) into the app folder. Leave the root template in place. The library lists old or incomplete manifests under Needs attention and loose HTML files under Standalone HTML. Run `./serve.py` to check the library. It uses the Mac’s system Ruby YAML parser.

- Use `runtime.runs: frame`. Set `runtime.entry_point` to the main HTML filename (default `index.html`). Optional `runtime.secondary_links` entries have a `label` and `path`. Use distinct HTML filenames beside the manifest. The library lists other HTML files separately.
- Keep `name` the same as the page's `<title>`.
- Choose a public catalog space such as general, games or learning. Section is optional.
- List every shortcut under `keys` and every place it saves under `storage`, or write `storage: none`.
- Put `created` and `updated` in quotes, like `'2026-12-19'`, and change `updated` when the page changes.

Group by Date uses dates.updated, then dates.created, with undated apps last. Keep existing dates when renaming the library. Browser settings use the current library name and fall back to the previous namespace on first read.
