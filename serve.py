#!/usr/bin/env python3
"""Run ./serve.py from the library root on macOS."""
from html import escape, unescape
import re
from urllib.parse import quote
import base64
import errno
import functools
import json
from datetime import date
import io
import os
import select
import shutil
import subprocess
import termios
import tty
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import urlopen

from _tools import live_reload

LIBRARY_NAME = "html-library1"
SERVER_VERSION = "0.1.0"
REVISION_HEADER = "X-Library-Revision"
# Shoo sign-in only returns to this path. Its script saves the token, then goes
# back to the app that started. Used by HTML/jsonbin1/test2-shoo.
SHOO_CALLBACK = b"""<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="color-scheme" content="light dark">
<title>Signing in</title>
<body><script src="https://shoo.dev/shoo.js"></script></body>
</html>
"""
ROOT = Path(__file__).resolve().parent
HOST, PORT = "127.0.0.1", 8123
URL = f"http://{HOST}:{PORT}/"


def paint(text, style):
    if not sys.stdout.isatty() or "NO_COLOR" in os.environ or os.getenv("TERM") == "dumb":
        return text
    return f"\033[{style}m{text}\033[0m"


def banner(already=False):
    """Keep the URL intact for terminal link detection, even in a narrow pane."""
    width = shutil.get_terminal_size().columns if sys.stdout.isatty() else 80
    indent = "  " if width >= 32 else ""
    space = width - len(indent)
    state = "● Already running" if already else "● Running"
    version = f"Python server v{SERVER_VERSION}"
    title = paint(LIBRARY_NAME, "1") + "  ·  " + version
    status = paint(state, "1;32")
    if len(LIBRARY_NAME + "  ·  ") + len(version) + 4 + len(state) <= space:
        lines = [title + "    " + status]
    else:
        lines = [paint(LIBRARY_NAME, "1") + "  " + status, version]
        if len(LIBRARY_NAME + "  ") + len(state) > space:
            lines = [paint(LIBRARY_NAME, "1"), status, version]
    lines.append(paint(URL, "1;36"))

    if already:
        lines.append("Use the original pane" if space >= 21 else "See original pane")
    elif not sys.stdin.isatty():
        lines.append("Ctrl-C to stop")
    else:
        keys = [("b", "Chrome"), ("n", "Browsers"), ("c", "Copy link"), ("x", "Stop")]
        labels = [f"[{key}] {label}" for key, label in keys]
        columns = 4 if len("   ".join(labels)) <= space else 2 if space >= 28 else 1
        lines.append("")
        for start in range(0, len(keys), columns):
            cells = []
            for key, label in keys[start:start + columns]:
                if columns == 2 and not cells:
                    label = label.ljust(9)
                cells.append(paint(f"[{key}]", "1;36") + " " + label)
            lines.append("   ".join(cells))
    print("\n" + "\n".join(indent + line if line else "" for line in lines) + "\n", flush=True)


# Use macOS's bundled Psych parser in one batch. Never construct YAML objects.
PARSE = r"""
def unique(node)
  if node.mapping?
    keys = node.children.each_slice(2).map { |key, _| key.value }
    raise "Duplicate field" unless keys.uniq.length == keys.length
  end
  (node.children || []).each { |child| unique(child) }
end
puts JSON.generate(JSON.parse(STDIN.read).map do |text|
  begin
    docs = YAML.parse_stream(text)
    raise "Expected one document" unless docs.children.length == 1
    unique(docs)
    data = YAML.safe_load(text)
    JSON.generate(data)
    [data, nil]
  rescue StandardError, SystemStackError => e
    [nil, e.class == RuntimeError ? e.message : "Invalid YAML. Check syntax and quote dates."]
  end
end)
"""


@functools.lru_cache(maxsize=2)
def parse_manifests(texts):
    if not texts:
        return []
    try:
        result = subprocess.run(
            ["/usr/bin/ruby", "-ryaml", "-rjson", "-e", PARSE],
            input=json.dumps(texts), text=True, capture_output=True, timeout=5, check=True)
        return json.loads(result.stdout)
    except (OSError, subprocess.SubprocessError, ValueError):
        return [(None, "YAML parser unavailable")] * len(texts)


