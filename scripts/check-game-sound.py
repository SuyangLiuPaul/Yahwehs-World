#!/usr/bin/env python3
"""B4R1 step 20 measurement (REVIEW-B4R1 4.2). Decodes every m4a with ffmpeg and checks the shared rules:
peak <= -6.0 dBFS after encoding; no click at either end (the first 0.4 ms and last 0.4 ms under 8% of the peak, so a 5 ms fade in and a 10 ms fade out are present);
at least 30% of the energy above 250 Hz; RMS (over the active part: first to last sample above 3% of the peak) -22 +/- 1.5 dB for foley and -20 +/- 1.5 dB for animals; no DC offset (under 5% of the RMS).
ox.m4a, camel.m4a and raven.m4a are optional (recordings only); if present they are held to the animal rules.
Usage: python3 scripts/check-game-sound.py [dir]   (default public/games/sound)   exit 0 = all pass"""
import numpy as np, subprocess, sys, os
SR = 44100
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'public', 'games', 'sound')
FOLEY = ['take', 'knock', 'page', 'chime', 'saw', 'cloth', 'stone', 'water']; ANIMALS = ['sheep', 'elephant', 'dove']; OPTIONAL = ['ox', 'camel', 'raven']
def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, '<f4').astype(float)
fails = []; print(f"{'cue':9} {'len s':>6} {'peak dB':>8} {'rms dB':>7} {'>250Hz %':>9} {'start%':>7} {'end%':>6} {'dc%':>5}")
for cue in FOLEY + ANIMALS + OPTIONAL:
    p = os.path.join(D, cue + '.m4a')
    if not os.path.exists(p):
        if cue in OPTIONAL: print(f'{cue:9} (no recording present: silent by design)'); continue
        fails.append(f'{cue}: missing'); print(f'{cue:9} MISSING'); continue
    x = load(p); pk = np.max(np.abs(x)); peak = 20 * np.log10(pk); rms = 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
    X = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); hi = X[f > 250].sum() / X.sum() * 100
    k = int(SR * .0004); start = np.max(np.abs(x[:k])) / pk * 100; end = np.max(np.abs(x[-k:])) / pk * 100; dc = abs(np.mean(x)) / (np.sqrt(np.mean(x ** 2)) + 1e-12) * 100
    act = np.nonzero(np.abs(x) > .03 * pk)[0]; rms = 20 * np.log10(np.sqrt(np.mean(x[act[0]:act[-1] + 1] ** 2)) + 1e-12)   # RMS over the active part (first to last sample above 3% of the peak)
    target = -22 if cue in FOLEY else -20; bad = []
    if peak > -6.0: bad.append(f'peak {peak:.1f} over -6.0')
    if start > 8: bad.append(f'click at start {start:.0f}%')
    if end > 8: bad.append(f'click at end {end:.0f}%')
    if hi < 30: bad.append(f'only {hi:.0f}% above 250 Hz')
    if abs(rms - target) > 1.5: bad.append(f'rms {rms:.1f} not {target} +/- 1.5')
    if dc > 5: bad.append(f'dc {dc:.1f}%')
    print(f'{cue:9} {len(x) / SR:6.2f} {peak:8.1f} {rms:7.1f} {hi:9.0f} {start:7.1f} {end:6.1f} {dc:5.1f}  ' + ('FAIL: ' + '; '.join(bad) if bad else 'ok'))
    if bad: fails.append(f'{cue}: ' + '; '.join(bad))
print('SOUND RULES OK' if not fails else 'FAILED: ' + ' | '.join(fails)); sys.exit(1 if fails else 0)
