#!/usr/bin/env python3
"""Builds the studio's commercial, wide (1920 by 1080) and tall (1080 by 1920). See README.md.

    python3 make.py <work folder> [--voice voice/take.wav --timings voice/timings.json] [--sale] [--shape wide|tall]

Without a voice it uses guessed timings and music alone, as a preview. The work folder holds the downloaded clips,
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

# What Adam says, line by line, with the captions each line is shown as. A "|" is where the tall version splits a
# caption into two (the wide one shows it whole). The spoken word counts guess the timing when there's no recording.
LINES = [
    ('hi', 4, ["Hi, I'm Adam Adkins."]),
    ('build', 9, ["I build websites|for local businesses", "around Ashland, Kentucky."]),
    ('price', 13, ["A website starts at $500,|paid once,", "with no monthly subscription."]),
    ('care', 15, ["I make them for businesses|that care about the details", "as much as I do."]),
    ('time', 19, ["Your website is ready|in one to two weeks,", "and you get|the price in writing", "before you pay anything."]),
    ('sale', 14, ["Through January 30,|Essentials and Lifetime", "websites are|up to 30% off."]),
    ('start', 9, ["To get started,|go to tlt-studios.com."]),
]

# Pexels clips: id, the file to download, where to start in it, where to center a tall crop (0 left, 1 right), and
# how it plays. Credits are in README.md.
SHOTS = {
    'latte': ('7487668', 'hd_1920_1080_24fps', 12.6, .50, {}),
    'barber': ('9738001', 'uhd_3840_2160_24fps', 3.0, .50, {}),
    'florist': ('3805783', 'hd_1920_1080_25fps', 2.0, .62, {}),
    'groomer': ('6816879', 'uhd_3840_2160_30fps', 3.0, .40, {}),
    'mechanic': ('8469674', 'uhd_3840_2160_25fps', 3.0, .55, {}),
    'wrap': ('6764449', 'hd_1280_720_30fps', 2.8, .42, {}),
    'open': ('5404704', 'uhd_3840_2160_25fps', 0.0, .65, {'reverse': 3.0}),
    'smile': ('5405543', 'uhd_3840_2160_25fps', 4.0, .45, {}),
    'dog': ('19154584', 'hd_1920_1080_60fps', 0.5, .50, {'slow': 2}),
}
HOLD = 2.6  # the end card stays up this long after the last word

# The words on screen: a big line and a small one, at the moments that matter. Adam's full words go in the .srt.
TITLES = {
    'hi': ('Adam Adkins', 'The Little Things Studios'),
    'build': ('Websites for local businesses', 'Ashland, Kentucky'),
    'price': ('From $500', 'Paid once, with no monthly subscription'),
    'care': ('Made for businesses that care', 'About the details as much as I do'),
    'time': ('Ready in one to two weeks', 'With the price in writing before you pay'),
    'sale': ('Up to 30% off', 'Essentials and Lifetime websites, through January 30'),
}

# How loud the music is (LUFS): under Adam's voice, and on its own before he starts and after he's done. It stays at
# one level the whole time he talks, so it never swells up between sentences.
UNDER, ALONE, VOICE = -25, -19, -16


def guide(sale):
    """Timings for a steady read, about two and a half words a second."""
    t, out = .5, {}
    for key, words, _ in LINES:
        if key == 'sale' and not sale:
            continue
        length = words / 2.55
        out[key] = [round(t, 2), round(t + length, 2)]
        t += length + .45
    return out


def plan_for(times, sale, shape='wide'):
    keys = [k for k, _, _ in LINES if k in times and (sale or k != 'sale')]
    cut = {}
    for a, b in zip(keys, keys[1:]):
        cut[(a, b)] = (times[a][1] + times[b][0]) / 2
    total = times['start'][1] + HOLD
    after_time = 'sale' if sale else 'start'
    scenes = []

    def foot(name, start, end):
        scenes.append({'kind': 'footage', 'shot': name, 'start': start, 'end': end})

    foot('latte', 0, cut[('hi', 'build')])
    a, b = cut[('hi', 'build')], cut[('build', 'price')]
    for i, name in enumerate(['barber', 'florist', 'groomer', 'mechanic']):
        foot(name, a + (b - a) * i / 4, a + (b - a) * (i + 1) / 4)
    scenes.append({'kind': 'sites', 'start': b, 'end': cut[('price', 'care')]})
    foot('wrap', cut[('price', 'care')], cut[('care', 'time')])
    a, b = cut[('care', 'time')], cut[('time', after_time)]
    mid = a + min(3.0, (b - a) * .48)
    foot('open', a, mid)
    foot('smile', mid, b)
    if sale:
        foot('dog', b, cut[('sale', 'start')])
        b = cut[('sale', 'start')]
    scenes.append({'kind': 'end', 'start': b, 'end': total})

    def scene(kind):
        return next(s for s in scenes if s['kind'] == kind)

    spans = {
        'hi': (max(0, times['hi'][0] - .1), cut[('hi', 'build')]),
        'build': (cut[('hi', 'build')] + .1, cut[('build', 'price')]),
        'price': (scene('sites')['start'] + .3, scene('sites')['end']),
        'care': (cut[('price', 'care')] + .3, cut[('care', 'time')]),
        'time': (cut[('care', 'time')] + .3, cut[('time', after_time)]),
    }
    if sale:
        spans['sale'] = (cut[('time', 'sale')] + .2, cut[('sale', 'start')])
    supers = [{'big': TITLES[k][0], 'small': TITLES[k][1], 'start': round(a, 3), 'end': round(b, 3)}
              for k, (a, b) in spans.items()]

    captions = []
    for key, _, chunks in LINES:
        if key not in keys:
            continue
        s, e = times[key]
        if shape == 'wide':
            chunks = [c.replace('|', ' ') for c in chunks]
        else:
            chunks = [p for c in chunks for p in c.split('|')]
        weights = [len(c) for c in chunks]
        at = s
        nxt = next((times[k][0] for k in keys[keys.index(key) + 1:]), total)
        for i, c in enumerate(chunks):
            span = (e - s) * weights[i] / sum(weights)
            end = at + span if i < len(chunks) - 1 else min(nxt, e + .4)
            captions.append({'text': c, 'start': round(at, 3), 'end': round(end, 3)})
            at += span
    return {'scenes': scenes, 'captions': captions, 'supers': supers, 'total': total, 'sale': sale,
            'talk': [times['hi'][0], times['start'][1]]}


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


def bakery(work, scene, shape):
    """Records the bakery's site scrolling on a phone for the sites part (bakery.cjs), and points the scene at it. The
    wide version shows it the whole part; the tall one, the second half."""
    dur = (scene['end'] - scene['start']) / (2 if shape == 'tall' else 1)
    depth = 3000 if dur >= 3.5 else 1750  # through its sourdough steps, or into them when there's less time
    folder = os.path.join(work, 'frames', 'bakery', f'{dur + .2:.2f}-{depth}')
    if not os.path.exists(os.path.join(folder, 'done')):
        shutil.rmtree(folder, ignore_errors=True)
        run('node', os.path.join(HERE, 'bakery.cjs'), folder, f'{dur + .2:.2f}', depth)
        open(os.path.join(folder, 'done'), 'w').close()
    scene['bakery'] = {'dir': '/cache/' + os.path.relpath(folder, work),
                       'frames': len([f for f in os.listdir(folder) if f.endswith('.jpg')])}


def render(work, plan, shape, out):
    for sc in plan['scenes']:
        if sc['kind'] == 'footage':
            frames(work, sc, shape)
        if sc['kind'] == 'sites':
            bakery(work, sc, shape)
    path = os.path.join(work, f'plan-{shape}.json')
    with open(path, 'w') as f:
        json.dump(plan, f)
    run('node', os.path.join(HERE, 'render.cjs'), path, shape, work, out)


def loudness(path, chain=None):
    """A file's overall loudness in LUFS, as ffmpeg measures it (after the filters in `chain`, if given)."""
    af = f'{chain},loudnorm=print_format=json' if chain else 'loudnorm=print_format=json'
    err = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-i', path, '-af', af, '-f', 'null', '-'],
                         capture_output=True, text=True, check=True).stderr
    return float(json.loads(err[err.rindex('{'):])['input_i'])


