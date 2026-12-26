#!/usr/bin/env python3
"""Add one animal recording (ox, camel or raven) to public/games/sound/ and its ledgers.

Usage (run from the repo root, never from inside the download folder):
  python3 -I scripts/audio/add-recording.py <downloaded-file> <id> --page <commons file page URL> \
      --file-url <upload URL> --author "<author>" --licence "<licence>" [--start S] [--dur D]

- <downloaded-file> is untrusted data: it is only decoded by ffmpeg into a temporary WAV.
- Without --start, the loudest window of --dur seconds (default 0.8) is chosen.
- Output to the B4R1 4.2 rule (same as synth-foley.py): mono 44.1 kHz AAC 56k, RMS -20 dBFS over the active part,
  decoded peak <= -6.15 dBFS, 5 ms fade in / 10 ms fade out.
- Updates public/games/sound/SOURCES.json (status shipped, credit line) and appends a row to handoff/MANIFEST-assets.md.
  Only CC0, public domain and CC BY are accepted (no SA, NC, ND)."""
import argparse, json, os, subprocess, sys, tempfile
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__))))
import importlib.util
spec = importlib.util.spec_from_file_location('foley', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'synth-foley.py'))
foley = importlib.util.module_from_spec(spec); spec.loader.exec_module(foley)   # defines helpers only; main is guarded
SR = foley.SR
OK_LICENCES = ('cc0', 'public domain', 'cc by 4.0', 'cc by 3.0', 'cc by 2.0', 'cc by 2.5', 'cc by 1.0')

def limit(x, lim):
    """Smooth peak limiter: per-sample gain min(1, lim/|x|), attack about 1 ms (look-ahead by a running min), release 40 ms."""
    from scipy.ndimage import minimum_filter1d
    g = np.minimum(1.0, lim / (np.abs(x) + 1e-12)); g = minimum_filter1d(g, int(SR * .002))
    rel = np.exp(-1 / (SR * .040)); out = np.empty_like(g); c = 1.0
    for i, v in enumerate(g):
        c = v if v < c else v + (c - v) * rel; out[i] = c
    return x * out

def loud(seg, rms_db=-19.6, peak_db=-6.6):
    """RMS -20 +/- 1.5 over the active part with peak <= -6 dBFS: a recording with a crest factor over 14 dB needs limiting, not only gain."""
    x = foley.finish(seg, rms_db, peak_db=0)   # fades and lead; gain to the RMS target, unlimited
    lim = 10 ** (peak_db / 20)
    for _ in range(10):
        x = limit(x, lim)
        act = np.nonzero(np.abs(x) > .03 * np.max(np.abs(x)))[0]; core = x[act[0]:act[-1] + 1]
        r = 20 * np.log10(np.sqrt(np.mean(core ** 2)) + 1e-12)
        if abs(r - rms_db) < .2 and np.max(np.abs(x)) <= lim * 1.001: break
        x = x * 10 ** ((rms_db - r) / 20)
    return foley.fades(np.clip(x, -lim, lim))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('id', choices=['ox', 'camel', 'raven'])
    ap.add_argument('--page', required=True); ap.add_argument('--file-url', required=True)
    ap.add_argument('--author', required=True); ap.add_argument('--licence', required=True)
    ap.add_argument('--start', type=float); ap.add_argument('--dur', type=float, default=.8)
    a = ap.parse_args()
    lic = a.licence.strip().lower()
    if lic not in OK_LICENCES:
        sys.exit(f'licence not allowed: {a.licence} (only CC0, public domain, CC BY)')
    root = os.getcwd(); out = os.path.join(root, 'public/games/sound', f'{a.id}.m4a')
    with tempfile.TemporaryDirectory() as tmp:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', a.src, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
        x = np.frombuffer(raw, '<f4').astype(float)
        n = int(SR * a.dur)
        if a.start is None:
            e = np.convolve(x ** 2, np.ones(n), 'valid'); s = int(np.argmax(e))
        else:
            s = int(SR * a.start)
        seg = x[s:s + n]
        from scipy.signal import butter, sosfilt
        seg = sosfilt(butter(4, 80, 'hp', fs=SR, output='sos'), seg)   # rumble and wind off, as for the elephant
        wav = os.path.join(tmp, f'{a.id}.wav'); foley.wavout(wav, loud(seg)); foley.encode_checked(wav, out)
    start_s = s / SR
    change = f'mono, trimmed to {a.dur:.2f} s from {start_s:.2f} s, 80 Hz high-pass, RMS -20 dBFS, peak <= -6 dBFS, 5/10 ms fades, AAC 56k'
    credit = {'ox': 'Ox', 'camel': 'Camel', 'raven': 'Raven'}[a.id] + f' sound: {a.author}, {a.licence} (Wikimedia Commons)'
    p = os.path.join(root, 'public/games/sound/SOURCES.json'); d = json.load(open(p))
    for r in d['sounds']:
        if r['id'] == a.id:
            r.clear(); r.update(id=a.id, file=f'{a.id}.m4a', source=f'{a.page} ({a.file_url.split("?")[0]}), {change}', author=a.author, licence=a.licence, status='shipped', credit=credit)
    json.dump(d, open(p, 'w'), ensure_ascii=False, indent=2); open(p, 'a').write('\n')
    m = os.path.join(root, 'handoff/MANIFEST-assets.md')
    keep = [l for l in open(m).read().splitlines(True) if not l.startswith(f'| `public/games/sound/{a.id}.m4a` |')]
    open(m, 'w').write(''.join(keep))   # one row per recording: a re-run replaces it
    open(m, 'a').write(f'| `public/games/sound/{a.id}.m4a` | {a.id} call, {os.path.getsize(out)} bytes | {a.page} — file {a.file_url.split("?")[0]} | {a.licence}, author {a.author}; credited in the games Settings → Credits | {change} | active (games) |\n')
    print('ok', out, os.path.getsize(out), 'bytes; start', round(start_s, 2))

if __name__ == '__main__':
    main()
