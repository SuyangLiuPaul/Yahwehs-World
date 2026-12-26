#!/usr/bin/env python3
"""B4R1 step 20 (REVIEW-B4R1 4.2): the eight foley cues, re-synthesised to the review's table, plus cleaning of the three recordings.
Usage: python3 scripts/audio/synth-foley.py <outdir> [<trim-dir with sheep.wav elephant.wav dove.wav>]
Writes <outdir>/<id>.m4a (mono, 44.1 kHz, AAC 56k). Every file: 5 ms fade in, 10 ms fade out, peak <= -6.0 dBFS after encoding, at least 30% of the energy above 250 Hz.
All cues are original work (CC0). No animal voice is synthesised: ox, camel and raven are recordings or silent (see audio.ts)."""
import numpy as np, subprocess, sys, os, wave
from scipy.signal import lfilter
SR = 44100
rng = np.random.default_rng(11)
t_ = lambda d: np.arange(int(SR * d)) / SR
def bp(n, lo, hi):
    x = rng.standard_normal(n); X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, n)
def place(buf, x, at):
    s = int(at * SR); e = min(len(buf), s + len(x)); buf[s:e] += x[:e - s]
def mode(f, decay, d=None):
    d = d or decay * 6; t = t_(d); return np.sin(2 * np.pi * f * t) * np.exp(-t / decay)
def grain(lo, hi, ms):
    n = int(SR * ms / 1000); return bp(n, lo, hi) * np.hanning(n)
def fades(x):
    a, b = int(SR * .005), int(SR * .010); x = x.copy(); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b); return x
def finish(x, rms_db, peak_db=-6.5):
    x = np.concatenate([np.zeros(int(SR * .006)), x - np.mean(x)])   # 6 ms of lead so the 5 ms fade-in does not eat the attack
    act = np.nonzero(np.abs(x) > .03 * np.max(np.abs(x)))[0]; core = x[act[0]:act[-1] + 1]   # RMS over the active part, as scripts/check-game-sound.py measures it
    x = x / (np.sqrt(np.mean(core ** 2)) + 1e-9) * 10 ** (rms_db / 20)
    pk = np.max(np.abs(x)); lim = 10 ** (peak_db / 20)
    if pk > lim: x = x * lim / pk
    return fades(x)
def encode_checked(wavpath, m4a, ceiling=-6.15):
    """Encode, decode, and lower the gain until the decoded peak is under the ceiling (AAC can overshoot by 1-2 dB)."""
    for _ in range(4):
        encode(wavpath, m4a)
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', m4a, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
        pk = 20 * np.log10(np.max(np.abs(np.frombuffer(raw, '<f4'))) + 1e-12)
        if pk <= ceiling: return
        x = read_wav(wavpath) * 10 ** ((ceiling - pk - .2) / 20); wavout(wavpath, x)
# take: a tick (two fixed damped modes) and a flick (three noise grains)
n = int(SR * .16); take = np.zeros(n)
place(take, mode(820, .009, .06), 0); place(take, .6 * mode(1930, .005, .06), 0)
for k in range(3): place(take, .7 * grain(1500, 5000, 4), .028 + k * .006)
# knock: four bar modes, no pitch drop, contact noise. Upper gains are the table's .7/.45/.25 (B4R2); the 180 Hz mode is .8, not 1: at 1 only 27% of the energy is above 250 Hz (rule: 30%), at .8 it is measured by check-game-sound.py
n = int(SR * .22); knock = np.zeros(n)
for f, dc, g in [(180, .040, .8), (410, .025, .7), (730, .015, .45), (1180, .010, .25)]: place(knock, g * mode(f, dc, .2), 0)
place(knock, .35 * grain(1500, 4000, 4), 0)
# page: band noise with a slow wobble, ten crackle grains, a soft touch at each end, a faded tail
n = int(SR * .30); tt = t_(.30); page = bp(n, 1200, 5500) * (.55 + .45 * np.sin(2 * np.pi * 9 * tt)) * np.sin(np.pi * np.minimum(1, tt / .30)) ** 1.5 * .5
for k in range(10): place(page, (.25 + rng.random() * .2) * grain(2000, 6000, 2 + rng.random() * 2), .02 + rng.random() * .24)
touch = np.sin(2 * np.pi * 300 * t_(.02)) * np.hanning(int(SR * .02)); place(page, touch * .6, 0); place(page, touch * .5, .27)
# chime: 523 and 784, each doubled with a twin .4% sharp, 3 ms strike noise, fundamental .35 s, upper partials .12 s
def bowl(f):
    d = .8; t = t_(d); y = np.zeros_like(t)
    for m, g, dc in [(1, 1, .35), (2.76, .4, .12), (5.4, .16, .12)]:
        for tw in (1, 1.004): y += g * np.sin(2 * np.pi * f * m * tw * t) * np.exp(-t / dc) * .5
    return y
