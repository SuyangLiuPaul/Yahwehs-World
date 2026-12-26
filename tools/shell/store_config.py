"""Render local signing configuration without opening any signing material."""
import json
import os
from pathlib import Path
import re
import sys

target, output = sys.argv[1:]
out = Path(output).resolve()
root = Path(__file__).resolve().parents[2] / 'src-tauri'
team = os.environ['APPLE_DEVELOPMENT_TEAM']
if not re.fullmatch('[A-Z0-9]{10}', team) or target not in ('ios', 'mac', 'all'):
    sys.exit('Invalid Apple team or store target')


def render(template, name):
    path = out / name
    path.write_text((root / template).read_text().replace('TEAMID_PLACEHOLDER', team))
    return str(path)


if target in ('mac', 'all'):
    profile = Path(os.environ['MAC_APPSTORE_PROFILE']).expanduser().resolve()
    if not profile.is_file():
        sys.exit('MAC_APPSTORE_PROFILE must point to an installed provisioning profile')
    config = json.loads((root / 'tauri.macos-appstore.conf.json').read_text())
    mac = config['bundle']['macOS']
    mac['entitlements'] = render('Entitlements.appstore.plist', 'Entitlements.plist')
    mac['files']['embedded.provisionprofile'] = str(profile)
    (out / 'store.json').write_text(json.dumps(config))
if target in ('ios', 'all'):
    render('ios/ExportOptions.appstore-manual.plist', 'ExportOptions.plist')
