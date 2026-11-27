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
   - Configurable audio base URL (defaults to Google Drive stream URLs, with a settings popover to point at a podcast proxy or local `audio/` folder).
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
