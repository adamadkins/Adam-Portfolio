#!/usr/bin/env python3
"""Clean up Adam's recording before voice.py cuts it: a speech model (DeepFilterNet 3) takes out the room's hiss and
hum and some of its echo, far more gently than a noise filter can (Adam, 2026-12-21: "my voice sounds a little poor
quality"; the first cut used ffmpeg's afftdn and a gate, which leave a watery edge on a quiet phone recording).

    python clean.py both.wav both-clean.wav

The output is the same length as the input, sample for sample, so voice.py can find the lines in the original and cut
them from the clean copy (`python3 voice.py both.wav out --clean both-clean.wav`). Run it with the Python that has the
model (README, Recording the voice): torch and torchaudio (CPU), deepfilternet, and safetensors. The weights come from
huggingface.co/fal/DeepFilterNet3 (Apache 2.0) the first time, into ~/.cache/tlt-deepfilternet3.
"""
import json
import os
import subprocess
import sys
import types
import urllib.request

import numpy as np

RATE = 48000
WEIGHTS = 'https://huggingface.co/fal/DeepFilterNet3/resolve/main/'
HOME = os.path.expanduser('~/.cache/tlt-deepfilternet3')


def model():
    """DeepFilterNet 3, set up from the mirrored weights (the project's own download link isn't reachable here)."""
    # deepfilternet 0.5.6 imports a torchaudio module that newer torchaudio dropped; it only uses the name.
    sys.modules.setdefault('torchaudio.backend', types.ModuleType('torchaudio.backend'))
    common = sys.modules.setdefault('torchaudio.backend.common', types.ModuleType('torchaudio.backend.common'))
    common.AudioMetaData = object
    ckpt = os.path.join(HOME, 'checkpoints', 'model_120.ckpt.best')
    if not os.path.exists(ckpt):
        import torch
        from safetensors.torch import load_file
        os.makedirs(os.path.dirname(ckpt), exist_ok=True)
        for name in ('config.ini', 'model.safetensors'):
            urllib.request.urlretrieve(WEIGHTS + name, os.path.join(HOME, name))
        torch.save(load_file(os.path.join(HOME, 'model.safetensors')), ckpt)
    from df.enhance import init_df
    net, state, _ = init_df(model_base_dir=HOME, log_level='WARNING')
    return net, state


def load(path):
    """The recording as one channel at 48 kHz. A phone sometimes records into one side only (Adam's iPhone did: the
    right side was silent), so a side far quieter than the other is left out rather than averaged in."""
    probe = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=channels',
                            '-of', 'csv=p=0', path], capture_output=True, text=True, check=True).stdout
    channels = int(probe.strip() or 1)
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', path, '-ar', str(RATE), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    audio = np.frombuffer(raw, dtype=np.float32).reshape(-1, channels)
    level = np.sqrt((audio ** 2).mean(axis=0)) + 1e-12
    keep = level > level.max() / 100  # within 40 dB of the loudest side
    return audio[:, keep].mean(axis=1).astype(np.float32)


def loudness(audio):
    err = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-',
                          '-af', 'loudnorm=print_format=json', '-f', 'null', '-'],
                         input=audio.tobytes(), capture_output=True).stderr.decode()
    return float(json.loads(err[err.rindex('{'):])['input_i'])


def main():
    src, out = sys.argv[1], sys.argv[2]
    import torch
    from df.enhance import enhance
    net, state = model()
    audio = load(src)
    audio = audio * 10 ** ((-23 - loudness(audio)) / 20)  # the model expects an ordinary level, not a phone's whisper
    clean = enhance(net, state, torch.from_numpy(audio).unsqueeze(0)).squeeze(0).numpy().astype(np.float32)
    assert len(clean) == len(audio)
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-',
                    out], input=clean.tobytes(), check=True)
    print(f'{out}: {len(clean) / RATE:.1f}s, cleaned')


if __name__ == '__main__':
    main()
