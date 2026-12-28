// The scroll scenes: words that light up, the year dial, the door with the room behind it, and the skill balls.
// Each one is an extra on top of normal page content.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const part = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const add = (parent, tag, name = "", text = "") => { const e = document.createElement(tag); e.className = name; e.textContent = text; parent.append(e); return e; };
const onScroll = f => { f(); addEventListener("scroll", f, { passive: true }); addEventListener("resize", f); };
// how far a pinned section has been scrolled, 0 to 1
const through = e => clamp(-e.getBoundingClientRect().top / Math.max(1, e.offsetHeight - innerHeight));

// ---------- about: the text lights up word by word
export function words(section) {
  const all = [];
  for (const p of section.querySelectorAll("p")) {
    const list = p.textContent.split(" "); p.textContent = "";
    list.forEach((w, i) => { if (i) p.append(" "); all.push(add(p, "span", "w", w)); });
  }
  onScroll(() => {
    const top = section.getBoundingClientRect().top / innerHeight, phone = innerWidth < 700;
    const lit = clamp(phone ? (.45 - top) / .5 : (.12 - top) / .72) * (all.length + 6);
    all.forEach((w, i) => w.style.opacity = clamp((lit - i) / 6, .2, 1).toFixed(2));
  });
}

// ---------- journey: a dial from the first college year to graduation
export function dial(section, svg) {
  const FROM = 2024, TO = 2028.6, R = 232, items = [...section.querySelectorAll("li")];
  const angle = year => (-120 + (year - FROM) / (TO - FROM) * 240) * Math.PI / 180;
  const at = (year, r) => { const a = angle(year); return [Math.sin(a) * r, -Math.cos(a) * r]; };
  const draw = (tag, set, text) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in set) e.setAttribute(k, set[k]); if (text) e.textContent = text; svg.append(e); return e; };
  const arc = (a, b) => { const [x, y] = at(a, R), [u, v] = at(b, R); return `M${x} ${y}A${R} ${R} 0 ${angle(b) - angle(a) > Math.PI ? 1 : 0} 1 ${u} ${v}`; };
  draw("path", { d: arc(FROM, TO), class: "track" });
  for (let q = FROM; q <= TO; q += .25) {
    const year = Number.isInteger(q), [x, y] = at(q, R - 12), [u, v] = at(q, R - (year ? 40 : 24));
    draw("line", { x1: x, y1: y, x2: u, y2: v, class: year ? "year" : "" });
    if (year) { const [m, n] = at(q, R + 34); draw("text", { x: m, y: n + 9 }, q); }
  }
  const done = draw("path", { d: arc(FROM, FROM + .01), class: "done" }), hand = draw("path", { d: `M0 ${-R - 16}L9 ${-R + 34}L-9 ${-R + 34}Z`, class: "hand" });
  let now = FROM, goal = FROM, running = false, on = -1;
  const turn = () => {
    now += (goal - now) * .11;
    if (Math.abs(goal - now) < .002) { now = goal; running = false; }
    done.setAttribute("d", arc(FROM, Math.max(FROM + .01, now))); hand.setAttribute("transform", `rotate(${angle(now) * 180 / Math.PI})`);
    if (running) requestAnimationFrame(turn);
  };
  section.classList.add("live");
  onScroll(() => {
    const top = section.getBoundingClientRect().top / innerHeight, end = section.getBoundingClientRect().bottom / innerHeight;
    svg.style.opacity = (part(.7, .1, top) * part(.72, .98, end)).toFixed(3);
    const i = Math.min(items.length - 1, Math.floor(through(section) * items.length * .999));
    if (i === on) return;
    on = i; goal = +items[i].dataset.at;
    items.forEach((e, n) => { e.classList.toggle("on", n === i); e.classList.toggle("past", n < i); });
    if (!running) { running = true; requestAnimationFrame(turn); }
  });
}

