// The stage: the moving 3D portrait of Balasudhan, and the dots that draw each project.
// Between the projects he breaks up into points of light and forms again in the next one.
import * as T from "./vendor/three.module.min.js";
import { film } from "./film.js";

const V3 = T.Vector3, TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t * t * (3 - 2 * t);
const step01 = (a, b, x) => ease(clamp((x - a) / (b - a)));

const HOT = "#FF1631", HEAD = [0, .575, 0], EYES = .75, FOV = 28;
// One entry for each section: camera turn, picture height (m), its middle (m), place across the screen (-1..1).
// film: first and last frame, moved by the scroll. still: a picture instead. fly: he breaks up on the way to the next section.
// phone: height and place on small screens.
const SCENES = [
  { id: "top", view: [0, 1.72, .59, -.17], film: [130, 172], fly: true },
  { id: "about", view: [0, 1.25, .72, -.66], film: [104, 142], phone: [1.6, -.5] },
  { id: "journey", view: [0, 1.25, .72, -.6], far: [0, 2.75, -.3, -.5], film: [142, 238], fly: true, phone: [1.4, 0] },
  { id: "echogesture", view: [0, 1.6, .56, .56], film: [157, 176], fly: true },
  { id: "wafersense", view: [0, 1.25, .68, -.62], still: "laptop", fly: true, phone: [1.6, -.5] },
  { id: "climatepred", view: [0, .98, .75, .52], still: "side", fly: true },
  { id: "wins", view: [0, 2.55, -.18, -.56], film: [190, 238], phone: [1.5, 0] },
  { id: "more", view: [0, 1.5, .6, 0] },
  { id: "skills", view: [0, 1.5, .6, 0] },
  { id: "contact", view: [0, .5, .68, .46], still: "front", phone: [1.02, 0] }
];
const LAST = SCENES.length - 1, WINS = 6;

// Shared by every shader
const U = { t: { value: 0 }, hit: { value: 0 }, glitch: { value: 0 }, hot: { value: new T.Color(HOT) }, me: { value: 0 } };
// Adds light without covering the name behind the canvas
const LIGHT_ONLY = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
const PLANE = "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1);}";
const NOISE = `
float h1(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n1(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}`;


// ---------- files
const outline = () => fetch(new URL("assets/tamil-nadu.json", import.meta.url)).then(r => r.json());

