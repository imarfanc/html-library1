"""Library routing and file isolation. All writes use a temporary root."""
from pathlib import Path
import tempfile
import threading
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import serve


class LibraryTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name).resolve()
        for path in ("HTML/group/app/index.html", "HTML/group/app/data/sample.yaml",
                     "HTML/other/index.html", "HTML/loose.html", "HTML/.private.html",
                     "HTML/_shared/demo.html", "HTML/_shared/vendor/test.js",
                     "_shared/vendor/test.js", "HTML/other/demo.woff2",
                     "HTML/_shared/fonts/demo.woff2", "_tools/private.html", "private.html"):
            file = root / path
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text(path)
        (root / "HTML/group/app/_app.yaml").write_text("schema_version: 2")
        (root / "HTML/link.html").symlink_to(root / "private.html")
        server = serve.ThreadingHTTPServer((serve.HOST, 0), serve.Site)
        self.addCleanup(server.server_close)
        self.url = f"http://127.0.0.1:{server.server_port}/"
        context = patch.multiple(serve, ROOT=root, PORT=server.server_port)
        context.start()
        self.addCleanup(context.stop)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.shutdown)

    def get(self, path, **headers):
        with urlopen(Request(self.url + path, headers=headers), timeout=5) as response:
            return response.read()

    def test_routes(self):
        pages, _ = serve.inventory()
        self.assertEqual(len(pages), 3)
        for path in ("group/app/", "group/app/data/sample.yaml", "loose.html"):
            self.assertTrue(self.get("HTML/" + path))
            with self.assertRaises(HTTPError) as error:
                self.get(path)
            self.assertEqual(error.exception.code, 404)
        import json
        rows = json.loads(self.get("catalog.json"))["rows"]
        self.assertEqual({row["url"] for row in rows},
                         {"/HTML/group/app/", "/HTML/other/", "/HTML/loose.html"})
        self.assertEqual(self.get("HTML/_shared/fonts/demo.woff2"), b"HTML/_shared/fonts/demo.woff2")
        self.assertEqual(self.get("HTML/_shared/vendor/test.js"), b"HTML/_shared/vendor/test.js")
        for path in ("_shared/vendor/test.js", "HTML/other/demo.woff2", "HTML/_shared/demo.html",
                     "HTML/group/app/index.html", "HTML/group/app/_app.yaml", "_tools/private.html", "private.html",
                     "HTML/%2e%2e/private.html", "HTML/link.html", "HTML/.private.html"):
            with self.assertRaises(HTTPError) as error:
                self.get(path)
            self.assertEqual(error.exception.code, 404)
        with self.assertRaises(HTTPError) as error:
            self.get("HTML/loose.html", Host="invalid")
        self.assertEqual(error.exception.code, 403)

    def test_shoo_callback(self):
        self.assertEqual(self.get("shoo/callback?code=a&state=b"), serve.SHOO_CALLBACK)

    def test_read_only(self):
        for method in ("POST", "PUT", "DELETE"):
            request = Request(self.url + "HTML/group/app/", data=b"{}", method=method)
            with self.assertRaises(HTTPError) as error:
                urlopen(request, timeout=5)
            self.assertEqual(error.exception.code, 501)
        self.assertEqual(self.get("HTML/group/app/data/sample.yaml"), b"HTML/group/app/data/sample.yaml")

    def test_reload(self):
        def token(path="HTML/group/app/"):
            return self.get(path, **{serve.REVISION_HEADER: "1"})
        before = token()
        (serve.content_root() / "other/index.html").write_text("different")
        self.assertEqual(token("HTML/group/app/"), before)
        (serve.content_root() / "group/app/data/sample.yaml").write_text("changed")
        after = token()
        self.assertNotEqual(after, before)
        (serve.ROOT / "HTML/_shared/fonts/demo.woff2").write_text("new")
        self.assertNotEqual(token(), after)


    def test_date_grouping_metadata(self):
        import json
        folder = serve.content_root() / "other"
        (folder / "index.html").write_text("<title>Sample</title>")
        data = dict(schema_version=2, app=dict(name="Sample", description="Example"),
                    appearance=dict(icon="lucide:file-text", color="primary"),
                    catalog=dict(space="general", tags=[]),
                    runtime=dict(runs="frame", keys=[], storage="none"))
        dates = {"created": "2025-12-31", "updated": "2026-01-01"}
        for value, expected in [(dates, "2026-01-01"), ({"created": "2025-12-31"}, "2025-12-31"), ({}, "")]:
            (folder / "_app.yaml").write_text(json.dumps(dict(data, dates=value)))
            rows = json.loads(self.get("catalog.json"))["rows"]
            row = next(r for r in rows if r["name"] == "Sample")
            self.assertEqual((row["section"], row["date"]), ("", expected))
        for value in ({"created": "2025-02-29"}, {"updated": "2024-01-01", "created": "2025-01-01"}):
            self.assertTrue(serve.check(dict(data, dates=value), None, folder))
