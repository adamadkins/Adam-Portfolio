#!/usr/bin/env python3
"""Builds the studio's commercial, wide (1920 by 1080) and tall (1080 by 1920). See README.md.

    python3 make.py <work folder> [--voice voice/voice.wav --timings voice/timings.json] [--sale] [--shape wide|tall]

Without a voice it uses guessed timings, as a preview. The work folder holds the downloaded clips,
the frames, and the finished files; nothing in it needs keeping.
"""
import argparse
import json
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import music  # noqa: E402

FPS = 30
SHAPES = {'wide': (1920, 1080), 'tall': (1080, 1920)}

# What Adam says, line by line, with how each shows in the caption file. A "|" is where a long caption splits in
# two. The spoken word counts guess the timing when there's no recording.
LINES = [
    ('calls', 11, ["A lot of those calls are someone|asking if you're open."]),
    ('website', 12, ["A website can tell them,|and let them book a time too."]),
    ('me', 11, ["I'm Adam Adkins.", "I build websites for local|businesses around Ashland."]),
    ('price', 8, ["They start at $500,|paid once."]),
    ('url', 7, ["Find me at tlt-studios.com."]),
]

# Pexels clips: id, the file to download, where to start in it, where to center a tall crop (0 left, 1 right), and
# how it plays. Credits are in README.md.
SHOTS = {
    'barber': ('9738001', 'uhd_3840_2160_24fps', 3.0, .50, {}),
    'groomer': ('6816879', 'uhd_3840_2160_30fps', 3.0, .40, {}),
    'mechanic': ('8469674', 'uhd_3840_2160_25fps', 3.0, .55, {}),
    'wrap': ('6764449', 'hd_1280_720_30fps', 2.8, .42, {}),
    'latte': ('7487668', 'hd_1920_1080_24fps', 12.6, .50, {}),
    'open': ('5404704', 'uhd_3840_2160_25fps', 0.0, .65, {'reverse': 3.0}),
    'smile': ('5405543', 'uhd_3840_2160_25fps', 4.0, .45, {}),
}

# The opening: busy hands in one shop after another while the phone rings, a little quicker each time, and nobody
# can get to it. On the last one the caller gives up partway through a ring.
COLD = [('barber', 1.35), ('groomer', 1.2), ('mechanic', 1.1), ('wrap', 1.05), ('latte', 1.75)]
RING, LAST_RING = .9, .5
MUSIC_AT = sum(d for _, d in COLD)  # the music starts on the cut to the Open sign
LEAD = .4  # Adam's first word comes this long after that cut
HOLD = 2.2  # the end card stays up this long after the last word

# The words on screen, Apple style: few, big, and only where they add something he isn't saying.
WORK = ('Websites for local businesses', 'Ashland, Kentucky')
PRICE = ('From $500', 'Paid once')
SALE = 'Up to 30% off Essentials and Lifetime websites through January 30'


def guide():
    """Timings for a steady read, about two and a half words a second."""
    t, out = MUSIC_AT + LEAD, {}
    for key, words, _ in LINES:
        length = words / 2.55
        out[key] = [round(t, 2), round(t + length, 2)]
        t += length + .45
    return out


