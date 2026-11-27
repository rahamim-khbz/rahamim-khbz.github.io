---
name: talmud-audio-sugya-mapper
description: Downloads cleaned Talmud audio classes from Google Drive, splits them into 30-minute mono speech chunks with ffmpeg, and dispatches parallel audio-listener subagents to listen and map each class (including bridging timestamps) to Daf/Amud, sugyot, Miqra pesuqim, and Mishneh Torah citations.
---
# Talmud Audio-to-Sugya Mapper (Subagent Pipeline)

Use this skill to process a batch of Talmud shiurim MP3s from Google Drive (or local audio files) and produce structured JSON audio logs mapping each class to exact Talmudic sugyot, handling multi-class sugyot and classes that bridge two sugyot.

## Prerequisites
These are specific to the agent environment this skill was written in; substitute your own equivalents.
- A model that can **listen to audio**, and a file-viewing tool that passes audio to it (here `view_file`). A text-only agent cannot do Step 2; give it timestamped transcripts instead.
- A `gdrive` command-line tool, authenticated (`gdrive auth status`), only if pulling from Google Drive; local MP3 files work without it
- `ffmpeg` installed (Debian/Ubuntu: `sudo apt-get install -y ffmpeg`; macOS: `brew install ffmpeg`)
- Target directories: `<project>/audio/chunks/` and `<project>/data/audio_logs/`

## Step 1 — Download & Chunk Audio
Download the cleaned MP3s from your Drive folder (`<DRIVE_FOLDER_ID>`) and transcode into 30-minute mono 16kHz 24kbps MP3 chunks (~5 MB each, ideal for fast audio listening):
```bash
gdrive readonly download <DRIVE_FILE_ID> --out audio/raw/<slug>.mp3
ffmpeg -y -i audio/raw/<slug>.mp3 -ac 1 -ar 16000 -b:a 24k \
  -f segment -segment_time 1800 "audio/chunks/<slug>_part%02d.mp3" -loglevel error
rm -f audio/raw/<slug>.mp3
```

## Step 2 — Define & Dispatch Audio-Listener Subagents
Define a subagent with write tools that listens to each `<slug>_part*.mp3` chunk in order using `view_file` and writes `<project>/data/audio_logs/<slug>.json` with schema:
```json
{
  "slug": "makkot_01",
  "yb": "260",
  "title": "Makkot 1",
  "daf_range": "2a",
  "summary": "Brief factual summary of Talmudic content covered",
  "segments": [
    {
      "start_time": "00:00",
      "end_time": "45:00",
      "daf": "2a",
      "sugya_topic": "Topic name",
      "opening_phrase_he": "Exact opening Hebrew phrase",
      "closing_phrase_he": "Exact closing Hebrew phrase"
    }
  ],
  "bridges_sugyot": false,
  "cited_miqra": ["Deuteronomy 19:19"],
  "cited_rambam": ["Mishneh Torah, Testimony 20:8"],
  "audio_notes": ""
}
```
Launch subagents in parallel batches of 4–7.

## Verification
- Confirm every class has a valid JSON file in `data/audio_logs/`.
- Verify that bridging classes record approximate `start_time`/`end_time` timestamps accounting for 30-minute chunk offsets (`part00` = 00:00, `part01` = 30:00, `part02` = 60:00, `part03` = 90:00).
