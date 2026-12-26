# Red-team pass 2

Reviewed `world/cx-redteam` at `32966eb` on 2026-12-10. The state and December minutes were read from Git objects `75468fc` and `cdcaaf1`. The minutes give the first pass's totals and say the fixes were left uncommitted in a separate worktree. This branch and its reachable history do not contain the first-pass findings by name. The overlap with that pass is therefore unverified. The offload rules leave all fix commits for the supervising session.

## Findings

### P1 · The declared App Store privacy label conflicts with in-app feedback

- Evidence at `src/gallery/feedback.ts:52`, `netlify/functions/feedback.mjs:93`, and `src-tauri/PrivacyInfo.xcprivacy:9`. A reader who presses Send can provide an email address and a support message. The app also provides diagnostics, and the backend sends the report to a mailbox. The native manifest already declares email address, customer support, and other diagnostic data. Apple requires every condition of the optional-disclosure exception to be met. This form does not display the submitter's name or account name and collects some context automatically. [Apple App Privacy Details](https://developer.apple.com/go/?id=info-1)
- Fix commit pending. The repository strips excess URL data as described below. The release owner must reconcile the App Store Connect label with the actual retained data before submission. This audit used the label stated in the task. Live listing metadata, third-party retention, and hosting log access were outside the worktree.
- Verification used `feedback page context contains only the public origin and path` and the existing gallery feedback function tests. A code test cannot verify the external listing correction.

### P2 · Native settings IPC could load stores outside the app's settings workflow

- Evidence at `src-tauri/capabilities/default.json:34`, `src-tauri/src/lib.rs:23`, and `src/platform/tauri.ts:29`. A compromised local WebView could call the store plugin's file-loading command with a renderer-supplied path. The app only needs one settings file. The broad grant also exposed bulk operations such as clear and reset. [Store default permissions](https://raw.githubusercontent.com/tauri-apps/plugins-workspace/v2/plugins/store/permissions/default.toml)
- Fix commit pending. Rust loads the existing `yw-settings.json` and the WebView looks it up in the plugin's loaded-store registry. The renderer receives five settings permissions and zero file-loading permissions. The storage contract and data path used by existing installs are preserved.
- Test `native settings IPC can access the preloaded store without creating stores` failed with `store:default` and passed with the explicit grants. The native adapter's mocked persistence and reload tests passed. Native compilation was blocked by the absent offline Cargo index packages.

### P2 · Native external links had excess opener permissions and a WebView fallback

