"""The website: a small Flask app.

Python writes the whole page from portfolio/content.py, draws the year dial and solves the 8 Puzzle.
The files in public/ (style, 3D, pictures) are served as they are.
"""
from pathlib import Path

from flask import Flask, jsonify, render_template, request

from portfolio import content, dial, puzzle, rings

ROOT = Path(__file__).parent
app = Flask(__name__, static_folder="public", static_url_path="")
app.jinja_env.trim_blocks = app.jinja_env.lstrip_blocks = True

# The page only changes when the site is published again, so Vercel may keep a copy close to the visitor.
KEEP = "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800"


def email() -> str:
    """The address in email.txt, or nothing while the file holds only the placeholder."""
    try:
        text = (ROOT / "email.txt").read_text(encoding="utf-8").strip()
    except OSError:
        return ""
    return text if content.is_email(text) else ""


@app.get("/")
def home():
    page = render_template("index.html", c=content, dial=dial.marks([year for year, *_ in content.JOURNEY]), email=email(), start=puzzle.START, rings=rings.build(content.RINGS))
    return page, 200, {"Cache-Control": KEEP}


@app.get("/api/solve")
def solve():
    """Solve a board with A* and count how many positions BFS would need."""
    try:
        board = puzzle.read(request.args.get("board", ""))
    except ValueError as why:
        return jsonify(error=str(why)), 400
    path, checked = puzzle.a_star(board)
    return jsonify(path=path, moves=len(path) - 1, a_star=checked, bfs=puzzle.bfs(board)), 200, {"Cache-Control": KEEP}


@app.errorhandler(404)
def missing(_):
    return render_template("404.html"), 404


if __name__ == "__main__":
    app.run(port=8000, debug=True)
