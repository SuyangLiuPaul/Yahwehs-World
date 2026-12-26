#!/bin/sh
# quick capture of selected stops into a scratch dir: walk-dev.sh <dir> <walk> <stops> [engines]
cd "$(dirname "$0")/.." && node scripts/zz-audit.mjs "$1" --port 8793 --gate 0 --walks "$2" --stops "$3" --engines "${4:-cr-desk}"