- Evidence at `src-tauri/capabilities/default.json:11` and `src/shell/boot.ts:73`. On opener failure an external destination could replace the privileged app window. The plugin default granted URL opening for all HTTP, HTTPS, mail, and telephone destinations, as well as file reveal. [Tauri opener permissions](https://tauri.app/plugin/opener/)
- Fix commit pending. The native capability grants one opener command. It scopes the destinations to the installed app's HTTPS links, the project's GitHub release path, and the support mail address. Rejected opens leave the app page in the WebView. Existing web links opened in a new window keep their opener isolation.
- Tests `the native opener grants only URL opening` and `a rejected native opener never retries as in-app navigation` failed on the broad grant and fallback, then passed. Native plugin execution on an OS was unavailable.

### P2 · Game saves accepted malformed choices and completion state

- Evidence at `src/games/core/save.ts:12`, `src/games/core/state.ts:99`, and `src/games/games/ark/world.ts:44`. A malformed local save can pass the shape check even when fields outside a quest's answer reach the scene builders. Numeric fields feed geometry and loop bounds. Bad completion metadata can also skip normal resume steps.
- Fix commit pending. Choice geometry uses a numeric bound aligned with the largest editor count, and progress metadata must be finite with its expected type. The loader checks the 20 KiB limit before parsing. A bounded malformed record is backed up when storage allows, and a failed backup still allows play. Oversized input is not duplicated into the backup key.
- Tests `every stored game choice stays inside the renderer input bounds` and `invalid progress metadata is rejected and backup failures still return a fresh save`. The same choice scan went from zero of four rejected to four of four rejected. The earlier save round-trip, nested-choice, and queued-write checks passed.

### P2 · Vite development dependency had published advisories

- Evidence at `package-lock.json:1290`. The former lock selected 7.3.6, which the maintainer identifies as affected by dev-server issues including arbitrary file disclosure, cross-origin script execution with custom middleware, and remote code execution. The development host is the relevant exposure. The static publication path uses the emitted files. [File disclosure advisory](https://github.com/vitejs/vite/security/advisories/GHSA-rq7h-c2jc-7f22) [Custom middleware advisory](https://github.com/vitejs/vite/security/advisories/GHSA-9jrq-w75r-8gcw) [Code execution advisory](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7)
- Fix commit pending. Both the manifest minimum and the lock use 7.3.8. The upstream tag has the same dependency ranges. The lock integrity was cross-checked against two public lockfiles because the registry was unreachable. Installation and execution of the patched tarball remain unverified. [Upstream package metadata](https://raw.githubusercontent.com/vitejs/vite/v7.3.8/packages/vite/package.json)
- Test `the lockfile uses a Vite release with the 7.3 security fixes` failed on 7.3.6 and passed on 7.3.8.

### P2 · Feedback attached the query and fragment from the reader's URL

- Evidence at `src/gallery/feedback.ts:54` and `src/config/site.ts:109`. Submitting feedback after following a shared page link could retain arbitrary URL parameters in the support mailbox. The picture and reference are already reported in separate fields.
- Fix commit pending. Feedback and the prefilled mail fallback send the public origin and path. The same result applies to the web and shell paths.
- Test `feedback page context contains only the public origin and path` failed before the helper was wired into feedback and passed afterwards.

### P2 · Web pages lacked framing and document-base restrictions

- Evidence at `index.html:1`, `netlify.toml:111`, and `public/_headers:2`. The existing web header rules supplied MIME and referrer protections. They did not stop a third-party site framing the app or constrain an injected document base or object.
- Fix commit pending. The web deploy payload now carries three CSP directives through Netlify's `_headers` file. The native build strips that file and uses its own CSP. This web change covers framing, document base and object embedding. The generated pages still contain inline first-paint and forwarding scripts. [Netlify custom headers](https://docs.netlify.com/manage/routing/headers/)
- Test `the deploy payload carries browser framing and document-base restrictions` failed without the policy file and passed after it was added. The file was present in both web artifacts and absent after native frontend post-processing.

### P3 · Service worker Cache Storage ignored server opt-outs

- Evidence at `src/pwa/sw.ts:108`, `:149`, and `:196`. A 200 response marked private or no-store could be copied into the app cache and retained offline, because Cache Storage does not apply HTTP cache directives automatically.
- Fix commit pending. The shared response check covers runtime writes, install-time precache, and precache repair. Public resources with `no-cache` may still be saved for offline use. Existing runtime entries retain their normal expiry and eviction behavior. Current runtime routes serve static public resources.
- Test `runtime Cache Storage accepts public responses and respects response opt-outs` passed with public `no-cache` allowed and both explicit opt-outs refused. Existing worker request classification, offline cache budgets, and Netlify header checks also passed.

### P3 · Malformed reader and globe links could interrupt startup

- Evidence at `src/gallery/reader-page.ts:22`, `src/bible-book.ts:86`, and `src/main.ts:1039`. Fractional book indices reached a chapter-table lookup on the gallery surface and a data fetch on the full surface. The globe's manual escape decoding could throw before it registered the hash-change listener.
- Fix commit pending. Both readers require integer indices. The full reader retains book-name lookups and chapter clamping. The globe uses the platform URL parser and keeps its existing event, journey, and citation priority.
- Tests `legacy book and chapter queries accept only in-range integer indices` and `globe fragments decode route data once and preserve target priority` passed. The existing native deep-link tests passed.

### P3 · An invalid walk capture link could disable reader controls

- Evidence at `src/walk/capture.ts:31` and `:59`. An invalid capture link hid the interface and intercepted input before the stop was validated.
- Fix commit pending. Validation of the stop, camera override, and field of view happens before activating capture mode. Valid screenshot URLs retain capture behavior. This is a deliberate change in the walk path protected by the existing game branch freeze check.
- Test `a walk keeps its interface active until a capture stop has been validated` measured one capture activation on invalid input before the fix and zero afterwards. The previous camera-override and default-mode tests passed.

### P3 · The full bundle copied assets used only by the voxel comparison lab

- Evidence at `vite.config.ts:52` and `src/voxel/vox-compare.ts:35`. The comparison page is excluded from the production entry points, but its assets used to ship with the full site.
- Fix commit pending. The public staging pass excludes `models/vox2`. The same artifact scan found four files and 5,581,524 bytes with the original staging config, then zero files and zero bytes with the new config.
- Test `the full build excludes assets used only by the voxel comparison lab` failed before the exclusion and passed after the fix.

## Checked surfaces

- Native CSP has self-hosted scripts, explicit WebAssembly permission, object blocking, and an app-local picture protocol scope. I found no custom application command registrations or shell execution plugin, and the default capability targets the main window without a remote origin grant. The resolved Tauri 2.12.5 is outside the two upstream IPC advisory ranges reviewed. [Channel IPC advisory](https://github.com/tauri-apps/tauri/security/advisories/GHSA-w28w-mhc8-qvjv) [Origin advisory](https://github.com/tauri-apps/tauri/security/advisories/GHSA-7gmj-67g7-phm9)
- Traced app links and page fragments into the reader, scene lookup, and globe. The native router uses an allow-listed origin and internal route set. Picture IDs are bounded and resolved against the gallery index. The reviewed URL and game-save paths did not put raw input into HTML or dynamic evaluation. The service-worker message handler limits adoption to classified cacheable paths and bounds each batch. The reviewed app code uses worker messaging rather than a general window message bridge.
- Game saves use local storage on the web and the app settings store in the shell. Replays are reduced to a validated prefix before resuming or populating the collection. No game IndexedDB or upload path was found. Scoped picture paths and relative-path validation protect the offline file adapter.
- Reviewed static link generation, source attribution links, the browser opener wrapper, and the system opener. The code does not grant arbitrary native file or program opening. The direct channel's GitHub update check is disabled on the store channel.
- Scanned the built full, gallery, and post-processed shell frontends. Across those outputs the scan found zero source-map files, inline source-map references, current-worktree absolute paths in HTML/JS/CSS, test fixture paths, and game/voxel lab entry pages. The gallery and shell artifact scans used the data available in this worktree.
- The checked sources do not include an analytics or tracking SDK. The gallery serves its own fonts, native full-size gallery pictures use the project's web host, and the feedback endpoint is bypassed by the worker. Feedback submission and the corresponding disclosures are covered above. This was a source review, without a runtime traffic capture.

## Verification and release limits

- `node_modules/.bin/tsc --noEmit` passed. `npm run test:shell` passed 54 of 54. The focused `node --test tests/games/save.test.ts tests/gallery/pwa-core.test.ts tests/gallery/walk-capture.test.ts tests/shell/deeplink.test.ts tests/shell/security-config.test.ts tests/shell/site.test.ts tests/platform/tauri.test.ts` run passed 114 of 114.
- `npm run test:games` had 280 passes, 10 failures, and one skip. Eight failures need generated reader edition files. The two checks pinned to `e21955f` already failed before the walk capture fix. The intentional security edit under `src/walk` is an additional difference against that pin.
- `npm run test:gallery` had 246 passes, two failures, and one skip. The walker-line comparison needs `public/data/reader/catalogue.json`. The vocabulary allow-list check found three unused exceptions while the generated reader corpus was absent. No wording exemptions or test expectations were changed.
- `set -o pipefail; npm run build` stopped at `walkers:data` with `ENOENT` for `public/data/reader/catalogue.json`. Separate Vite bundle-only builds succeeded for full web, gallery web, and shell frontend with installed Vite 7.3.6. The gallery build emitted a worker with 81 precache entries and 2,751 KiB of resources. Shell post-processing removed web-only files and then stopped because the thumbnails were absent, so the native bundle size gate was not reached.
- `npm audit` failed to resolve `registry.npmjs.org` with `ENOTFOUND`. The targeted registry request for Vite 7.3.8 also failed DNS. This pass could not complete a registry-wide advisory scan or install and rebuild from the changed lockfile.
- `cargo check --manifest-path src-tauri/Cargo.toml --offline --locked --target-dir .redteam-tmp/cargo-target` exited 101 because the isolated Cargo index lacks `log`. No native build or device smoke test ran.
- The loopback server probe failed with `EPERM`. Playwright's cached Chromium and WebKit executables were absent. `npm run test:routes` exited 1 when headless system Chrome aborted during launch with `SIGABRT`. The required 375×812, 768×1024, and 1440×900 captures in both locales and the browser-level CSP and PWA checks remain pending.

## Supervisor verification (2026-12-10)

Checked on the integration machine with network access.

- Vite 7.3.8 exists on the registry and its integrity hash equals the lockfile's. `npm ci` into a copied `node_modules` installs `vite/7.3.8`; `npm run build` (full web surface) succeeds and `dist/_headers` is present, `dist/models/vox2` is absent.
- `cargo check` in `src-tauri` compiles, including the capability file (Tauri validates every permission identifier at build time). One change from the first version: a failure to open the settings store in Rust setup is logged instead of aborting app start, so a damaged settings file cannot stop the app from opening (the page then finds no store, as it did when its own load failed).
- Every external host linked from the gallery, reader and shell sources is inside the opener scope (checked by grep). The globe page (`index.html`, NOAA ETOPO link) is not part of the native bundle.
- Browser smoke on the built site: `bible.html?book=1.5&ch=2` threw `Cannot read properties of undefined (reading 'zh')` on the base and loads cleanly now. `test:routes` times out on `#r-open` on the base as well, so it is a stale script and not a regression.
- Tests against base `32966eb`: shell 45 to 54 passing, gallery 247 to 249 (one failure in both: church wording over the generated reader corpus, which comes from a Words checkout whose files differ from `src/reader/sources.lock.json`), games 289 to 291 with the two known frozen-base failures, reader unchanged (one failure in both: catalogue on disk, same cause).
- Behaviour change to know about: a stored game save larger than 20 KiB is no longer copied to `yw.games.bak` before a fresh save replaces it (the first version copied it). The oversized blob is therefore lost on the next write.

## For the owner: what feedback collects (App Store privacy label)

The label that says "No Data Collected" is wrong whenever the Send button exists. `src-tauri/PrivacyInfo.xcprivacy` already declares email address, customer support and other diagnostic data, all linked and not for tracking; the App Store Connect answers must say the same.

- Sent only when the reader presses Send: free-text message (optional, up to 4,000 characters), optional reply email, the ticked reasons, the picture id and Bible reference, the page origin and path (no query or fragment since this pass), language, Bible edition, theme, full user-agent string, device time with UTC offset, and viewport size.
- Where it goes: one HTTPS POST to `/api/feedback` on world.yahwehword.com (Netlify Function), which sends one email through Resend to the address in `FEEDBACK_TO` (the owner's mailbox). The email address, if given, is set as reply-to. If the function is unavailable the reader is offered a prefilled `mailto:` to support@yahwehword.com instead, which goes through the reader's own mail app.
- What the server keeps: nothing from the report itself. For the rate limit it keeps a per-day counter keyed by a salted SHA-256 hash of the client IP (16 hex characters, Netlify Blobs), no raw IP. Netlify and Resend keep their own request and delivery logs; their retention is outside this repository.
- Retention of the report is whatever the mailbox keeps; there is no deletion routine. If the owner wants a stated period, it has to be a policy for that mailbox.
- Not collected: no analytics or advertising SDK, no tracking, nothing is sent unless the reader presses Send.
