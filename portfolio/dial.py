"""The year dial in the Journey section, as lines and labels for an SVG picture."""
from math import cos, pi, sin

FIRST, LAST, RADIUS, SWEEP = 2024, 2028.6, 232, 240


def turn(year: float) -> float:
    """Where a year sits on the dial, in degrees. 0 is straight up."""
    return -SWEEP / 2 + (year - FIRST) / (LAST - FIRST) * SWEEP


def point(year: float, radius: float) -> tuple[float, float]:
    a = turn(year) * pi / 180
    return round(sin(a) * radius, 2), round(-cos(a) * radius, 2)


def marks(years: list[float]) -> dict:
    """The drawing, and for each milestone how far the hand turns and how much of the arc is filled."""
    (x, y), (u, v) = point(FIRST, RADIUS), point(LAST, RADIUS)
    quarters = [FIRST + i / 4 for i in range(int((LAST - FIRST) * 4) + 1)]
    lines = [(*point(q, RADIUS - 12), *point(q, RADIUS - (40 if q % 1 == 0 else 24)), q % 1 == 0) for q in quarters]
    labels = [(int(q), point(q, RADIUS + 34)[0], point(q, RADIUS + 34)[1] + 9) for q in quarters if q % 1 == 0]
    return {
        "arc": f"M{x} {y}A{RADIUS} {RADIUS} 0 1 1 {u} {v}",
        "lines": lines,
        "labels": labels,
        "turns": [round(turn(y), 2) for y in years],
        "parts": [round((y - FIRST) / (LAST - FIRST), 4) for y in years],
        "hand": f"M0 {-RADIUS - 16}L9 {-RADIUS + 34}L-9 {-RADIUS + 34}Z",
    }
