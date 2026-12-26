# RESUME: World 1.0.0 gap fixes (2026-12-22, 23:59, browser and builds on hold)

Worktree `/Volumes/androidbuild/offload-work/world-1.0-int`, branch `world/1.0-int`. Nothing pushed. Eight fix commits sit on top of b803772 (39b3157 to 7a59f34) and are **not yet built, type-checked as a whole, tested or looked at**. The coordinator stopped all browser, vite, tsc and build work until further word.

**When the hold is lifted, in this order (one job at a time, under the lock, `nice -n 15`):**
1. `~/offload-internal/world/tools-1222/chk.sh 40 'bash ~/offload-internal/world/tools-1222/batch1.sh'` (tsc, gold gate, touched tests). Add `ark-views`, `rig-crowd`, `tour`, `framing`, `b4r1-static`, `b4r2-capital`, the tabernacle game tests.
2. Pictures with `gpu.sh`: temple 0 1 4 6 7 10, tabernacle 0 3 7 10 11, palace 0 3 5 10, ark 0 1 2 3 4 8 11 13, Nehemiah 11 13; phone ark 0, tabernacle 11, palace 10; games t4.2 s4.3 oxen and the finishes; the walk interface in 4 languages. Use a NEW output folder: `walks.mjs` skips files that exist. Compare with `shots/merged-1222/`.
3. `python3 -I scripts/measure-mhp-evenness.py <folder> --ext jpg` (peak gate, D33).
4. `set -o pipefail; npm run build`, then `npm run app:dist`; re-pin `tests/games/builders-unchanged.test.ts` to the walks commit in its own commit, with the reason.
5. The older steps below (home cards, verify:shell, verify:pwa, verify:gallery, owner pictures, WebKit).

**Seen so far (dev build, before the last edits):** throne lions, bucklers, Sea oxen, ark 2, tabernacle 11, temple 7 and 10, phone ark 0. **Never seen yet:** lily capitals, masonry, veil, flames, hill dressing, throne wall, dark hull, sacks and jars, Nehemiah crowd and temple, all game edits, all interface edits.

**Must not enter the build:** the two robed bodies in `~/Builds/world-cherub-opus`. Olive files belong to `opus/world-olive`: merge only when told.

---
# Older: World 1.0.0 integration (paused 2026-12-22 13:42, Words and Sword first)

Worktree `/Volumes/androidbuild/offload-work/world-1.0-int`, branch `world/1.0-int`. Nothing pushed.

**State:** games/b4, walks/r6-astra, world/cx-i18n, world/cx-redteam and world/redteam1 are all merged. App build and CSP check pass. All five walks (134 stop views), the games, the walk interface and the shell are captured in Chrome. `world-walks-astra` still has its uncommitted cherub clean-up work: leave it.

**Exact next step:**
1. `git status` and `git log -3`. Take the lock with `mkdir ~/offload-internal/world/.gpu-lock`; if it exists, another job (probably the olive trees) has it: wait.
2. Start the servers: `node <scratch>/serve.mjs 8851` (serves dist-shell) and `npx vite --port 8852 --strictPort --host 127.0.0.1` (games). Scratch is `/private/tmp/claude-2083004396/s/027631324309/scratchpad/int1222/`; it may be gone after a reboot.
3. Run `bash <scratch>/final.sh` under the lock: the Home empty-card check, then `check`, `verify:shell`, `verify:pwa`, `verify:gallery` with `WORDS_ROOT=/Volumes/androidbuild/cl-world-rc-words`.
4. Look at the **[sheet]** items in `GAPS-2026-12-22.md` at full size, and at the uninspected shell, hud and game language/theme shots. Settle the counts and remove "PARTIAL".
5. Make `handoff/owner/cherubim-2026-12-22.png` from shots `merged-1222/owner/`: t-pair, t-near-b, k-side-a, k-near. Make `handoff/owner/overview-2026-12-22.png`, best view of each walk and game. **Neither exists yet.**
6. Find a WebKit route (Playwright WebKit needs an install, so ask), then start packages A and F.

**Needs an answer:** the owner on what he dislikes in the cherubim; the lead on whether the evenness gate may be relaxed so gold can look like metal.

**Environment (gitignored):** `node_modules` links to `cl-world-walks-int2/node_modules` (vite 7.3.6, the lock file wants 7.3.8); `public/pictures` was copied from `cl-world-rc`.