// ---------- more work: a door opens and you walk into a room of screens
export function door(section, cards, open) {
  const pin = section.querySelector(".hold"), names = section.querySelectorAll("h2 span"), N = cards.length, SLICES = 6;
  section.classList.add("live");
  const room = add(pin, "div", "room"), ring = add(room, "div", "ring"), now = add(room, "p", "now"), frame = add(pin, "div", "frame");
  const leaves = ["l", "r"].map(side => { const e = add(frame, "div", `leaf ${side}`); add(e, "b", "", String(N)); return e; });
  const tip = add(pin, "p", "tip", "Six more behind this door");
  const info = cards.map(c => ({ id: c.id, name: c.querySelector("h3").textContent, picture: c.querySelector("img")?.getAttribute("src") || "assets/shots/puzzle.webp" }));
  const slices = info.map(({ picture }) => Array.from({ length: SLICES }, (_, k) => {
    const e = add(ring, "i"); e.style.backgroundImage = `url("${picture}")`; e.style.backgroundPosition = `${k * 100 / (SLICES - 1)}% 0`; return e;
  }));
  let U = 0, W = 0, H = 0, front = -1, mx = 0;
  const layout = () => {
    if (W === innerWidth && H === pin.offsetHeight) return;
    W = innerWidth; H = pin.offsetHeight; U = W < 700 ? W * 1.45 : Math.min(W, H * 1.45);
    const w = U * .8, step = w / U / SLICES;
    room.style.perspective = `${U}px`;
    slices.forEach((s, i) => s.forEach((e, k) => {
      Object.assign(e.style, { width: `${w / SLICES + 2}px`, height: `${w * .625}px`, marginLeft: `${-w / SLICES / 2}px`, marginTop: `${-w * (W < 700 ? .5 : .39)}px`, backgroundSize: `${w}px 100%` });
      e.style.transform = `rotateY(${-(i * 360 / N + (k - (SLICES - 1) / 2) * step * 180 / Math.PI).toFixed(3)}deg) translateZ(${-U}px)`;
    }));
  };
  const paint = () => {
    const box = section.getBoundingClientRect();
    if (box.top > innerHeight || box.bottom < 0) return;
    layout();
    const q = through(section), swing = part(.05, .27, q), walk = part(.14, .4, q), at = clamp((q - .42) / .53) * (N - 1);
    const pw = W < 700 ? W * .56 : Math.min(W * .22, H * .5), ph = W < 700 ? H * .44 : H * .66, grow = Math.pow(Math.max(W / pw, H / ph) * 1.25, walk);
    const x = pw / 2 * grow, y = ph / 2 * grow, c = Math.min(40, pw * .16) * grow, X = W / 2, Y = H * (W < 700 ? .47 : .46), pt = (a, b) => `${(X + a).toFixed(1)}px ${(Y + b).toFixed(1)}px`;
    room.style.clipPath = walk > .995 ? "none" : `polygon(${[pt(-x, -y), pt(x - c, -y), pt(x, -y + c), pt(x, y), pt(-x + c, y), pt(-x, y - c)].join(",")})`;
    room.style.visibility = swing > 0 ? "visible" : "hidden";
    Object.assign(frame.style, { width: `${pw}px`, height: `${ph}px`, left: `${X - pw / 2}px`, top: `${Y - ph / 2}px`, transform: `scale(${grow.toFixed(4)})`, opacity: (1 - part(.3, .7, walk)).toFixed(3), visibility: walk > .7 ? "hidden" : "visible" });
    frame.style.setProperty("--dark", (swing * .8).toFixed(3));
    leaves[0].style.transform = `rotateY(${(-swing * 104).toFixed(2)}deg)`; leaves[1].style.transform = `rotateY(${(swing * 104).toFixed(2)}deg)`;
    names.forEach((e, i) => e.style.transform = W < 700 ? `translateY(${(i ? 1 : -1) * walk * 60}vh)` : `translateX(${(i ? 1 : -1) * walk * 70}vw)`);
    tip.style.opacity = (1 - swing * 2).toFixed(2);
    // the ring stops a little at every screen
    const whole = Math.floor(at), turn = whole + part(.18, .82, at - whole);
    ring.style.transform = `translateZ(${U * mix(.2, .72, walk)}px) rotateY(${(turn * 360 / N + mx * 4).toFixed(3)}deg)`;
    slices.forEach((s, i) => { let d = Math.abs(i - turn); d = Math.min(d, N - d); const o = mix(1, .16, clamp(d * 1.15)).toFixed(3); if (s.shade !== o) { s.shade = o; for (const e of s) e.style.filter = `brightness(${o})`; } });
    now.style.opacity = (part(.36, .43, q) * (1 - part(.1, .4, Math.abs(turn - Math.round(turn))))).toFixed(3);
    if (Math.round(turn) !== front) { front = Math.round(turn); now.textContent = info[front].name; }
  };
  onScroll(paint);
  room.addEventListener("pointermove", e => { if (e.pointerType === "mouse") { mx = e.clientX / W * 2 - 1; paint(); } });
  room.addEventListener("click", () => { if (through(section) > .4) open(info[front].id); });
}

