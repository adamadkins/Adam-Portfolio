#!/usr/bin/env python3
"""The commercial's music, made here from scratch so there's nothing to license.

The first try played notes through General MIDI's built-in piano and strings, and Adam heard it right away: "very
uhhh robotic and happy like it's made for a slideshow of pictures of my grandma", then "Just don't make it sound so
choppy". So this one builds its own sounds and keeps everything flowing:

- a warm pad that swells into each chord and lets go slowly, so chords melt into each other,
- a soft electric piano (two-operator FM, like a Rhodes) whose notes ring until well after the next chord starts,
- a round bass that holds its notes,
- and a quiet, unhurried beat (a soft kick, a brushy snare, a swung hi-hat) that comes in a bar or two later.

The commercial opens on a phone ringing in one shop after another (Adam, 2026-12-21: "Make it Apple style"), so this
also makes that ring, and the music only starts once the ringing stops, on the cut to the Open sign.

The chords are sevenths and ninths in D (Dmaj9, Bm9, Gmaj9, A13sus), mellow rather than sunny, and the last one
before the end card resolves to Dmaj9 as the end card comes up, then rings out. It moves at about 90 beats a
minute (Adam found 74 "a little slow"); the read's length nudges that a few beats either way so the landing falls on a
bar line, and the chords are counted back from the landing, so the bar before it is always A13sus.

    python3 music.py <music starts> <end card starts> <total seconds> <out.wav>
"""
import subprocess
import sys

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

RATE = 48000
rng = np.random.default_rng(11)

CHORDS = {
    #          bass   electric piano          pad
    'Dmaj9': (38, [54, 57, 61, 64], [64, 66, 69]),
    'Bm9': (35, [57, 61, 62, 66], [61, 66, 69]),
    'Gmaj9': (43, [54, 57, 59, 62], [62, 66, 69]),
    'A13sus': (45, [55, 59, 62, 66], [62, 66, 71]),
}
LOOP = ['Dmaj9', 'Bm9', 'Gmaj9', 'A13sus']
LAND = (38, [54, 57, 61, 64, 69], [64, 66, 69, 73])
TEMPO = 90


