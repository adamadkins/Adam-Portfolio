# The studio's commercial

A 30-second commercial for The Little Things Studios, voiced by Adam (Adam, 2026-12-21: "I want to make a straight up
ad/commercial? I would like to voice over it too myself."). It comes in two shapes: wide (1920 by 1080, for YouTube
and the website) and tall (1080 by 1920, for Reels, Stories, and TikTok). This folder isn't part of the website
(`.assetsignore` leaves it out).

## How it's made

1. Adam reads `script.md` into his phone and sends the recording.
2. `voice.py <recording> <folder>` listens to it (faster-whisper's small English model, on this machine), finds each
   full take, keeps the one closest to the script (the later one when two are about as close), evens out the pauses,
   and writes `voice.wav` and `timings.json`, plus `voice-sale.wav` and `timings-sale.json` when the sale line was
   read. `report.txt` says what it heard in each take.
3. `make.py <work folder> --voice <folder>/voice.wav --timings <folder>/timings.json` builds both shapes. Add
   `--sale` with the sale files for the version that runs until January 30, 2027. Without a voice it uses guessed
   timings and music alone, as a preview.

`make.py` cuts the picture to the read: each line starts a new part, so the cuts land between sentences. `stage.html`
draws every frame (the footage, the screens, the words, and the end card) from the time alone, and `render.cjs` takes
a picture of each one in a browser and hands them to ffmpeg. `music.py` writes the music. Each build also writes a
`.srt` caption file with Adam's words, for Facebook, Instagram, and YouTube to show when someone has captions on.

Needs ffmpeg, Node with Playwright, and Python with numpy, scipy, and faster-whisper.

## What's in it

| Part | Adam says | On screen | Words on screen |
|---|---|---|---|
| 1 | Hi, I'm Adam Adkins. | Latte art being poured | Adam Adkins / The Little Things Studios |
| 2 | I build websites for local businesses around Ashland, Kentucky. | A barber, a florist, a groomer, a mechanic | Websites for local businesses / Ashland, Kentucky |
| 3 | A website starts at five hundred dollars, paid once, with no monthly subscription. | Wonderfully Made and Porter Property Maintenance, live, scrolling | From $500 / Paid once, with no monthly subscription |
| 4 | If you want online booking or a rewards card, those are fifteen dollars a month. | The booking page and a rewards card (the made-up shops from tlt-studios.com/booking and /rewards, marked "Example shops") | $15 a month / For online booking or a rewards card |
| 5 | Your website is ready in one to two weeks, and you get the price in writing before you pay anything. | A sign turning to "Come in! We're open", then a florist | Ready in one to two weeks / With the price in writing before you pay |
| Sale | Through January thirtieth, Essentials and Lifetime websites are up to thirty percent off. | A groomer brushing a dog, slowed down | Up to 30% off / Essentials and Lifetime websites, through January 30 |
| End | To get started, go to tlt-studios.com. | The studio's mark, name, and address | Websites from $500 / Ashland, Kentucky |

The words on screen are short titles in Newsreader (the site's serif) with a smaller line in Schibsted Grotesk, not a
running transcript (Adam, 2026-12-21: "I do not like the caption style text or font. That's not how a real ad looks").

The client sites are pictures of the live sites, taken with `capture` in a browser and saved in `screens/`. Retake them
if a site changes. Wonderfully Made's page goes no further than its first two screens (a family photo with a child is
further down).

## Footage

All from Pexels, free to use in ads with no credit needed (pexels.com/license). People in them are models, never shown
as clients, and nothing shows a shop's name, a logo, or a child.

| Part | Pexels video | Used |
|---|---|---|
| Latte art | [7487668](https://www.pexels.com/video/7487668/) | from 12.6s |
| Barber | [9738001](https://www.pexels.com/video/9738001/) | from 3.0s |
| Florist cutting stems | [3805783](https://www.pexels.com/video/3805783/) | from 2.0s |
| Groomer trimming a terrier | [6816879](https://www.pexels.com/video/6816879/) | from 3.0s |
| Mechanic's hands | [8469674](https://www.pexels.com/video/8469674/) | from 3.0s |
| The Open sign | [5404704](https://www.pexels.com/video/5404704/) | 0s to 3s, played backwards |
| Florist smiling | [5405543](https://www.pexels.com/video/5405543/) | from 4.0s |
| Groomer brushing a dog | [19154584](https://www.pexels.com/video/19154584/) | from 0.5s, half speed |

## Music

Made from scratch in `music.py`, so there's no license to check and nothing for YouTube or Facebook to flag. The first
version played notes through General MIDI's built-in piano and strings, and Adam: "very uhhh robotic and happy like
it's made for a slideshow of pictures of my grandma", then "Just don't make it sound so choppy". This one builds its own
sounds (a slow-swelling pad, an FM electric piano whose notes ring into the next chord, a held bass, and a soft swung
beat from the third bar) on mellow seventh and ninth chords in D, and lands on Dmaj9 with the end card. Every note
overlaps the next; measured against the first version, its level dips below its usual loudness an eighth as often.
Free music libraries were looked at and passed over: Pixabay's terms say a commercial use "likely" needs more
permission and they don't guarantee it, which is a risk in a paid ad.

## Decided for Adam (confirm)

- 30 seconds, in both shapes, with titles on screen and his full words in a caption file.
- The script's wording, and saying "I" since it's his voice.
- The footage and which client sites are shown (Wonderfully Made and Porter, not Chasing 606, whose hero shows a deer
  he took).
- Showing the booking and rewards pages from the made-up shops, marked "Example shops".
- Original music under the voice, ducking while he talks: about 74 beats a minute, with a soft beat from the third bar.
- A version with the grand opening sale line, to use until January 30, 2027.
