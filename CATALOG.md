# htmls-library1 native catalog v1

GET http://127.0.0.1:8123/catalog.json (application/json UTF-8, X-Preview: htmls-library1, Cache-Control: no-store). GET / is the browser library. Use this endpoint for discovery. Do not scan disk or rebuild URLs. Resolve row.url and links[].url against this origin. Only /HTML/ paths are served for pages. Canonical index URLs end in / and other HTML uses the filename. No short paths.

Example shape (illustrative values)
```json
{"schema_version":1,"name":"htmls-library1","mode":"folder","server":{"port":8123,"preview":"htmls-library1"},"rows":[{"id":"HTML/metronome1","folder":"HTML/metronome1","page":"index.html","url":"/HTML/metronome1/","name":"Metronome","about":"Description","color":"primary","group":"","icon":"","space":"general","section":"","tags":["music"],"links":[],"catalog_section":"","icon_name":"lucide:metronome","favicon":"/HTML/metronome1/svgs/favicon.svg"}]}
```

All shown keys always present. All row values strings except tags (string array) and links (array of {label,path,url} strings, path relative to folder, url absolute-path). icon is raw base64 SVG or empty, not a URL. favicon is an origin-relative URL or empty. group is the folder group display name or empty. section is empty for apps, "Standalone HTML" or "Needs attention" otherwise. catalog_section is the app manifest section. id is folder for apps, folder/page for standalone files. mode is folder, space, tag or none. No credentials required. Use row.url for navigation, including /HTML/metronome1/ and /HTML/stamps1/.
