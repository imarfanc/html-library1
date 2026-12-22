# apis

Code that talks to an outside service, with one folder per service. Files here never touch the page.

`jsonbin/`, in the order it loads:

- `client.js` sends one request, adds the key and turns a bad reply into an error.
- `bins.js` creates, reads and updates any bin.
- `users.js` knows the shape of the users bin.
- `todos.js` knows the shape of the todos bin.

JSONBin replaces a whole bin on each save. `Bins.change` therefore reads the latest copy, edits it and sends it back. Two people saving at the same moment can still overwrite each other.

Docs: https://jsonbin.io/api-reference
