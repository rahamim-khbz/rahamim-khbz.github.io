#!/usr/bin/env python3
"""
Helper library for fetching exact Hebrew texts from Mechon Mamre:
  1. Miqra (Tanakh) pesuqim (vowelized with Mechon Mamre punctuation, from /p/pt/ or /i/t/)
  2. Mishneh Torah (nonvowelized with Mechon Mamre punctuation, from /i/<code >.htm),
     supporting lookup by standard Sefaria halakha number (via [bracketed] markers)
     or by Mechon Mamre halakha number.
"""
import html
import json
import re
import urllib.request
from functools import lru_cache

TANAKH_BOOKS = {
    "Genesis": ("01", "בראשית"),
    "Exodus": ("02", "שמות"),
    "Leviticus": ("03", "ויקרא"),
    "Numbers": ("04", "במדבר"),
    "Deuteronomy": ("05", "דברים"),
    "Joshua": ("06", "יהושע"),
    "Judges": ("07", "שופטים"),
    "I Samuel": ("08a", "שמואל א"),
    "II Samuel": ("08b", "שמואל ב"),
    "I Kings": ("09a", "מלכים א"),
    "II Kings": ("09b", "מלכים ב"),
    "Isaiah": ("10", "ישעיהו"),
    "Jeremiah": ("11", "ירמיהו"),
    "Ezekiel": ("12", "יחזקאל"),
    "Psalms": ("26", "תהילים"),
    "Proverbs": ("28", "משלי"),
}

