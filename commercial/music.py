#!/usr/bin/env python3
"""The commercial's music: a quiet piano, strings, and bass piece written here, so there's nothing to license.

It's in D major, rolls through D, A/C#, B minor, and G, turns on E minor and A, and lands on D just as the end card
comes up, then rings out. The tempo is set so that landing happens on time for however long the read runs.

It's played smoothly (Adam, 2026-12-21: "clean up the song to not make it sound so choppy"). The piano's sustain pedal
is held through each chord and changed with it, so the rolling notes ring together instead of stopping one by one. A
string note that's in the next chord too keeps sounding instead of starting over, and the others overlap the next chord
a little. The bass plays long notes that run into each other, the tune on top holds each note for two bars, and the
timing is even, with soft accents.

    python3 music.py <landing, seconds> <total seconds> <out.wav>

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
PIANO, STRINGS, BASS = 0, 1, 2
STEMS = [(PIANO, 'piano'), (STRINGS, 'strings'), (BASS, 'bass')]
# Each instrument's tone before they're mixed (Adam, 2026-12-21: "still a little harsh sounding"). General MIDI's strings
# carry most of the bright, edgy part of the sound (1 to 5 kHz), so they're rounded off the most; the piano's hammer
# brightness is taken down a little, and the bass keeps only its low end.
TONE = {
    'piano': 'highshelf=f=2200:g=-6,lowpass=f=7000',
    'strings': 'lowpass=f=1900:p=2,highshelf=f=1200:g=-5,volume=-0.5dB',
    'bass': 'lowpass=f=1200,volume=2dB',
}


def progression(bars):
    loop = ['D', 'A/C#', 'Bm', 'G']
    body = [loop[i % 4] for i in range(bars - 2)]
    return body + ['Em7', 'A']


def write(land_at, total, path_mid):
    bars = max(6, round(land_at / 2.45))
    bpm = bars * 4 * 60 / land_at
    rnd = random.Random(7)
    events = {ch: [] for ch in (PIANO, STRINGS, BASS)}

    # Each event is (tick, order, message). At the same tick a note ends before one starts, and the pedal goes up
    # before anything and down after everything.
    def note(ch, n, at, length, vel):
        at = max(0, int(at))
        events[ch].append((at, 1, mido.Message('note_on', channel=ch, note=n, velocity=max(1, min(127, int(vel))))))
        events[ch].append((at + max(1, int(length)), 0, mido.Message('note_off', channel=ch, note=n, velocity=0)))

    def pedal(at, down):
        events[PIANO].append((max(0, int(at)), 2 if down else -1,
                              mido.Message('control_change', channel=PIANO, control=64, value=127 if down else 0)))

    beat, bar = TICKS, TICKS * 4
    held = {}  # string notes sounding now: note -> (tick it started, loudness)

    def strings(tones, at, vel, overlap=90):
        for n in list(held):
            if n not in tones:
                start, v = held.pop(n)
                note(STRINGS, n, start, at + overlap - start, v)
        for n in tones:
            held.setdefault(n, (at, vel))

    chords = progression(bars)
    for i, name in enumerate(chords):
        at = i * bar
        bass, tones = CHORDS[name]
        if i:
            pedal(at - 24, False)
        pedal(at + 36, True)
        # Piano: rolling eighth notes, each held into the next, softer for the first bars.
        lift = min(1, (i + 1) / 3)
        for k, idx in enumerate([0, 1, 2, 3, 4, 3, 2, 1]):
            vel = (40 + (2 if k in (0, 4) else 0) + rnd.randint(-2, 2)) * (.8 + .2 * lift)
            note(PIANO, tones[idx], at + k * beat // 2, beat * 1.4, vel)
        if i % 2 == 0 and i >= 2:
            note(PIANO, TOP[name], at, bar * 2 - 40, 47)
        # Strings come in on the second bar, bass on the third.
        if i >= 1:
            strings(PAD[name], at, 42 + min(10, i * 2))
        if i >= 2:
            note(BASS, bass, at, beat * 2 + 40, 62)
            note(BASS, FIFTH[name], at + beat * 2, beat * 2 + 40, 54)

    # The landing: D, rolled up and held to the end with the pedal down.
    at = len(chords) * bar
    hold = int((total - land_at) * bpm / 60 * TICKS) + TICKS
    pedal(at - 24, False)
    pedal(at + 36, True)
    for k, n in enumerate([50, 57, 62, 66, 69, 74]):
        note(PIANO, n, at + k * 40, hold, 52 - k * 2)
    strings(PAD['D'], at, 50)
    for n, (start, v) in held.items():
        note(STRINGS, n, start, at + hold - start, v)
    note(BASS, 38, at, hold, 62)

    # One file per instrument, so each can be softened on its own before they're mixed.
    programs = {PIANO: 0, STRINGS: 49, BASS: 32}  # piano, slow strings, acoustic bass
    volumes = {PIANO: 100, STRINGS: 88, BASS: 78}
    reverb = {PIANO: 95, STRINGS: 85, BASS: 40}
    for ch, name in STEMS:
        mid = mido.MidiFile(ticks_per_beat=TICKS)
        mid.tracks.append(mido.MidiTrack([mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(bpm))]))
        track = mido.MidiTrack()
        mid.tracks.append(track)
        track.append(mido.Message('program_change', channel=ch, program=programs[ch]))
        track.append(mido.Message('control_change', channel=ch, control=7, value=volumes[ch]))
        track.append(mido.Message('control_change', channel=ch, control=91, value=reverb[ch]))
        now = 0
        for t, _, msg in sorted(events[ch], key=lambda e: (e[0], e[1])):
            track.append(msg.copy(time=t - now))
            now = t
        mid.save(f'{path_mid}-{name}.mid')
    return bpm


def make(land_at, total, out_wav):
    base = out_wav[:-4]
    bpm = write(land_at, total, base)
    inputs, chains = [], []
    for i, (_, name) in enumerate(STEMS):
        raw = f'{base}-{name}.wav'
        subprocess.run(['fluidsynth', '-ni', '-q', '-r', '48000', '-g', '0.5', '-F', raw, FONT, f'{base}-{name}.mid'],
                       check=True)
        inputs += ['-i', raw]
        chains.append(f'[{i}:a]{TONE[name]}[s{i}]')
    # Each instrument's tone, then together, trimmed to the commercial's length with the last second faded.
    graph = (';'.join(chains) + ';' + ''.join(f'[s{i}]' for i in range(len(STEMS))) +
             f'amix=inputs={len(STEMS)}:normalize=0,atrim=0:{total:.3f},afade=t=out:st={total - 1.2:.3f}:d=1.2[out]')
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', *inputs, '-filter_complex', graph, '-map', '[out]', out_wav],
                   check=True)
    return bpm


if __name__ == '__main__':
    print(round(make(float(sys.argv[1]), float(sys.argv[2]), sys.argv[3]), 1), 'bpm')
