"""Rebuild committed font packs offline: python3 scripts/pack-fonts.py
Requires fonttools[woff] (tested with 4.60.2). Not part of the site/Notion build.

font-groups.json groups characters from published pages and UI labels by face.
Only group zero of medium and regular is preloaded. Remaining groups and the
original ranges load as needed, so new articles do not require repacking.
"""
from collections import defaultdict
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import json
import re
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.misc.psCharStrings import T2CharString

ROOT = Path(__file__).resolve().parents[1]
FONTS = ROOT / "public/fonts"
PACKS = FONTS / "common"
GROUPS = json.loads((ROOT / "scripts/font-groups.json").read_text())


def read_face(folder):
    # The original shards have no shaping tables or CFF subroutines. Their Type 2
    # programs are self-contained, so we can copy them without redrawing outlines.
    glyphs = {}
    sources = defaultdict(set)
    # A few source files include extra punctuation outside their declared range.
    # Follow the CSS mapping, not filename order, to pick the original glyph.
    rules = re.findall(r'url\("\./([^"]+).*?unicode-range:([^;]+)', (folder / "result.css").read_text())
    for filename, declared in rules:
        path = folder / filename
        codes = set()
        for span in declared.split(','):
            bounds = span.strip()[2:].split('-')
            codes.update(range(int(bounds[0], 16), int(bounds[-1], 16) + 1))
        font = TTFont(path)
        cff = font["CFF "].cff
        top = cff.topDictIndex[0]
        assert not top.Private.rawDict and not cff.GlobalSubrs
        assert not set(font.keys()).intersection({"kern", "GSUB", "GPOS", "GDEF"})
        cmap = font.getBestCmap()
        for code in codes:
            name = cmap[code]
            assert code not in glyphs
            glyphs[code] = (top.CharStrings[name].bytecode, font["hmtx"][name])
            sources[path].add(code)
    return glyphs, sources


def write_pack(base, glyphs, codes, family):
    font = TTFont(base, recalcTimestamp=False)
    old = font["CFF "].cff.topDictIndex[0]
    cmap = {c: f"uni{c:04X}" for c in sorted(codes)}
    entries = {".notdef": (old.CharStrings[".notdef"].bytecode, font["hmtx"][".notdef"])}
    entries.update({name: glyphs[c] for c, name in cmap.items()})
    builder = FontBuilder(font=font)
    builder.setupGlyphOrder(list(entries))
    builder.setupCharacterMap(cmap)
    builder.setupHorizontalMetrics({name: metrics for name, (_, metrics) in entries.items()})
    info = {k: getattr(old, k) for k in ("version", "FullName", "FamilyName", "Weight")}
    builder.setupCFF(font["CFF "].cff.fontNames[0], info,
                     {name: T2CharString(bytecode=data) for name, (data, _) in entries.items()}, {})
    font["OS/2"].recalcUnicodeRanges(font)
    font["OS/2"].recalcAvgCharWidth(font)
    buf = BytesIO()
    font.save(buf)
    data = buf.getvalue()
    # Verify the actual compressed result, including advance widths and bearings.
    check = TTFont(BytesIO(data))
    assert set(check.getBestCmap()) == codes
    for code, name in check.getBestCmap().items():
        program = check["CFF "].cff.topDictIndex[0].CharStrings[name].bytecode
        assert (program, check["hmtx"][name]) == glyphs[code]
    path = PACKS / f"{family}-{sha256(data).hexdigest()[:16]}.woff2"
    path.write_bytes(data)
    return path


def ranges(codes):
    spans = []
    for code in sorted(codes):
        if not spans or code != spans[-1][1] + 1:
            spans.append([code, code])
        else:
            spans[-1][1] = code
    return ",".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in spans)


def rule(template, path, codes):
    url = "/" + path.relative_to(ROOT / "public").as_posix()
    # CSS tries the second URL only on failure. A different cache key avoids
    # reusing a failed response; no script or blocking wait is required.
    urls = f'url("{url}") format("woff2"),url("{url}?retry=1") format("woff2")'
    return template.replace("URLS", urls).replace("RANGES", ranges(codes))


def main():
    PACKS.mkdir(exist_ok=True)
    common, rare, preload = [], [], []
    for family, groups in GROUPS.items():
        folder = FONTS / ("jinghua" if family == "jinghua" else "early-summer-" + family)
        css = (folder / "result.css").read_text()
        template = re.sub(r'url\([^)]+\)format\("woff2"\)', 'URLS', css.split('}')[0] + '}')
        template = re.sub(r'unicode-range:[^;]+', 'unicode-range:RANGES', template)
        assert "URLS" in template and "RANGES" in template and "font-display:swap" in template
        glyphs, sources = read_face(folder)
        used = set()
        for i, group in enumerate(groups):
            codes = set(map(ord, group)) & glyphs.keys()
            assert codes and not used.intersection(codes)
            path = write_pack(next(iter(sources)), glyphs, codes, family)
            used.update(codes)
            common.append(rule(template, path, codes))
            if not i and family in {"regular", "medium"}:
                preload.append('/fonts/common/' + path.name)
        # Keep original files for uncommon characters and future content.
        for path, codes in sources.items():
            rest = codes - used
            if rest:
                rare.append(rule(template, path, rest))
                used.update(rest)
        assert used == glyphs.keys()
    css = "/* Generated by scripts/pack-fonts.py */\n" + "\n".join(common + rare) + "\n"
    (ROOT / "site-fonts.css").write_text(css)
    index = ROOT / "index.html"
    links = '\n    '.join(f'<link rel="preload" as="font" type="font/woff2" crossorigin href="{url}" />'
                          for url in preload)
    html, count = re.subn(r'<!-- fonts:start -->.*?<!-- fonts:end -->',
                          f'<!-- fonts:start -->\n    {links}\n    <!-- fonts:end -->',
                          index.read_text(), flags=re.S)
    assert count == 1
    index.write_text(html)
    print(f'{len(common)} shared packs, {len(rare)} on-demand shards')


if __name__ == '__main__':
    main()