// ---------- the dots: a wave of noise that becomes a hand, a chip, a map and a trophy
function makeDots(N, land) {
  const R = Math.random, hand = new Float32Array(N * 3), chip = new Float32Array(N * 3), cup = new Float32Array(N * 3), map = new Float32Array(N * 4), rnd = new Float32Array(N * 4);
  const FINGERS = [[[-.62, .25], [-.86, 1.3], .155], [[-.24, .34], [-.3, 1.72], .165], [[.14, .32], [.24, 1.62], .16], [[.47, .18], [.74, 1.22], .14], [[-.5, -.72], [-1.3, .16], .18]];
  for (let i = 0; i < N; i++) {
    const a = i * 3;
    rnd.set([R(), R(), R(), R()], i * 4);
    if (i % 10 < 5) {
      const [p, q, r] = FINGERS[i % 5], t = R(), v = TAU * R(), k = r * (t > .92 ? Math.sqrt(1 - ((t - .92) / .08) ** 2) : 1), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy);
      hand.set([p[0] + dx * t - dy / l * k * Math.cos(v), p[1] + dy * t + dx / l * k * Math.cos(v), k * Math.sin(v)], a);
    } else {
      const t = R(), v = TAU * R(), w = t < .32 ? .4 : mix(.4, .72, step01(.32, .77, t));
      hand.set([w * Math.cos(v) - .06, mix(-1.75, .36, t), .24 * Math.sin(v)], a);
    }
    const m = i % 20;
    if (m < 9) {
      const e = R() < .4; let x = R() * 2.4 - 1.2, z = R() * 2.4 - 1.2;
      if (e) R() < .5 ? x = Math.sign(x) * 1.2 : z = Math.sign(z) * 1.2;
      chip.set([x, e ? R() * .28 - .14 : .14, z], a);
    } else if (m < 13) {
      const g = .62; chip.set([Math.round(R() * 12) / 6 * g - g, .2, Math.round(R() * 12) / 6 * g - g], a);
    } else {
      const side = i % 4, k = (Math.floor(R() * 9) - 4) * .26, t = R() ** 1.6, o = 1.22 + t, b = t > .45 ? (k > 0 ? 1 : -1) * (t - .45) * Math.abs(k) : 0, p = [o, .02 - Math.min(t * 6, 1) * .12, k + b];
      chip.set([p, [-p[0], p[1], p[2]], [p[2], p[1], p[0]], [p[2], p[1], -p[0]]][side], a);
    }
    // trophy: base, stem, bowl, rim and two handles, turned like on a lathe
    {
      const v = TAU * R(), turn = (radius, y) => cup.set([radius * Math.cos(v), y, radius * Math.sin(v)], a);
      if (m < 9) { const t = R(); turn(mix(.17, .84, Math.sqrt(1 - (1 - t) ** 2)), mix(-.35, 1.2, t)); }
      else if (m < 11) turn(.84 + .05 * R(), 1.2 + .05 * R());
      else if (m < 13) { const t = R(); turn(.11 + .13 * Math.exp(-(((t - .5) / .12) ** 2)), mix(-1, -.35, t)); }
      else if (m < 16) { const t = R(); turn(t < .4 ? .66 * Math.sqrt(t / .4) : .66, t < .4 ? -1 : mix(-1.3, -1, (t - .4) / .6)); }
      else { const w = mix(-1.75, 1.45, R()), side = i % 2 ? 1 : -1, q = .055; cup.set([side * (.78 + .42 * Math.cos(w) + q * Math.cos(v)), .62 + .45 * Math.sin(w) + q * Math.sin(v), q * Math.sin(v * 2)], a); }
    }
    // map: coast line, land, and one column of heat for each city
    if (m < 9) { const e = land.edge[Math.floor(R() * land.edge.length)]; map.set([e[0] + (R() - .5) * .02, (R() - .5) * .12, e[1] + (R() - .5) * .02, 0], i * 4); }
    else if (m < 15) { const e = land.land[Math.floor(R() * land.land.length)]; map.set([e[0] + (R() - .5) * .05, .06, e[1] + (R() - .5) * .05, 0], i * 4); }
    else { const c = land.cities[i % land.cities.length], v = TAU * R(), r = .055 * Math.sqrt(R()); map.set([c[0] + r * Math.cos(v), .06 + R() * (c[2] - 28) * .16, c[1] + r * Math.sin(v), 1], i * 4); }
  }
  const g = new T.BufferGeometry();
  for (const [name, array, size] of [["position", new Float32Array(N * 3), 3], ["hand", hand, 3], ["chip", chip, 3], ["cup", cup, 3], ["land", map, 4], ["rnd", rnd, 4]]) g.setAttribute(name, new T.BufferAttribute(array, size));
  const u = { t: U.t, hit: U.hit, hot: U.hot, p: { value: 0 }, px: { value: 1 }, size: { value: .1 }, face: { value: new T.Matrix3() }, at: { value: [new V3(), new V3()] } };
  const material = new T.ShaderMaterial({
    uniforms: u, ...LIGHT_ONLY,
    vertexShader: `uniform float t,hit,p,px,size;uniform vec3 at[2];uniform mat3 face;attribute vec3 hand,chip,cup;attribute vec4 land,rnd;varying float a,w,red;${NOISE}
      mat3 ry(float v){float c=cos(v),s=sin(v);return mat3(c,0,-s,0,1,0,s,0,c);}
      mat3 rx(float v){float c=cos(v),s=sin(v);return mat3(1,0,0,0,c,s,0,-s,c);}
      float go(float n){return smoothstep(n+rnd.x*.45,n+.55+rnd.x*.45,p);} // each dot leaves in its own time
      void main(){
        vec3 o; // free: sparks round him, and the wave behind him
        if(rnd.x>.4){
          float X=rnd.y*7.-3.5,Z=-.35-rnd.w*2.3,O=smoothstep(-2.2,1.3,X);
          o=vec3(X,.36+(sin(X*2.4+t*.9)*.11+sin(Z*4.2-t*.7+X*1.1)*.075)*(.45+.55*O),Z);
          o+=(vec3(n1(o*1.7+t*.15),n1(o*1.7+7.+t*.13),n1(o*1.7+13.))-.42)*vec3(.9,1.5,.7)*(1.-O);
        }else{
          float g=rnd.x*15.7+t*(.18+.35*rnd.y),y=fract(rnd.z+t*(.012+.03*rnd.w)),r=.34+.62*rnd.w*rnd.w+.12*sin(y*9.+t);
          o=vec3(cos(g)*r,y*1.2,sin(g)*r);o+=(vec3(n1(o*3.+t*.2),n1(o*3.+7.),n1(o*3.+13.))-.5)*.25;
        }
        float A=go(0.),B=go(1.),C=go(2.),E=go(3.),D=go(4.);
        vec3 h=at[0]+face*(ry(sin(t*.5)*.45)*hand)*size;
        vec3 c=at[1]+face*(rx(.62)*ry(t*.3)*chip)*size*.8;
        vec3 l=at[0]+face*(rx(.86)*ry(sin(t*.4)*.3)*(land.xyz*vec3(1.,1.+.25*sin(t*2.+land.x*4.)*land.w,1.)))*size*1.45;
        vec3 k=at[1]+face*(rx(.16)*ry(t*.55)*cup)*size*.98;
        vec3 q=mix(mix(mix(mix(mix(o,h,A),c,B),l,C),k,E),o,D);
        float m=A*(1.-A)+B*(1.-B)+C*(1.-C)+E*(1.-E)+D*(1.-D);
        q+=(vec3(n1(q*4.+t*.4),n1(q*4.+5.),n1(q*4.+9.))-.5)*m*2.6;
        vec3 away=q-vec3(0.,${HEAD[1]},0.);q+=normalize(away+1e-4)*hit*(.12+.4*rnd.y)*exp(-dot(away,away)*.6);
        vec4 v=modelViewMatrix*vec4(q,1);gl_Position=projectionMatrix*v;
        float wavy=step(.4,rnd.x),free=1.-clamp(A*(1.-D),0.,1.);
        gl_PointSize=px*mix(5.5,mix(mix(4.5,6.5,wavy),mix(15.,11.,wavy),pow(rnd.w,6.)),free)/-v.z;
        a=mix(.62,mix(.2+.6*step(.72,rnd.z),1.,wavy),free)*mix(.5,1.,rnd.y);
        w=free*mix(1.,.62,wavy);red=land.w*C*(1.-E);
      }`,
    fragmentShader: `varying float a,w,red;uniform vec3 hot;
      void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;
        gl_FragColor=vec4(mix(mix(mix(hot,vec3(1),.72),hot*1.5,w),hot*1.6,red)*a*smoothstep(.5,.1,d),0.);}`
  });
  const points = new T.Points(g, material);
  points.frustumCulled = false;
  return { points, u };
}

