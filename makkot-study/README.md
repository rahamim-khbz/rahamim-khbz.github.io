# Masekhet Makkot — Hakham José Faur Study Edition

## About This Project

This site pairs **Hakham José Faur's** audio shiurim on *Masekhet Makkot* (YafeBeito archive) with a clean, uncluttered study text of the Talmud and its core primary sources (*Miqra* and *Mishneh Torah*).

In keeping with the Andalusian pedagogical method Hakham Faur taught (*Suratha Dishma'ta* — focusing first on exact *girsa*, recitation, and structural logic before secondary commentary), each sugya page presents **only the pure Talmudic text**, segmented into logical sentences so the student can follow the architecture of the argument directly alongside the audio class.

The current release covers **Chapter 1, Daf 2a–3b** (11 sugyot across 8 surviving classes, through the conclusion of the *Shloshet Lugin Mayim* sugya on top of 4a).

---

## Our Process

Every page on this site is built through a repeatable, five-stage pipeline powered by parallel AI subagents and deterministic verification scripts:

### 1. Pulling the Primary Talmud Text (Mechon Mamre)
- The full Hebrew/Aramaic text of *Masekhet Makkot* Chapter 1 is pulled from **Mechon Mamre's Babylonian Talmud edition** (`mechon-mamre.org/b/l/l4501.htm`, Vilna *girsa*), preserving Daf/Amud headers, Mishnah/Gemara boundaries, inline biblical citations, and textual markers (`<...>`, `[...]`).
- No commentary, translation, or editorial notes are ever injected into the Talmud text.

### 2. Listening to the Audio Classes & Mapping Sugyot
- Both the **cleaned** (restored) and **original** MP3 recordings are indexed from the Hakham José Faur Shiurim Archive.
- Each cleaned recording (~90–95 minutes) is split into 30-minute speech chunks and assigned to a dedicated **audio-listener agent** that listens to the entire class from start to finish.
- Each listener logs:
  - Exact Daf/Amud range and opening/closing Hebrew phrases covered
  - Where a single sugya spans multiple classes, and exact timestamps (`MM:SS`) where a single class **bridges two or more sugyot**
  - Any *Miqra* pesuqim or *Mishneh Torah* halakhot explicitly cited or read aloud by Hakham Faur
  - Recording notes (tape cuts, abrupt endings, or missing tape numbers in the archive such as Makkot 5 and Makkot 9)

### 3. Sugya Segmentation & Sentence-Level Line Breaking
- Using the audio logs as the guide, a **sugya-segmenter agent** divides the chapter into sequential sugyot that mirror how Hakham Faur actually teaches the material.
- Modeled on the Andalusian class handouts, each sugya is broken down into clean, sentence-level lines at natural Talmudic boundaries (Mishnah clauses, Gemara questions, answers, objections, resolutions, baraitot, and Mechon Mamre `:` markers).
- **Zero-loss verification**: The pipeline includes a programmatic check that the concatenated lines reproduce the Mechon Mamre text with no dropped or altered words (current release: 11 sugyot, 130 lines, 1,497 words).

### 4. Per-Sugya Sources Pane (Miqra & Mishneh Torah)
- A dedicated **sources agent** is dispatched for each individual sugya page to populate its collapsible **Sources** drawer:
  - **Miqra (מקרא)**: Every biblical verse quoted in the sugya (and central verses cited in the audio classes) is fetched directly from **Mechon Mamre's Tanakh** with Hebrew and English citations.
  - **Mishneh Torah (משנה תורה)**: Direct halakhic connections are discovered via **Sefaria's Links API** (filtering strictly to direct *Mishneh Torah* halakhot rather than supercommentaries) alongside passages cited by Hakham Faur in the recordings. Sefaria's text is then **swapped out for Mechon Mamre's nonvowelized Mishneh Torah** (`mechon-mamre.org/i/`), matching Sefaria's standard printed halakha numbers to Mechon Mamre's Yemenite/Rambam numbering.

### 5. Static Site Generation & Audio Player
- The validated data (`study-data.json`) is compiled into a lightweight, zero-backend static web application designed for **GitHub Pages**:
  - **Persistent audio player** with a seamless **Cleaned / Original** toggle (preserving playback position when switching), **-30s rewind**, **+1m forward**, variable playback speed (`0.75x`–`2x`), and configurable audio source URL.
  - **Full class playlist** highlighting which recordings correspond to the active sugya, with one-click timestamp jumps for bridging classes.
  - **Chapter-style navigation** (`← Previous Sugya` / `Next Sugya →`) and a **collapsible Sources pane** on every sugya page.

---

## Repeatable Workflow

Each stage above is encapsulated as a reusable agent skill ([`mechon-mamre-talmud-pull`](skills/mechon-mamre-talmud-pull/SKILL.md), [`talmud-audio-sugya-mapper`](skills/talmud-audio-sugya-mapper/SKILL.md), [`talmud-sugya-segmenter`](skills/talmud-sugya-segmenter/SKILL.md), [`sugya-sources-mechon-mamre`](skills/sugya-sources-mechon-mamre/SKILL.md), and [`talmud-study-site-builder`](skills/talmud-study-site-builder/SKILL.md)), allowing the exact same verified pipeline to be run on the remainder of *Makkot* Chapter 1 (Daf 4a–7a) and future tractates.

---

## Credits & Primary Sources

- **Shiurim**: Hakham José Faur (*z"l*), YafeBeito Audio Archive (original & restored audio).
- **Primary Texts (Talmud Bavli, Miqra, Nonvowelized Mishneh Torah)**: [Mechon Mamre](https://mechon-mamre.org/).
- **Talmud–Rambam Cross-Reference Graph**: [Sefaria Links API](https://www.sefaria.org/).

---

## Files
- `index.html` — Main application shell
- `styles.css` — Warm Sephardic/Andalusian scholarly manuscript theme
- `app.js` — Sugya reader, collapsible sources pane, playlist & persistent audio player
- `data/study-data.json` — Segmented sugyot, Mechon Mamre texts, sources, and Drive audio metadata
- `audio/` — Cleaned MP3 of each class (`makkot_01_cleaned.mp3`, …)

## Audio Hosting Options
- **Default**: Plays the cleaned recordings from `audio/`. **Original** streams from YafeBeito's published file (`https://yafebeito.s3.amazonaws.com/classes/<YB>.mp3`). The link beside the class title opens the shared Drive copy in Cleaned mode and the YafeBeito file in Original mode.
- **Custom Proxy / Local Folder**: Click the gear icon (⚙) in the bottom audio bar to configure a Faurcast proxy template (e.g. `https://your-proxy/stream?id={id}`) or a local folder (e.g. `audio/` with `makkot_01_cleaned.mp3` / `makkot_01_original.mp3`).
