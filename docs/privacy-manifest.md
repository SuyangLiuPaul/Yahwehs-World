# Apple privacy manifest and App Store Connect draft

This is a source-based draft for the iOS and macOS app, not a completed
App Store Connect submission. It reflects the code in this checkout; verify
the generated dependencies, built archives, hosting logs and email service
before submitting. In particular, **Data Not Collected is not the right
default**: the optional feedback form sends information to the team.

## Data flows

- The release shell registers the opener, store, filesystem, HTTP, OS and
  deep-link plugins; logging is enabled only in debug builds
  (`src-tauri/src/lib.rs:10`). The corresponding dependencies are in
  `src-tauri/Cargo.toml:21` and `package.json:37`.
- The shell bundles thumbnails and reader data and normally requests full
  pictures from `world.yahwehword.com` (`src/config/site.ts:4`,
  `src/gallery/media.ts:8`, `scripts/shell-dist.mjs:51`). Those picture URLs
  identify the requested scene and the server necessarily receives a network
  address. Hosting/CDN request-log retention and any third-party processing
  are not established by the repository.
- A reader can send feedback from the home or picture page
  (`src/gallery/home.ts:197`, `src/gallery/scenes-page.ts:258`). On Send,
  the form posts the message, optional reply email, reasons, picture ID and
  context to the site's `/api/feedback` (`src/gallery/feedback.ts:24`,
  `src/gallery/feedback.ts:78`, `src/gallery/feedback.ts:176`). Context
  includes the current page/reference, language, edition, theme, user agent,
  local time and viewport (`src/gallery/feedback.ts:47`). The server validates
  and places the report in an email (`netlify/functions/feedback.mjs:95`,
  `netlify/functions/feedback.mjs:124`, `netlify/functions/feedback.mjs:192`).
  It also uses an IP-derived hash for feedback rate limits, including a
  server-side daily counter (`netlify/functions/feedback.mjs:65`,
  `netlify/functions/feedback.mjs:77`, `netlify/functions/feedback.mjs:173`).
  A failed submission offers a user-initiated mailto fallback
  (`src/gallery/feedback.ts:64`, `src/gallery/feedback.ts:207`).
- Store builds do not run the GitHub update check; direct builds can request
  GitHub's latest release (`src/shell/boot.ts:91`,
  `src/platform/tauri.ts:127`). Links and sharing are handed to the OS or
  clipboard (`src/platform/tauri.ts:116`, `src/platform/web.ts:37`).
- Locale, recent reading and reader preferences are stored locally in web
  storage (`src/reader/session.ts:56`, `src/reader/session.ts:153`). The
  reader can cache content in Cache Storage (`src/reader/store.ts:40`,
  `src/reader/store.ts:72`). The Tauri store uses `yw-settings.json`, and the
  files adapter writes optional offline pictures in app-local storage
  (`src/platform/tauri.ts:29`, `src/platform/tauri.ts:69`,
  `src/platform/tauri.ts:74`); the offline-pictures entry is currently absent
  (`src/shell/boot.ts:22`). A source search found no IndexedDB use.
- Searches of the app sources and dependencies listed in the manifests found
  no analytics or crash-reporting integration. The debug-only log plugin is
  not a network crash reporter. This does not establish the practices of the
  CDN, server logs, the email provider, or uninspected generated dependencies.

## Declarations in `src-tauri/PrivacyInfo.xcprivacy`

Reviewed 2026-11-24 (independent check of the Codex draft). `NSPrivacyTracking`
is false and `NSPrivacyTrackingDomains` is empty. Three data types, all
**linked** (an optional reply address can come with any report), **not used
for tracking**, purpose **App Functionality**. Apple's App Functionality
purpose explicitly includes "perform customer support". There is no separate
Customer Support purpose key.

| Apple's category | Evidence |
| --- | --- |
| Email Address | Optional reply address submitted with feedback (`src/gallery/feedback.ts:179`, `:191`), validated and put in the report e-mail (`netlify/functions/feedback.mjs:95`). |
| Customer Support | The note, the chosen reasons and the picture ID/reference the report is about (`src/gallery/feedback.ts:48`–`50`, `:191`). |
| Other Diagnostic Data | User agent, viewport, theme, edition, language and local time attached to the report (`src/gallery/feedback.ts:52`–`60`). |

Removed from the Codex draft:

- **Other User Content.** It is the same feedback text already declared as
  Customer Support. Apple's Customer Support type is the user's data from a
  support request, so declaring the text twice over-states what is collected.
- **Product Interaction.** The picture/reference in a report is the subject of
  that support request (Customer Support). Full-picture fetches from
  `world.yahwehword.com` are ordinary content requests. The app attaches no
  identifier and the site code keeps nothing; CDN log retention is an owner
  check.