def plan_for(times, sale, shape='wide'):
    keys = [k for k, _, _ in LINES]
    mid = {(a, b): (times[a][1] + times[b][0]) / 2 for a, b in zip(keys, keys[1:])}
    end_at = round(mid[('price', 'url')], 3)
    total = times['url'][1] + HOLD
    _, beat = music.grid(MUSIC_AT, end_at)

    def on_beat(a, b):
        """The cut between two lines, moved onto the music's half beat nearest the middle of the pause, if one is
        in it."""
        lo, hi, want = times[a][1] + .03, times[b][0] - .03, mid[(a, b)]
        half = beat / 2
        k = round((want - MUSIC_AT) / half)
        for t in sorted((MUSIC_AT + (k + d) * half for d in (-1, 0, 1)), key=lambda x: abs(x - want)):
            if lo <= t <= hi:
                return round(t, 3)
        return round(want, 3)

    cut = {pair: on_beat(*pair) for pair in mid}
    cut[('price', 'url')] = round(end_at, 3)

    scenes, at, rings = [], 0.0, []
    for i, (name, length) in enumerate(COLD):
        scenes.append({'kind': 'footage', 'shot': name, 'start': round(at, 3), 'end': round(at + length, 3)})
        last = i == len(COLD) - 1
        rings.append((round(at, 3), LAST_RING if last else RING, last))
        at += length
    # The Open sign turns, then the florist smiles, cut on a beat once the sign has turned.
    b = cut[('calls', 'website')]
    turn = MUSIC_AT + max(1, int(3.0 / beat)) * beat
    if b - turn > .8:
        scenes.append({'kind': 'footage', 'shot': 'open', 'start': MUSIC_AT, 'end': round(turn, 3)})
        scenes.append({'kind': 'footage', 'shot': 'smile', 'start': round(turn, 3), 'end': b})
    else:
        scenes.append({'kind': 'footage', 'shot': 'open', 'start': MUSIC_AT, 'end': b})
    scenes.append({'kind': 'booking', 'start': b, 'end': cut[('website', 'me')]})
    scenes.append({'kind': 'work', 'start': cut[('website', 'me')], 'end': cut[('me', 'price')],
                   'big': WORK[0], 'small': WORK[1]})
    scenes.append({'kind': 'card', 'start': cut[('me', 'price')], 'end': end_at, 'big': PRICE[0], 'small': PRICE[1]})
    scenes.append({'kind': 'end', 'start': end_at, 'end': total})

    captions = []
    for key, _, chunks in LINES:
        s, e = times[key]
        if shape == 'wide':
            chunks = [c.replace('|', ' ') for c in chunks]
        else:
            chunks = [p for c in chunks for p in c.split('|')]
        weights = [len(c) for c in chunks]
        t = s
        nxt = next((times[k][0] for k in keys[keys.index(key) + 1:]), total)
        for i, c in enumerate(chunks):
            span = (e - s) * weights[i] / sum(weights)
            end = t + span if i < len(chunks) - 1 else min(nxt, e + .4)
            captions.append({'text': c, 'start': round(t, 3), 'end': round(end, 3)})
            t += span
    return {'scenes': scenes, 'captions': captions, 'rings': rings, 'music_at': MUSIC_AT, 'end_at': end_at,
            'total': round(total, 3), 'sale': SALE if sale else ''}


def srt(plan, path):
    """Adam's words as a caption file, for Facebook, Instagram, and YouTube to show when captions are on."""
    def stamp(t):
        ms = int(round(t * 1000))
        return f'{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}'
    with open(path, 'w') as f:
        for n, c in enumerate(plan['captions'], 1):
            f.write(f"{n}\n{stamp(c['start'])} --> {stamp(c['end'])}\n{c['text']}\n\n")


def run(*cmd):
    subprocess.run([str(c) for c in cmd], check=True)


def download(work, name):
    pid, file, *_ = SHOTS[name]
    path = os.path.join(work, 'clips', pid, 'clip.mp4')
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        run('curl', '-sfL', '--retry', '3', '-o', path, f'https://videos.pexels.com/video-files/{pid}/{pid}-{file}.mp4')
    return path


def frames(work, scene, shape):
    """Writes a shot's frames, cropped and sized for the shape, and points the scene at them."""
    name = scene['shot']
    pid, _, start, focus, how = SHOTS[name]
    need = scene['end'] - scene['start'] + .2
    w, h = SHAPES[shape]
    folder = os.path.join(work, 'frames', shape, f"{name}-{start}-{need:.2f}")
    if not os.path.exists(os.path.join(folder, 'done')):
        shutil.rmtree(folder, ignore_errors=True)
        os.makedirs(folder)
        src = download(work, name)
        size = (f'scale={w}:{h}:flags=lanczos' if shape == 'wide' else
                f'crop=ih*9/16:ih:(iw-ih*9/16)*{focus}:0,scale={w}:{h}:flags=lanczos')
        slow = how.get('slow', 1)
        read = how.get('reverse') or need / slow
        chain = f"{size},setpts={slow}*(PTS-STARTPTS),fps={FPS}" + (',reverse' if 'reverse' in how else '')
        run('ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', start, '-t', f'{read:.3f}', '-i', src,
            '-vf', chain, '-q:v', '2', os.path.join(folder, '%04d.jpg'))
        open(os.path.join(folder, 'done'), 'w').close()
    scene['dir'] = '/cache/' + os.path.relpath(folder, work)
    scene['frames'] = len([f for f in os.listdir(folder) if f.endswith('.jpg')])


