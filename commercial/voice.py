#!/usr/bin/env python3
"""Turns Adam's recording into the commercial's voice track.

    python3 voice.py <recording> <out folder> [--clean <cleaned copy>]

The recording holds the script read a few times, then the sale line on its own (script.md). This listens to it
(faster-whisper, on this machine), finds each full take, scores how closely each matches the script, and keeps the
closest (the later one when two are about as close). A breath in after a line is left out, and pauses between lines
are kept as he read them (never under 0.36 or over 0.8 seconds). It writes:

    voice.wav, timings.json            the regular version
    voice-sale.wav, timings-sale.json  with the sale line before the last line (when the sale line was read)
    report.txt                         what it heard in each take and which one it used

The timings say when each line starts and ends, for make.py's cuts and captions. With --clean (clean.py's copy of the
same recording, sample for sample), the words are heard in the original and the lines are found, timed, and cut in the
clean copy, where the room's hiss can't hide where a line starts and stops.
"""
import difflib
import json
import os
import re
import subprocess
import sys

import numpy as np

RATE = 48000
SCRIPT = {
    'hi': "hi i'm adam adkins",
    'build': 'i build websites for local businesses around ashland kentucky',
    'price': 'a website starts at five hundred dollars paid once with no monthly subscription',
    'care': 'i make them for businesses that care about the details as much as i do',
    'time': 'your website is ready in one to two weeks and you get the price in writing before you pay anything',
    'sale': 'through january thirtieth essentials and lifetime websites are up to thirty percent off',
    'start': 'to get started go to tlt studios dot com',
}
ORDER = ['hi', 'build', 'price', 'care', 'time', 'start']
PRE, POST, MAX_GAP, MIN_GAP = .12, .22, .8, .36
LEAD = 1.05  # silence before the first line, so the music has a beat before "Hi" (about 1.2 s in)


def norm(text):
    """Lowercase words, with the numbers and the address Whisper writes as symbols put back in words."""
    t = text.lower().replace('$', ' ').replace('%', ' percent ')
    t = re.sub(r'([a-z])\.(com|net|org)', r'\1 dot \2', t)
    swaps = {'500': 'five hundred', '15': 'fifteen', '30th': 'thirtieth', '30': 'thirty', '1': 'one', '2': 'two'}
    for x, y in swaps.items():
        t = re.sub(rf'(?<!\d){re.escape(x)}(?!\d)', f' {y} ', t)
    t = re.sub(r'\bt\.?\s*l\.?\s*t\b\.?', ' tlt ', t)
    return re.findall(r"[a-z']+", t)


def load(path):
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def hear(audio):
    from faster_whisper import WhisperModel
    model = WhisperModel('small.en', device='cpu', compute_type='int8')
    mono16 = audio[::3]  # 48 kHz to 16 kHz
    segments, _ = model.transcribe(mono16, word_timestamps=True, vad_filter=False, beam_size=5,
                                   initial_prompt="Hi, I'm Adam Adkins. tlt-studios.com")
    words = []
    for seg in segments:
        for w in seg.words:
            for part in norm(w.word):
                words.append({'w': part, 'start': w.start, 'end': w.end})
    return words


