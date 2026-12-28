"""Run with: python -m pytest"""
import re
from pathlib import Path

import pytest

import app as site
from portfolio import content, dial, puzzle, rings

PUBLIC = Path(__file__).parent.parent / "public"


@pytest.fixture
def web():
    return site.app.test_client()


@pytest.fixture
def page(web):
    return web.get("/").get_data(as_text=True)


# ---------- the page
def test_page_holds_all_content(page):
    for project in content.WORK + content.MORE:
        assert project["name"] in page and project["demo"] in page and project["code"] in page
    for _, skills in content.SKILLS:
        assert all(f"<b>{name}</b>" in page for name, _ in skills)


def test_menu_leads_to_real_sections(page):
    for _, section in content.MENU:
        assert f'<section id="{section}"' in page


def test_every_file_on_the_page_exists(page):
    files = re.findall(r'(?:src|href)="((?!https?:|mailto:|#)[^"]+)"', page)
    assert files and all((PUBLIC / f).is_file() for f in files)


def test_no_inline_style_or_script(page):
    """The security rules in vercel.json would block them."""
    assert " style=" not in page and not re.search(r"<script(?![^>]*src=)", page) and not re.search(r"\son\w+=", page)


def test_unknown_page(web):
    answer = web.get("/nothing")
    assert answer.status_code == 404 and b"Nothing here" in answer.data


# ---------- the email address
@pytest.mark.parametrize("text, shown", [("me@example.com", True), ("put your address here", False), ('x"><script>@a.b', False), ("", False)])
def test_email_only_when_it_is_one(web, monkeypatch, tmp_path, text, shown):
    (tmp_path / "email.txt").write_text(text)
    monkeypatch.setattr(site, "ROOT", tmp_path)
    page = web.get("/").get_data(as_text=True)
    assert ("Send by email" in page) is shown and ("mailto:" in page) is shown


# ---------- the puzzle
def test_solver_finds_the_shortest_way(web):
    answer = web.get(f"/api/solve?board={puzzle.START}").get_json()
    assert answer["path"][0] == puzzle.START and answer["path"][-1] == puzzle.GOAL
    assert all(b in puzzle.moves(a) for a, b in zip(answer["path"], answer["path"][1:]))
    assert answer["moves"] == 14 and answer["a_star"] < answer["bfs"]


def test_hardest_board():
    path, _ = puzzle.a_star("867254301")
    assert len(path) - 1 == 31


@pytest.mark.parametrize("board", ["", "123", "1234567800", "111111111", "213456780", "abcdefghi", "<script>1"])
def test_bad_boards_are_refused(web, board):
    assert web.get("/api/solve", query_string={"board": board}).status_code == 400


# ---------- the dial
def test_dial_ends():
    assert dial.turn(dial.FIRST) == -120 and dial.turn(dial.LAST) == pytest.approx(120)
    assert dial.point(dial.FIRST + (dial.LAST - dial.FIRST) / 2, 100) == (0, -100)


# ---------- the skill rings
def test_every_tool_has_a_logo_that_can_be_read():
    built = rings.build(content.RINGS)
    assert [len(r["tools"]) for r in built] == [9, 9, 9]
    for tool in (t for r in built for t in r["tools"]):
        assert tool["path"] and tool["where"] and rings.contrast(tool["colour"], rings.DARK) >= 4.5