def nonempty(value):
    return isinstance(value, str) and bool(value.strip())


def check(data, error, folder, group=False):
    if error:
        return error
    if not isinstance(data, dict):
        return "Expected a YAML mapping"
    version = data.get("schema_version")
    if type(version) is not int or version != 2:
        return "Version 1 · Migrate to version 2" if version == 1 else "Set schema_version to 2"
    if group:
        info = data.get("group")
        if not isinstance(info, dict) or not nonempty(info.get("name")):
            return "Missing group.name"
        look = data.get("appearance", {})
        if not isinstance(look, dict):
            return "Invalid group appearance"
        if not nonempty(look.get("icon", "lucide:folder")) or look.get("icon", "lucide:folder").removeprefix("lucide:") not in MARKS:
            return "Unsupported group icon"
        return "" if look.get("color", "neutral") in COLORS else "Unknown group color"
    required = {"app": ("name", "description"), "appearance": ("icon", "color"),
                "catalog": ("space",), "runtime": ("runs",)}
    for section, keys in required.items():
        if not isinstance(data.get(section), dict):
            return f"Missing or invalid {section} section"
        for key in keys:
            if not nonempty(data[section].get(key)):
                return f"Check {section}.{key}"
    look = data["appearance"]
    if look["color"] not in COLORS:
        return "Unknown appearance.color"
    if not re.fullmatch(r"[a-z0-9-]+:[a-z0-9-]+", look["icon"]):
        return "Use an icon such as lucide:file-text"
    if "favicon" in look:
        icon = look["favicon"]
        if not nonempty(icon) or not re.fullmatch(r"[\w/-]+\.svg", icon) or icon.startswith("/"):
            return "Use a relative SVG favicon path"
        file = folder / icon
        if not file.is_file() or file.resolve() != file:
            return "Missing favicon file"
    tags = data["catalog"].get("tags")
    if not isinstance(tags, list) or not all(map(nonempty, tags)):
        return "Use a list for catalog.tags"
    dates = data.get("dates", {})
    if not isinstance(dates, dict):
        return "Invalid dates section"
    for key in ("created", "updated"):
        value = dates.get(key)
        if value in (None, ""):
            continue
        try:
            if date.fromisoformat(value).isoformat() != value:
                raise ValueError
        except (ValueError, TypeError):
            return "Use quoted YYYY-MM-DD dates"
    if dates.get("created") and dates.get("updated") and dates["updated"] < dates["created"]:
        return "Updated date precedes creation"
    run = data["runtime"]
    if run["runs"] != "frame":
        return "Set runtime.runs to frame"
    entry = run.get("entry_point", "index.html")
    links = run.get("secondary_links", [])
    if not isinstance(links, list):
        return "Use a list for runtime.secondary_links"
    names = [entry]
    for link in links:
        if not isinstance(link, dict) or not nonempty(link.get("label")):
            return "Each secondary link needs a label and path"
        names.append(link.get("path"))
    available = {p.name for p in folder.iterdir() if p.is_file() and not p.is_symlink()}
    for name in names:
        if (not nonempty(name) or name.startswith(".") or "/" in name or "\\" in name
                or not name.endswith(".html") or not name.isprintable()):
            return "Use HTML filenames beside _app.yaml"
        if name not in available:
            return f"Missing HTML file: {name}"
    if len(names) != len(set(names)):
        return "Entry point and secondary links must be distinct"
    if title_of(folder / entry) != data["app"]["name"]:
        return "Match app.name to the HTML title"
    for key, fields in (("keys", ("key", "does")), ("storage", ("kind", "name", "about"))):
        values = run.get(key)
        if key == "storage" and values == "none":
            continue
        if not isinstance(values, list) or any(
            not isinstance(v, dict) or not all(nonempty(v.get(k)) for k in fields) for v in values
        ):
            return f"Check runtime.{key}"
    return ""