def align(words, keys, begin, stop):
    """Lines up the heard words from `begin` to `stop` with the script, and returns each line's first and last heard
    word, how closely the take matches, and where it ends. Words Whisper missed or misheard don't throw it off."""
    script = [(k, w) for k in keys for w in SCRIPT[k].split()]
    heard = [w['w'] for w in words[begin:stop]]
    m = difflib.SequenceMatcher(None, heard, [w for _, w in script], autojunk=False)
    where = {}
    for blk in m.get_matching_blocks():
        for n in range(blk.size):
            where[blk.b + n] = begin + blk.a + n
    spans, pos = {}, 0
    for k in keys:
        size = len(SCRIPT[k].split())
        hits = [where[j] for j in range(pos, pos + size) if j in where]
        pos += size
        if len(hits) < max(1, size // 3):
            return None
        spans[k] = (hits[0], hits[-1])
    end = spans[keys[-1]][1]
    took = [w['w'] for w in words[spans[keys[0]][0]:end + 1]]
    return spans, difflib.SequenceMatcher(None, took, [w for _, w in script], autojunk=False).ratio()


FREQS = np.fft.rfftfreq(2048, 1 / RATE)
LOW, MID, HIGH, ALL = ((FREQS > 80) & (FREQS < 1000), (FREQS >= 1500) & (FREQS < 3500), (FREQS >= 3500) & (FREQS < 10000),
                       FREQS > 80)


def sound(x):
    """A 10 ms frame's level in dB, how much of it is voice (under 1 kHz), and which way its hiss leans, in dB: above
    3.5 kHz against 1.5 to 3.5 kHz. An S or an F leans high; a breath is about even."""
    spec = np.abs(np.fft.rfft(x * np.hanning(len(x)), 2048)) ** 2
    level = 10 * np.log10(np.mean(x ** 2) + 1e-12)
    voiced = spec[LOW].sum() / (spec[ALL].sum() + 1e-15)
    lean = 10 * np.log10((spec[HIGH].sum() + 1e-15) / (spec[MID].sum() + 1e-15))
    return level, voiced, lean


def airy(voiced, lean):
    """A rush of air with no voice in it: a breath (or the H of "hi", which the lead-in before a line keeps)."""
    return voiced < .25 and lean < 8


def loudest(audio, t0, t1):
    return max(sound(audio[i:i + 480])[0] for i in range(int(t0 * RATE), max(int(t1 * RATE) - 480, int(t0 * RATE) + 1), 480))


def onset(audio, t, peak, earliest=0.):
    """Where a line really begins: the first moment within 30 dB of the line's loudest that isn't a breath, looking from
    a little before Whisper's start (its word times can run early or late) but not back into the word before."""
    i = int(max(earliest, t - .4) * RATE)
    while i < int((t + 1) * RATE):
        level, voiced, lean = sound(audio[i:i + 480])
        if level > peak - 30 and not airy(voiced, lean):
            return i / RATE
        i += 480
    return t


def offset(audio, t, ahead=.3, back=.8):
    """Moves an end time to where the sound really stops (a line's last word can come back stretched)."""
    a = max(0, int((t - back) * RATE))
    b = int((t + ahead) * RATE)
    seg = audio[a:b]
    if len(seg) < 960:
        return t
    win = 480
    rms = np.sqrt(np.convolve(seg ** 2, np.ones(win) / win, mode='valid'))
    floor = np.percentile(np.abs(audio), 20) * 3 + 1e-4
    loud = np.nonzero(rms > max(floor, rms.max() * .08))[0]
    return (a + loud[-1] + win) / RATE if len(loud) else t


def breath(audio, t0, t1, peak):
    """Where a breath in starts between t0 and t1, or None: 30 ms or more of air with no voice in it, within 50 dB of
    the line's loudest moment, once the line has gone quiet for 50 ms. A rush of air right on the end of a word is how
    he let the word go and stays: taking it off cut "subscription" short (Adam, 2026-12-21)."""
    run = still = 0
    for i in range(int(t0 * RATE), int(t1 * RATE) - 480, 480):
        level, voiced, lean = sound(audio[i:i + 480])
        if level > peak - 50 and airy(voiced, lean) and (run or still >= 5):
            run += 1
            if run == 3:
                return (i - 960) / RATE
        else:
            run, still = 0, (still + 1 if level < peak - 50 else 0)
    return None


def assemble(audio, words, spans, keys, out_wav, source=None):
    """Cuts each line out and puts them in a row. The lines are found where they're heard: in the clean copy when there
    is one, since the room's hiss in a phone recording made the cuts start and stop in the wrong places (Adam's first
    read: a breath before "I make them for" played twice, from two cuts that overlapped). A line's sound stops where a
    breath in starts after it, and a cut never runs into the next one; the time it would have filled stays, as
    silence, so the pacing is the same."""
    heard = audio if source is None else source
    edges = {}
    for key in keys:
        a, b = spans[key]
        peak = loudest(heard, words[a]['start'], words[b]['end'])
        s = onset(heard, words[a]['start'], peak, words[a - 1]['end'] if a else 0.)
        e = offset(heard, min(words[b]['end'], words[b]['start'] + .9))
        edges[key] = s, e, breath(heard, max(s, words[b]['end'] - .1), e + POST, peak)
    pieces, timings, at = [], {}, LEAD
    pieces.append(np.zeros(int(at * RATE), dtype=np.float32))
    fade = int(.03 * RATE)
    for n, key in enumerate(keys):
        a, b = spans[key]
        s, e, out = edges[key]
        e = min(e, out) if out else e
        stop = min(e + POST, out) if out else e + POST
        later = keys[n + 1] if n + 1 < len(keys) else None
        if later and edges[later][0] > s:
            stop = min(stop, edges[later][0] - PRE)
        cut = heard[int(max(0, s - PRE) * RATE):int(stop * RATE)].copy()
        if len(cut) > 2 * fade:
            cut[:fade] *= np.linspace(0, 1, fade)
            cut[-fade:] *= np.linspace(1, 0, fade)
        cut = np.concatenate([cut, np.zeros(max(0, int((e + POST - max(0, s - PRE)) * RATE) - len(cut)), dtype=np.float32)])
        start = at + PRE
        timings[key] = [round(start, 3), round(start + (e - s), 3)]
        pieces.append(cut)
        at += len(cut) / RATE
        if later in spans:
            nxt = spans[later][0]
            natural = edges[later][0] - e if nxt > b else MAX_GAP
            gap = min(MAX_GAP, max(MIN_GAP, natural)) - PRE - POST
            pieces.append(np.zeros(int(gap * RATE), dtype=np.float32))
            at += gap
    track = np.concatenate(pieces)
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-',
                    out_wav], input=track.tobytes(), check=True)
    return timings


