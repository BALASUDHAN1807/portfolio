"""The skill rings: every tool gets its logo and a colour that can be read on black.

Logos: Simple Icons, https://simpleicons.org (CC0). They belong to their owners.
"""
import json
from functools import lru_cache
from pathlib import Path

DARK = "#141013"  # the colour behind a logo


@lru_cache
def icons() -> dict:
    return json.loads((Path(__file__).parent / "icons.json").read_text(encoding="utf-8"))


def light(colour: str) -> float:
    """How bright a colour looks, 0 to 1, by the WCAG rule."""
    parts = [int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    r, g, b = (p / 12.92 if p <= .04045 else ((p + .055) / 1.055) ** 2.4 for p in parts)
    return .2126 * r + .7152 * g + .0722 * b


def contrast(a: str, b: str) -> float:
    high, low = sorted((light(a), light(b)), reverse=True)
    return (high + .05) / (low + .05)


def readable(colour: str) -> str:
    """The logo's own colour, mixed with white only as far as black needs it."""
    if light(colour) < .02:  # black logos are shown in white, as their makers do on dark pages
        return "#FFFFFF"
    parts = [int(colour[i:i + 2], 16) for i in (1, 3, 5)]
    for white in range(0, 101, 5):
        mixed = "#" + "".join(f"{round(p + (255 - p) * white / 100):02X}" for p in parts)
        if contrast(mixed, DARK) >= 4.5:
            return mixed
    return "#FFFFFF"


def build(groups: list) -> list[dict]:
    return [
        {"title": title, "tone": tone, "tools": [
            {"name": name, "where": where, "path": icons()[icon]["path"], "colour": readable(icons()[icon]["colour"])}
            for name, icon, where in tools
        ]}
        for title, tone, tools in groups
    ]
