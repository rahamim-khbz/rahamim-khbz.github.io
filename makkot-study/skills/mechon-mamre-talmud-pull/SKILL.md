---
name: mechon-mamre-talmud-pull
description: Pulls a Babylonian Talmud chapter from Mechon Mamre (mechon-mamre.org/b/l/) and parses it into structured JSON preserving exact Vilna girsa text, Daf/Amud headers, Mishnah/Gemara labels, and inline verse citations.
---
# Mechon Mamre Talmud Chapter Pull

Use this skill to fetch and parse any Babylonian Talmud chapter from Mechon Mamre into clean, structured UTF-8 JSON for downstream sugya segmentation and study-site generation.

## URL Pattern

Mechon Mamre hosts Babylonian Talmud chapters at:
```
https://mechon-mamre.org/b/l/l<TRACTATE_CODE><CHAPTER_2DIGIT>.htm
```
Examples:
- Makkot Chapter 1: `https://mechon-mamre.org/b/l/l4501.htm`
- Makkot Chapter 2: `https://mechon-mamre.org/b/l/l4502.htm`
- Makkot Chapter 3: `https://mechon-mamre.org/b/l/l4503.htm`
- Full index of tractate codes: `https://mechon-mamre.org/b/l/l0.htm`

## Procedure

1. **Fetch raw HTML**:
   ```bash
   curl -sS "https://mechon-mamre.org/b/l/l4501.htm" -o data/l4501_raw.htm
   ```
   Mechon Mamre may answer automated requests with a bot check (a page titled "Just a moment...") instead of the text. If it does, do not try to get around the check: save the chapter from a normal browser or use the site's downloadable edition, and respect its terms of use.
2. **Parse `<P class='t'>` blocks into structured JSON**:
   ```python
   import re, html, json, sys

   raw = open(sys.argv[1], encoding="utf-8").read()
   blocks = re.findall(r"<P class='t'><B>(.*?)</B>\s*(.*?)</P>", raw, re.S)
   parsed = []
   for idx, (header, body) in enumerate(blocks):
       header = html.unescape(header).strip()
       m = re.match(r"דף\s+(\S+),(\S+)\s+(\S+)", header)
       daf, amud, kind = (m.group(1), m.group(2), m.group(3)) if m else ("", "", "")
       body = html.unescape(re.sub(r"<[^>]+>", "", body)).replace("\xa0", " ").strip()
       parsed.append({
           "index": idx,
           "header": header,
           "daf_he": daf,
           "amud_he": amud,
           "type": "mishnah" if "משנה" in kind else "gemara",
           "text": body,
       })

   json.dump(parsed, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=2)
   ```
3. **Verify**:
   - Confirm the parser found at least one block; zero blocks usually means the saved file is not the chapter page.
   - Confirm UTF-8 Hebrew text renders cleanly with no HTML entities (`&lt;`, `&gt;`, `&nbsp;`).
   - Confirm Mechon Mamre markers (`:`, `(דברים יט)`, `<...>`, `[...]`) are preserved verbatim.
   - Never alter or add commentary to the raw extracted text.