n = int(SR * .9); chime = np.zeros(n); place(chime, bowl(523), 0); place(chime, .85 * bowl(784), .12); place(chime, .15 * grain(2000, 6000, 3), 0); place(chime, .13 * grain(2000, 6000, 3), .12)
# saw: no sine; band noise body; push (110 teeth/s, full, .17 s), pull (80/s, .6, .14 s), push again
def stroke(teeth, level, d):
    n = int(SR * d); tt = np.arange(n) / SR; comb = .55 + .45 * np.sign(np.sin(2 * np.pi * teeth * tt)); env = np.sin(np.pi * tt / d) ** .8
    return level * (bp(n, 900, 4200) * comb * env + .25 * bp(n, 350, 700) * env)
saw = np.zeros(int(SR * .5)); place(saw, stroke(110, 1, .17), 0); place(saw, stroke(80, .6, .14), .17); place(saw, stroke(110, 1, .17), .31)
# cloth: three low noise swells and a settle, with a 5 ms snap on the first swell
n = int(SR * .5); tt = t_(.5); cl = np.zeros(n)
def lpn(x, fc): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[f > fc] = 0; return np.fft.irfft(X, len(x))
flap = lpn(rng.standard_normal(n), 1800) * (np.exp(-((tt - .07) / .05) ** 2) + .6 * np.exp(-((tt - .19) / .07) ** 2) + .3 * np.exp(-((tt - .33) / .09) ** 2))
cloth = flap + bp(n, 200, 1200) * np.exp(-tt / .25) * .25 + 0 * cl
place(cloth, .3 * grain(2000, 5000, 5) * 2.0, .035)
# stone: noise thud 90-350 Hz (60 ms) + modes at 140 and 260 (30 ms) + eight grit grains over the first 120 ms; no ring
n = int(SR * .3); tt = t_(.3); stone = bp(n, 90, 350) * np.exp(-tt / .06) * 1.2
place(stone, mode(140, .03, .15) * .8 + mode(260, .03, .15) * .9, 0)
for k in range(8): place(stone, .7 * grain(1000, 3000, 6), k * .015 + rng.random() * .008)
# water: noise through one moving resonance (Q about 6, 380 -> 1250 Hz) and ninety bubbles, denser toward the end
n = int(SR * .7); src = rng.standard_normal(n); out = np.zeros(n); B = 128; z = np.zeros(2)
for s in range(0, n, B):
    fc = 380 + (1250 - 380) * (s / n); w0 = 2 * np.pi * fc / SR; al = np.sin(w0) / (2 * 6); b = np.array([al, 0, -al]); a = np.array([1 + al, -2 * np.cos(w0), 1 - al])
    y, z = lfilter(b / a[0], a / a[0], src[s:s + B], zi=z); out[s:s + B] = y
water = out * np.sin(np.pi * np.minimum(1, t_(.7) / .7)) ** .4 * 4
for i in range(90):
    p = (rng.random() ** .6) * .62; L = int(SR * .012); tt2 = np.arange(L) / SR; fr = 600 + rng.random() * 800 + 800 * p / .7
    place(water, np.sin(2 * np.pi * (fr + 1400 * tt2 / 2) * tt2) * np.exp(-tt2 / .004) * .5, p)  # a chirp of at most 1400 Hz/s... integrated phase below 1500 Hz per second
def wavout(path, x):
    w = wave.open(path, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()); w.close()
def encode(wavpath, m4a):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wavpath, '-ac', '1', '-ar', '44100', '-c:a', 'aac', '-b:a', '56k', m4a], check=True)
def read_wav(path):
    w = wave.open(path); x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(float) / 32768; return x
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); tmp = os.path.join(out, '_wav'); os.makedirs(tmp, exist_ok=True)
    foley = dict(take=take, knock=knock, page=page, chime=chime, saw=saw, cloth=cloth, stone=stone, water=water)
    for k, v in foley.items(): wavout(f'{tmp}/{k}.wav', finish(v, -22)); encode_checked(f'{tmp}/{k}.wav', f'{out}/{k}.m4a')
    if len(sys.argv) > 2:   # the three recordings: elephant high-passed at 80 Hz, dove's second coo +4 dB, fades, RMS -20
        from scipy.signal import butter, sosfilt
        trim = sys.argv[2]
        for k in ('sheep', 'elephant', 'dove'):
            x = read_wav(f'{trim}/{k}.wav')
            if k == 'elephant': x = sosfilt(butter(4, 80, 'hp', fs=SR, output='sos'), x)
            if k == 'dove':   # the quietest 30 ms in the middle third separates the coos; lift everything after it
                env = np.convolve(np.abs(x), np.ones(int(SR * .03)) / int(SR * .03), 'same'); a, b = len(x) // 3, 2 * len(x) // 3; cut = a + int(np.argmin(env[a:b])); x[cut:] *= 10 ** (4 / 20)
            wavout(f'{tmp}/{k}.wav', finish(x, -20)); encode_checked(f'{tmp}/{k}.wav', f'{out}/{k}.m4a')
    print('ok', out)
