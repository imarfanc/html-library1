"""Dependency-free file revisions and browser polling for local preview servers."""
import hashlib
import os
from pathlib import Path
import re


def files_under(folder):
    """Yield visible files in stable order without following symlinks."""
    if folder.is_symlink():
        return
    for base, dirs, names in os.walk(folder):
        dirs[:] = sorted(d for d in dirs if not d.startswith("."))
        for name in sorted(names):
            file = Path(base) / name
            if not name.startswith(".") and not file.is_symlink():
                yield file


def revision(root, files):
    """Fingerprint an ordered iterable of paths under root using file metadata."""
    digest = hashlib.sha256()
    for file in files:
        try:
            info = file.lstat()
        except OSError:
            continue
        digest.update(repr((str(file.relative_to(root)), info.st_mtime_ns,
                            info.st_size, info.st_ino)).encode())
    return digest.hexdigest().encode("ascii")


RELOAD = b"""
<script>
(() => {
  const url = location.href;
  async function check() {
    try {
      const response = await fetch(url, {
        headers: {"__HEADER__": "1"}, cache: "no-store"
      });
      if (response.ok && response.headers.has("__HEADER__") &&
          await response.text() !== "REVISION") {
        location.reload();
        return;
      }
    } catch { /* Retry after a server restart. */ }
    setTimeout(check, 1000);
  }
  setTimeout(check, 1000);
})();
</script>
"""


def inject(body, token, header="X-Preview-Revision"):
    """Insert polling into HTML bytes. Reply to header: 1 with that header and token."""
    if not re.fullmatch(r"[A-Za-z0-9-]+", header) or not re.fullmatch(rb"[0-9a-f]{64}", token):
        raise ValueError("Invalid revision header or token")
    script = RELOAD.replace(b"REVISION", token).replace(b"__HEADER__", header.encode("ascii"))
    end = body.lower().rfind(b"</body>")
    return body + script if end < 0 else body[:end] + script + body[end:]