def render(work, plan, shape, out):
    for sc in plan['scenes']:
        if sc['kind'] == 'footage':
            frames(work, sc, shape)
    path = os.path.join(work, f'plan-{shape}.json')
    with open(path, 'w') as f:
        json.dump(plan, f)
    run('node', os.path.join(HERE, 'render.cjs'), path, shape, work, out)


def mix(work, plan, voice, video, out, voice_at=0.0):
    total = plan['total']
    song, ring = os.path.join(work, 'music.wav'), os.path.join(work, 'rings.wav')
    music.make(plan['music_at'], plan['end_at'], total, song)
    music.make_rings(plan['rings'], plan['music_at'], total, ring)
    fmt = 'aformat=sample_rates=48000:channel_layouts=stereo'
    if voice:
        # His voice: low rumble off, a light clean-up, evened out, moved to its place after the opening, and the music
        # ducks under it.
        delay = int(round(voice_at * 1000))
        graph = ('[1:a]highpass=f=80,afftdn=nf=-30,acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2,'
                 f'loudnorm=I=-16:TP=-1.5:LRA=7,{fmt},adelay={delay}:all=1,apad=whole_dur={total:.3f},asplit[v][key];'
                 f'[2:a]volume=-8dB,{fmt}[m];'
                 '[m][key]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[duck];'
                 f'[3:a]volume=-7dB,{fmt}[r];'
                 '[v][duck][r]amix=inputs=3:duration=longest:normalize=0,alimiter=limit=0.89[a]')
        inputs = ['-i', video, '-i', voice, '-i', song, '-i', ring]
    else:
        graph = (f'[1:a]volume=-8dB,{fmt}[m];[2:a]volume=-7dB,{fmt}[r];'
                 '[m][r]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.89[a]')
        inputs = ['-i', video, '-i', song, '-i', ring]
    run('ffmpeg', '-nostdin', '-v', 'error', '-y', *inputs, '-filter_complex', graph, '-map', '0:v', '-map', '[a]',
        '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-t', f'{total:.3f}', '-movflags', '+faststart', out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('work')
    ap.add_argument('--voice')
    ap.add_argument('--timings')
    ap.add_argument('--sale', action='store_true')
    ap.add_argument('--shape', choices=list(SHAPES), action='append')
    ap.add_argument('--name', default='commercial')
    args = ap.parse_args()
    work = os.path.abspath(args.work)
    os.makedirs(work, exist_ok=True)
    voice_at = 0.0
    if args.timings:
        with open(args.timings) as f:
            heard = json.load(f)
        # His recording's times count from the start of voice.wav; the voice goes in after the opening.
        voice_at = MUSIC_AT + LEAD - heard[LINES[0][0]][0]
        times = {k: [v[0] + voice_at, v[1] + voice_at] for k, v in heard.items()}
    else:
        times = guide()
    for shape in args.shape or list(SHAPES):
        plan = plan_for(times, args.sale, shape)
        silent = os.path.join(work, f'{args.name}-{shape}-picture.mp4')
        render(work, plan, shape, silent)
        out = os.path.join(work, f'{args.name}-{shape}.mp4')
        mix(work, plan, args.voice, silent, out, voice_at)
        if shape == 'wide':
            srt(plan, os.path.join(work, f'{args.name}.srt'))
        print(out, round(plan['total'], 2), 's')


if __name__ == '__main__':
    main()