// ---------- the portrait: a sheet in the scene, lit red from both sides
function portrait() {
  const reel = film(EYES), g = new T.PlaneGeometry(2.4, 2.6);
  g.translate(0, EYES - .95, 0);
  const u = { ...reel.u, t: U.t, uMe: U.me, hot: U.hot, glitch: U.glitch, on: { value: 1 }, gain: { value: 1 }, sweep: { value: new T.Vector2(1, 1) } };
  const m = new T.Mesh(g, new T.ShaderMaterial({
    uniforms: u, transparent: true, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: "varying vec2 w;void main(){w=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 w;uniform float t,glitch,on,uMe,gain;uniform vec2 sweep;uniform vec3 hot;${reel.glsl}${NOISE}
      void main(){
        // he forms out of small points of light: every point grows in its own time until they close into the picture
        float form=1.;
        if(uMe<1.){vec2 g=w/.005,id=floor(g);float r=h1(vec3(id,1.))*.62;form=smoothstep(r,r+.38,uMe);if(length(fract(g)-.5)>form*.76)discard;}
        float band=floor(w.y*28.+floor(t*18.)*3.7);
        vec2 p=w+vec2(glitch*(fract(sin(band*91.7)*4375.)-.5)*.2*step(.55,fract(sin(band*17.3)*913.)),0.);
        vec4 c=me(p,true);if(c.a<.02)discard;
        // how much empty space lies to each side: that is where the red lamps reach him
        float near=.005,wide=.015,L=2.-me(p-vec2(near,-.003),false).a-me(p-vec2(wide,-.008),false).a,R=2.-me(p+vec2(near,.003),false).a-me(p+vec2(wide,.008),false).a;
        c.rgb=min(c.rgb*gain,vec3(c.a))*on; // the film is darker than the pictures
        c.rgb+=c.a*hot*(L*sweep.x+R*sweep.y)*on*(.15+c.rgb*.2);
        float lit=dot(c.rgb,vec3(.3,.6,.1));c.rgb=mix(c.a*(hot*(.35+lit*2.4)+lit*lit*.8),c.rgb,form*form);
        gl_FragColor=c;
      }`
  }));
  m.renderOrder = -1; m.frustumCulled = false;
  return { m, u, reel };
}

// ---------- air
function smoke(count) {
  const g = new T.Group();
  for (let i = 0; i < count; i++) {
    const m = new T.Mesh(new T.PlaneGeometry(1.7, 1), new T.ShaderMaterial({
      uniforms: { t: U.t, s: { value: i * 7.3 } }, ...LIGHT_ONLY, vertexShader: PLANE,
      fragmentShader: `varying vec2 v;uniform float t,s;${NOISE}void main(){vec3 q=vec3(v*vec2(3.4,2.)+vec2(t*.09+s,s),t*.07);
        float f=n1(q)*.55+n1(q*2.1+n1(q)*1.6)*.3+n1(q*4.3)*.15;gl_FragColor=vec4(vec3(.107,.002,.006)*smoothstep(.38,.85,f)*smoothstep(.5,.08,length(v-.5)),0.);}`
    }));
    m.position.set(i % 2 ? .5 : -.6, .12 + i * .09, (i < 2 ? .42 : -.5) - i * .04);
    g.add(m);
  }
  return g;
}

// ---------- the lens: everything is drawn into a picture first, then bent, split and smeared
function makeLens(gl, samples) {
  // three.js skips colour handling for off-screen pictures unless they are marked like this
  const picture = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, colorSpace: T.SRGBColorSpace });
  picture.isXRRenderTarget = true;
  const u = { tex: { value: picture.texture }, t: U.t, wide: { value: 1 }, ring: { value: new T.Vector4(.5, .5, 9, 0) }, split: { value: 0 }, rush: { value: 0 }, tear: { value: 0 }, focus: { value: new T.Vector2(.5, .5) } };
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false, blending: T.NoBlending,
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 v;uniform sampler2D tex;uniform vec4 ring;uniform vec2 focus;uniform float t,wide,split,rush,tear;
      float h(float n){return fract(sin(n*127.1)*43758.5453);}
      vec4 look(vec2 p,vec2 off){vec4 c=texture2D(tex,p),a=texture2D(tex,p+off),b=texture2D(tex,p-off);return vec4(a.r,c.g,b.b,max(c.a,max(a.a,b.a)*.6));}
      void main(){
        vec2 p=v;float beat=floor(t*22.);
        // torn strips
        float row=floor(p.y*mix(9.,34.,h(beat))),torn=step(1.-tear*.5,h(row+beat*3.1));p.x+=torn*(h(row*1.7+beat)-.5)*.22*tear;
        // shock wave: a ring that bends the picture as it grows
        vec2 d=(p-ring.xy)*vec2(wide,1.);float l=length(d)+1e-4,w=exp(-pow((l-ring.z)/.075,2.))*ring.w;p-=d/l*vec2(1./wide,1.)*w*.075;
        vec2 out_=p-focus,off=out_*(split*.05+w*.09)+vec2(torn*tear*.02,0.);
        vec4 c=look(p,off);
        // speed: the picture streams away from the focus
        if(rush>.02){float j=h(dot(v,vec2(91.,37.)));for(int i=1;i<9;i++)c+=look(p-out_*rush*.34*(float(i)+j)/9.,off);c/=9.;}
        // glow from the smaller copies of the picture
        vec3 g=max(textureLod(tex,p,3.).rgb-.5,0.)*.28+max(textureLod(tex,p,4.5).rgb-.36,0.)*.36+max(textureLod(tex,p,6.).rgb-.22,0.)*.42;
        c.rgb+=g*(1.+rush)+vec3(1.,.12,.16)*w*.16*(1.-c.a*.4);
        gl_FragColor=c;
      }`
  }));
  quad.frustumCulled = false;
  const scene = new T.Scene(), cam = new T.Camera(); scene.add(quad);
  return {
    u, size: (w, h) => { picture.setSize(w, h); u.wide.value = w / h; },
    draw: (s, c) => { gl.setRenderTarget(picture); gl.clear(); gl.render(s, c); gl.setRenderTarget(null); gl.render(scene, cam); }
  };
}

