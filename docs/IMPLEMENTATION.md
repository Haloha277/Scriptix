# SCRIPTIX implementation status

## Implemented
- React + TypeScript + Vite extension UI with Sunset Orange palette.
- Monaco JavaScript editor, multiple open tabs, script metadata parser.
- Userscript CRUD, search, enabled/disabled filtering, sorting, duplicate, JSON import/export.
- IndexedDB persistence for scripts, settings, and console logs.
- Firefox and Opera package targets.
- Runtime console/error forwarding through the dedicated user-script message event.
- Active-tab execution through `userScripts.execute()` where supported.
- Rebuild registration set from persisted scripts, avoiding reliance on in-memory service-worker state.
- Per-site permission request before enabling or manually running a script.
- Disable All persists each script as disabled rather than only clearing transient registrations.

## Automated verification
- TypeScript typecheck.
- Vite production build.
- Firefox package build.
- Opera package build.
- Metadata parser unit tests.

## Not yet verified
- Installation and runtime behavior in actual Firefox and Opera desktop releases.
- Firefox XPI is unsigned; permanent installation requires signing through Mozilla Add-ons.
- Pixel-level comparison against the original user-provided design image. That source image was not available for inspection during the current implementation pass.
- Browser-specific permission prompts, script persistence across restart/update, and console bridge must still be manually tested on both browsers.

Do not describe this build as a verified production release until the real-browser test matrix passes.
