# Signing setup for Yahweh's World

Keep signing material and backups outside the repository. The store bundle ID is `com.yahwehword.world`.

## Apple

Set `APPLE_DEVELOPMENT_TEAM`, `ASC_KEY_ID`, `ASC_ISSUER_ID` and `BUILD` in the local release environment.
For Mac also set `APPLE_SIGNING_NAME` and `MAC_APPSTORE_PROFILE` (the installed profile path).
Use `tools/shell/build_store.sh ios` or `tools/shell/build_store.sh mac`. It generates local plists and the
Mac configuration from the checked-in templates. The iOS profile must support Associated Domains.
Keep the distribution and Mac installer identities in the local signing keychain.

## Android

The direct APK retains the original app ID and needs its own independently verified
`DIRECT_APK_CERT_SHA256`, `KEYSTORE`, `KEY_ALIAS` and `YW_KEYSTORE_PASSWORD`.
The Play upload credential below is separate. Never use its fingerprint for the direct APK.

SHA-256 of the upload certificate: 49:C2:41:EB:0D:D6:87:1F:60:76:82:7C:86:71:47:EC:38:F6:C4:67:44:D6:C0:27:5F:3A:BA:DF:91:E0:5F:73
(the Play App Signing certificate, shown in Play Console > App integrity, is the one for `assetlinks.json`).
Gradle takes the path and alias from `ORG_GRADLE_PROJECT_ywKeystorePath` and `ORG_GRADLE_PROJECT_ywKeyAlias`.
Use `YW_KEYSTORE_PASSWORD` and, if different, `YW_KEY_PASSWORD` for the key. Keep credentials out of project files.
