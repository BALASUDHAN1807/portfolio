// The moving 3D portrait: frames of a short film, without background, chosen by the scroll position.
// Frames stay compressed until they are needed. A frame is only shown once it is decoded, so nothing ever flashes.
import * as T from "./vendor/three.module.min.js";

const KEEP = innerWidth < 700 ? 34 : 60;
export function film(EYES) {
  const index_ = fetch(new URL("assets/film3/index.json", import.meta.url)).then(r => r.json());
  let pinned = [];
  const blobs = new Map(), place = new Map(), ready = new Map(), busy = new Set();
  // frames can be used one by one while the file is still arriving
  const load = name => {
    let first; const ready_ = new Promise((ok, no) => first = { ok, no });
    const done = (async () => {
      const [index, answer] = await Promise.all([index_, fetch(new URL(`assets/film3/${name}.bin`, import.meta.url))]);
      if (!answer.ok) throw `${name}: ${answer.status}`;
      const list = index[name], data = new Uint8Array(list.reduce((n, f) => n + f[1], 0)), from = answer.body.getReader();
      let got = 0, at = 0, next = 0;
      for (let part; !(part = await from.read()).done;) {
        data.set(part.value, got); got += part.value.length;
        for (; next < list.length && at + list[next][1] <= got; next++) {
          const [i, size, x, y, scale] = list[next];
          blobs.set(i, new Blob([data.subarray(at, at + size)], { type: "image/webp" })); place.set(i, [x, y, scale / 1e6]); at += size;
          first.ok();
        }
      }
    })();
    done.catch(first.no);
    return { first: ready_, done };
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
  // still pictures are larger than the frames of the film
  const stills = new Map();
  const picture = async name => {
    const [w, h, x, y, scale] = (await index_)[name];
    const file = await fetch(new URL(`assets/film3/${name}.webp`, import.meta.url)); if (!file.ok) throw `${name}: ${file.status}`;
    const t = new T.Texture(await createImageBitmap(await file.blob(), { premultiplyAlpha: "premultiply", colorSpaceConversion: "none" }));
    t.colorSpace = T.NoColorSpace; t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true;
    stills.set(name, { t, at: new T.Vector3(x, y, scale / 1e6), size: new T.Vector2(w, h) });
  };
  const FRAME = new T.Vector2(960, 720);
  const u = { sizeA: { value: FRAME }, picA: { value: slots[0].t }, picB: { value: slots[1].t }, atA: { value: slots[0].at }, atB: { value: slots[1].at }, blend: { value: 0 } };
  let last = 0;
  const put = i => {
    const s = slots[i & 1]; if (s.frame === i) return true;
    if (!ready.has(i)) return false;
    s.t.image = ready.get(i); s.t.needsUpdate = true; s.frame = i; s.at.set(...place.get(i)); return true;
  };
  return {
    u, load, decode, picture, has: i => blobs.has(i) || stills.has(i),
    pin(list) { pinned = list; return Promise.all(list.flatMap(s => [s, s + 1, s + 2]).map(decode)); }, // the first frames of every scene stay ready
    show(f) { // a number is a frame of the film, and it can lie between two. A word is a still picture
      const s = stills.get(f);
      if (s) { u.picA.value = s.t; u.atA.value = s.at; u.sizeA.value = s.size; u.blend.value = 0; return true; }
      u.picA.value = slots[0].t; u.atA.value = slots[0].at; u.sizeA.value = FRAME;
      const a = Math.floor(f), way = f >= last ? 1 : -1; last = f;
      for (const n of [0, 1, 2, 3, 4, 5, 6, -1, -2]) decode(a + n * way);
      const A = put(a), rest = f - a, B = rest > .02 && put(a + 1);
      if (A || B) { const odd = B ? (A ? rest : 1) : 0; u.blend.value = a & 1 ? 1 - odd : odd; }
      if (ready.size > KEEP) for (const [i, bitmap] of ready) {
        if (ready.size <= KEEP) break;
        if (Math.abs(i - f) > 9 && !pinned.some(s => i >= s && i < s + 3) && slots[0].frame !== i && slots[1].frame !== i) { bitmap.close(); ready.delete(i); }
      }
      return slots.some(s => s.frame >= 0 && Math.abs(s.frame - f) < 14); // never a frame of another scene
    },
    // where a point of the scene lies in each frame, and its colour there
    glsl: `
      uniform sampler2D picA,picB;uniform vec3 atA,atB;uniform vec2 sizeA;uniform float blend;
      const vec2 FRAME=vec2(960.,720.);
      vec4 tap(sampler2D pic,vec2 size,vec2 p){vec2 v=p/size,k=step(vec2(.002),v)*step(v,vec2(.998));return texture2D(pic,v)*k.x*k.y;}
      // sharp: a Catmull-Rom filter, which keeps edges crisp when the picture is shown larger than it is
      vec4 one(sampler2D pic,vec2 size,vec3 at,vec2 w,bool sharp){
        vec2 p=at.xy+vec2(w.x,${EYES.toFixed(4)}-w.y)/at.z;if(!sharp)return tap(pic,size,p);
        vec2 c=floor(p-.5)+.5,f=p-c,a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),d=f*(.5+f*(2.-1.5*f)),e=f*f*(-.5+.5*f),m=b+d,q=c+d/m,l=c-1.,r=c+2.;
        vec4 s=tap(pic,size,vec2(q.x,l.y))*m.x*a.y+tap(pic,size,vec2(l.x,q.y))*a.x*m.y+tap(pic,size,q)*m.x*m.y+tap(pic,size,vec2(r.x,q.y))*e.x*m.y+tap(pic,size,vec2(q.x,r.y))*m.x*e.y;
        s/=m.x*a.y+a.x*m.y+m.x*m.y+e.x*m.y+m.x*e.y;s=clamp(s,0.,1.);s.rgb=min(s.rgb,vec3(s.a));return s;}
      vec4 me(vec2 w,bool sharp){return blend<=.001?one(picA,sizeA,atA,w,sharp):blend>=.999?one(picB,FRAME,atB,w,sharp):mix(one(picA,sizeA,atA,w,sharp),one(picB,FRAME,atB,w,sharp),blend);}`
  };
}
