// A small, real version of my 8 Puzzle Solver. Tiles are numbers in reading order, 0 is the gap.
const GOAL = "123456780";
const NEXT = [[1, 3], [0, 2, 4], [1, 5], [0, 4, 6], [1, 3, 5, 7], [2, 4, 8], [3, 7], [4, 6, 8], [5, 7]];
const swap = (s, a, b) => { const t = [...s]; [t[a], t[b]] = [t[b], t[a]]; return t.join(""); };
const moves = s => { const gap = s.indexOf("0"); return NEXT[gap].map(i => swap(s, gap, i)); };
// how many steps the tiles are from home, at least
const distance = s => [...s].reduce((sum, t, i) => t === "0" ? sum : sum + Math.abs(i % 3 - (t - 1) % 3) + Math.abs(Math.floor(i / 3) - Math.floor((t - 1) / 3)), 0);

// A*: always look next at the board with the fewest steps so far + fewest steps to go
export function aStar(start) {
  const from = new Map([[start, null]]), steps = new Map([[start, 0]]), closed = new Set();
  const waiting = [[]]; // boards in buckets by total cost
  const put = (cost, s) => (waiting[cost] ??= []).push(s);
  put(distance(start), start);
  for (let cost = 0; cost < waiting.length; cost++) {
    while (waiting[cost]?.length) {
      const s = waiting[cost].pop();
      if (closed.has(s)) continue;
      closed.add(s);
      if (s === GOAL) { const path = []; for (let p = s; p; p = from.get(p)) path.unshift(p); return { path, checked: closed.size }; }
      for (const n of moves(s)) {
        const g = steps.get(s) + 1;
        if (g < (steps.get(n) ?? Infinity)) { steps.set(n, g); from.set(n, s); put(g + distance(n), n); }
      }
    }
  }
}
// BFS: look at every board one step away, then two, then three...
export function bfs(start) {
  const seen = new Set([start]), queue = [start];
  for (let i = 0; i < queue.length; i++) {
    if (queue[i] === GOAL) return i + 1;
    for (const n of moves(queue[i])) if (!seen.has(n)) { seen.add(n); queue.push(n); }
  }
}

export function puzzle(calm) {
  const box = document.createElement("div"), board = document.createElement("div"), bar = document.createElement("div"), note = document.createElement("p");
  box.className = "play"; board.className = "board"; bar.className = "bar"; note.setAttribute("aria-live", "polite");
  let state = "813402765", busy = 0;
  const tiles = [..."12345678"].map(t => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = t; board.append(b);
    b.addEventListener("click", () => {
      const at = state.indexOf(t), gap = state.indexOf("0");
      if (!NEXT[gap].includes(at)) return;
      busy++; state = swap(state, at, gap); draw();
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
    const mine = ++busy, start = state, { path, checked } = aStar(start), all = bfs(start), n = x => x.toLocaleString("en-IN");
    note.textContent = `${path.length - 1} moves. A* checked ${n(checked)} positions, BFS needed ${n(all)}.`;
    for (const s of path) { if (mine !== busy) return; state = s; draw(); if (!calm) await new Promise(r => setTimeout(r, 210)); }
  });
  button("Shuffle", () => {
    busy++; let last = "";
    for (let i = 0; i < 90; i++) { const o = moves(state).filter(s => s !== last); last = state; state = o[Math.floor(Math.random() * o.length)]; }
    draw(); note.textContent = "Slide the tiles, or let A* do it.";
  });
  note.textContent = "Try it here: slide the tiles, or let A* do it.";
  draw(); box.append(board, bar, note);
  return box;
}
