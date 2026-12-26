#!/usr/bin/env python3
"""Idempotent patch of the generated Xcode project (src-tauri/gen/apple), re-applied after every `cargo tauri ios init`.

Adds the localised names and privacy manifest to the app target, then regenerates app.xcodeproj with xcodegen.
It touches only files under the directory it is given.
The team id is never written here: export APPLE_DEVELOPMENT_TEAM=<10-character team id> before `cargo tauri ios init`.
"""
import pathlib
import subprocess
import sys

root = pathlib.Path(sys.argv[1])
spec = root / "project.yml"
text = spec.read_text()
LINE = "      - path: ../../locales\n"
if LINE in text:
    print("   project.yml already lists the localised names")
else:
    anchor = "      - path: LaunchScreen.storyboard\n"
    assert anchor in text, "project.yml has no LaunchScreen.storyboard source to anchor on"
    spec.write_text(text.replace(anchor, anchor + LINE, 1))
    print("   project.yml: added ../../locales")
    subprocess.run(["xcodegen", "generate", "--spec", str(spec), "--project", str(root)], check=True)

# Tauri's bundle resources enter an asset folder on iOS. Apple requires this file at the app bundle root,
# so Xcode must also copy the tracked manifest directly as an app target resource.
text = spec.read_text()
PRIVACY = "      - path: ../../PrivacyInfo.xcprivacy\n        buildPhase: resources\n"
if PRIVACY in text:
    print("   project.yml already lists the privacy manifest")
else:
    anchor = "      - path: LaunchScreen.storyboard\n"
    assert anchor in text, "project.yml has no LaunchScreen.storyboard source to anchor on"
    spec.write_text(text.replace(anchor, anchor + PRIVACY, 1))
    print("   project.yml: added ../../PrivacyInfo.xcprivacy")
    subprocess.run(["xcodegen", "generate", "--spec", str(spec), "--project", str(root)], check=True)

# Externals/ holds libapp.a (linked through the dependency below); as a plain source it was also copied into the bundle as a
# resource, and App Store Connect rejects the upload (90171, "libapp.a binary file is not permitted"). Keep it out of the resources.
text = spec.read_text()
EXT = "      - path: Externals\n"
EXT_FIXED = EXT + "        buildPhase: none\n"
if EXT_FIXED in text:
    print("   project.yml already keeps Externals out of the resources")
else:
    assert EXT in text, "project.yml has no Externals source"
    spec.write_text(text.replace(EXT, EXT_FIXED, 1))
    print("   project.yml: Externals is not a resource")
    subprocess.run(["xcodegen", "generate", "--spec", str(spec), "--project", str(root)], check=True)

# The app icon: the Lion & Lamb mark from src-tauri/icons/ios (init writes the Tauri default; TestFlight showed it for build 1).
subprocess.run([sys.executable, str(pathlib.Path(__file__).with_name("icons_patch.py")), "ios", str(root)], check=True)

# App Store signing (manual, the "YW World iOS AppStore v2" profile). Only when APPLE_DEVELOPMENT_TEAM is set; ids and profile names only.
import os
if os.environ.get("YW_IOS_MANUAL_SIGNING") == "1":
    text = spec.read_text()
    ANCHOR = "        ENABLE_BITCODE: false\n"
    SIGN = ("        CODE_SIGN_STYLE: Manual\n        CODE_SIGN_IDENTITY: Apple Distribution\n"
            "        PROVISIONING_PROFILE_SPECIFIER: YW World iOS AppStore v2\n")
    if "PROVISIONING_PROFILE_SPECIFIER" in text:
        print("   project.yml already signs manually")
    else:
        assert ANCHOR in text, "project.yml has no ENABLE_BITCODE anchor"
        spec.write_text(text.replace(ANCHOR, ANCHOR + SIGN, 1))
        print("   project.yml: manual signing with the v2 profile")
        subprocess.run(["xcodegen", "generate", "--spec", str(spec), "--project", str(root)], check=True)
