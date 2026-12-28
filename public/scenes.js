// The scroll scenes: words that light up, the year dial, the door with the room behind it, and the skill rings.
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

// ---------- journey: the dial turns from the first college year to graduation. Python has drawn it
export function dial(section, svg) {
  const items = [...section.querySelectorAll("li")], done = svg.querySelector(".done"), hand = svg.querySelector(".hand");
  let turn = +items[0].dataset.at - 25, part_ = 0, running = false, on = -1;
  const step = () => {
    const { at, part: to } = items[on].dataset;
    turn += (at - turn) * .11; part_ += (to - part_) * .11;
    if (Math.abs(at - turn) < .1) { turn = +at; part_ = +to; running = false; }
    done.setAttribute("stroke-dasharray", `${part_} 2`); hand.setAttribute("transform", `rotate(${turn})`);
    if (running) requestAnimationFrame(step);
  };
  section.classList.add("live");
  onScroll(() => {
    const top = section.getBoundingClientRect().top / innerHeight, end = section.getBoundingClientRect().bottom / innerHeight;
    svg.style.opacity = (part(.7, .1, top) * part(.72, .98, end)).toFixed(3);
    const i = Math.min(items.length - 1, Math.floor(through(section) * items.length * .999));
    if (i === on) return;
    on = i;
    items.forEach((e, n) => { e.classList.toggle("on", n === i); e.classList.toggle("past", n < i); });
    if (!running) { running = true; requestAnimationFrame(step); }
  });
}

// ---------- more work: a door opens and you walk into a room of screens
export function door(section, cards, open) {
  const pin = section.querySelector(".hold"), names = section.querySelectorAll("h2 span"), N = cards.length, SLICES = 6;
  section.classList.add("live");
  const room = add(pin, "div", "room"), ring = add(room, "div", "ring"), now = add(room, "p", "now"), frame = add(pin, "div", "frame");
  const leaves = ["l", "r"].map(side => { const e = add(frame, "div", `leaf ${side}`); add(e, "b", "", String(N)); return e; });
  const tip = add(pin, "p", "tip", "Six more behind this door");
  const info = cards.map(c => ({ id: c.id, name: c.querySelector("h3").textContent, picture: c.querySelector("img").getAttribute("src") }));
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

// ---------- skills: tools travel round three rings. Drag a ring to spin it, touch a tool to see where I used it
export function orbit(box, turnsBack, calm) {
  const path = box.querySelector(".orbit"), where = box.querySelector(".where"), tools = [...path.children].map(e => ({ e, button: e.firstElementChild }));
  let angle = 0, speed = turnsBack ? -.16 : .16, extra = 0, W = 0, H = 0, near = false, last = 0, held = null, lit = null, scroll = scrollY;
  const place = () => {
    tools.forEach(({ e }, i) => {
      const a = angle + i / tools.length * Math.PI * 2, front = (Math.cos(a) + 1) / 2; // 1 is nearest to you
      e.style.transform = `translate(-50%,-50%) translate(${(Math.sin(a) * W / 2).toFixed(1)}px,${(Math.cos(a) * H / 2).toFixed(1)}px) scale(${mix(.58, 1, front).toFixed(3)})`;
      e.style.opacity = e === lit ? 1 : mix(.34, 1, clamp(front * 1.5 - .1)).toFixed(2); e.style.zIndex = Math.round(front * 10);
      e.style.setProperty("--word", part(.55, .8, front).toFixed(2));
    });
  };
  const size = () => { W = path.clientWidth; H = path.clientHeight; place(); };
  const show = e => {
    lit?.classList.remove("lit"); lit = e; lit?.classList.add("lit");
    where.textContent = e ? e.firstElementChild.dataset.where : ""; box.classList.toggle("asked", !!e); if (calm) place();
  };
  const loop = t => {
    if (!near) return;
    const d = Math.min(.05, (t - last) / 1000); last = t;
    extra *= Math.exp(-d * 1.6);
    if (!held) angle += ((lit ? 0 : speed) + extra) * d;
    place(); requestAnimationFrame(loop);
  };
  box.classList.add("live"); size(); addEventListener("resize", size);
  for (const { e, button } of tools) {
    button.addEventListener("pointerenter", p => { if (p.pointerType === "mouse" && !held) show(e); });
    button.addEventListener("pointerleave", p => { if (p.pointerType === "mouse") show(null); });
    button.addEventListener("focus", () => { if (button.matches(":focus-visible")) show(e); });
    button.addEventListener("blur", () => show(null));
    button.addEventListener("click", () => show(e));
  }
  if (calm) return;
  new IntersectionObserver(([e]) => { const was = near; near = e.isIntersecting; if (near && !was) { size(); last = performance.now(); requestAnimationFrame(loop); } }, { rootMargin: "80px" }).observe(box);
  addEventListener("scroll", () => { const v = scrollY - scroll; scroll = scrollY; if (near) extra = clamp(extra + v * .004 * Math.sign(speed), -2.4, 2.4); }, { passive: true }); // scrolling gives them a push
  path.addEventListener("pointerdown", e => { held = { x: e.clientX, id: e.pointerId, moved: false, t: e.timeStamp, v: 0 }; });
  addEventListener("pointermove", e => {
    if (!held || e.pointerId !== held.id) return;
    const by = (e.clientX - held.x) / W * 2.4;
    if (!held.moved && Math.abs(e.clientX - held.x) < 6) return;
    held.moved = true; if (lit) show(null);
    angle += by; held.v = by / Math.max(.008, (e.timeStamp - held.t) / 1000); held.x = e.clientX; held.t = e.timeStamp;
  });
  for (const n of ["pointerup", "pointercancel"]) addEventListener(n, e => { if (held?.id === e.pointerId) { if (held.moved) { extra = clamp(held.v, -6, 6); speed = Math.abs(speed) * (Math.sign(extra) || 1); } held = null; } });
}