def hz(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def filt(x, kind, freq, order=2):
    sos = butter(order, freq, btype=kind, fs=RATE, output='sos')
    return sosfilt(sos, x, axis=0)


def env(n, attack, release):
    """Rises over `attack`, holds, and falls over `release` at the end, on smooth curves."""
    e = np.ones(n)
    a = min(n, max(1, int(attack * RATE)))
    r = min(n, max(1, int(release * RATE)))
    e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    e[n - r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    return e


class Track:
    def __init__(self, seconds):
        self.n = int(seconds * RATE)
        self.buses = {k: np.zeros((self.n, 2)) for k in ('pad', 'keys', 'bass', 'drums')}

    def add(self, bus, at, sig, pan=0.0):
        i = int(at * RATE)
        if i >= self.n:
            return
        sig = sig[:self.n - i]
        left, right = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        self.buses[bus][i:i + len(sig), 0] += sig * left
        self.buses[bus][i:i + len(sig), 1] += sig * right


def pad_note(freq, length):
    """Three slightly detuned soft waves, swelling in and letting go slowly."""
    n = int(length * RATE)
    t = np.arange(n) / RATE
    out = np.zeros(n)
    for cents, amp in ((-6, .5), (0, .7), (7, .5)):
        f = freq * 2 ** (cents / 1200)
        phase = rng.uniform(0, 2 * np.pi)
        # A triangle-like tone: odd harmonics falling off fast, so it's warm, never buzzy.
        for k, h in ((1, 1.0), (3, 1 / 9), (5, 1 / 25), (7, 1 / 49)):
            out += amp * h * np.sin(2 * np.pi * f * k * t + phase * k)
    drift = 1 + .08 * np.sin(2 * np.pi * .23 * t + rng.uniform(0, 6))
    return out * drift * env(n, .9, 1.6)


def keys_note(freq, length, vel):
    """A soft electric piano: a sine bent by another sine whose pull fades, plus a faint tine at the start."""
    n = int(length * RATE)
    t = np.arange(n) / RATE
    index = (1.1 * vel) * np.exp(-t * 2.2) + .15
    body = np.sin(2 * np.pi * freq * t + index * np.sin(2 * np.pi * freq * t))
    tine = .05 * vel * np.sin(2 * np.pi * freq * 7 * t) * np.exp(-t * 18)
    return (body + tine) * np.exp(-t * .55) * vel * env(n, .006, .9)


def bass_note(freq, length):
    n = int(length * RATE)
    t = np.arange(n) / RATE
    tone = np.sin(2 * np.pi * freq * t) + .32 * np.sin(4 * np.pi * freq * t) + .08 * np.sin(6 * np.pi * freq * t)
    return tone * (.75 + .25 * np.exp(-t * 3)) * env(n, .03, .45)


def kick(vel):
    n = int(.45 * RATE)
    t = np.arange(n) / RATE
    f = 46 + 64 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / RATE) * np.exp(-t * 7.5) * vel * env(n, .002, .05)


def snare(vel):
    n = int(.5 * RATE)
    t = np.arange(n) / RATE
    noise = filt(rng.standard_normal(n), 'bandpass', [900, 5200])
    body = np.sin(2 * np.pi * 185 * t) * np.exp(-t * 30) * .5
    return (noise * np.exp(-t * 13) * .55 + body) * vel * env(n, .003, .1)


def hat(vel):
    n = int(.12 * RATE)
    t = np.arange(n) / RATE
    return filt(rng.standard_normal(n), 'highpass', 6500) * np.exp(-t * 45) * vel


def reverb(seconds=2.4):
    """A room made of decaying noise that darkens as it fades, like a plate."""
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    ir = rng.standard_normal((n, 2)) * np.exp(-t * 6.9 / seconds)[:, None]
    ir = filt(ir, 'lowpass', 5200)
    ir[:int(.012 * RATE)] = 0  # a short gap before the room answers
    return ir / np.sqrt((ir ** 2).sum(axis=0))


def grid(start, end_at):
    """How long a beat is, so the music lands on the end card on a bar line."""
    bars = max(3, round((end_at - start) * TEMPO / 240))
    return bars, (end_at - start) / bars / 4


def make_song(start, end_at, total):
    bars, beat = grid(start, end_at)
    bar = beat * 4
    # A short song brings the bass and the beat in sooner.
    bass_from, kick_from = (1, 2) if bars < 8 else (2, 4)
    song = Track(total + 4)
    chords = [LOOP[(i - bars) % 4] for i in range(bars)]
    for i, name in enumerate(chords):
        at = start + i * bar
        bass, keys, pad = CHORDS[name]
        # Pad: each chord swells in a little before the bar and overlaps the next one.
        for k, n in enumerate(pad):
            song.add('pad', max(start, at - .25), pad_note(hz(n), bar + 1.8) * .11, pan=(-.5, 0, .5)[k % 3])
        # Keys: the chord rolled gently on the one, and the top three again, softer, on the "and" of three.
        for k, n in enumerate(keys):
            vel = .62 + rng.uniform(-.06, .06) - (.12 if 0 < i < bass_from + 1 else 0)
            song.add('keys', at + .014 * k + rng.uniform(0, .008), keys_note(hz(n), bar + 1.4, vel) * .16,
                     pan=-.25 + .17 * k)
        for k, n in enumerate(keys[1:]):
            vel = .38 + rng.uniform(-.05, .05)
            song.add('keys', at + 2.5 * beat + .012 * k + rng.uniform(0, .01), keys_note(hz(n), bar * .5 + 1.2, vel) * .16,
                     pan=-.1 + .15 * k)
        # Bass: the root, held, then a step toward the next chord on four.
        if i >= bass_from:
            nxt = CHORDS[chords[i + 1]][0] if i + 1 < len(chords) else LAND[0]
            song.add('bass', at, bass_note(hz(bass), 3.5 * beat + .3) * .24)
            step = bass + (2 if nxt > bass else -2) if abs(nxt - bass) > 2 else bass
            song.add('bass', at + 3.5 * beat, bass_note(hz(step), .5 * beat + .35) * .17)
        # Beat: hats with the bass, then kick and snare, all soft, the off-beats a touch late.
        if i >= bass_from:
            for e in range(8):
                swing = .16 * beat if e % 2 else 0
                vel = (.5 if e % 2 == 0 else .32) * (1 + rng.uniform(-.15, .15))
                song.add('drums', at + e * beat / 2 + swing + rng.uniform(-.004, .004), hat(vel) * .05, pan=.3)
        if i >= kick_from:
            for b, v in ((0, 1.0), (2.5, .7)):
                song.add('drums', at + b * beat + rng.uniform(0, .006), kick(v) * .42)
            for b in (1, 3):
                song.add('drums', at + b * beat + .012 + rng.uniform(0, .01), snare(.9 + rng.uniform(-.1, .1)) * .12,
                         pan=-.1)
    # The landing: Dmaj9 rolled slowly, everything held to the end.
    hold = total - end_at + 2.5
    bass, keys, pad = LAND
    for k, n in enumerate(pad):
        song.add('pad', end_at - .3, pad_note(hz(n), hold) * .11, pan=(-.5, 0, .5, -.2)[k])
    for k, n in enumerate(keys):
        song.add('keys', end_at + .03 * k, keys_note(hz(n), hold, .6) * .17, pan=-.3 + .15 * k)
    song.add('bass', end_at, bass_note(hz(bass), hold) * .24)
    song.add('drums', end_at, kick(.7) * .35)

    room = reverb()
    mix = np.zeros((song.n, 2))
    sends = {'pad': (.9, .35), 'keys': (1.0, .28), 'bass': (1.0, 0), 'drums': (1.0, .12)}
    for name, (dry, wet) in sends.items():
        sig = song.buses[name]
        if name == 'pad':
            sig = filt(sig, 'lowpass', 2400)
        if name == 'keys':
            sig = filt(sig, 'lowpass', 6000)
        mix += sig * dry
        if wet:
            for c in (0, 1):
                mix[:, c] += fftconvolve(sig[:, c], room[:, c])[:song.n] * wet
    mix = filt(mix, 'highpass', 32)
    # Gentle glue: a soft curve on the loudest moments, then a level with room to spare.
    mix = np.tanh(mix * 1.4) / 1.4
    mix = mix[:int(total * RATE)]
    fade = int(1.4 * RATE)
    mix[-fade:] *= np.cos(np.linspace(0, np.pi / 2, fade))[:, None] ** 2
    return mix / (np.abs(mix).max() + 1e-9) * .7, 60 / beat


def ring_note(length, abrupt=False):
    """An office phone's ringer: two tones traded sixteen times a second, through a small speaker."""
    n = int(length * RATE)
    t = np.arange(n) / RATE
    f = np.where(np.floor(t * 16) % 2, 1250.0, 1000.0)
    phase = 2 * np.pi * np.cumsum(f) / RATE
    tone = .7 * np.sin(phase) + .3 * np.sign(np.sin(phase))
    tone = filt(tone, 'bandpass', [650, 4500])
    tone = np.tanh(tone * 2.5)
    return tone * env(n, .008, .006 if abrupt else .04)


def rings(times, quiet_until, total):
    """The rings at `times` ((start, length, cut off?)), in a small room, over a faint hum of the shop that fades as
    the music comes in at `quiet_until`."""
    n = int(total * RATE)
    dry = np.zeros((n, 2))
    for at, length, abrupt in times:
        sig = ring_note(length, abrupt)
        i = int(at * RATE)
        sig = sig[:n - i]
        dry[i:i + len(sig), 0] += sig * .62
        dry[i:i + len(sig), 1] += sig * .5
    wet = np.zeros_like(dry)
    room = reverb(.9)
    for c in (0, 1):
        wet[:, c] = fftconvolve(dry[:, c], room[:, c])[:n]
    out = dry + wet * .35
    out = out / (np.abs(out).max() + 1e-9) * .5
    # The shop's hum: brown noise, low and soft, so the gaps between rings aren't dead air.
    hum = np.cumsum(rng.standard_normal((n, 2)), axis=0)
    hum = filt(filt(hum, 'highpass', 40), 'lowpass', 500)
    hum = hum / (np.sqrt((hum ** 2).mean()) + 1e-9) * .004
    k = np.clip((quiet_until + .6 - np.arange(n) / RATE) / 1.2, 0, 1)[:, None]
    return out + hum * k


def write(mix, out_wav):
    pcm = (np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '2', '-i', '-',
                    out_wav], input=pcm, check=True)


def make(start, end_at, total, out_wav):
    mix, bpm = make_song(start, end_at, total)
    write(mix, out_wav)
    return bpm


def make_rings(times, quiet_until, total, out_wav):
    write(rings(times, quiet_until, total), out_wav)


if __name__ == '__main__':
    print(round(make(float(sys.argv[1]), float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]), 1), 'bpm')
