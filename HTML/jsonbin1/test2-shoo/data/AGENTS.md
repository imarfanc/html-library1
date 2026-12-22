# data

Starting data. The app reads these files and never writes to them. Live data is in JSONBin.

- `seed/` fills new bins with made-up people, so there is something to look at. It is used once, when the bins are created.
- `presets/` holds the list each new person starts with. It is used at their first sign-in.

These are `.js` files because `serve.py` does not serve JSON from folders inside `data/`. Use invented people and `example.com` addresses only.
