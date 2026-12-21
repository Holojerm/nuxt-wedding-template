"""Draws layers/wedding/app/assets/fonts/ampersand.woff2, the script's "&".

EB Garamond's upright roman "&", at 0.66 of its size and leaned 22 degrees about
the baseline to sit in Pinyon Script: DESIGN.md > Type. The fit is in the outline,
so every "&" the script draws has it with no markup. To change it, edit SIZE and
LEAN, then run (Python is needed only here; the font is committed):

    python3 -m venv /tmp/fonts && /tmp/fonts/bin/pip install fonttools brotli
    /tmp/fonts/bin/python scripts/ampersand.py
"""

import io
import math
import re
import urllib.request
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

SIZE = 0.66
LEAN = math.radians(22)
UNITS = 2000
# Pinyon Script's own, so a line is as tall with an "&" in it as without.
ASCENT, DESCENT = 0.8633, 0.3843

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'layers/wedding/app/assets/fonts/ampersand.woff2'
CSS = 'https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400&text=%26'


def fetch(url: str) -> bytes:
    # Google picks the format by browser; a current Chrome is sent woff2.
    agent = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36'
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': agent})).read()


source = TTFont(io.BytesIO(fetch(re.search(r'url\(([^)]+)\)', fetch(CSS).decode())[1])))
name = source.getBestCmap()[ord('&')]
scale = SIZE * UNITS / source['head'].unitsPerEm

pen = TTGlyphPen(None)
source.getGlyphSet()[name].draw(
    TransformPen(pen, (scale, 0, scale * math.tan(LEAN), scale, 0, 0))
)
glyph = pen.glyph()
advance = round(source['hmtx'][name][0] * scale)

font = FontBuilder(UNITS, isTTF=True)
font.setupGlyphOrder(['.notdef', 'ampersand'])
font.setupCharacterMap({ord('&'): 'ampersand'})
font.setupGlyf({'.notdef': TTGlyphPen(None).glyph(), 'ampersand': glyph})
left = {n: getattr(font.font['glyf'][n], 'xMin', 0) for n in ('.notdef', 'ampersand')}
font.setupHorizontalMetrics({'.notdef': (advance, 0), 'ampersand': (advance, left['ampersand'])})
up, down = round(ASCENT * UNITS), round(DESCENT * UNITS)
font.setupHorizontalHeader(ascent=up, descent=-down)
font.setupNameTable(
    {
        'copyright': 'Copyright 2017 The EB Garamond Project Authors '
        '(https://github.com/octaviopardo/EBGaramond12). One glyph, scaled and slanted.',
        'familyName': 'Wedding Ampersand',
        'styleName': 'Regular',
        'uniqueFontIdentifier': 'Wedding Ampersand Regular',
        'fullName': 'Wedding Ampersand Regular',
        'psName': 'WeddingAmpersand-Regular',
        'version': 'Version 1.000',
        'licenseDescription': 'This Font Software is licensed under the SIL Open Font License, Version 1.1.',
        'licenseInfoURL': 'https://openfontlicense.org',
    }
)
font.setupOS2(sTypoAscender=up, sTypoDescender=-down, sTypoLineGap=0, usWinAscent=up, usWinDescent=down)
font.setupPost()
font.font.flavor = 'woff2'
OUT.parent.mkdir(parents=True, exist_ok=True)
font.save(OUT)
print(f'{OUT.relative_to(ROOT)}: {OUT.stat().st_size} bytes, advance {advance / UNITS:.3f}em')
