import Lenis from "./vendor/lenis.js";
import { puzzle } from "./puzzle.js";

// Page behaviour. Everything here is an extra: without it the page is still complete.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = ms => new Promise(r => setTimeout(r, ms));
const lenis = calm ? null : new Lenis({ lerp: .09, autoRaf: true }); // soft wheel scrolling
let hero3d = null; // filled in when the character has loaded

$$("h1 i").forEach((e, i) => e.style.animationDelay = `${i * 35}ms`);

// ---------- the 8 Puzzle card is the real thing
$("#puzzle").replaceWith(puzzle(calm));

// ---------- arriving: headings close like two halves, numbers count up
if (!calm) {
  document.documentElement.classList.add("js");
  for (const h of $$(".scene h2, #more > h2, #skills > h2, #resume > h2")) {
    const text = h.textContent, half = document.createElement("span"), read = document.createElement("span");
    read.className = "sr"; read.textContent = text;
    half.className = "half"; half.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 2; i++) half.append(Object.assign(document.createElement("i"), { textContent: text }));
    h.replaceChildren(read, half);
  }
  $$(".scene:not(#top) > div > *").forEach(e => e.style.setProperty("--d", [...e.parentNode.children].indexOf(e)));
  const count = n => {
    const to = +n.dataset.n, unit = n.dataset.unit || "%", places = n.dataset.places || 1, t0 = performance.now();
    const tick = t => {
      const q = Math.min(1, Math.max(0, (t - t0) / 1100));
      n.textContent = (to * (1 - (1 - q) ** 4)).toFixed(places) + unit;
      if (q < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  // project pictures are cut into strips that spin into place
  for (const img of $$("#more li > img")) {
    const shot = document.createElement("div"); shot.className = "shot wait";
    img.replaceWith(shot); shot.append(img);
    for (let n = 0; n < 8; n++) {
      const strip = document.createElement("i");
      strip.style.setProperty("--n", n); strip.style.backgroundImage = `url("${img.getAttribute("src")}")`;
      shot.append(strip);
    }
  }
  const settle = (li, away) => {
    const shot = li.querySelector(".shot"); if (!shot) return;
    clearTimeout(shot.timer);
    if (away) { shot.classList.add("wait"); shot.classList.remove("done"); }
    else shot.timer = setTimeout(() => { shot.classList.remove("wait"); shot.classList.add("done"); }, 1500);
  };
  const seen = new IntersectionObserver(list => {
    for (const { target, isIntersecting } of list) {
      const was = target.classList.contains("away"), n = target.querySelector(".num");
      target.classList.toggle("away", !isIntersecting);
      if (isIntersecting && was && n) count(n);
      settle(target, !isIntersecting);
    }
  }, { threshold: .12 });
  $$(".scene:not(#top), #more > h2, #more li, #skills > h2, .columns > li, #resume > h2, .part").forEach(e => {
    if (e.getBoundingClientRect().top > innerHeight * .9) e.classList.add("away");
    seen.observe(e);
  });
  // "More work" arrives as a row of blades that close into a straight edge
  const more = $("#more"), blades = [38, 12, 52, 24, 46, 8, 34, 20];
  const edge = () => {
    const open = Math.min(1, Math.max(0, more.getBoundingClientRect().top / innerHeight));
    const points = blades.flatMap((b, i) => { const y = (b * open).toFixed(2); return [`${i * 12.5}% ${y}vh`, `${(i + 1) * 12.5 - 3 * open}% ${y}vh`]; });
    more.style.clipPath = open ? `polygon(${points.join(",")},100% 100%,0 100%)` : "none";
  };
  edge(); addEventListener("scroll", edge, { passive: true }); addEventListener("resize", edge);
  // buttons pull toward the pointer
  for (const b of $$(".go > *")) {
    b.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const r = b.getBoundingClientRect();
      b.style.translate = `${((e.clientX - r.left - r.width / 2) * .16).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * .28).toFixed(1)}px`;
    });
    b.addEventListener("pointerleave", () => b.style.translate = "");
  }
  // pictures lean toward the pointer
  for (const img of $$("#more img")) {
    img.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const r = img.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      img.style.transform = `perspective(1100px) rotateY(${(x * 9).toFixed(2)}deg) rotateX(${(-y * 9).toFixed(2)}deg) scale(1.025)`;
    });
    img.addEventListener("pointerleave", () => img.style.transform = "");
  }
}

// ---------- floating menu: its marker slides to the section on screen
const dock = $("#dock"), mark = $("#dock i"), stops = $$("#dock a").map(a => [a, $(a.getAttribute("href"))]);
stops.push([stops[1][0], $("#more")], [stops[4][0], $("#about")]); // "More work" belongs to Work, "About" to Resume
stops.sort((a, b) => a[1].offsetTop - b[1].offsetTop);
function follow() {
  const y = scrollY + innerHeight * .5;
  const [a] = stops.filter(([, s]) => s.offsetTop <= y).at(-1) || stops[0];
  if (a.ariaCurrent === "true") return;
  for (const [b] of stops) b.removeAttribute("aria-current");
  a.setAttribute("aria-current", "true");
  mark.style.left = `${a.offsetLeft}px`; mark.style.width = `${a.offsetWidth}px`;
}
function stack() { // cards sink back as the next one slides over them
  if (calm || innerWidth < 700) return;
  const cards = $$("#more li"), tops = cards.map(c => c.offsetTop - cards[0].offsetTop);
  cards.forEach((c, i) => {
    if (i === cards.length - 1) return;
    const under = Math.min(1, Math.max(0, 1 - (tops[i + 1] - tops[i]) / c.offsetHeight));
    c.style.transform = `scale(${(1 - under * .07).toFixed(4)})`; c.style.setProperty("--under", (under * .72).toFixed(3));
  });
}
const moved = () => { follow(); stack(); };
addEventListener("scroll", moved, { passive: true });
document.fonts.ready.then(() => { $$("#dock a").forEach(a => a.removeAttribute("aria-current")); moved(); });