def title_of(page):
    with page.open(encoding="utf-8", errors="replace") as stream:
        title = re.search(r"<title[^>]*>(.*?)</title>", stream.read(16384), re.I | re.S)
    return unescape(title[1].strip()) if title else page.stem.replace("-", " ")


def content_root():
    return ROOT / "HTML"


def shared_root():
    return content_root() / "_shared"


def inventory():
    pages, files, records = [], {}, {}
    if content_root().is_symlink():
        return pages, records
    for directory, dirs, names in os.walk(content_root()):
        folder = Path(directory)
        dirs[:] = [d for d in dirs if not d.startswith(".") and folder / d != shared_root()
                   and not (folder / d).is_symlink()]
        for name in names:
            file = folder / name
            if file.is_symlink() or name.startswith(".") or not file.is_file():
                continue
            if name.endswith(".html"):
                pages.append(file)
            elif folder != content_root() and name in ("_app.yaml", "_group.yaml"):
                try:
                    files[file] = file.read_text(encoding="utf-8")
                except (UnicodeError, OSError):
                    records[file] = ({}, "Cannot read UTF-8 YAML")
    for file, (data, error) in zip(files, parse_manifests(tuple(files.values()))):
        reason = check(data, error, file.parent, file.name == "_group.yaml")
        records[file] = ({} if reason else data, reason)
    return pages, records


# Small, self-contained line drawings for the library.
COLORS = ("primary","secondary","accent","neutral","success","info","warning","error")
MARKS = {
    "flask-conical": "M9 3h6M10 3v7L3 20q0 1 2 1h14q2 0 2-1l-7-10V3M7 15h10",
    "folder": "M2 6q0-2 2-2h6l3 3h7q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z",
    "grid-3x3": "M4 3v18M12 3v18M20 3v18M2 5h20M2 12h20M2 19h20",
    "file-text": "M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h5",
    "metronome": "M3 21 9 3h6l6 18zM6 16h12M11 16 21 4M16 7l3 3",
    "radio": "M12 10a2 2 0 1 0 .01 0M6 6q-6 6 0 12M18 6q6 6 0 12M9 8q-4 4 0 8M15 8q4 4 0 8",
    "building-2": "M3 21h18M5 21V3h10v18M15 9h5v12M9 7h2M9 11h2M9 15h2",
    "orbit": "M12 5a7 7 0 1 0 .01 0M5 13C-8 31 29 6 21 5Q19 4 16 6M5 4h.1",
    "cooking-pot": "M4 10h16v7q0 3-3 3H7q-3 0-3-3zM2 13h2M20 13h2M3 7l17-3M10 5l-.4-2 3-.5L13 5",
    "stamp": "M5 16v-2q0-3 5-3L8 6a4 4 0 1 1 8 0l-2 5q5 0 5 3v2zM4 20h16",
    "contrast": "M12 3a9 9 0 1 0 .01 0M12 3v18M15 7v10M18 10v4",
    "sunrise": "M2 17h20M5 21h14M6 17a6 6 0 0 1 12 0M12 2v5M3 7l3 3M21 7l-3 3",
    "banknote": "M2 5h20v14H2zM12 9a3 3 0 1 0 .01 0M6 12h.1M18 12h.1",
    "flower-2": "M12 12C-4 1 28 1 12 12C1-4 1 28 12 12C28 1 28 23 12 12C1 28 23 28 12 12",
}


def page_url(page):
    path = page.relative_to(ROOT).as_posix()
    return "/" + quote(path.removesuffix("index.html") if page.name == "index.html" else path)