// ---------- start
export async function start(canvas, { calm, shownAlready }) {
  const phone = innerWidth < 700;
  const gl = new T.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
  let cap = 2;
  const sharp = () => Math.min(Math.max(devicePixelRatio, phone ? 1 : 1.25), cap, Math.sqrt(3.4e6 / (innerWidth * innerHeight)));
  const me = portrait(), reel = me.reel;
  const home = reel.load("home"), [land] = await Promise.all([outline(), home.first]);
  await reel.decode(172);
  // the rest comes while the first screen is being looked at: first the pictures, then the long part of the film
  const starts = [104, 157, 190], pictures = SCENES.filter(s => s.still).map(s => s.still);
  const later = home.done.then(() => Promise.all(pictures.map(reel.picture))).then(() => reel.load("work").done).then(() => reel.pin(starts)).catch(() => {});
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, .03, 40);
  const dots = makeDots(phone ? 9000 : 18000, land);
  scene.add(me.m, dots.points, smoke(phone ? 2 : 4));

  // ----- what the page tells him
  let W = 1, H = 1, mx = 0, my = 0, mouse = false, hit = 0, jolt = 1, clicks = 0, speed = 0;
  const ring = { x: .5, y: .5, age: 9, power: 0 };
  const shock = (x, y, power) => Object.assign(ring, { x, y, power, age: 0 });
  let lens = calm ? null : makeLens(gl, 0);
  const size = () => {
    W = innerWidth; H = innerHeight; gl.setPixelRatio(sharp()); gl.setSize(W, H, false);
    lens?.size(gl.domElement.width, gl.domElement.height);
  };
  size(); addEventListener("resize", size);
  addEventListener("pointermove", e => { mouse ||= e.pointerType === "mouse"; mx = e.clientX / W * 2 - 1; my = e.clientY / H * 2 - 1; });
  addEventListener("pointerdown", e => {
    if (calm || e.target.closest("a,button,summary,details,form")) return;
    mx = e.clientX / W * 2 - 1; my = e.clientY / H * 2 - 1; hit = 1; jolt = .8;
    shock(e.clientX / W, 1 - e.clientY / H, 1.3);
    if (++clicks % 3 === 0) { shown = 0; played = 0; } // every third click: he forms again
  });
  const sections = SCENES.map(s => document.getElementById(s.id)), more = document.getElementById("more"), skills = document.getElementById("skills");
  const half = v => { const i = Math.min(LAST - 1, Math.floor(v)); return SCENES[i].fly && v - i > .5 ? i + 1 : i; };
  // Which scene, as a number: 1.5 is halfway from the second to the third. Long sections hold still until their last screen.
  const where = () => {
    const y = scrollY; let i = 0;
    while (i < sections.length - 1 && y >= sections[i + 1].offsetTop) i++;
    if (i === sections.length - 1) return i;
    return i + clamp((y - (sections[i + 1].offsetTop - H)) / H);
  };
  const covered = () => more.getBoundingClientRect().top <= 0 && skills.getBoundingClientRect().bottom >= H;

  const words = document.getElementById("rush"), lines = [...words.children];
  const title = document.getElementById("name"), letters = title.querySelector("h1"), light = document.getElementById("light"), floor = document.getElementById("floor");
  const tmp = new V3(), dir = new V3();
  const place = (out, x, y, distance) => {
    tmp.set(x, y, .5).unproject(cam); dir.copy(tmp).sub(cam.position).normalize(); cam.getWorldDirection(tmp);
    out.copy(cam.position).addScaledVector(dir, distance / dir.dot(tmp));
  };

  let time = 0, p = where(), born = 0, shown = 0, act = -1, played = 0, frame_ = 130, standIn = false, swap = 1, sx = 0, sy = 0, scene_ = Math.round(p), dive = 0, diveTo = 0, passed = half(p);

  // Which frame of the film belongs to this place on the page
  const pick = (n, stay) => {
    if (SCENES[n].still) return SCENES[n].still;
    const [a, b] = SCENES[n].film, y = scrollY, top = sections[n].offsetTop, sway = 1.6 * Math.sin((played - 1.85) * 1.1);
    if (n === 0) { // the laptop breaks up and he turns to you; later he looks where the pointer goes
      if (calm) return b;
      if (played < .3 && !reel.has(169)) played = 2; // slow connection: no entrance, he simply stands there
      if (played < 1.85) return Math.min(b - 1, a + played * 23);
      return mix(b + sway, 153, mouse && reel.has(169) ? step01(.15, .85, sx) : 0);
    }
    if (n === 1) return mix(a, b, clamp((y - top + H * .25) / (sections[2].offsetTop - top + H * .25)));
    if (n === 2) return mix(a, W < 700 ? 178 : b, stay);
    return mix(a, W < 700 ? Math.min(b, 206) : b, clamp((y - top + H * .55) / (H * 1.05)));
  };

  function frame(d) {
    if (!calm) time += d;
    U.t.value = time;
    const k = calm ? 1 : 1 - Math.exp(-d * 6);
    p += (where() - p) * k; sx += (mx * (calm ? 0 : 1) - sx) * k; sy += (my * (calm ? 0 : 1) - sy) * k;
    hit *= Math.exp(-d * 3.2); jolt *= Math.exp(-d * 5);
    dive += (diveTo - dive) * (1 - Math.exp(-d * (diveTo ? 9 : 6)));
    if (Math.round(p) !== scene_) { scene_ = Math.round(p); jolt = Math.max(jolt, .55); }
    born = calm ? 1 : Math.min(1, born + d / 1.1);

    title.style.transform = `translateY(${(-p * 34).toFixed(2)}vh) scale(${(1 + p * .12 + dive * .5).toFixed(3)})`;
    title.style.opacity = (clamp(1 - p * 1.5) * (1 - dive)).toFixed(3);
    letters.style.transform = `translate(${(-sx * 14).toFixed(1)}px,${(-sy * 8).toFixed(1)}px)`;
    if (covered() && dive < .01) return;

    // Between projects he breaks up into light, the next name storms past, and he forms again
    const small = W < 700, i = Math.min(LAST - 1, Math.floor(p)), raw = p - i, f = ease(raw), travels = SCENES[i].fly && !calm;
    const gone = travels ? 1 - step01(.12, .8, Math.abs(raw - .5) * 2) : 0;
    if (!calm) {
      if (half(p) !== passed) { passed = half(p); if (travels) shock(.5, .55, 1.5); }
      const name = travels && gone > .01 ? sections[i + 1].dataset.word : "";
      if (name && lines[0].dataset.word !== name) for (const l of lines) { l.dataset.word = name; l.textContent = `${name} ${name} ${name}`; }
      words.style.opacity = (gone * (1 - dive)).toFixed(3);
      if (name) lines.forEach(l => l.style.transform = `translateX(${(24 - raw * 128).toFixed(2)}vw) skewX(-12deg)`);
    }
    U.hit.value = hit; U.glitch.value = calm ? 0 : Math.min(1.2, jolt * jolt + dive * .5) * .8;

    // which part of the film, and how much of him is there
    const dial = sections[2], stay = clamp((scrollY - dial.offsetTop) / Math.max(1, dial.offsetHeight - H));
    const n = i === LAST - 1 ? LAST : i >= WINS ? WINS : raw > .5 ? i + 1 : i;
    if (n !== act) { if (act < 0 || !(act + n === 3 && act * n === 2)) frame_ = NaN; act = n; played = 0; }
    let want = SCENES[i].fly ? (calm ? 1 : raw < .5 ? 1 - step01(.06, .4, raw) : step01(.6, .94, raw)) : i === LAST - 1 ? step01(.45, .97, raw) : 1;
    if (born > .35) shown = Math.min(1, shown + d / 1.25);
    if (want > .1 || calm) played += d;
    const goal = pick(n, stay), missing = !reel.has(typeof goal === "string" ? goal : Math.round(goal));
    // slow connection: a picture that is already here stands in, and he changes over when the right frames arrive
    if (missing !== standIn) { swap -= d * 2.5; if (swap <= 0 || want < .05 || calm) { swap = Math.min(swap, want < .05 || calm ? 1 : 0); standIn = missing; frame_ = NaN; } } else swap = Math.min(1, swap + d * 2.5);
    const to = standIn ? 172 : goal;
    frame_ = calm || typeof to === "string" || typeof frame_ === "string" || Number.isNaN(frame_) || (n === 0 && played < 1.85) ? to : frame_ + (to - frame_) * (1 - Math.exp(-d * (n ? 9 : 5)));
    const there = reel.show(frame_); me.u.gain.value = typeof frame_ === "string" ? 1 : 1.22;
    U.me.value = calm ? +(want > .5) : Math.min(want, 1 - dive * .9) * ease(shown) * ease(clamp(swap));
    me.m.visible = there && U.me.value > .001;

    // camera
    const far = SCENES[2].far, seat = v => v === 2 ? SCENES[2].view.map((e, j) => mix(e, far[j], ease(stay))) : SCENES[v].view, from = seat(i), next = seat(i + 1);
    let [az, h, y, x] = from.map((v, j) => mix(v, next[j], f));
    // on Home the film pulls back as he turns; the camera does the same, so he is never enlarged more than the film allows
    if (!small && i === 0) { const near = 1 - step01(134, 170, standIn ? 172 : frame_); h = mix(h, 1.32, near * (1 - f)); y = mix(y, .66, near * (1 - f)); }
    if (!small && W / H < 1.5) { const grow = h * (1.5 / (W / H) - 1); h += grow; y += grow / 2; } // squarer window: step back so the name stays readable
    if (small) { const a = SCENES[i].phone || [1.3, 0], b = SCENES[i + 1].phone || [1.3, 0]; h = mix(a[0], b[0], f); x = mix(a[1], b[1], f); }
    else if (p > LAST - 1) y = mix(y, .935 - h / 2, clamp(p - LAST + 1)); // the close-up: his hair stays just below the top of the screen
    h *= Math.pow(.5, dive); y = mix(y, mix(y, EYES, .6), dive); x *= 1 - dive;
    light.style.setProperty("--x", `${(50 + x * 36).toFixed(1)}%`);
    floor.style.opacity = small ? 1 : (1 - .75 * step01(1.6, 2.6, h)).toFixed(2);
    const D = h / 2 / Math.tan(FOV * Math.PI / 360), el = .02 + sy * .03 * (1 - dive);
    me.m.rotation.y = az + sx * .1; me.m.scale.setScalar(typeof frame_ === "string" && !calm ? 1.012 + .012 * Math.sin(time * .45) : 1); // a still picture breathes a little
    az += sx * .07;
    cam.position.set(Math.sin(az) * D * Math.cos(el), y + D * Math.sin(el), Math.cos(az) * D * Math.cos(el));
    cam.lookAt(0, y, 0); cam.aspect = W / H;
    const up = small ? (.5 - mix(.34, .15, ease(clamp(p))) - (EYES - y) / h) * (1 - dive) : 0;
    cam.setViewOffset(W, H, -x * W / 2, up * H, W, H); cam.updateMatrixWorld(); cam.updateProjectionMatrix();

    // light: flickers on, sweeps slowly, flares on a click
    const on = born < 1 ? (Math.sin(born * 70) > -.35 + born ? .25 : 1) * born : 1, tucked = small ? clamp((scrollY - sections[LAST].offsetTop) / H * 3.5) : 0;
    me.u.on.value = on * mix(1, .2, tucked); // on phones the form scrolls over him
    me.u.sweep.value.set(1.15 + .4 * Math.sin(time * .5) + hit, 1.15 + .4 * Math.sin(time * .43 + 1) + hit);

    // the dots stand in front of him, beside the words
    const front = D * .72, u = dots.u;
    place(u.at.value[0], small ? 0 : .12, small ? .3 : 0, front); place(u.at.value[1], small ? 0 : -.2, small ? .3 : 0, front);
    u.face.value.setFromMatrix4(cam.matrixWorld); u.p.value = Math.max(0, p - 2); // the projects start after About and the dial
    u.size.value = front * Math.tan(FOV * Math.PI / 360) * 2 * (small ? .078 : .13 * Math.min(1, W / H / 1.5));
    u.px.value = gl.getPixelRatio() * H / 760 * D / 2.4 * (small ? .8 : Math.min(1, W / H / 1.5));
    if (!lens) return gl.render(scene, cam);
    const l = lens.u; ring.age += d * 1.5; ring.power *= Math.exp(-d * 1.9);
    l.ring.value.set(ring.x, ring.y, ring.age, ring.power);
    speed += (Math.min(1, Math.abs(where() - p) * 1.4) - speed) * (1 - Math.exp(-d * 9));
    l.split.value = hit * .7 + dive * 1.4 + gone * .5 + speed * .22 * (travels ? 1 : .2) + (1 - born) * .8;
    l.rush.value = Math.min(1, dive * 1.1 + gone * speed * 1.2);
    l.tear.value = Math.min(1, jolt * jolt * .9);
    l.focus.value.set(.5 + x * .5, small ? .8 : .58);
    lens.draw(scene, cam);
  }

  // a slow device gets a lighter picture
  let late = 0, count = 0, level = 0;
  const pace = d => {
    if (document.hidden || !document.hasFocus() || born < 1 || level > 3) return; // browsers slow down pages nobody is using
    count++; if (d > .03) late++;
    if (count < 60) return;
    if (late > 30) { cap = [1.4, 1.1, .9, .75][level++]; if (level === 4) lens = null; size(); }
    late = count = 0;
  };
  let last = performance.now();
  const loop = t => {
    const d = Math.min((t - last) / 1000, .05); last = t;
    if (!document.hidden && !api.hold) { pace(d); frame(d); }
    requestAnimationFrame(loop);
  };
  const api = {
    hidden: covered,
    dive: v => { diveTo = v; if (v) jolt = 1; },
    arrive: () => { p = where(); scene_ = Math.round(p); dive = 1; jolt = 1; shown = 0; act = -1; frame_ = NaN; passed = half(p); shock(.5, .55, 1.3); },
    at: () => String(typeof frame_ === "number" ? Math.round(frame_) : frame_), me: () => U.me.value, later, skip: () => { born = shown = 1; act = 0; played = 3; frame_ = NaN; },
    frame, hold: false, finish: () => gl.getContext().finish()
  };
  if (shownAlready()) api.skip(); // the still picture is already being looked at: take over without a show
  window.portrait3d = api;
  requestAnimationFrame(loop);
  return api;
}