// ---------- menu jumps: dive into his visor, come out in the next section
const cut = $("#cut"), slats = $$("#cut i"), word = $("#cut b");
slats.forEach((s, i) => s.style.left = `${-6 + i * 16}%`);
let busy = false;
async function jump(id, record = true) {
  const to = document.getElementById(id);
  if (!to || busy) return;
  const land = () => {
    const top = to.offsetTop;
    lenis ? lenis.scrollTo(top, { immediate: true, force: true }) : scrollTo({ top, behavior: "instant" });
    try { if (record) history.pushState(null, "", id === "top" ? location.pathname : `#${id}`); } catch { /* some embedded views refuse this */ }
    to.tabIndex = -1; to.focus({ preventScroll: true });
  };
  if (calm) return land();
  busy = true;
  hero3d?.dive(1);
  await wait(hero3d && !hero3d.hidden() ? 330 : 0);
  cut.style.visibility = "visible";
  word.textContent = to.dataset.word || "Boss";
  const easing = "cubic-bezier(.7,0,.2,1)", skew = "skewX(-14deg)";
  slats.forEach((s, i) => s.style.transformOrigin = i % 2 ? "50% 0" : "50% 100%");
  const close = slats.map((s, i) => s.animate([{ transform: `${skew} scaleY(0)` }, { transform: `${skew} scaleY(1)` }], { duration: 300, delay: Math.abs(i - 3) * 38, easing, fill: "both" }));
  word.animate([
    { opacity: 0, transform: "translateX(38vw) skewX(-20deg)" }, { opacity: 1, transform: "translateX(1.5vw) skewX(-6deg)", offset: .35 },
    { opacity: 1, transform: "translateX(-1.5vw) skewX(-6deg)", offset: .65 }, { opacity: 0, transform: "translateX(-38vw) skewX(-20deg)" }
  ], { duration: 720, delay: 160 });
  await Promise.all(close.map(a => a.finished));
  land(); hero3d?.arrive();
  await wait(170);
  hero3d?.dive(0);
  slats.forEach((s, i) => s.style.transformOrigin = i % 2 ? "50% 100%" : "50% 0");
  const open = slats.map((s, i) => s.animate([{ transform: `${skew} scaleY(1)` }, { transform: `${skew} scaleY(0)` }], { duration: 380, delay: i * 34, easing, fill: "both" }));
  await Promise.all(open.map(a => a.finished));
  cut.style.visibility = "hidden"; busy = false;
}
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault(); jump(a.getAttribute("href").slice(1));
});
addEventListener("popstate", () => jump(location.hash.slice(1) || "top", false));

// ---------- contact: the message goes out through the visitor's own LinkedIn or email. Nothing is stored here
const form = $("#write"), said = $("#sent");
let address = "";
form.hidden = false;
form.addEventListener("submit", async e => {
  e.preventDefault();
  const data = new FormData(form), topic = data.get("topic"), name = data.get("name").trim(), text = data.get("message").trim();
  if (!name || !text) { said.textContent = "Please add your name and a message."; return; }
  const letter = `Hi Balasudhan,\n\nI'm writing about ${topic}.\n\n${text}\n\n${name}`;
  if (e.submitter?.value === "mail" && address) {
    location.href = `mailto:${address}?subject=${encodeURIComponent(`About ${topic}, from ${name}`)}&body=${encodeURIComponent(letter)}`;
    said.textContent = "Your email app should open with the message ready.";
    return;
  }
  const page = "https://www.linkedin.com/in/rbalasudhan";
  try { await navigator.clipboard.writeText(letter); said.textContent = "Copied. Paste it into a LinkedIn message."; }
  catch { said.textContent = "Couldn't copy it. Select your message and copy it by hand."; }
  open(page, "_blank", "noopener");
});
// The email buttons appear only when email.txt holds an address
fetch("email.txt").then(r => r.ok ? r.text() : "").then(text => {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim())) return;
  address = text.trim();
  const link = $("#address"); link.textContent = address; link.href = `mailto:${address}`;
  link.hidden = $("#mail").hidden = false;
}).catch(() => {});

// ---------- the character comes last, so words never wait for him
async function character() {
  try {
    if (navigator.connection?.saveData) throw "data saver is on";
    if (!("DecompressionStream" in window)) throw "browser too old";
    hero3d = await (await import("./character.js")).start($("#stage"), { calm });
    if (!calm) $(".hint").hidden = false;
  } catch (why) {
    console.info("Showing the still picture:", why);
    $("#stage").hidden = true; $("#still").src = "assets/character.webp"; $("#still").hidden = false;
    addEventListener("scroll", () => {
      $("#still").style.opacity = Math.max(0, 1 - scrollY / innerHeight * 1.6);
      $("#name").style.opacity = Math.max(0, 1 - scrollY / innerHeight * 1.5);
    }, { passive: true });
  }
}
document.readyState === "complete" ? character() : addEventListener("load", character);