def library():
    """One discovery and classification path for the browser and native catalog."""
    pages, records = inventory()
    entries = []
    labels = {"apps": "Apps", "fix": "Needs attention", "files": "Standalone HTML"}
    cards = {key: [] for key in labels}
    memberships = {}
    styles = {}
    secondary_pages = set()
    for file, (data, error) in records.items():
        if file.name == "_group.yaml":
            key = "folder-" + str(len(memberships))
            labels[key] = file.parent.name if error else data["group"]["name"]
            memberships[file.parent] = (key, error)
            look = data.get("appearance", {})
            tone = look.get("color", "neutral")
            drawing = MARKS[look.get("icon", "lucide:folder").removeprefix("lucide:")]
            symbol = f'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="{drawing}"/></svg>'
            styles[key] = (tone, symbol + escape(labels[key]))
        if file.name == "_app.yaml" and not error:
            secondary_pages.update(file.parent / link["path"]
                                   for link in data["runtime"].get("secondary_links", []))
        if error and (file.name == "_group.yaml" or file.with_name("index.html") not in pages):
            reason = error or "Missing index.html"
            path = escape(file.relative_to(ROOT).as_posix())
            cards["fix"].append((path, f'<li data-path="{path}"><div class="issue">{path}<br>{escape(reason)}</div></li>'))

    for page in pages:
        if page in secondary_pages:
            continue
        path = page.relative_to(ROOT).as_posix()
        folder, error = next((memberships[d] for d in page.parents if d in memberships), ("", ""))
        title = title_of(page)
        data, reason = records.get(page.with_name("_app.yaml"), ({}, "Missing _app.yaml"))
        run = data.get("runtime", {})
        if page.name != run.get("entry_point", "index.html") or page.parent == content_root():
            group, detail = "files", path
        else:
            if reason or error:
                group, detail = "fix", reason or "Check the folder’s _group.yaml"
            else:
                group, detail = "apps", data["app"]["description"]
        entries.append((page, title, group, folder, detail, data if group == "apps" else {}))
    return entries, labels, cards, memberships, styles


def app_date(data):
    dates = data.get("dates", {})
    return dates.get("updated") or dates.get("created") or ""


def catalog():
    entries, labels, _, _, _ = library()
    rows = []
    for page, title, group, folder, detail, data in entries:
        directory = page.parent.relative_to(ROOT).as_posix()
        info = data.get("appearance", {})
        meta = data.get("catalog", {})
        icon = favicon = ""
        if info.get("favicon"):
            file = page.parent / info["favicon"]
            favicon = "/" + quote(file.relative_to(ROOT).as_posix())
            if file.resolve() == file and file.stat().st_size <= 65536:
                icon = base64.b64encode(file.read_bytes()).decode("ascii")
        links = [{"label": link["label"], "path": link["path"],
                  "url": page_url(page.parent / link["path"])}
                 for link in data.get("runtime", {}).get("secondary_links", [])]
        rows.append(dict(
            id=directory if group == "apps" else page.relative_to(ROOT).as_posix(),
            folder=directory, page=page.name, url=page_url(page), name=title, date=app_date(data),
            about=detail if group != "files" else "", color=info.get("color", "neutral"),
            group=labels.get(folder, ""), icon=icon, favicon=favicon,
            icon_name=info.get("icon", ""), space=meta.get("space", ""),
            section="" if group == "apps" else labels[group],
            catalog_section=meta.get("section", ""), tags=meta.get("tags", []), links=links))
    config = ROOT / "_library.yaml"
    settings = {}
    if config.is_file() and not config.is_symlink():
        parsed, error = parse_manifests((config.read_text(encoding="utf-8"),))[0]
        if not error and isinstance(parsed, dict) and isinstance(parsed.get("library"), dict):
            settings = parsed["library"]
    name = settings.get("name")
    mode = settings.get("group_by")
    return dict(schema_version=1, name=name if nonempty(name) else LIBRARY_NAME,
                mode=mode if mode in ("folder", "space", "tag", "date", "none") else "folder",
                server=dict(port=PORT, preview=LIBRARY_NAME),
                rows=sorted(rows, key=lambda row: (row["name"].casefold(), row["id"])))


