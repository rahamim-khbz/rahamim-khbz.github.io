---
name: talmud-study-site-builder
description: Builds a GitHub Pages-ready static Talmud study web app (and self-contained HTML preview) pairing audio shiurim (with cleaned/original toggle, -30s rewind, +1m forward, and full playlist) with pure sentence-broken Mechon Mamre sugya pages, chapter-style Next/Prev Sugya navigation, and a collapsible Mechon Mamre Sources pane.
---
# Talmud Study Site Builder (GitHub Pages + Preview)

Use this skill to compile the segmented sugyot, per-sugya sources, and audio metadata into a static GitHub Pages website and a self-contained single-file HTML preview.

## Required Features
1. **Persistent Audio Player**:
   - **Cleaned / Original** toggle switch (preserves current playback timestamp and play/pause state when switching).
   - **-30s Rewind** and **+1m Forward** transport buttons.
   - Play/Pause, seek bar, current/total time, playback speed selector (`0.75x`–`2x`), and direct fallback link.
   - Default sources: cleaned copies hosted with the site (`audio/<slug>_cleaned.mp3`) and originals streamed from the publisher's own public MP3 URL. A settings popover can point at a podcast proxy or another folder.
   - Do **not** stream from Google Drive: Drive blocks its files from playing inside other sites' audio players, even when shared publicly.
   - GitHub Pages limits: 100 MB per file and about 1 GB per site. Larger collections need separate audio hosting. Confirm you may publish the recordings before uploading them.
   - After deploying, verify that every class file matches its source (size or checksum) and that playback and seeking work.
2. **Full Class Playlist**:
   - Lists all classes in order with duration, tape/archive number, and Daf range.
   - Highlights classes associated with the currently viewed sugya (including bridging timestamp badges and click-to-jump-to-timestamp support).
3. **Pure Sugya Reader Page**:
   - Displays **ONLY the Hebrew text of the sugya** (no commentary or notes), RTL, broken into clean sentences/lines from `sugyot_<range>.json`, with subtle Daf/Amud markers and Mishnah/Gemara styling.
   - Chapter-style **Previous Sugya** and **Next Sugya** navigation buttons + Sugya switcher.
4. **Collapsible Sources Pane**:
   - Smoothly collapsible per-sugya drawer/pane with **Miqra (מקרא)** (Mechon Mamre pesuqim with citation) and **Mishneh Torah (משנה תורה)** (Sefaria-linked, Mechon Mamre nonvowelized text with citation).

## Build Outputs
- GitHub Pages static site directory: `site/` (`index.html`, `styles.css`, `app.js`, `data/study-data.json`, `README.md`)
- Self-contained single-file HTML preview (data inlined into `<script id="study-data">`) for offline/artifact viewing.
