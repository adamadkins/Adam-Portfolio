#!/usr/bin/env python3
"""Turns Adam's recording into the commercial's voice track.

    python3 voice.py <recording> <out folder>

The recording holds the script read a few times (script.md). This listens to it (faster-whisper, on this machine),
finds each full take, scores how closely each matches the script, and keeps the closest (the later one when two are
about as close). Pauses between lines are evened out (kept natural, never over half a second), and it writes:

    voice.wav, timings.json   his lines, one after another
    report.txt                what it heard in each take and which one it used

The timings say when each line starts and ends, for make.py's cuts and captions.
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
    'calls': "a lot of those calls are someone asking if you're open",
    'website': 'a website can tell them and let them book a time too',
    'me': "i'm adam adkins i build websites for local businesses around ashland",
    'price': 'they start at five hundred dollars paid once',
    'url': 'find me at tlt studios dot com',
}
ORDER = ['calls', 'website', 'me', 'price', 'url']
PRE, POST, MAX_GAP, MIN_GAP = .12, .22, .5, .36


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
                                   initial_prompt="A lot of those calls. I'm Adam Adkins. tlt-studios.com")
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


def onset(audio, t, back=.25):
    """Moves a start time back to where the sound really begins (Whisper's word times run a little late)."""
    a = max(0, int((t - back) * RATE))
    b = int((t + .05) * RATE)
    seg = audio[a:b]
    if len(seg) < 480:
        return t
    win = 480
    rms = np.sqrt(np.convolve(seg ** 2, np.ones(win) / win, mode='valid'))
    floor = np.percentile(np.abs(audio), 20) * 3 + 1e-4
    loud = np.nonzero(rms > max(floor, rms.max() * .12))[0]
    return (a + loud[0]) / RATE if len(loud) else t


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


def assemble(audio, words, spans, keys, out_wav):
    pieces, timings, at = [], {}, .5
    pieces.append(np.zeros(int(at * RATE), dtype=np.float32))
    for n, key in enumerate(keys):
        a, b = spans[key]
        s = onset(audio, words[a]['start'])
        e = offset(audio, min(words[b]['end'], words[b]['start'] + .9))
        cut = audio[int(max(0, s - PRE) * RATE):int((e + POST) * RATE)].copy()
        fade = int(.03 * RATE)
        cut[:fade] *= np.linspace(0, 1, fade)
        cut[-fade:] *= np.linspace(1, 0, fade)
        start = at + PRE
        timings[key] = [round(start, 3), round(start + (e - s), 3)]
        pieces.append(cut)
        at += len(cut) / RATE
        if n + 1 < len(keys) and keys[n + 1] in spans:
            nxt = spans[keys[n + 1]][0]
            natural = words[nxt]['start'] - e if nxt > b else MAX_GAP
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
    words = hear(audio)
    report = ['Heard: ' + ' '.join(w['w'] for w in words), '']
    # Each take starts at "a lot of those calls"; "those calls" is the part Whisper hears most surely.
    starts = []
    for i, w in enumerate(words):
        if w['w'] == 'those' and any(x['w'] in ('calls', 'call') for x in words[i + 1:i + 3]):
            i = max(0, i - 3)
            if not starts or i - starts[-1] > 6:
                starts.append(i)
    takes = []
    for n, i in enumerate(starts):
        stop = min([j for j in starts[n + 1:] if j > i] + [len(words)])
        found = align(words, ORDER, i, stop)
        if found:
            takes.append((found[1], i, found[0]))
    if not takes:
        sys.exit('No full take found. ' + report[0])
    for n, (sc, i, spans) in enumerate(takes):
        a, b = spans[ORDER[0]][0], spans[ORDER[-1]][1]
        report.append(f"Take {n + 1} at {words[a]['start']:.1f}s, {words[b]['end'] - words[a]['start']:.1f}s long, "
                      f"{sc:.0%} like the script: " + ' '.join(w['w'] for w in words[a:b + 1]))
    best = max(takes, key=lambda t: (round(t[0], 2), t[1]))
    report.append(f"Using take {takes.index(best) + 1}.")
    _, _, spans = best
    timings = assemble(audio, words, spans, ORDER, os.path.join(out, 'voice.wav'))
    json.dump(timings, open(os.path.join(out, 'timings.json'), 'w'), indent=1)
    report.append(f"{timings[ORDER[-1]][1]:.1f}s of talking.")
    open(os.path.join(out, 'report.txt'), 'w').write('\n'.join(report) + '\n')
    print('\n'.join(report[2:]))


if __name__ == '__main__':
    main()
