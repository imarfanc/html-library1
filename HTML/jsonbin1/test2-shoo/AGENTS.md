# test2-shoo

A todo list for several people. Shoo signs them in with Google and JSONBin stores the data. It is a learning project, so keep each file small and give it one job.

## Folders

| Folder | Job |
| --- | --- |
| `apis/jsonbin/` | Every request to JSONBin. Nothing else calls it. |
| `configs/` | Keys, bin ids and settings. |
| `data/seed/` | Sample records to put in new bins. |
| `data/presets/` | What a new person starts with. |
| `src/js/` | Sign-in, session and the page. |
| `src/css/` | Styles. |
| `svgs/` | Icons. |

## What happens at sign-in

1. `src/js/auth.js` sends the browser to Shoo.
2. Shoo returns to `/shoo/callback`. That page is `SHOO_CALLBACK` in the root `serve.py`, because Shoo only accepts that path or `/auth/callback`.
3. Shoo's script saves a token in this browser and comes back here.
4. `src/js/app.js` saves the person in the users bin, then starts a session.
5. It loads their list from the todos bin. A new person gets the preset.

## Limits to know

- This is safe only for you, on this Mac. The browser holds the JSONBin key, so anyone using the page could read or change every record. The token's signature is not checked either. A real app does both on a server.
- Shoo's token lasts about five minutes. `src/js/session.js` keeps people signed in for longer.
- Never save the token in JSONBin.
- Use `http://127.0.0.1:8123`. Shoo gives the same person a different id on `localhost`, so the page redirects from there.
- Scripts are plain `defer` scripts, not modules. Their order in `index.html` matters.
