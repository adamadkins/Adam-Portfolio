# The studio's commercial

A 30-second commercial for The Little Things Studios, voiced by Adam (Adam, 2026-12-21: "I want to make a straight up
ad/commercial? I would like to voice over it too myself."). It comes in two shapes: wide (1920 by 1080, for YouTube
and the website) and tall (1080 by 1920, for Reels, Stories, and TikTok). This folder isn't part of the website
(`.assetsignore` leaves it out).

## How it's made

1. Adam reads `script.md` into his phone and sends the recording.
2. `voice.py <recording> <folder>` listens to it (faster-whisper's small English model, on this machine), finds each
   full take, keeps the one closest to the script (the later one when two are about as close), evens out the pauses,
   and writes `voice.wav` and `timings.json`. `report.txt` says what it heard in each take.
3. `make.py <work folder> --voice <folder>/voice.wav --timings <folder>/timings.json` builds both shapes. Add
   `--sale` for the version that runs until January 30, 2027 (the same read, with the sale on the end card). Without
   a voice it uses guessed timings, as a preview.

`make.py` cuts the picture to the read: each line starts a new part, and the cuts between lines land on the music's
beat where the pause allows. `stage.html` draws every frame (the footage, the screens, the words, and the end card)
from the time alone, and `render.cjs` takes a picture of each one in a browser and hands them to ffmpeg. `music.py`
writes the music and the ringing phone. Each build also writes a `.srt` caption file with Adam's words, for Facebook,
Instagram, and YouTube to show when someone has captions on.

Needs ffmpeg, Node with Playwright, and Python with numpy, scipy, and faster-whisper.

## What's in it

Apple style (Adam, 2026-12-21: "Make it Apple style", after asking how Apple does its ads): one small story instead of
a list of facts, hard cuts, devices alone on a plain color, and few words on screen, set big and bold in Schibsted
Grotesk. The first version was a list (price, booking and rewards, turnaround, the price in writing) with a title for
each line.

| Part | Adam says | On screen | Words on screen |
|---|---|---|---|
| Opening | Nothing. A phone rings, a little sooner each time, and the caller gives up on the last one. | Busy hands: a barber, a groomer, a mechanic, a florist wrapping flowers, a barista pouring | None |
| 1 | A lot of those calls are someone asking if you're open. | A sign turning from "Sorry, we're closed" to "Come in! We're open". The music starts here. | None |
| 2 | A website can tell them, and let them book a time too. | A phone booking a groom (the made-up shop from tlt-studios.com/booking, marked "Example shop") | Example shop |
| 3 | I'm Adam Adkins. I build websites for local businesses around Ashland. | Wonderfully Made and Porter Property Maintenance, live, scrolling | Websites for local businesses / Ashland, Kentucky |
| 4 | They start at five hundred dollars, paid once. | The studio's dark blue | From $500 / Paid once |
| End | Find me at tlt-studios.com. | The studio's mark and address | tlt-studios.com / The Little Things Studios |

The sale version adds "Up to 30% off Essentials and Lifetime websites through January 30" to the end card.

The client sites are pictures of the live sites, taken with `capture` in a browser and saved in `screens/`. Retake them
if a site changes. Wonderfully Made's page goes no further than its first two screens (a family photo with a child is
further down).

## Footage

All from Pexels, free to use in ads with no credit needed (pexels.com/license). People in them are models, never shown
as clients, and nothing shows a shop's name, a logo, or a child.

| Part | Pexels video | Used |
|---|---|---|
| Barber | [9738001](https://www.pexels.com/video/9738001/) | from 3.0s |
| Groomer trimming a terrier | [6816879](https://www.pexels.com/video/6816879/) | from 3.0s |
| Mechanic's hands | [8469674](https://www.pexels.com/video/8469674/) | from 3.0s |
| Florist wrapping a bouquet | [6764449](https://www.pexels.com/video/6764449/) | from 2.8s |
| Latte art | [7487668](https://www.pexels.com/video/7487668/) | from 12.6s |
| The Open sign | [5404704](https://www.pexels.com/video/5404704/) | 0s to 3s, played backwards |
| Florist smiling | [5405543](https://www.pexels.com/video/5405543/) | from 4.0s, only when the first line runs long |

## Music

Made from scratch in `music.py`, so there's no license to check and nothing for YouTube or Facebook to flag. The first
version played notes through General MIDI's built-in piano and strings, and Adam: "very uhhh robotic and happy like
it's made for a slideshow of pictures of my grandma", then "Just don't make it sound so choppy". This one builds its own
sounds (a slow-swelling pad, an FM electric piano whose notes ring into the next chord, a held bass, and a soft swung
beat a bar or two in) on mellow seventh and ninth chords in D, about 90 beats a minute (Adam found 74 "a little
slow"), and lands on Dmaj9 with the end card. It starts on the cut to the Open sign; before that there's only the
phone, an office ringer made the same way (two tones traded sixteen times a second, through a small speaker, in a
small room), and the faint hum of a shop. Every note
overlaps the next; measured against the first version, its level dips below its usual loudness an eighth as often.
Free music libraries were looked at and passed over: Pixabay's terms say a commercial use "likely" needs more
permission and they don't guarantee it, which is a risk in a paid ad.

## Decided for Adam (confirm)

- About 30 seconds, in both shapes, with his full words in a caption file.
- The story: a phone nobody can get to, then a website that answers it. The script's wording, and saying "I" since
  it's his voice.
- Leaving out booking's and rewards' prices, the turnaround, and "the price in writing", which the first version
  listed. Booking shows up as something a website can do, with no price.
- The footage and which client sites are shown (Wonderfully Made and Porter, not Chasing 606, whose hero shows a deer
  he took).
- Showing the booking page from the made-up shop, marked "Example shop".
- Words on screen in bold Schibsted Grotesk (the site's own sans) instead of Newsreader.
- The ring: an office phone, not a cell phone (a cell's ringtone would sound like a real brand's).
- Original music, starting when the ringing stops and ducking while he talks, about 90 beats a minute.
- The sale version: the same read, with the sale on the end card instead of a spoken sale line.
