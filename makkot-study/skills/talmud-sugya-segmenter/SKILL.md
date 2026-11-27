---
name: talmud-sugya-segmenter
description: Segments Mechon Mamre Babylonian Talmud text into sequential sugyot aligned with audio classes (handling multi-class sugyot and bridging classes), and breaks each sugya's text into pure sentence-level lines with no commentary or notes.
---
# Talmud Sugya Segmenter (Subagent)

Use this skill after running `mechon-mamre-talmud-pull` and `talmud-audio-sugya-mapper` to divide a chapter's Mechon Mamre text into logical sugyot aligned with the audio classes and break each sugya into clean sentence-level lines.

## Inputs
1. Parsed Mechon Mamre chapter JSON (`data/<tractate>_ch<N>_mechon_mamre.json`).
2. Audio logs (`data/audio_logs/*.json`) produced by `talmud-audio-sugya-mapper`.
3. Line-breaking conventions modeled on Andalusian class handouts (see the example below) (pure Talmud text broken at Mishnah clauses, Gemara questions, answers, objections, resolutions, baraitot, and Mechon Mamre `:` boundaries).

## Line-Breaking Example
Each Mishnah clause, question, source citation or answer gets its own line, with the wording untouched:
```
כיצד העדים נעשים זוממין                    ← Mishnah: opening clause
מעידין אנו באיש פלוני שהוא בן גרושה או בן חלוצה      ← Mishnah: the case
אין אומרים יעשה זה בן גרושה או בן חלוצה תחתיו אלא לוקה ארבעים   ← Mishnah: the ruling
הא כיצד אין העדים נעשים זוממין מיבעי ליה       ← Gemara: question
תנא התם קאי                          ← Gemara: answer
```
The arrows and labels are explanation only; never put them in `lines`.

## Output Schema (`data/sugyot_<range>.json`)
```json
{
  "tractate": "Makkot",
  "chapter": 1,
  "daf_range": "2a-3b",
  "sugyot": [
    {
      "id": "sugya-01",
      "number": 1,
      "title_he": "כיצד העדים נעשים זוממין — תנא התם קאי ומנהני מילי",
      "title_en": "Keitzad HaEdim Ne'asim Zomemin (2a–2b)",
      "daf_range": "2a–2b",
      "classes": [
        {
          "slug": "makkot_01",
          "yb": "260",
          "title": "Makkot 1",
          "start_sec": 0,
          "timestamp_note": "Full class (00:00–96:00)"
        }
      ],
      "lines": [
        { "daf": "ב,א", "type": "mishnah", "text": "כיצד העדים נעשים זוממין..." },
        { "daf": "ב,א", "type": "gemara", "text": "הא כיצד אין העדים נעשים זוממין מיבעי ליה" }
      ]
    }
  ]
}
```

## Rules
- **Pure text only**: Never inject English commentary, headings inside the text, or explanatory notes into `lines`.
- **100% Mechon Mamre fidelity**: Preserve exact Mechon Mamre wording, spelling, inline verse citations `(דברים יט)`, and `<...>` / `[...]` markers. Programmatically verify that concatenating all `lines` reproduces the exact Mechon Mamre text with zero dropped or altered words.
- **Class mapping**: Multiple classes may attach to one sugya; a bridging class attaches to both sugyot with explicit `start_sec` and `timestamp_note` values.
