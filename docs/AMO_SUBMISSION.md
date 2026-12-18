# Firefox Add-on submission notes

## Build from source

Requirements: Node.js 22 or newer and npm.

```sh
npm install
npm run typecheck
npm test
npm run build:firefox
npm run lint:amo
```

The Firefox package is written to `artifacts/scriptix-firefox-unsigned.xpi`.
The build is reproducible from this repository using the official npm package manager.
The extension bundles its background entry as a self-contained script and includes no remote executable code.

## Data and permissions

SCRIPTIX stores userscripts, settings, and console history locally in IndexedDB. It does not transmit user data to a remote service. Firefox manifest declares `data_collection_permissions.required: ["none"]`.

Host permissions are optional and requested for the user-selected sites where a script is enabled or manually run. The `userScripts` permission is optional in Firefox and requested at runtime. SCRIPTIX does not request access to all sites at installation.

## Reviewer test notes

1. Install the signed AMO build in Firefox 153 or later.
2. Open the extension dashboard and create a userscript with a specific `@match` pattern for a test page controlled by the reviewer.
3. Enable the script and approve the requested site permission.
4. Reload the matching page and confirm the script executes.
5. Open the editor, change the script, save, and reload the page to verify the updated source.
6. Use Run on an active HTTP/HTTPS tab to verify one-off execution.
7. Check Console, Logs, and Errors for the script's output.
8. Disable the script, reload the page, and confirm it no longer runs.
9. Restart Firefox and confirm enabled scripts are restored.

No reviewer account or external credentials are required. User scripts are supplied and controlled by the end user.

## Add-ons Linter note

The production package currently produces two `UNSAFE_VAR_ASSIGNMENT` warnings on the bundled React DOM runtime's generic DOM-property handling for the `innerHTML` property. A source audit found no application-authored use of `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, or React's `dangerouslySetInnerHTML`. SCRIPTIX renders script metadata and user-controlled text through React text nodes and does not inject userscript source as dashboard HTML. These two warnings are framework-runtime false positives rather than application code paths. The Mozilla Add-ons Linter reports zero errors.
