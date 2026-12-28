// The board of the 8 Puzzle card. The solving happens in Python: portfolio/puzzle.py, asked through /api/solve
const GOAL = "123456780";
const next = gap => [gap - 3, gap + 3, gap % 3 ? gap - 1 : -1, gap % 3 < 2 ? gap + 1 : -1].filter(i => i >= 0 && i < 9);
const swap = (s, a, b) => { const t = [...s]; [t[a], t[b]] = [t[b], t[a]]; return t.join(""); };

export function puzzle(box, calm) {
  const picture = box.querySelector("img"), board = document.createElement("div"), bar = document.createElement("div"), note = document.createElement("p");
  board.className = "board"; bar.className = "bar"; note.setAttribute("aria-live", "polite");
  let state = box.dataset.start, turn = 0;
  const tiles = [..."12345678"].map(t => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = t; board.append(b);
    b.addEventListener("click", () => {
      const at = state.indexOf(t), gap = state.indexOf("0");
      if (!next(gap).includes(at)) return;
      turn++; state = swap(state, at, gap); draw();
      note.textContent = state === GOAL ? "Solved. Nice." : "Your move, or let A* finish it.";
    });
    return b;
  });
  const draw = () => {
    tiles.forEach((b, i) => { const at = state.indexOf(String(i + 1)); b.style.translate = `${at % 3 * 100}% ${Math.floor(at / 3) * 100}%`; });
    box.classList.toggle("solved", state === GOAL);
  };
  const button = (name, run) => { const b = document.createElement("button"); b.type = "button"; b.textContent = name; b.addEventListener("click", run); bar.append(b); };
  button("Solve it", async () => {
    if (state === GOAL) { note.textContent = "Already solved. Shuffle it first."; return; }
    const mine = ++turn; note.textContent = "Python is searching...";
    let answer;
    try { const r = await fetch(`api/solve?board=${state}`); if (!r.ok) throw r.status; answer = await r.json(); }
    catch { if (mine === turn) note.textContent = "Couldn't reach the solver. Check your connection and try again."; return; }
    if (mine !== turn) return;
    const n = x => x.toLocaleString("en-IN");
    note.textContent = `${answer.moves} moves. A* checked ${n(answer.a_star)} positions, BFS needed ${n(answer.bfs)}.`;
    for (const s of answer.path) { if (mine !== turn) return; state = s; draw(); if (!calm) await new Promise(r => setTimeout(r, 210)); }
  });
  button("Shuffle", () => {
    turn++; let last = -1;
    for (let i = 0; i < 90; i++) { const gap = state.indexOf("0"), ways = next(gap).filter(w => w !== last), to = ways[Math.floor(Math.random() * ways.length)]; last = gap; state = swap(state, gap, to); }
    draw(); note.textContent = "Slide the tiles, or let A* do it.";
  });
  note.textContent = "Try it here: slide the tiles, or let A* do it.";
  picture.hidden = true; draw(); box.append(board, bar, note);
}