// ---------- skills: balls with weight. Push them, or pick one up and throw it
export function pit(box) {
  const RED = ["Computer vision", "Deep learning", "PyTorch", "Anomaly detection", "LLMs", "XGBoost", "MediaPipe", "OpenCV", "ONNX"];
  const WHITE = ["Python", "Java", "JavaScript", "SQL", "C++"], BLACK = ["React", "Node.js", "FastAPI", "Flask", "MongoDB", "PostgreSQL", "MySQL", "Three.js", "Docker", "Git", "Linux", "Vercel"];
  let W = 0, H = 0, held = null, running = false, dropped = false, last = 0, rest = 0, px = -999, py = -999, pvx = 0, scroll = scrollY;
  const balls = [];
  RED.forEach((n, i) => { balls.push(["red", n]); if (WHITE[i]) balls.push(["white", WHITE[i]]); balls.push(["black", BLACK[i]]); });
  BLACK.slice(RED.length).forEach(n => balls.push(["black", n]));
  const all = balls.map(([tone, name]) => {
    const longest = Math.max(...name.split(" ").map(w => w.length));
    return { e: add(box, "span", tone, name), size: .8 + longest * .062, longest, x: 0, y: 0, vx: 0, vy: 0, r: 0 };
  });
  const layout = () => {
    if (box.clientWidth === W && box.clientHeight === H) return;
    W = box.clientWidth; H = box.clientHeight;
    const k = Math.sqrt(W * H * (W < 700 ? .6 : .5) / all.reduce((n, b) => n + Math.PI * b.size * b.size, 0));
    all.forEach((b, i) => {
      b.r = b.size * k; Object.assign(b.e.style, { width: `${b.r * 2}px`, height: `${b.r * 2}px`, fontSize: `${Math.min(b.r * .5, b.r * 3.35 / b.longest).toFixed(1)}px` });
      if (!dropped) { b.x = b.r + Math.random() * (W - b.r * 2); b.y = -b.r - i * k * 1.1; b.vx = (Math.random() - .5) * 4; b.vy = 0; } else b.x = clamp(b.x, b.r, W - b.r);
    });
    show();
  };
  const show = () => { for (const b of all) b.e.style.transform = `translate(${(b.x - b.r).toFixed(1)}px,${(b.y - b.r).toFixed(1)}px) rotate(${clamp(b.vx * 1.6, -24, 24).toFixed(1)}deg)`; };
  const step = () => {
    let energy = 0;
    for (const b of all) {
      if (b === held) { b.vx = (px - b.x) * .35; b.vy = (py - b.y) * .35; } else b.vy += .55;
      b.vx *= .992; b.vy *= .996; b.x += b.vx; b.y += b.vy;
      const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy) || 1, reach = b.r + 26;
      if (!held && d < reach) { b.x += dx / d * (reach - d) * .5; b.y += dy / d * (reach - d) * .5; b.vx += dx / d * 1.1 + pvx * .05; b.vy += dy / d * 1.1; }
    }
    for (let n = 0; n < 6; n++) {
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const a = all[i], b = all[j], dx = b.x - a.x, dy = b.y - a.y, reach = a.r + b.r + 2, dd = dx * dx + dy * dy;
        if (dd >= reach * reach) continue;
        const d = Math.sqrt(dd) || 1, nx = dx / d, ny = dy / d, push = (reach - d) / 2, hit = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        if (hit > 0) { const f = hit * (hit > 1.5 ? .66 : .5); a.vx -= nx * f; a.vy -= ny * f; b.vx += nx * f; b.vy += ny * f; }
      }
      for (const b of all) {
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * .5; } else if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * .5; }
        if (b.y > H - b.r) { b.y = H - b.r; b.vy = Math.abs(b.vy) > 1.6 ? -Math.abs(b.vy) * .38 : 0; b.vx *= .985; }
      }
    }
    pvx *= .8;
    for (const b of all) energy = Math.max(energy, Math.abs(b.vx) + Math.abs(b.vy));
    rest = energy < .75 ? rest + 1 : 0;
  };
  const loop = t => {
    if (!running) return;
    let n = Math.min(3, Math.round((t - last) / 16.7)); if (n > 0) last = t;
    while (n-- > 0) step();
    show();
    if (rest > 90 && !held) { running = false; return; } // asleep until somebody touches them
    requestAnimationFrame(loop);
  };
  const wake = () => { rest = 0; if (!running && dropped && near) { running = true; last = performance.now(); requestAnimationFrame(loop); } };
  let near = false;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) { layout(); dropped = true; wake(); } else running = false; }, { threshold: .15 }).observe(box);
  addEventListener("resize", () => { if (dropped) { layout(); wake(); } });
  addEventListener("scroll", () => { // a fast scroll shakes the pile
    const v = scrollY - scroll; scroll = scrollY;
    if (near && Math.abs(v) > 26) { for (const b of all) { b.vy -= Math.min(5, Math.abs(v) * .05) * Math.random(); b.vx += (Math.random() - .5) * 2; } wake(); }
  }, { passive: true });
  const place = e => { const b = box.getBoundingClientRect(), x = e.clientX - b.left; pvx = px > -900 ? x - px : 0; px = x; py = e.clientY - b.top; };
  box.addEventListener("pointermove", e => { if (e.pointerType !== "mouse" && !held) return; place(e); wake(); });
  box.addEventListener("pointerdown", e => {
    place(e); const b = all.find(b => Math.hypot(b.x - px, b.y - py) < b.r); if (!b) return;
    if (e.pointerType === "mouse") e.preventDefault();
    held = b; box.classList.add("holding"); box.setPointerCapture(e.pointerId); wake();
  });
  const drop = e => { if (held) { held.vx = clamp(held.vx, -26, 26); held.vy = clamp(held.vy, -26, 26); if (e.pointerType !== "mouse" && Math.hypot(held.vx, held.vy) < 2) held.vy = -13; } held = null; box.classList.remove("holding"); if (e.pointerType !== "mouse") px = py = -999; };
  for (const n of ["pointerup", "pointercancel"]) box.addEventListener(n, drop);
  box.addEventListener("pointerleave", e => { if (!held) px = py = -999; });
}
