# The studio's commercial

A 30-second commercial for The Little Things Studios, voiced by Adam (Adam, 2026-12-21: "I want to make a straight up
ad/commercial? I would like to voice over it too myself."). It comes in two shapes: wide (1920 by 1080, for YouTube
and the website) and tall (1080 by 1920, for Reels, Stories, and TikTok). This folder isn't part of the website
(`.assetsignore` leaves it out).

The wide one also plays before the games, as the third of the studio ads that take turns there (Adam, 2026-12-21:
"push to the ad rotation"): the sale version until January 30, 2027, then the regular one. After making it again, cut
it for there with the Client-Portal repository's `games/tools/ad-commercial/make_web.sh` (its README says how it
plays).

An Apple-style version (a phone ringing in busy shops, few words, hard cuts) was tried the same day. Adam went back to
this one: "Let's honestly go back to the first song and ad ... just clean up the song to not make it sound so choppy.
Replace the $15/month thing with something about made for businesses who care ... And the end should end with the
difference between good and great is the little things". After hearing that, he took the last line back out ("Take
out the tag line at the end"). The Apple version is in the history (commit 4798418).

## How it's made

1. Adam records his read on the recorder page (below), or reads `script.md` into his phone and sends the recording.
2. `clean.py <recording> <cleaned copy>` takes the room's hiss and hum (and some of its echo) out of the recording
   with a speech model, DeepFilterNet 3, keeping it the same length sample for sample. It needs its own Python: make a
   virtual environment, then `pip install --index-url https://download.pytorch.org/whl/cpu torch torchaudio` and
   `pip install deepfilternet safetensors`. The first run fetches the model's weights from Hugging Face
   (`fal/DeepFilterNet3`, Apache 2.0; the project's own link on GitHub isn't reachable from a cloud session).
3. `voice.py <recording> <folder> --clean <cleaned copy>` listens to the recording (faster-whisper's small English
   model, on this machine), finds each full take, keeps the one closest to the script (the later one when two are about
   as close), and writes `voice.wav` and `timings.json`, plus `voice-sale.wav` and `timings-sale.json` when the sale
   line was read. Whisper hears the words in the original; the lines are found, timed, and cut in the cleaned copy,
   since the room's hiss in the original threw off where they start and stop. Cuts never overlap (Adam heard a "weird
   double breath" before "I make them for", 2026-12-21: the start of the breath in, played twice by two cuts that ran
   into each other), a line ends where a breath in starts once it has gone quiet, and the air right on the end of a
   word stays with it (taking that off cut "subscription" short, Adam, the same day). The pauses between lines stay as
   he read them, from 0.36 to 0.8 seconds. `report.txt` says what
   it heard in each take.
4. `make.py <work folder> --voice <folder>/voice.wav --timings <folder>/timings.json` builds both shapes. Add
   `--sale` with the sale files for the version that runs until January 30, 2027. Without a voice it uses guessed
   timings and music alone, as a preview.

`make.py` cuts the picture to the read: each line starts a new part, so the cuts land between sentences. `stage.html`
draws every frame (the footage, the screens, the words, and the end card) from the time alone, and `render.cjs` takes
a picture of each one in a browser and hands them to ffmpeg. `music.py` writes the music. Each build also writes
a `.srt` caption file with Adam's words, for Facebook, Instagram, and YouTube to show when someone has captions on.

Needs ffmpeg, fluidsynth with the FluidR3 sound font, Node with Playwright, and Python with mido, numpy, and
faster-whisper.

### Recording the voice

Adam: "There has to be a better way" (than Voice Memos and sending a file), then "And I could read it while the video
plays?". So there's a recorder page at games.tlt-studios.com/record/ (in the Client-Portal repository:
`games/public/record/` and `games/src/record.js`). It plays the commercial without sound, shows each line big under it
as its part comes on (cued from a stand-in read, a little early), and records his whole read on the phone. He listens
back, records again if he wants, then reads the sale line on its own and taps Send. Each take goes to the studio's R2
bucket under `commercial/voice/` (`main-…`, `sale-…`, or `file-…` for a recording he already had). It also takes a
Voice Memo or video file instead.

Only the private link opens it: the link's key comes after the `#`, and only the key's sha-256 is in `record.js` (a new
key means a new hash there). To fetch the takes:

    curl -H "x-record-key: $KEY" https://games.tlt-studios.com/api/record/takes
    curl -H "x-record-key: $KEY" -o main.m4a https://games.tlt-studios.com/api/record/takes/<name>

Then put the read and the sale line into one file (`ffmpeg -i main.m4a -i sale.m4a -filter_complex
"[0:a][1:a]concat=n=2:v=0:a=1" both.wav`), clean it (`clean.py both.wav both-clean.wav`), and give both to `voice.py`
as usual. The guide video is `make.py`'s wide
picture without sound, at 640 by 360 (`ffmpeg -i <name>-wide-picture.mp4 -an -vf scale=640:360 -crf 30`); remake it
and the line times in the page's `CUES` if the cut changes a lot.

## What's in it

