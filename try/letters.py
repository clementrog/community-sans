# /// script
# requires-python = ">=3.10"
# dependencies = ["uharfbuzz"]
# ///
"""Draws the README's 2 pictures of version 1.0, from the font itself (npm/CommunitySans.ttf): `uv run try/letters.py`.

  images/letters.svg  every character, in the Regular
  images/styles.svg   the 4 weights, each with its italic

Each comes twice, for GitHub's light and dark pages.
"""
from pathlib import Path

import uharfbuzz as hb

ROOT = Path(__file__).parent.parent
INKS = {"": "#0a0a0a", "-dark": "#f0f6fc"}
WIDTH = 840  # as the other pictures (pictures.mjs)
FINE = 20  # the outlines are kept in whole numbers, this many to a pixel
LEAN = -14  # the end of the font's slant axis, its italic

ROWS = [
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    "abcdefghijklmnopqrstuvwxyz",
    "0123456789.,:;!?¿¡'\"`*^~-_+=<>/\\|",
    "()[]{}&@#%àáâäãåæçèéêëìíîïñ",
    "òóôöõøœùúûüßþðÄÅÆÇÉÑÖØŒÜÞÐ",
    "€$£♡☆∞☺☮☠♫𝄞☃☂♞♛✂✈☄",
]
STYLES = [("Regular", 400), ("Medium", 500), ("Semi Bold", 600), ("Bold", 700)]

face = hb.Face(hb.Blob.from_file_path(str(ROOT / "npm/CommunitySans.ttf")))


def outline(words, size, wght=400, slnt=0):
    """A line of text from x = 0 on its baseline, as [command, points] in pixels."""
    font = hb.Font(face)
    font.set_variations({"wght": wght, "slnt": slnt})
    buffer = hb.Buffer()
    buffer.add_str(words)
    buffer.guess_segment_properties()
    hb.shape(font, buffer)
    k = size / face.upem
    x, out = 0, []
    pen = hb.DrawFuncs()
    put = lambda command: lambda *at: out.append((command, [((x + at[i]) * k, -at[i + 1] * k) for i in range(0, len(at) - 1, 2)]))
    pen.set_move_to_func(put("M"))
    pen.set_line_to_func(put("L"))
    pen.set_quadratic_to_func(put("Q"))
    pen.set_cubic_to_func(put("C"))
    pen.set_close_path_func(lambda *_: out.append(("Z", [])))
    for glyph, place in zip(buffer.glyph_infos, buffer.glyph_positions):
        assert glyph.codepoint, f"{words}: a character isn't in the font"
        font.draw_glyph(glyph.codepoint, pen)
        x += place.x_advance
    return out


def edges(shape):
    """Where the ink starts and ends, left to right."""
    xs = [x for _, points in shape for x, _ in points]
    return min(xs), max(xs)


def path(shapes):
    """Shapes at their (x, y), as one path. Each point is written from the one before, which is shorter."""
    d, at, start = [], (0, 0), (0, 0)
    for shape, dx, dy in shapes:
        for command, points in shape:
            if command == "Z":
                d.append("z")
                at = start
                continue
            whole = [(round((x + dx) * FINE), round((y + dy) * FINE)) for x, y in points]
            d.append(command.lower() + " ".join(f"{x - at[0]} {y - at[1]}" for x, y in whole).replace(" -", "-"))
            at = whole[-1]
            if command == "M":
                start = at
    return f'<path transform="scale({1 / FINE})" d="{"".join(d)}"/>'


def save(name, height, shapes):
    drawn = path(shapes)
    for suffix, ink in INKS.items():
        file = ROOT / f"images/{name}{suffix}.svg"
        file.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {height}" width="{WIDTH}" height="{height}" fill="{ink}">\n{drawn}\n</svg>\n')
        print(f"images/{file.name}, {file.stat().st_size // 1024} KB")


def letters():
    """Every character, in rows that end at the same edge: each takes the width of its ink, with an even gap between them."""
    size, first, row = 46, 46, 67
    shapes = []
    for i, characters in enumerate(ROWS):
        drawn = [(shape, *edges(shape)) for shape in (outline(one, size) for one in characters)]
        gap = (WIDTH - sum(right - left for _, left, right in drawn)) / (len(drawn) - 1)
        x = 0
        for shape, left, right in drawn:
            shapes.append((shape, x - left, first + i * row))
            x += right - left + gap
    save("letters", first + (len(ROWS) - 1) * row + 22, shapes)


def styles():
    """One line for each weight, in that weight: its name, then its italic's."""
    size, first, row, italic = 50, 66, 72, 400
    shapes = []
    for i, (name, wght) in enumerate(STYLES):
        for words, slnt, x in [(name, 0, 0), ("Italic" if name == "Regular" else f"{name} Italic", LEAN, italic)]:
            shape = outline(words, size, wght, slnt)
            left, right = edges(shape)
            assert x + right - left <= WIDTH, f"{words} is too wide"
            shapes.append((shape, x - left, first + i * row))
    save("styles", first + (len(STYLES) - 1) * row + 62, shapes)


letters()
styles()
