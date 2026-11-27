---
name: sugya-sources-mechon-mamre
description: Dispatches one subagent per sugya to collect associated Miqra pesuqim from Mechon Mamre and discover Mishneh Torah connections via Sefaria's Links API, swapping Sefaria's text with Mechon Mamre's nonvowelized Hebrew version.
---
# Per-Sugya Sources Builder (Mechon Mamre Miqra + Sefaria-Linked Mechon Mamre Mishneh Torah)

Use this skill to populate the collapsible Sources pane for each sugya using one dedicated sources subagent per sugya page.

## Inputs
- `data/sugyot_<range>.json` (the segmented sugyot)
- `data/audio_logs/*.json` (for Miqra & Rambam citations mentioned in the audio classes)
- Helper script: `scripts/mm_fetch.py`

## Per-Sugya Procedure (One Subagent per Sugya)
1. **Miqra Pesuqim (from Mechon Mamre)**:
   - Collect every verse cited in the sugya's Hebrew text (e.g., `(דברים יט)`, `(שמות כ)`) and any central verses cited in the associated audio classes.
   - Fetch exact Hebrew text from Mechon Mamre (`https://mechon-mamre.org/p/pt/pt<book><ch>.htm#<verse>`) via `mm_fetch.get_tanakh_verse(book_en, chapter, verse)`.
   - Verify Mechon Mamre verse numbering where editions differ (e.g., Exodus 20:12 vs. 20:13).
2. **Mishneh Torah (Sefaria API → Mechon Mamre Nonvowelized)**:
   - Query Sefaria's Links API for every daf/amud spanned by the sugya:
     ```
     https://www.sefaria.org/api/links/<Tractate>.<daf>
     ```
   - Filter strictly for direct `Mishneh Torah` halakhot (`category == "Halakhah"` and `collectiveTitle.en == "Mishneh Torah"` — excluding supercommentaries like Kesef Mishneh, Sha'ar HaMelekh, Tzafnat Pa'neach).
   - Keep only halakhot linked to the segments of this sugya (plus any Mishneh Torah halakhot explicitly cited in the class audio logs).
   - **Swap Sefaria text with Mechon Mamre's nonvowelized version**: Fetch from `https://mechon-mamre.org/i/<section><ch>.htm` via `mm_fetch.parse_mt_chapter` / `get_mt_by_sefaria_ref`. Always double-check Mechon Mamre's bracketed standard halakha markers (`[ח]`, `[ב]`, etc.) against the Sefaria reference—combining split continuation paragraphs where Mechon Mamre divides a standard halakha, and verifying when a bracketed marker appears mid-paragraph.
3. **Output**: Write `data/sources/<sugya-id>.json` with `miqra: [...]` and `mishneh_torah: [...]`, each entry containing `ref_he`, `ref_en`, `text_he`, and `url`.

## Helper Script Limits
- `TANAKH_BOOKS` covers only some books (no Job, Ruth, Chronicles or the Twelve Prophets, among others), and `MT_SECTIONS` only some Mishneh Torah sections. Add entries after confirming their codes on Mechon Mamre.
- Chapters of 100 and above (Psalms) have not been checked against Mechon Mamre's file naming.
- Mechon Mamre may answer scripted requests with a bot check; the script then fails with "not found". Do not try to get around the check.