| Part | Adam says | On screen | Words on screen |
|---|---|---|---|
| 1 | Hi, I'm Adam Adkins. | Latte art being poured | Adam Adkins / The Little Things Studios |
| 2 | I build websites for local businesses around Ashland, Kentucky. | A barber, a florist, a groomer, a mechanic | Websites for local businesses / Ashland, Kentucky |
| 3 | A website starts at five hundred dollars, paid once, with no monthly subscription. | Wonderfully Made, live, scrolling, and the bakery's site on a phone | From $500 / Paid once, with no monthly subscription |
| 4 | I make them for businesses that care about the details as much as I do. | Two florists wrapping a bouquet | Made for businesses that care / About the details as much as I do |
| 5 | Your website is ready in one to two weeks, and you get the price in writing before you pay anything. | A sign turning to "Come in! We're open", then a florist | Ready in one to two weeks / With the price in writing before you pay |
| Sale | Through January thirtieth, Essentials and Lifetime websites are up to thirty percent off. | A groomer brushing a dog, slowed down | Up to 30% off / Essentials and Lifetime websites, through January 30 |
| 6 | To get started, go to tlt-studios.com. | The studio's mark, name, and address | Websites from $500 / Ashland, Kentucky (and the sale, in the sale version) |

Part 4 was "If you want online booking or a rewards card, those are fifteen dollars a month" until Adam asked for a
line about businesses that care. The music lands on its last chord as the end card comes up.

The words on screen are short titles in Newsreader (the site's serif) with a smaller line in Schibsted Grotesk, not a
running transcript (Adam, 2026-12-21: "I do not like the caption style text or font. That's not how a real ad looks").

Wonderfully Made is a picture of the live site, taken with `capture` in a browser and saved in `screens/`. Retake it if
the site changes. Its page goes no further than its first two screens (a family photo with a child is further down).

The phone shows Hollis Bakery, the made-up bakery the studio built for its ad on Little Things Games (Client-Portal
`games/public/ad/hollis/`), in place of Porter Property Maintenance (Adam, 2026-12-21: "can you put our bakery on there
instead of Porter Property Maintenance"). `bakery.cjs` records it scrolling on a phone a frame at a time from
games.tlt-studios.com/ad/hollis/: a moment on its name, then down into its sourdough steps, with its own fades and
moving photos. Like in the games ad, nothing says it's made up.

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
| Florists wrapping a bouquet | [6764449](https://www.pexels.com/video/6764449/) | from 2.8s |
| The Open sign | [5404704](https://www.pexels.com/video/5404704/) | 0s to 3s, played backwards |
| Florist smiling | [5405543](https://www.pexels.com/video/5405543/) | from 4.0s |
| Groomer brushing a dog | [19154584](https://www.pexels.com/video/19154584/) | from 0.5s, half speed |

## Music

Written in `music.py` and played through General MIDI's piano, slow strings, and acoustic bass (fluidsynth), so
there's no license to check and nothing for YouTube or Facebook to flag. It's the first song made for this (Adam had
called it "robotic and happy like it's made for a slideshow of pictures of my grandma", then came back to it after two
other tries), cleaned up so it isn't choppy: the piano's sustain pedal changes with each chord so the rolling notes
ring together, string notes carry over into the next chord instead of starting again, the bass notes run into each
other, the tune on top holds each note for two bars, and the timing is even.

Then, "It's still a little harsh sounding": each instrument is recorded on its own and softened before they're mixed
(`TONE` in `music.py`). The strings, which carried most of the bright, edgy sound, are rounded off; the piano's top end
is taken down, with a little more room sound; the bass keeps only its low end and comes up a little. The part of the
sound between 2.5 and 5 kHz is about 10 dB quieter than in that preview, a little darker than even the first version,
and its level swings about a quarter less from moment to moment than the first version's.

Under his voice the music sits at one steady level about 9 LU below him, a little louder before he starts and after
he's done. It doesn't duck and swell between sentences.

His voice (Adam, 2026-12-21: "my voice sounds a little poor quality"): his iPhone recorded only into its left side,
quiet (about -44 LUFS), with the room only about 24 dB under his words. The first cut cleaned it with ffmpeg's noise
filter and a gate, which leave a thin, watery edge on a recording like that. Now `clean.py` runs the speech model first
(the room went from 24 dB under his words to more than 50), and `voice_chain()` in `make.py` only shapes it: one steady
gain brings it up, the rumble is cut, the phone's boxy bump from about 500 Hz to 1 kHz (5 dB over a usual voice) and some
of the edge from 4 to 8 kHz come down, a little warmth goes back in around 150 Hz, the S sounds are softened, a
compressor evens out the words, and one more gain sets it to -16 LUFS. Between sentences the room is now about -61 dB
(it was -44). ffmpeg's automatic leveling was tried on his first read too, and it pulled the room up between sentences
and let some words sink under the music. For the next read: hold the phone about a hand's width from your mouth, a
little to the side, in a room with soft things in it (a closet of clothes is ideal).

Free music libraries were looked at and passed over: Pixabay's terms say a commercial use "likely" needs more
permission and they don't guarantee it, which is a risk in a paid ad.

## Decided for Adam (confirm)

- 30 seconds or a little over, in both shapes, with titles on screen and his full words in a caption file.
- The script's wording, and saying "I" since it's his voice. "I make them for businesses that care about the details
  as much as I do" for part 4, and "Made for businesses that care" on screen.
- The footage and which sites are shown (Wonderfully Made, and the bakery in Porter's place; not Chasing 606, whose
  hero shows a deer he took), and two florists wrapping a bouquet for part 4.
- The bakery shown without a label, as in the games ad.
- The music at one steady level under his voice.
- A version with the grand opening sale line, to use until January 30, 2027.
- The recorder page: on the games site, linked from nowhere, opened with a private link; the sale line recorded
  separately with a Skip; and the takes kept in R2 rather than emailed.
