# SCRIPTIX Architecture

React dashboard and popup share UI components. IndexedDB stores scripts and logs. Background context owns browser API registration and lifecycle. Metadata parser reads userscript headers. A browser adapter isolates browser-specific behavior.

Scripts are registered through WebExtensions userScripts. SCRIPTIX does not bypass CSP, origin restrictions, permission prompts, or website security controls. Host access is optional. Only enable scripts you trust.

Firefox requires signing for normal XPI distribution. Opera can load unpacked builds and ZIP packages; store distribution may impose further validation.