# Implementation status

Foundation includes React + TypeScript + Vite, Sunset Orange UI, My Scripts CRUD, IndexedDB, Monaco Editor, metadata parser, popup and dashboard entries, and browser-specific manifest packaging.

## Runtime limitations to verify
- The background adapter registers enabled Auto Run scripts through userScripts.register.
- The userScripts API must be granted and supported by the target browser.
- Manual execution currently registers a one-time userscript and asks the user to reload the page; it is not yet instant execution.
- Runtime console forwarding from the userscript world is not implemented yet.
- Opera userScripts API support must be verified on the target Opera release.

These are explicit follow-up requirements; do not claim complete runtime parity until verified in real Firefox and Opera builds.