def home():
    entries, labels, cards, memberships, styles = library()
    for page, title, group, folder, detail, data in entries:
        path = page.relative_to(ROOT).as_posix()
        url = page_url(page)
        base_url = url.rsplit("/", 1)[0] + "/"
        info = data.get("appearance", {})
        shortcuts = ""
        links = data.get("runtime", {}).get("secondary_links", [])
        if links:
            anchors = "".join(
                f'<a href="{page_url(page.parent / link["path"])}">{escape(link["label"])}</a>'
                for link in links)
            shortcuts = f'<div class="shortcuts">{anchors}</div>'
        drawing = MARKS.get(info.get("icon", "").split(":")[-1], MARKS["file-text"])
        icon = f'<svg viewBox="0 0 24 24"><path d="{drawing}"/></svg>'
        if info.get("favicon"):
            icon = f'<img width="38" height="38" alt="" src="{base_url}{quote(info["favicon"])}">'
        badge = ""
        if folder:
            color, content = styles[folder]
            badge = f'<small data-color="{color}">{content}</small>'
        location = f'<code>{escape(path)}</code>' if group == "fix" else ""
        catalog = data["catalog"] if group == "apps" else {}
        space = escape(catalog.get("space", ""))
        tags = escape(json.dumps(catalog.get("tags", []), ensure_ascii=False))
        card = f"""<li data-date="{app_date(data)}" data-space="{space}" data-tags="{tags}" data-color="{info.get('color','neutral')}" data-path="{escape(path)}" data-folder="{folder}">
          <a href="{url}" title="{escape(path)}">
          <span class="tile" aria-hidden="true">{icon}</span><strong>{escape(title)}</strong>
          <svg class="arrow" aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5M6 5h13v13"/></svg>
          <span class="detail">{badge}{escape(detail)}</span>{location}</a>{shortcuts}</li>"""
        cards[group].append((title.casefold(), card))
    sections, filters = [], []
    for key, rows in cards.items():
        if rows:
            items = "".join(card for _, card in sorted(rows))
            sections.append(f'<section data-group="{key}"><h2>{labels[key]} <span>{len(rows)}</span></h2><ul>{items}</ul></section>')
            filters.append(f'<button data-filter="{key}" aria-pressed="false">{labels[key]}</button>')
    for key, error in memberships.values():
        color, content = styles[key]
        filters.append(f'<button data-filter="{key}" data-color="{color}" aria-pressed="false">{content}</button>')
    template = (ROOT / "serve_library.tmpl").read_text(encoding="utf-8")
    return template.replace("<!--filters-->", "".join(filters)).replace("<!--library-->", "".join(sections)).encode()


def watched_files(page):
    """Watch one app (including nested data), or the inputs to the library."""
    if page is None:
        yield ROOT / "_library.yaml"
        yield ROOT / "serve_library.tmpl"
        for file in live_reload.files_under(content_root()):
            if shared_root() in file.parents:
                continue
            if file.name.endswith(".html") or file.name in (
                    "_app.yaml", "_group.yaml"):
                yield file
    elif page.parent == content_root() or shared_root() in page.parents:
        yield page
    else:
        folder = page.parent
        while folder.parent != content_root() and not (folder / "_app.yaml").is_file():
            if (folder.parent / "_group.yaml").is_file():
                break
            folder = folder.parent
        yield from live_reload.files_under(folder)
    yield from live_reload.files_under(shared_root())