def voice_chain(voice):
    """His read, set to VOICE. It comes in already cleaned by clean.py (a speech model takes out the room's hiss and
    hum; ffmpeg's own noise filter and a gate did that at first, and left his voice sounding thin and watery, Adam
    2026-12-21: "my voice sounds a little poor quality"). A phone records quiet (his came in at -44 LUFS), so one steady
    gain brings it up first. Then the tone is evened out: a phone voice has a boxy bump from about 500 Hz to 1 kHz (his
    was 5 dB over a usual voice) and extra edge from 4 to 8 kHz, so those come down a little, a little warmth goes back
    in around 150 Hz, the S sounds are softened, and a compressor evens out the words. One more steady gain sets the
    level. Steady gains, not loudnorm's automatic leveling: that pulled the room up between his sentences and let some
    words sink under the music (his first read)."""
    pre = -24 - loudness(voice)
    clean = (f'volume={pre:.2f}dB,highpass=f=80,'
             'equalizer=f=150:t=o:w=1:g=2,equalizer=f=550:t=q:w=1:g=-5,equalizer=f=1100:t=q:w=1.4:g=-2.5,'
             'equalizer=f=4500:t=o:w=1.5:g=-2,deesser=i=0.5,highshelf=f=9000:g=-2,'
             'acompressor=threshold=-28dB:ratio=3:attack=8:release=150:makeup=1')
    return f'{clean},volume={VOICE - loudness(voice, clean):.2f}dB,alimiter=limit=0.84:level=false'


