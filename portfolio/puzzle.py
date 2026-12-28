"""The 8 Puzzle: A* against BFS.

A board is nine digits in reading order. 0 is the gap. "123456780" is solved.
"""
from collections import deque
from functools import lru_cache
from heapq import heappop, heappush

GOAL = "123456780"
START = "813402765"
NEXT = ((1, 3), (0, 2, 4), (1, 5), (0, 4, 6), (1, 3, 5, 7), (2, 4, 8), (3, 7), (4, 6, 8), (5, 7))


def read(text: str) -> str:
    """Check a board that came from outside."""
    if len(text) != 9 or sorted(text) != sorted(GOAL):
        raise ValueError("A board is the digits 0 to 8, each used once.")
    tiles = [t for t in text if t != "0"]
    if sum(a > b for i, a in enumerate(tiles) for b in tiles[i + 1:]) % 2:
        raise ValueError("This board can't be solved.")
    return text


def moves(board: str):
    gap = board.index("0")
    for at in NEXT[gap]:
        tiles = list(board)
        tiles[gap], tiles[at] = tiles[at], "0"
        yield "".join(tiles)


def distance(board: str) -> int:
    """How many steps the tiles are from home, at least."""
    return sum(abs(i % 3 - (int(t) - 1) % 3) + abs(i // 3 - (int(t) - 1) // 3) for i, t in enumerate(board) if t != "0")


def a_star(start: str) -> tuple[list[str], int]:
    """The shortest way home, and how many positions were checked to find it.

    Always looks next at the board with the fewest steps so far plus the fewest steps to go.
    """
    came, steps, done = {start: None}, {start: 0}, set()
    waiting = [(distance(start), 0, start)]
    while waiting:
        _, _, board = heappop(waiting)
        if board in done:
            continue
        done.add(board)
        if board == GOAL:
            path = []
            while board:
                path.append(board)
                board = came[board]
            return path[::-1], len(done)
        for new in moves(board):
            count = steps[board] + 1
            if count < steps.get(new, 99):
                steps[new], came[new] = count, board
                heappush(waiting, (count + distance(new), -count, new))
    raise ValueError("This board can't be solved.")


@lru_cache(maxsize=256)
def bfs(start: str) -> int:
    """How many positions BFS checks: every board one step away, then two, then three."""
    seen, queue, checked = {start}, deque([start]), 0
    while queue:
        board = queue.popleft()
        checked += 1
        if board == GOAL:
            return checked
        for new in moves(board):
            if new not in seen:
                seen.add(new)
                queue.append(new)
    raise ValueError("This board can't be solved.")