def main():
    src, out = sys.argv[1], sys.argv[2]
    os.makedirs(out, exist_ok=True)
    audio = load(src)
    source = None
    if '--clean' in sys.argv:
        source = load(sys.argv[sys.argv.index('--clean') + 1])
        if len(source) != len(audio):
            sys.exit('The cleaned copy is a different length from the recording; make it with clean.py from the same file.')
    words = hear(audio)
    report = ['Heard: ' + ' '.join(w['w'] for w in words), '']
    starts = [i for i, w in enumerate(words) if w['w'] in ('hi', 'hey') and any(x['w'] == 'adam' for x in words[i + 1:i + 4])]
    sale_at = [i for i, w in enumerate(words) if w['w'] in ('through', 'thru') and any(x['w'] == 'january' for x in words[i + 1:i + 3])]
    takes = []
    for n, i in enumerate(starts):
        stop = min([j for j in starts[n + 1:] + sale_at if j > i] + [len(words)])
        found = align(words, ORDER, i, stop)
        if found:
            takes.append((found[1], i, found[0]))
    if not takes:
        sys.exit('No full take found. ' + report[0])
    for n, (sc, i, spans) in enumerate(takes):
        a, b = spans['hi'][0], spans['start'][1]
        report.append(f"Take {n + 1} at {words[a]['start']:.1f}s, {words[b]['end'] - words[a]['start']:.1f}s long, "
                      f"{sc:.0%} like the script: " + ' '.join(w['w'] for w in words[a:b + 1]))
    best = max(takes, key=lambda t: (round(t[0], 2), t[1]))
    report.append(f"Using take {takes.index(best) + 1}.")
    _, _, spans = best
    timings = assemble(audio, words, spans, ORDER, os.path.join(out, 'voice.wav'), source)
    json.dump(timings, open(os.path.join(out, 'timings.json'), 'w'), indent=1)
    report.append(f"Regular version: {timings['start'][1]:.1f}s of talking.")

    sales = []
    for n, i in enumerate(sale_at):
        stop = min([j for j in sale_at[n + 1:] + starts if j > i] + [len(words)])
        found = align(words, ['sale'], i, stop)
        if found:
            sales.append((found[1], i, found[0]['sale']))
    if sales:
        sc, i, span = max(sales, key=lambda t: (round(t[0], 2), t[1]))
        report.append(f"Sale line: {len(sales)} found, using the one at {words[span[0]]['start']:.1f}s ({sc:.0%}).")
        both = dict(spans, sale=span)
        keys = ['hi', 'build', 'price', 'care', 'time', 'sale', 'start']
        timings = assemble(audio, words, both, keys, os.path.join(out, 'voice-sale.wav'), source)
        json.dump(timings, open(os.path.join(out, 'timings-sale.json'), 'w'), indent=1)
        report.append(f"Sale version: {timings['start'][1]:.1f}s of talking.")
    else:
        report.append('No sale line found.')
    open(os.path.join(out, 'report.txt'), 'w').write('\n'.join(report) + '\n')
    print('\n'.join(report[2:]))


if __name__ == '__main__':
    main()