def mix(work, plan, voice, video, out):
    total = plan['total']
    land = next(s['start'] for s in plan['scenes'] if s['kind'] == 'end')
    song = os.path.join(work, 'music.wav')
    music.make(land, total, song)
    level = loudness(song)
    if voice:
        # The music sits a steady step under his voice while he talks, and comes up a little before he starts and once
        # he's done. A fixed level, so it never pumps between sentences.
        start, stop = plan['talk']
        a, b, c, d = max(0, start - .35), start, stop + .2, stop + 1.4
        under, up = UNDER - level, ALONE - UNDER
        rise = f"if(lt(t,{a:.3f}),1,if(lt(t,{b:.3f}),({b:.3f}-t)/{b - a:.3f},if(lt(t,{c:.3f}),0,if(lt(t,{d:.3f}),(t-{c:.3f})/{d - c:.3f},1))))"
        graph = (f'[1:a]{voice_chain(voice)},aformat=sample_rates=48000:channel_layouts=stereo,apad=whole_dur={total:.3f}[v];'
                 f"[2:a]volume=volume='pow(10,({under:.2f}+{up:.2f}*{rise})/20)':eval=frame,"
                 'aformat=sample_rates=48000:channel_layouts=stereo[m];'
                 '[v][m]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.89[a]')
        inputs = ['-i', video, '-i', voice, '-i', song]
    else:
        graph = f'[1:a]volume={ALONE + 1 - level:.2f}dB,aformat=sample_rates=48000:channel_layouts=stereo,alimiter=limit=0.89[a]'
        inputs = ['-i', video, '-i', song]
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
    if args.timings:
        with open(args.timings) as f:
            times = json.load(f)
    else:
        times = guide(args.sale)
    for shape in args.shape or list(SHAPES):
        plan = plan_for(times, args.sale, shape)
        silent = os.path.join(work, f'{args.name}-{shape}-picture.mp4')
        render(work, plan, shape, silent)
        out = os.path.join(work, f'{args.name}-{shape}.mp4')
        mix(work, plan, args.voice, silent, out)
        if shape == 'wide':
            srt(plan, os.path.join(work, f'{args.name}.srt'))
        print(out, round(plan['total'], 2), 's')


if __name__ == '__main__':
    main()