def to_hebrew_numeral(n: int) -> str:
    """Hebrew letters for 1-499, writing 15 and 16 as טו and טז."""
    out = ""
    for value, letter in ((400, "ת"), (300, "ש"), (200, "ר"), (100, "ק")):
        if n >= value:
            out, n = out + letter, n - value
    if n in (15, 16):
        return out + "ט" + "וז"[n - 15]
    return out + ["", "י", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ"][n // 10] + ["", "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט"][n % 10]


HEB_NUMS = {n: to_hebrew_numeral(n) for n in range(1, 500)}

HEB_TO_INT = {v: k for k, v in HEB_NUMS.items()}

# Sefaria Mishneh Torah section name -> (Mechon Mamre prefix, Hebrew title)
MT_SECTIONS = {
    "Testimony": ("e2", "הלכות עדות"),
    "The Sanhedrin and the Penalties within their Jurisdiction": ("e1", "הלכות סנהדרין והעונשין המסורין להם"),
    "Murderer and the Preservation of Life": ("b5", "הלכות רוצח ושמירת נפש"),
    "Damages to Property": ("b1", "הלכות נזקי ממון"),
    "Theft": ("b2", "הלכות גניבה"),
    "Robbery and Lost Property": ("b3", "הלכות גזילה ואבידה"),
    "One Who Injures a Person or Property": ("b4", "הלכות חובל ומזיק"),
    "Slaves": ("c5", "הלכות עבדים"),
    "Sales": ("c1", "הלכות מכירה"),
    "Creditor and Debtor": ("d3", "הלכות מלווה ולווה"),
    "Plaintiff and Defendant": ("d4", "הלכות טוען ונטען"),
    "Sabbatical Year and the Jubilee": ("77", "הלכות שמיטה ויובל"),
    "Marriage": ("41", "הלכות אישות"),
    "Divorce": ("42", "הלכות גירושין"),
    "Forbidden Intercourse": ("51", "הלכות איסורי ביאה"),
    "Sabbath": ("31", "הלכות שבת"),
    "Immersion Pools": ("a8", "הלכות מקוואות"),
    "Oaths": ("61", "הלכות שבועות"),
    "Foundations of the Torah": ("11", "הלכות יסודי התורה"),
}


@lru_cache(maxsize=64)
def fetch_url(url: str) -> str:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read().decode("utf-8", errors="replace")


def get_tanakh_verse(book_en: str, chapter: int, verse: int) -> dict:
    """Fetch a single verse from Mechon Mamre vowelized Tanakh (/p/pt/)."""
    code, book_he = TANAKH_BOOKS[book_en]
    url = f"https://mechon-mamre.org/p/pt/pt{code}{chapter:02d}.htm"
    raw = fetch_url(url)
    # Find <A NAME="{verse}"> ... </TD>
    m = re.search(rf'<A NAME="{verse}">\s*</A>\s*(.*?)</TD>', raw, re.S | re.I)
    if not m:
        raise ValueError(f"Verse {book_en} {chapter}:{verse} not found at {url}")
    chunk = m.group(1)
    # Strip the leading <B>verse_letter</B>
    chunk = re.sub(r'^\s*<B>.*?</B>\s*', '', chunk, flags=re.S)
    text = html.unescape(re.sub(r'<[^>]+>', '', chunk)).replace('\xa0', ' ').strip()
    text = re.sub(r'\s+', ' ', text)
    ch_he = HEB_NUMS.get(chapter, str(chapter))
    v_he = HEB_NUMS.get(verse, str(verse))
    return {
        "ref_en": f"{book_en} {chapter}:{verse}",
        "ref_he": f"{book_he} {ch_he}, {v_he}",
        "text_he": text,
        "url": f"{url}#{verse}",
    }


def parse_mt_chapter(section_en: str, chapter: int) -> list:
    """Parse all halakhot in a Mechon Mamre nonvowelized Mishneh Torah chapter."""
    prefix, title_he = MT_SECTIONS[section_en]
    url = f"https://mechon-mamre.org/i/{prefix}{chapter:02d}.htm"
    raw = fetch_url(url)
    matches = re.findall(r'<A NAME="(\d+)">\s*</A>\s*<P><B>(.*?)</B>\s*(.*?)</P>', raw, re.S | re.I)
    halakhot = []
    current_std = 0
    for mm_num_str, mm_he, body in matches:
        mm_num = int(mm_num_str)
        clean = html.unescape(re.sub(r'<[^>]+>', '', body)).replace('\xa0', ' ').strip()
        clean = re.sub(r'\s+', ' ', clean)
        # Check if body starts with standard printed halakha number in brackets, e.g. [ח]
        bm = re.match(r'^\[([א-ת]+)\]\s*(.*)$', clean)
        if bm:
            std_he = bm.group(1)
            std_num = HEB_TO_INT.get(std_he, current_std + 1)
            current_std = std_num
            text_no_bracket = bm.group(2).strip()
        else:
            # If previous halakha had a bracketed number and this one does not,
            # either it's a continuation (like יא following י [ח]) or standard == mm_num
            if current_std == 0:
                std_num = mm_num
            else:
                std_num = current_std
            text_no_bracket = clean
        halakhot.append({
            "mm_num": mm_num,
            "mm_he": mm_he.strip(),
            "std_num": std_num,
            "text_he": clean,
            "text_clean": text_no_bracket,
            "url": f"{url}#{mm_num}",
            "title_he": title_he,
            "chapter": chapter,
        })
    return halakhot


def get_mt_by_sefaria_ref(sefaria_ref: str) -> dict:
    """
    Given e.g. 'Mishneh Torah, Testimony 20:8', returns Mechon Mamre's
    nonvowelized text matching standard halakha 8 (combining continuation
    paragraphs if Mechon Mamre split it, e.g. 20:10-11 = [ח]).
    """
    m = re.match(r'^Mishneh Torah,\s*(.+?)\s+(\d+):(\d+)(?:-(\d+))?$', sefaria_ref.strip())
    if not m:
        raise ValueError(f"Cannot parse Sefaria MT ref: {sefaria_ref}")
    section_en, ch_s, h_start_s, h_end_s = m.groups()
    ch = int(ch_s)
    h_start = int(h_start_s)
    h_end = int(h_end_s) if h_end_s else h_start
    all_h = parse_mt_chapter(section_en, ch)
    matched = [h for h in all_h if h_start <= h["std_num"] <= h_end]
    if not matched:
        # Fallback to mm_num
        matched = [h for h in all_h if h_start <= h["mm_num"] <= h_end]
    if not matched:
        raise ValueError(f"Halakha {sefaria_ref} not found in Mechon Mamre")
    ch_he = HEB_NUMS.get(ch, str(ch))
    if len(matched) == 1:
        mm_range = matched[0]["mm_he"]
    else:
        mm_range = f"{matched[0]['mm_he']}–{matched[-1]['mm_he']}"
    combined_text = " ".join(h["text_he"] for h in matched)
    return {
        "ref_en": sefaria_ref,
        "ref_he": f"משנה תורה, {matched[0]['title_he']} {ch_he}, {mm_range}",
        "text_he": combined_text,
        "url": matched[0]["url"],
    }


if __name__ == "__main__":
    import sys
    if len(sys.argv) >= 2 and sys.argv[1] == "test":
        print(json.dumps(get_tanakh_verse("Deuteronomy", 19, 19), ensure_ascii=False, indent=2))
        print(json.dumps(get_mt_by_sefaria_ref("Mishneh Torah, Testimony 20:8"), ensure_ascii=False, indent=2))