class Site(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        if self.headers.get("Host") not in {f"{HOST}:{PORT}", f"localhost:{PORT}"}:
            self.send_error(403)
            return None
        request_path = self.path.split("?")[0]
        if request_path == "/":
            return self.preview(None)
        if request_path == "/catalog.json":
            body = json.dumps(catalog(), ensure_ascii=False).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("X-Preview", LIBRARY_NAME)
            self.end_headers()
            return io.BytesIO(body)
        if request_path == "/shoo/callback":
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(SHOO_CALLBACK)))
            self.end_headers()
            return io.BytesIO(SHOO_CALLBACK)
        path = Path(self.translate_path(self.path))
        if (content_root() not in path.parents
                or path.name == "index.html" or (path.is_dir() != request_path.endswith("/"))):
            self.send_error(404)
            return None
        if path.is_dir():
            path = path / "index.html"
        allowed = {".html", ".css", ".js", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".ico"}
        data = path.parent.name == "data" and path.suffix.lower() in {".txt", ".md", ".json", ".csv", ".yaml", ".yml"}
        if shared_root() in path.parents:
            allowed.discard(".html")
            data = False
        if shared_root() / "fonts" in path.parents:
            allowed.add(".woff2")
        if (not path.is_file() or path.resolve() != path or ROOT not in path.parents
                or any(p.startswith(".") for p in path.relative_to(ROOT).parts)
                or (path.suffix.lower() not in allowed and not data)):
            self.send_error(404)
            return None
        if path.suffix.lower() == ".html":
            return self.preview(path)
        return super().send_head()

    def preview(self, page):
        token = live_reload.revision(ROOT, watched_files(page))
        polling = self.headers.get(REVISION_HEADER) == "1"
        if polling:
            body = token
        else:
            try:
                body = home() if page is None else page.read_bytes()
            except OSError:
                self.send_error(404)
                return None
            body = live_reload.inject(body, token, REVISION_HEADER)
        self.send_response(200)
        if polling:
            self.send_header(REVISION_HEADER, "1")
        elif page is None:
            self.send_header("X-Preview", LIBRARY_NAME)
        self.send_header("Content-Type", ("text/plain" if polling else "text/html") + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        return io.BytesIO(body)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_request(self, code="-", size="-"):
        if str(code).startswith(("4", "5")):
            super().log_request(code, size)


BROWSERS = {
    b"1": ("Chrome", "Google Chrome"),
    b"2": ("Helium", "Helium"),
    b"3": ("ChatGPT browser", "ChatGPT"),
}


def browser_menu():
    print("\n  " + paint("Choose browser", "1;38;5;81"))
    for number, (label, app) in BROWSERS.items():
        note = " (paste link)" if app == "ChatGPT" else ""
        print("  " + paint(number.decode(), "1;38;5;154") + "   Open in " + label + note)
    print("  Esc or n to cancel", flush=True)


def shortcut(key, choosing):
    if key == b"n" or (choosing and key == b"\x1b"):
        if choosing:
            print("  Menu closed", flush=True)
        else:
            browser_menu()
        return not choosing
    if key == b"b":
        key = b"1"
    elif key != b"c" and not (choosing and key in BROWSERS):
        return choosing

    label, app = BROWSERS.get(key, ("", None))
    try:
        if app in (None, "ChatGPT"):
            failure = "Could not copy link"
            subprocess.run(["/usr/bin/pbcopy"], input=URL, text=True, check=True,
                           timeout=5, capture_output=True)
            message = "Link copied"
        if app:
            failure = "Could not open " + app
            command = ["/usr/bin/open", "-a", app]
            if app == "ChatGPT":
                failure += " (link copied)"
                message = "Link copied. Paste it in the ChatGPT browser address bar."
            else:
                command.append(URL)
                message = "Opened in " + label
            subprocess.run(command, check=True, timeout=5, capture_output=True)
        print("  ✓ " + message, flush=True)
    except (OSError, subprocess.SubprocessError):
        print("  " + failure, flush=True)
    return False


def serve(server):
    if not sys.stdin.isatty():
        banner()
        server.serve_forever()
        return
    fd = sys.stdin.fileno()
    original = termios.tcgetattr(fd)
    try:
        tty.setcbreak(fd)
        banner()
        choosing = False
        while True:
            ready, _, _ = select.select([fd, server], [], [])
            if fd in ready:
                key = os.read(fd, 1).lower()
                if key in (b"x", b""):
                    return
                choosing = shortcut(key, choosing)
            if server in ready:
                server.handle_request()
    finally:
        termios.tcsetattr(fd, termios.TCSADRAIN, original)


def running():
    try:
        with urlopen(URL, timeout=2) as response:
            return response.headers.get("X-Preview") == LIBRARY_NAME
    except OSError:
        return False


if __name__ == "__main__":
    try:
        server = ThreadingHTTPServer((HOST, PORT), Site)
    except OSError as error:
        if error.errno != errno.EADDRINUSE:
            raise
        if running():
            banner(already=True)
            raise SystemExit(0)
        raise SystemExit(f"Port {PORT} is in use by another server. Change PORT in serve.py.")
    with server:
        try:
            serve(server)
        except KeyboardInterrupt:
            pass
    print("\n" + paint("○ " + LIBRARY_NAME, "1;38;5;154") + "  Stopped")
