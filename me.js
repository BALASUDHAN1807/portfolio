// The moving 3D portrait: frames of a short film, without background, chosen by the scroll position.
// Frames stay compressed until they are needed. A frame is only shown once it is decoded, so nothing ever flashes.
import * as T from "./vendor/three.module.min.js";

const KEEP = 40, STARTS = [14, 104, 130], SIZE = [960, 720];
export function film(EYES) {
  const blobs = new Map(), place = new Map(), ready = new Map(), busy = new Set();
  const load = async name => {
    const [index, data] = await Promise.all([fetch(new URL("assets/me.json", import.meta.url)).then(r => r.json()), fetch(new URL(`assets/${name}.bin`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject(`${name}: ${r.status}`))]);
    let at = 0;
    for (const [i, size, x, y, scale] of index[name]) { blobs.set(i, new Blob([new Uint8Array(data, at, size)], { type: "image/webp" })); place.set(i, [x, y, scale / 1e6]); at += size; }
  };
  const decode = async i => {
    if (!blobs.has(i) || ready.has(i) || busy.has(i)) return;
    busy.add(i);
    try { ready.set(i, await createImageBitmap(blobs.get(i), { premultiplyAlpha: "premultiply", colorSpaceConversion: "none" })); } catch { blobs.delete(i); }
    busy.delete(i);
  };
  // even frames live in one texture and odd frames in the other, so each step sends only one picture to the graphics card
  const slots = [0, 1].map(() => {
    const t = new T.Texture(); t.colorSpace = T.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter;
    return { t, frame: -1, at: new T.Vector3(1, 1, 1) };
  });
  const u = { picA: { value: slots[0].t }, picB: { value: slots[1].t }, atA: { value: slots[0].at }, atB: { value: slots[1].at }, blend: { value: 0 } };
  let last = 0;
  const put = i => {
    const s = slots[i & 1]; if (s.frame === i) return true;
    if (!ready.has(i)) return false;
    s.t.image = ready.get(i); s.t.needsUpdate = true; s.frame = i; s.at.set(...place.get(i)); return true;
  };
  return {
    u, load, decode, has: i => blobs.has(i),
    warm(i) { for (let n = 0; n < 5; n++) decode(i + n); }, // the first frames of the next scene
    show(f) { // f can lie between two frames
      const a = Math.floor(f), way = f >= last ? 1 : -1; last = f;
      for (const n of [0, 1, 2, 3, 4, 5, 6, -1, -2]) decode(a + n * way);
      const A = put(a), rest = f - a, B = rest > .02 && put(a + 1);
      if (A || B) { const odd = B ? (A ? rest : 1) : 0; u.blend.value = a & 1 ? 1 - odd : odd; }
      if (ready.size > KEEP) for (const [i, bitmap] of ready) {
        if (ready.size <= KEEP) break;
        if (Math.abs(i - f) > 9 && !STARTS.some(s => i >= s && i < s + 5) && slots[0].frame !== i && slots[1].frame !== i) { bitmap.close(); ready.delete(i); }
      }
      return slots.some(s => s.frame >= 0 && Math.abs(s.frame - f) < 14); // never a frame of another scene
    },
    // where a point of the scene lies in each frame, and its colour there
    glsl: `
      uniform sampler2D picA,picB;uniform vec3 atA,atB;uniform float blend;
      vec4 one(sampler2D pic,vec3 at,vec2 w){vec2 p=(at.xy+vec2(w.x,${EYES.toFixed(4)}-w.y)/at.z)/vec2(${SIZE[0]}.,${SIZE[1]}.);vec2 k=step(vec2(.002),p)*step(p,vec2(.998));return texture2D(pic,p)*k.x*k.y;}
      vec4 me(vec2 w){return blend<=.001?one(picA,atA,w):blend>=.999?one(picB,atB,w):mix(one(picA,atA,w),one(picB,atB,w),blend);}`
  };
}
