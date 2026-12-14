"""
Generates the Open Graph preview card shown when the site URL is pasted into
Slack, LinkedIn, iMessage or a tweet.

Reads name and tagline from content/about.md so the card can never drift out of
sync with the page. Writes a PNG - social platforms do not render SVG.

    npm run build:og
"""

from __future__ import annotations

import re
from pathlib import Path

import yaml
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "og.png"

# 1200x630 is the size every major platform crops to.
WIDTH, HEIGHT = 1200, 630
PAD = 80

# The "perception overlay" palette: the retuned slate `neutral` scale and
# Tailwind's default sky/amber, as in src/styles.css (dark theme).
BG = (11, 13, 16)          # neutral-950
FG = (238, 241, 244)       # neutral-100
MUTED = (154, 163, 175)    # neutral-400
RULE = (52, 59, 70)        # neutral-700
ACCENT = (125, 211, 252)   # sky-300
AMBER = (251, 191, 36)     # amber-400

# The site's own fonts, from the @fontsource packages (`npm install` first).
# FreeType reads WOFF, so there is no separate TTF to keep in sync.
FONTS = ROOT / "node_modules" / "@fontsource"
FONT_BOLD = FONTS / "space-grotesk" / "files" / "space-grotesk-latin-700-normal.woff"
FONT_REG = FONTS / "space-grotesk" / "files" / "space-grotesk-latin-400-normal.woff"
FONT_MONO = FONTS / "jetbrains-mono" / "files" / "jetbrains-mono-latin-500-normal.woff"
PORTRAIT = ROOT / "src" / "assets" / "portrait.webp"

FRONTMATTER = re.compile(r"^---\r?\n(.*?)\r?\n---\r?\n?", re.DOTALL)


def read_about() -> dict:
    raw = (ROOT / "content" / "about.md").read_text(encoding="utf-8")
    match = FRONTMATTER.match(raw)
    if not match:
        raise SystemExit("content/about.md: missing frontmatter")
    return yaml.safe_load(match.group(1))


def wrap(draw: ImageDraw.ImageDraw, text: str, font, max_width: int) -> list[str]:
    lines: list[str] = []
    current = ""
    for word in text.split():
        trial = f"{current} {word}".strip()
        if draw.textlength(trial, font=font) <= max_width:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def read_domains() -> list[str]:
    """Domains in use, busiest first — same derivation as getDomains() in the app."""
    counts: dict[str, int] = {}
    for path in (ROOT / "content" / "projects").glob("*.md"):
        match = FRONTMATTER.match(path.read_text(encoding="utf-8"))
        if not match:
            continue
        data = yaml.safe_load(match.group(1)) or {}
        domain = data.get("domain")
        if domain:
            counts[domain] = counts.get(domain, 0) + 1
    return [d for d, _ in sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))]


def corner(draw: ImageDraw.ImageDraw, x0: int, y0: int, x1: int, y1: int) -> None:
    """Four detection-box corner brackets, as drawn around the hero portrait."""
    arm, w = 34, 4
    for cx, cy, dx, dy in ((x0, y0, 1, 1), (x1, y0, -1, 1), (x0, y1, 1, -1), (x1, y1, -1, -1)):
        draw.line([cx, cy, cx + dx * arm, cy], fill=ACCENT, width=w)
        draw.line([cx, cy, cx, cy + dy * arm], fill=ACCENT, width=w)


def main() -> None:
    about = read_about()
    # `focus:` in about.md overrides the derived list, for areas that are not a
    # project domain (Controls) or to drop ones that are (Medical Imaging).
    focus = about.get("focus")
    if focus is not None and not (isinstance(focus, list) and all(isinstance(f, str) for f in focus)):
        raise SystemExit("content/about.md: focus must be a list of strings")
    domains = focus if focus else read_domains()

    for f in (FONT_BOLD, FONT_REG, FONT_MONO):
        if not f.exists():
            raise SystemExit(f"missing font {f.relative_to(ROOT)}: run npm install")

    image = Image.new("RGB", (WIDTH, HEIGHT), BG)
    draw = ImageDraw.Draw(image)

    name_font = ImageFont.truetype(str(FONT_BOLD), 72)
    tag_font = ImageFont.truetype(str(FONT_REG), 34)
    mono_font = ImageFont.truetype(str(FONT_MONO), 22)
    label_font = ImageFont.truetype(str(FONT_MONO), 18)

    # Portrait on the right, inside a detection box like the hero's.
    box_w, box_h = 300, 375
    box_x, box_y = WIDTH - PAD - box_w, (HEIGHT - box_h) // 2 + 14
    photo = Image.open(PORTRAIT).convert("RGB")
    scale = max(box_w / photo.width, box_h / photo.height)
    photo = photo.resize((round(photo.width * scale), round(photo.height * scale)), Image.LANCZOS)
    left, top = (photo.width - box_w) // 2, (photo.height - box_h) // 2
    image.paste(photo.crop((left, top, left + box_w, top + box_h)), (box_x, box_y))
    corner(draw, box_x - 16, box_y - 16, box_x + box_w + 16, box_y + box_h + 16)
    label = "engineer · 0.99"
    lw = draw.textlength(label, font=label_font)
    draw.rectangle([box_x - 16, box_y - 52, box_x - 16 + lw + 20, box_y - 22], fill=ACCENT)
    draw.text((box_x - 6, box_y - 49), label, font=label_font, fill=BG)

    # Text column on the left: kicker, name, tagline, as in the hero.
    text_w = box_x - 60 - PAD
    kicker = about.get("kicker") or "  ·  ".join(domains)
    tag_lines = wrap(draw, about["tagline"], tag_font, text_w)[:3]

    y = 170
    if kicker:
        draw.text((PAD, y), kicker.upper(), font=mono_font, fill=ACCENT)
        y += 52
    draw.text((PAD, y), about["name"], font=name_font, fill=FG)
    y += 100
    for line in tag_lines:
        draw.text((PAD, y), line, font=tag_font, fill=MUTED)
        y += 46

    # Footer: a hairline, then the url in mono with an amber index mark.
    footer_y = HEIGHT - PAD - 22
    draw.line([PAD, footer_y - 26, PAD + text_w, footer_y - 26], fill=RULE, width=1)
    draw.text((PAD, footer_y), "//", font=mono_font, fill=AMBER)
    draw.text((PAD + 40, footer_y), "vai-bhav-m.github.io", font=mono_font, fill=FG)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    image.save(OUT, "PNG", optimize=True)

    size_kb = OUT.stat().st_size / 1024
    print(f"wrote {OUT.relative_to(ROOT)}  ({WIDTH}x{HEIGHT}, {size_kb:.0f} KB)")


if __name__ == "__main__":
    main()
