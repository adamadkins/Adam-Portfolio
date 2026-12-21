#!/usr/bin/env python3
"""The commercial's music: a quiet piano, strings, and bass piece written here, so there's nothing to license.

It's in D major, rolls through D, A/C#, B minor, and G, turns on E minor and A, and lands on D just as the end card
comes up, then rings out. The tempo is set so that landing happens on time for however long the read runs.

    python3 music.py <end card starts, seconds> <total seconds> <out.wav>

Needs fluidsynth and the FluidR3 General MIDI sound font (apt: fluidsynth fluid-soundfont-gm) and mido (pip).
"""
import random
import subprocess
import sys

import mido

FONT = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
TICKS = 480

# Each chord: the bass note, then the piano's notes from low to high (MIDI numbers).
CHORDS = {
    'D': (38, [50, 57, 62, 66, 69]),
    'A/C#': (37, [49, 57, 61, 64, 69]),
    'Bm': (35, [47, 54, 59, 62, 66]),
    'G': (43, [43, 50, 55, 59, 62]),
    'Em7': (40, [52, 59, 62, 67, 71]),
    'A': (33, [45, 57, 61, 64, 69]),
}
PAD = {'D': [62, 66, 69], 'A/C#': [61, 64, 69], 'Bm': [59, 62, 66], 'G': [59, 62, 67], 'Em7': [59, 62, 67], 'A': [61, 64, 69]}
# The bass's second note in each bar.
FIFTH = {'D': 45, 'A/C#': 40, 'Bm': 42, 'G': 38, 'Em7': 47, 'A': 40}
# Single notes on top, one every two bars, for a little tune.
TOP = {'D': 74, 'A/C#': 73, 'Bm': 74, 'G': 71, 'Em7': 71, 'A': 76}


def progression(bars):
    loop = ['D', 'A/C#', 'Bm', 'G']
    body = [loop[i % 4] for i in range(bars - 2)]
    return body + ['Em7', 'A']


def write(end_at, total, path_mid):
    bars = max(6, round(end_at / 2.45))
    bpm = bars * 4 * 60 / end_at
    rnd = random.Random(7)
    mid = mido.MidiFile(ticks_per_beat=TICKS)
    events = {ch: [] for ch in (0, 1, 2)}

    def note(ch, n, at, length, vel):
        jitter = rnd.randint(-8, 8) if ch == 0 else 0
        start = max(0, int(at) + jitter)
        events[ch].append((start, 'on', n, max(1, min(127, vel))))
        events[ch].append((start + int(length), 'off', n, 0))

    beat, bar = TICKS, TICKS * 4
    chords = progression(bars)
    for i, name in enumerate(chords):
        at = i * bar
        bass, tones = CHORDS[name]
        # Piano: a rolling eighth-note pattern, softer at the start.
        pattern = [0, 1, 2, 3, 4, 3, 2, 1]
        lift = min(1, (i + 1) / 3)
        for k, idx in enumerate(pattern):
            vel = int((44 + (8 if k in (0, 4) else 0) + rnd.randint(-4, 4)) * (.8 + .2 * lift))
            note(0, tones[idx], at + k * beat // 2, beat * .9, vel)
        if i % 2 == 0 and i >= 2:
            note(0, TOP[name], at, beat * 3.6, 50)
        # Strings come in on the second bar, bass on the third.
        if i >= 1:
            for n in PAD[name]:
                note(1, n, at, bar - 10, 34 + min(10, i * 2))
        if i >= 2:
            note(2, bass, at, beat * 1.8, 74)
            note(2, FIFTH[name], at + beat * 2, beat * 1.8, 64)
    # The landing: D, rolled up and held to the end.
    at = len(chords) * bar
    hold = int((total - end_at) * bpm / 60 * TICKS) + TICKS
    for k, n in enumerate([50, 57, 62, 66, 69, 74]):
        note(0, n, at + k * 40, hold, 56 - k * 2)
    for n in PAD['D']:
        note(1, n, at, hold, 40)
    note(2, 38, at, hold, 74)

    programs = {0: 0, 1: 49, 2: 32}  # piano, slow strings, acoustic bass
    volumes = {0: 100, 1: 70, 2: 78}
    for ch in (0, 1, 2):
        track = mido.MidiTrack()
        mid.tracks.append(track)
        if ch == 0:
            track.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(bpm)))
        track.append(mido.Message('program_change', channel=ch, program=programs[ch]))
        track.append(mido.Message('control_change', channel=ch, control=7, value=volumes[ch]))
        track.append(mido.Message('control_change', channel=ch, control=91, value=70))
        now = 0
        for t, kind, n, vel in sorted(events[ch], key=lambda e: (e[0], e[1] == 'on')):
            msg = 'note_on' if kind == 'on' else 'note_off'
            track.append(mido.Message(msg, channel=ch, note=n, velocity=vel, time=t - now))
            now = t
    mid.save(path_mid)
    return bpm


def make(end_at, total, out_wav):
    path_mid = out_wav[:-4] + '.mid'
    bpm = write(end_at, total, path_mid)
    raw = out_wav[:-4] + '-raw.wav'
    subprocess.run(['fluidsynth', '-ni', '-q', '-r', '48000', '-g', '0.5', '-F', raw, FONT, path_mid], check=True)
    # Trim to the commercial's length and fade the last second.
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', raw, '-t', f'{total:.3f}',
                    '-af', f'afade=t=out:st={total - 1.2:.3f}:d=1.2', out_wav], check=True)
    return bpm


if __name__ == '__main__':
    print(round(make(float(sys.argv[1]), float(sys.argv[2]), sys.argv[3]), 1), 'bpm')