- **Other Data Types.** The feedback rate limit stores only a count under a
  salted, truncated hash of the IP (`netlify/functions/feedback.mjs:65`–`82`),
  never joined to the report. Words and Sword run the same counter and declare
  nothing for it. Apple has no IP-address data type.

No Coarse Location: unlike Words and Sword, `feedback.mjs` reads no country
or geo header, and the report e-mail contains no IP.

### Required-reason APIs

- **File timestamps: `C617.1`.** The shell exposes the filesystem plugin
  (`src-tauri/src/lib.rs:15`); its granted `stat` and other file operations are
  scoped to app-local pictures (`src-tauri/capabilities/default.json:21`,
  `src-tauri/capabilities/default.json:42`). The adapter checks those files
  (`src/platform/tauri.ts:74`, `src/platform/tauri.ts:95`), and the locked
  [filesystem plugin's `stat` implementation](https://github.com/tauri-apps/plugins-workspace/blob/fs-v2.7.1/plugins/fs/src/commands.rs#L932-L950)
  calls file metadata APIs. `C617.1` covers app-container metadata. The
  app does not show a user-selected external-document flow, so `3B52.1` is
  not declared.
- **User defaults:** no direct `UserDefaults`/`NSUserDefaults` use was found
  in the checked-in app source. Web `localStorage` and the JSON store do not
  prove a native UserDefaults call. `CA92.1` is therefore not declared solely
  because WKWebView is present. Check the actual generated native code and
  linked dependencies; if they access app-only defaults, add the evidenced
  reason before submission.
- **System boot time, disk space, active keyboards:** no direct use was found
  in the checked-in app source, so no reason is declared. The adapter's
  storage estimate returns an indexed byte count and a null quota, rather
  than querying device free space (`src/platform/tauri.ts:61`,
  `src/platform/tauri.ts:107`). Generated dependencies and release binaries
  have not been audited for additional calls.

Reason definitions and restrictions are in
[Apple's required-reason documentation](https://developer.apple.com/documentation/bundleresources/app-privacy-configuration/nsprivacyaccessedapitypes/nsprivacyaccessedapitypereasons).

## App Store Connect

Select **Yes, we collect data from this app**. Data linked to the user: Email
Address, Customer Support, Other Diagnostic Data, each for App Functionality,
not used for tracking. Nothing else is collected. The same answers apply on
iOS and macOS.

## Packaging and remaining verification

The canonical manifest lives outside `src-tauri/gen/`, which is ignored and
regenerated (`.gitignore:11`). `bundle.resources` maps it to the macOS app's
`Contents/Resources/PrivacyInfo.xcprivacy` (`src-tauri/tauri.conf.json`). On
iOS Tauri puts bundle resources in an asset folder, so the existing
`tools/shell/ios_patch.py` adds the canonical file directly to the iOS target's
resources and runs XcodeGen. The store workflow runs that patch after iOS init
(`tools/shell/build_store.sh:40`). A bare `tauri ios init` must also be
followed by that patch; otherwise the required root-level iOS copy is not
established. Apple specifies the required bundle locations
[here](https://developer.apple.com/documentation/bundleresources/adding-a-privacy-manifest-to-your-app-or-third-party-sdk).

This checkout did not contain `src-tauri/gen/apple`, a Podfile.lock, or an
app archive. The real generated `app.xcodeproj/project.pbxproj` could not be
inspected or linted here. The patch was tested using an XcodeGen fixture, not
the real Tauri project. Before submission, regenerate and patch the project,
lint its actual pbxproj, inspect the generated resources phase and both built
app bundles, audit the resolved pods/crates and their privacy manifests, and
confirm network, email and provider retention/identity/tracking practices.
Update the manifest and these answers if any of those checks reveal more data
or required-reason API use.

Review note (2026-11-24): `tools/shell/ios_patch.py` was run three times
against a Tauri-shaped `project.yml` fixture, with xcodegen stubbed. The first
run inserts `../../PrivacyInfo.xcprivacy` (`buildPhase: resources`) after
`LaunchScreen.storyboard`. Later runs change nothing. The result parses as
YAML, and the relative path resolves to `src-tauri/PrivacyInfo.xcprivacy`
from `src-tauri/gen/apple`. `tauri.conf.json` is valid JSON. The locked
wry 0.57.1, tao 0.37.2, tauri 2.12.5 (including the iOS Swift API) and the
fs/os/http plugin sources show no UserDefaults, disk-space, boot-time or
keyboard API calls. The bundle report is still the final check.
