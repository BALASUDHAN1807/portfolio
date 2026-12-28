// The stage: the moving 3D portrait of Balasudhan, and the hooded character who takes over when he works.
// The character is an original sculpt. One burning edge decides, dot by dot, which of the two you see.
import * as T from "./vendor/three.module.min.js";
import { film } from "./me.js";

const V3 = T.Vector3, TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t * t * (3 - 2 * t);
const step01 = (a, b, x) => ease(clamp((x - a) / (b - a)));

const HOT = "#FF1631", HEAD = [0, .575, 0], EYES = HEAD[1] + .175, FOV = 28;
// One entry for each section: camera turn, picture height (m), its middle (m), place across the screen (-1..1).
// fly: he burns away and flies to the next section. me: the portrait is showing. phone: height and place on small screens.
const SCENES = [
  { id: "top", view: [0, 1.3, .65, -.17], fly: true, me: 1 },
  { id: "about", view: [0, 1.25, .72, -.66], me: 1, phone: [1.6, -.5] },
  { id: "journey", view: [0, 1.25, .72, -.6], far: [0, 2.75, -.3, -.5], fly: true, me: 1, phone: [1.4, 0] },
  { id: "echogesture", view: [-.62, 1.12, .55, .56], fly: true },
  { id: "wafersense", view: [.66, 1.12, .55, -.56], fly: true },
  { id: "climatepred", view: [-.55, 1.12, .55, .56], fly: true },
  { id: "wins", view: [.6, 1.12, .55, -.56] },
  { id: "more", view: [0, 1.5, .6, 0] },
  { id: "skills", view: [0, 1.5, .6, 0] },
  { id: "contact", view: [0, .42, .66, .5], me: 1, phone: [.8, 0] }
];
const LAST = SCENES.length - 1;
const PAINT = { hood: ["#34323a", .86], body: ["#34323a", .86], hand: ["#0c0c0e", .42], cords: ["#E3122D", .6], phones: ["#26262b", .3, .9] };

// Shared by every shader
const U = { t: { value: 0 }, body: { value: 0 }, hit: { value: 0 }, glitch: { value: 0 }, hot: { value: new T.Color(HOT) }, mode: { value: new T.Vector4(1, 0, 0, 0) }, win: { value: 0 }, open: { value: 1 }, tilt: { value: .23 }, me: { value: 0 }, hole: { value: new T.Vector3(0, 0, 0) }, tall: { value: 1 } };
// Adds light without covering the name behind the canvas
const LIGHT_ONLY = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
const PLANE = "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1);}";
const NOISE = `
float h1(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n1(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

// Who is seen at this dot of the screen? Above 0 the character, below 0 the photo, near 0 the burning edge.
const SIDE = `
uniform float uMe,uTall;uniform vec3 uHole;
float side(float t){
  if(uMe<=0.)return 9.;
  vec2 q=gl_FragCoord.xy/uTall;float n=(n1(vec3(q*9.,t*.35))-.5)*.16+(n1(vec3(q*34.,t*.8))-.5)*.05;
  float front=uMe>=1.?-9.:q.y+n-mix(-.12,1.12,uMe),hole=uHole.z>.001?uHole.z-length(q-uHole.xy)+n*uHole.z*2.4:-9.;
  return max(front,hole);
}`;

// ---------- cloth and visor
const VISOR = `
if(vP.z>.0){
  vec2 c=vec2(.0024),id=(floor(vP.xy/c)+.5)*c,f=fract(vP.xy/c)-.5;float led=smoothstep(.46,.3,length(f));
  float far=smoothstep(.22,.5,fwidth(vP.x)/c.x);led=mix(led,.8,far);id=mix(id,vP.xy,far); // too small for single lamps: solid light
  // eyes
  vec2 q=vec2(abs(id.x)-.036,id.y-.178);float a=uTilt;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
  float eye=step(abs(q.x),.0255)*step(abs(q.y),.0064*uOpen)*step(-.0255+max(q.y+.005,0.)*2.,q.x);
  // EchoGesture: a signal
  float wy=id.y-.172-.024*sin(id.x*85.+uT*6.)*sin(id.x*31.-uT*2.3)*smoothstep(.075,.02,abs(id.x));
  float wave=smoothstep(.0052,.0026,abs(wy))*step(abs(id.x),.07);
  // WaferSense: a target
  vec2 k=abs(vec2(id.x,id.y-.172));float box=max(k.x,k.y);
  float scan=step(abs(box-.034),.0026)*step(.017,min(k.x,k.y))+step(abs(id.y-.172-.028*sin(uT*2.6)),.0018)*step(k.x,.028)*.8;
  // ClimatePred: six cities, six bars
  float n=floor((id.x+.066)/.022),fx=fract((id.x+.066)/.022);
  float bars=step(abs(id.x),.0655)*step(.2,fx)*step(fx,.8)*step(.142,id.y)*step(id.y,.158+.022*(1.+sin(n*2.1+uT*1.6)));
  // the award: a star
  vec2 z=id-vec2(0.,.172);float an=mod(atan(z.x,z.y)+.6283,1.2566)-.6283,star=step(length(z)*cos(an)+abs(length(z)*sin(an))*1.376,.026+.002*sin(uT*3.));
  float on=clamp(star*uWin+eye*uMode.x+wave*uMode.y+scan*uMode.z+bars*uMode.w,0.,1.);
  outgoingLight+=mix(uHot,vec3(1),.42)*led*on*(3.2+5.*uHit)+uHot*on*.7+uHot*led*.012;
}`;
function material(color, roughness, metalness, visor, grain, env) {
  const m = new T.MeshStandardMaterial({ color, roughness, metalness, vertexColors: true, envMapIntensity: env });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uT: U.t, uBody: U.body, uG: U.glitch, uHot: U.hot, uMode: U.mode, uWin: U.win, uOpen: U.open, uTilt: U.tilt, uHit: U.hit, uMe: U.me, uHole: U.hole, uTall: U.tall });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uT,uG;varying vec3 vP;varying float vY;")
      .replace("#include <begin_vertex>", `vec3 transformed=position;vP=position;
        transformed+=normal*.0035*sin(uT*1.7)*smoothstep(.25,.0,abs(fract(position.y)-.42)); // breathing
        float band=floor(position.y*26.+floor(uT*18.)*3.7);
        transformed.x+=uG*(fract(sin(band*91.7)*4375.)-.5)*.16*step(.55,fract(sin(band*17.3)*913.)); // glitch`)
      .replace("#include <project_vertex>", "#include <project_vertex>\nvY=(modelMatrix*vec4(transformed,1.)).y;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform float uT,uBody,uWin,uOpen,uTilt,uHit;uniform vec3 uHot;uniform vec4 uMode;varying vec3 vP;varying float vY;${NOISE}${SIDE}`)
      // The body burns away from the top and grows back from the floor. The visor always stays.
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\nfloat edge=1.,who=side(uT);if(who<0.)discard;
        ${visor ? "" : "edge=uBody*1.3-.1-vY+(n1(vP*38.)-.5)*.13;if(edge<0.)discard;"}`)
      .replace("#include <normal_fragment_maps>", grain ? `#include <normal_fragment_maps>
        normal=normalize(normal+(vec3(n1(vP*230.),n1(vP*230.+9.),n1(vP*230.+17.))-.5)*${grain.toFixed(2)});` : "#include <normal_fragment_maps>")
      .replace("#include <opaque_fragment>", `outgoingLight*=mix(.25,1.,vColor.r);
        outgoingLight+=(uHot*5.+vec3(1.2,.5,.2))*smoothstep(.045,.0,edge)*step(uBody,.999);
        outgoingLight+=(uHot*4.+vec3(1.,.4,.15))*smoothstep(.016,.0,who);
        ${visor ? VISOR : ""}
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `${visor}${grain}`;
  return m;
}

// ---------- files
async function sculpt() {
  const zip = await fetch(new URL("assets/character.bin", import.meta.url));
  if (!zip.ok) throw `character file: ${zip.status}`;
  const b = await new Response(zip.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const n = new Uint32Array(b, 0, 1)[0], out = {};
  for (const d of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))) {
    let p = 4 + n + d.o;
    const q = new Uint16Array(b.slice(p, p += d.v * 8)), N = new Int8Array(b.slice(p, p += d.v * 4)), I = new Uint16Array(b.slice(p, p + d.t * 2));
    const pos = new Float32Array(d.v * 3), nor = new Float32Array(d.v * 3), shade = new Float32Array(d.v * 3);
    for (let i = 0; i < d.v; i++) for (let k = 0; k < 3; k++) {
      pos[i * 3 + k] = q[i * 4 + k] / 65535 * d.s + d.lo[k];
      nor[i * 3 + k] = N[i * 4 + k] / 127;
      shade[i * 3 + k] = N[i * 4 + 3] / 127;
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.BufferAttribute(nor, 3));
    g.setAttribute("color", new T.BufferAttribute(shade, 3));
    g.setIndex(new T.BufferAttribute(I, 1));
    out[d.n] = g;
  }
  return out;
}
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

// ---------- the portrait: a sheet in the scene, lit red from both sides like the character
function portrait() {
  const reel = film(EYES), g = new T.PlaneGeometry(2.4, 2.6, 1, 1);
  g.translate(0, EYES - .95, 0);
  const u = { ...reel.u, t: U.t, uMe: U.me, uHole: U.hole, uTall: U.tall, hot: U.hot, glitch: U.glitch, on: { value: 1 }, sweep: { value: new T.Vector2(1, 1) } };
  const m = new T.Mesh(g, new T.ShaderMaterial({
    uniforms: u, transparent: true, premultipliedAlpha: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    vertexShader: "varying vec2 w;void main(){w=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 w;uniform float t,glitch,on;uniform vec2 sweep;uniform vec3 hot;${reel.glsl}${NOISE}${SIDE}
      void main(){
        float who=side(t);if(who>0.)discard;
        float band=floor(w.y*28.+floor(t*18.)*3.7);
        vec2 p=w+vec2(glitch*(fract(sin(band*91.7)*4375.)-.5)*.2*step(.55,fract(sin(band*17.3)*913.)),0.);
        vec4 c=me(p);if(c.a<.02)discard;
        // how much empty space lies to each side: that is where the red lamps reach him
        float near=.005,wide=.015,L=2.-me(p-vec2(near,-.003)).a-me(p-vec2(wide,-.008)).a,R=2.-me(p+vec2(near,.003)).a-me(p+vec2(wide,.008)).a;
        c.rgb=min(c.rgb*1.12,vec3(c.a))*on;
        c.rgb+=c.a*hot*(L*sweep.x+R*sweep.y)*on*(.17+c.rgb*.3);
        c.rgb+=c.a*(hot*2.2+vec3(.6,.25,.1))*smoothstep(-.02,0.,who);
        gl_FragColor=c;
      }`
  }));
  m.renderOrder = -1; m.frustumCulled = false;
  return { m, u, reel };
}

// ---------- light and air
function studio(gl) {
  const s = new T.Scene(); s.background = new T.Color("#020203");
  const lamp = (x, y, z, w, h, c, power) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(power), side: 2 }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  lamp(-7, 2, 2, 1.1, 9, "#FF1A33", 9); lamp(7, 2, 1, 1.1, 9, "#FF3A2A", 9); lamp(0, 7, 3, 5, 1.4, "#fff", 2); lamp(-3, 4, 7, .5, 4, "#fff", 1.4);
  return new T.PMREMGenerator(gl).fromScene(s, .02).texture;
}
const glowMaterial = () => new T.ShaderMaterial({
  uniforms: { c: U.hot, k: { value: .3 } }, ...LIGHT_ONLY, vertexShader: PLANE,
  fragmentShader: "varying vec2 v;uniform vec3 c;uniform float k;void main(){float d=length(v*2.-1.);gl_FragColor=vec4(c*k*(exp(-d*d*9.)-exp(-9.))*step(d,1.),0.);}"
});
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
export async function start(canvas, { calm }) {
  const phone = innerWidth < 700;
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  const sharp = cap => Math.min(devicePixelRatio, cap, Math.sqrt(1.5e6 / (innerWidth * innerHeight))); // never more than 1.5 million dots
  let cap = phone ? 1.4 : 1.6;
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.shadowMap.enabled = !phone; gl.shadowMap.type = T.PCFSoftShadowMap;

  const me = portrait(), reel = me.reel;
  const [shapes, land] = await Promise.all([sculpt(), outline(), reel.load("me-home")]);
  await reel.decode(130);
  const later = reel.load("me-work").then(() => reel.load("me-close")).then(() => Promise.all([14, 15, 16, 17, 18, 104, 105, 106, 107].map(reel.decode))).catch(() => {}); // the rest comes while the first screen is being looked at
  const scene = new T.Scene(), body = new T.Group(), head = new T.Group(), cam = new T.PerspectiveCamera(FOV, 1, .03, 40);
  scene.environment = studio(gl);
  scene.add(body, me.m); body.add(head); head.position.set(...HEAD); head.rotation.order = "YXZ";
  for (const n in shapes) {
    const visor = n === "mask", [color, rough, metal = 0] = visor ? ["#050506", .13] : PAINT[n];
    const m = new T.Mesh(shapes[n], material(color, rough, metal, visor, visor || metal ? 0 : .3, visor ? .7 : metal ? 1 : n === "hand" ? .6 : .3));
    m.castShadow = m.receiveShadow = !visor; m.frustumCulled = false;
    (n === "hood" || visor ? head : body).add(m);
    if (n === "phones") m.position.set(HEAD[0], HEAD[1] - .018, HEAD[2]);
  }
  const lamp = (color, power, x, y, z) => {
    const l = new T.DirectionalLight(color, power);
    l.position.set(x, y, z); l.target.position.y = .46; l.userData.power = power; scene.add(l, l.target); return l;
  };
  const lamps = [lamp("#FF1A33", 13, -2.4, 1.5, -1.15), lamp("#FF3A2A", 12, 2.4, 1.3, -1.05), lamp("#ffd9d2", 2.6, -1.1, 2.3, 2.4)];
  if (!phone) {
    const l = lamps[2]; l.castShadow = true; l.shadow.mapSize.set(1024, 1024);
    Object.assign(l.shadow.camera, { left: -1.1, right: 1.1, top: 1.2, bottom: -1.3, near: .5, far: 7 });
    l.shadow.normalBias = .012; l.shadow.bias = -.0006;
  }
  const eyeLight = new T.PointLight(HOT, .055, .7); eyeLight.position.set(0, .17, .19);
  const glow = new T.Mesh(new T.PlaneGeometry(.5, .26), glowMaterial()); glow.position.set(0, .178, .15);
  head.add(eyeLight, glow);
  const torch = new T.PointLight("#ffb7ab", 0, 0, 2); scene.add(torch);
  let speed = 0, moved = false, over = false;
  const dots = makeDots(phone ? 9000 : 18000, land);
  scene.add(dots.points, smoke(phone ? 2 : 4));

  // ----- what the page tells him
  let W = 1, H = 1, mx = 0, my = 0, near_ = 0, burst = 0, bx = 0, by = 0, real = 0, hit = 0, jolt = 1, clicks = 0;
  const ring = { x: .5, y: .5, age: 9, power: 0 };
  const shock = (x, y, power) => Object.assign(ring, { x, y, power, age: 0 });
  let lens = calm ? null : makeLens(gl, phone ? 2 : 4);
  const size = () => {
    W = innerWidth; H = innerHeight; gl.setPixelRatio(sharp(cap)); gl.setSize(W, H, false);
    lens?.size(gl.domElement.width, gl.domElement.height);
  };
  size(); addEventListener("resize", size);
  addEventListener("pointermove", e => { moved ||= e.pointerType === "mouse"; over = e.pointerType === "mouse" && !e.target.closest?.("a,button,summary,details,form"); mx = e.clientX / W * 2 - 1; my = e.clientY / H * 2 - 1; });
  addEventListener("pointerdown", e => {
    if (calm || e.target.closest("a,button,summary,details")) return;
    mx = e.clientX / W * 2 - 1; my = e.clientY / H * 2 - 1; hit = 1; jolt = 1; burst = 1; bx = mx; by = my;
    shock(e.clientX / W, 1 - e.clientY / H, 1.3);
    if (++clicks % 3 === 0 && real < .5) { born = 0; wake = false; } // every third click breaks him apart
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

  let time = 0, p = where(), born = 0, shown = 0, seen = false, az_ = 0, act = 0, played = 0, film_ = 130, arrived = 1, sx = 0, sy = 0, yaw = 0, pitch = 0, blink = 0, scene_ = Math.round(p), dive = 0, diveTo = 0, wake = false, passed = 0;
  function frame(d) {
    if (!calm) time += d;
    U.t.value = time;
    const k = calm ? 1 : 1 - Math.exp(-d * 6);
    p += (where() - p) * k; sx += (mx * (calm ? 0 : 1) - sx) * k; sy += (my * (calm ? 0 : 1) - sy) * k;
    hit *= Math.exp(-d * 3.2); jolt *= Math.exp(-d * 5);
    dive += (diveTo - dive) * (1 - Math.exp(-d * (diveTo ? 9 : 6)));
    if (Math.round(p) !== scene_) { scene_ = Math.round(p); jolt = Math.max(jolt, .8); }
    born = calm ? 1 : Math.min(1, born + d / 1.7);

    title.style.transform = `translateY(${(-p * 34).toFixed(2)}vh) scale(${(1 + p * .12 + dive * .8).toFixed(3)})`;
    title.style.opacity = (clamp(1 - p * 1.5) * (1 - dive)).toFixed(3);
    letters.style.transform = `translate(${(-sx * 14).toFixed(1)}px,${(-sy * 8).toFixed(1)}px)`;
    if (covered() && dive < .01) { reel.warm(14); return; }


    // Between projects his body burns away, the visor flies across alone, and he grows back
    const small = W < 700, i = Math.min(SCENES.length - 2, Math.floor(p)), raw = p - i, f = ease(raw), travels = SCENES[i].fly && !calm;
    const gone = travels ? 1 - step01(.12, .8, Math.abs(raw - .5) * 2) : 0;
    if (!calm) {
      if (born > .42 && !wake) { wake = true; shock(.5 - .085 * (p < .5 && W >= 700), .6, 1.2); }
      if (half(p) !== passed) { passed = half(p); if (travels) shock(.5, .55, 1.5); } // he forms again: another wave
      // the next project's name storms past behind the visor
      const name = travels && gone > .01 ? sections[i + 1].dataset.word : "";
      if (name && lines[0].dataset.word !== name) for (const l of lines) { l.dataset.word = name; l.textContent = `${name} ${name} ${name}`; }
      words.style.opacity = (gone * (1 - dive)).toFixed(3);
      if (name) lines.forEach(l => l.style.transform = `translateX(${(24 - raw * 128).toFixed(2)}vw) skewX(-12deg)`);
    }
    U.body.value = Math.min(step01(.25, 1, born), i === 2 && raw < .5 && !calm ? 0 : 1 - gone); // after the dial only the visor flies off
    // the portrait: it burns in after the character has formed, and the hood comes back for the flights and the work
    const leave = SCENES[i].me ? 1 - step01(.02, .2, raw) : 0, come = SCENES[i + 1].me ? step01(i + 1 === LAST ? .5 : .8, .98, raw) : 0;
    const want = SCENES[i].me && SCENES[i + 1].me && !travels ? 1 : Math.max(leave, come);
    if (born >= 1) shown = Math.min(1, shown + d / (seen ? .7 : 1.5)); if (shown === 1) seen = true;
    real = calm ? +(want > .5) : want * ease(shown); U.me.value = dive > .3 ? Math.min(real, 1 - dive) : real; U.tall.value = gl.domElement.height;
    me.m.rotation.y = az_ + sx * .1;
    // which frame of the film: played on Home and at Contact, moved by the scroll wheel in between
    const about = sections[1], dial = sections[2], room = Math.max(1, dial.offsetHeight - H), stay = clamp((scrollY - dial.offsetTop) / room);
    const part = p < .5 ? 0 : p < 2.6 ? 1 : 2;
    if (part !== act) { act = part; played = 0; }
    if (part === 0) reel.warm(104); if (part === 1 && p < 1.6) reel.warm(130);
    if (real > .1 || calm) played += d;
    let goal;
    if (part === 0) goal = calm ? 172 : played < 1.85 ? Math.min(171, 130 + played * 23) : 172 + 1.6 * Math.sin((played - 1.85) * 1.1);
    else if (part === 1) goal = scrollY < dial.offsetTop ? mix(104, 142, clamp((scrollY - about.offsetTop + H * .25) / (dial.offsetTop - about.offsetTop + H * .25))) : mix(142, W < 700 ? 178 : 238, stay);
    else goal = calm ? 52 : Math.min(52, 14 + Math.max(0, played - .35) * 20);
    film_ = calm || part !== 1 || Math.abs(goal - film_) > 60 ? goal : film_ + (goal - film_) * (1 - Math.exp(-d * 9));
    arrived += ((reel.has(Math.round(film_)) ? 1 : 0) - arrived) * (calm ? 1 : 1 - Math.exp(-d * 4)); // slow connection: the character stands in until the frames are here
    if (arrived < .99) U.me.value *= arrived;
    me.m.visible = reel.show(film_) && U.me.value > 0;
    // a hole that follows the pointer: the character looks out of it
    burst *= Math.exp(-d * 1.5); near_ += ((over && moved && real > .9 ? 1 : 0) - near_) * k;
    const wide_ = Math.max(near_ * .15, burst > .02 ? .95 * Math.sin(Math.min(1, burst * 1.15) * Math.PI) ** .7 : 0), blend = burst > .05 ? Math.min(1, burst * 2) : 0;
    U.hole.value.set((mix(sx, bx, blend) + 1) / 2 * W / H, (1 - mix(sy, by, blend)) / 2, calm ? 0 : wide_ * step01(.85, 1, real));
    U.hit.value = hit; U.glitch.value = calm ? 0 : Math.min(1.2, jolt * jolt + dive * .5 + gone * .1) * .8;

    // camera
    const far = SCENES[2].far, seat = n => n === 2 ? SCENES[2].view.map((v, j) => mix(v, far[j], ease(stay))) : SCENES[n].view, from = seat(i), to = seat(i + 1);
    let [az, h, y, x] = from.map((v, j) => mix(v, to[j], f));
    if (!small && W / H < 1.5) { const grow = h * (1.5 / (W / H) - 1); h += grow; y += grow / 2; } // squarer window: step back so the name stays readable
    if (small) { const a = SCENES[i].phone || [1.3, 0], b = SCENES[i + 1].phone || [1.3, 0]; h = mix(a[0], b[0], f); x = mix(a[1], b[1], f); }
    else if (p > LAST - 1) y = mix(y, .872 - h / 2, clamp(p - LAST + 1)); // the close-up: his hair meets the top of the screen
    U.hole.value.z *= (1 - step01(1.45, 1.9, h)) * step01(.6, .95, small ? 1 : h); // not in the close-up, not from far away
    h *= Math.pow(.17 / h, dive); y = mix(y, EYES, dive); x *= 1 - dive;
    light.style.setProperty("--x", `${(50 + x * 36).toFixed(1)}%`);
    floor.style.opacity = small ? 1 : (1 - .75 * step01(1.6, 2.6, h)).toFixed(2);
    const D = h / 2 / Math.tan(FOV * Math.PI / 360) + dive * .1, el = .02 + sy * .03 * (1 - dive);
    az_ = az; az += sx * .07;
    cam.position.set(Math.sin(az) * D * Math.cos(el), y + D * Math.sin(el), Math.cos(az) * D * Math.cos(el));
    cam.lookAt(0, y, 0); cam.aspect = W / H;
    const up = small ? (.5 - mix(.34, .15, ease(clamp(p))) - (EYES - y) / h) * (1 - dive) : 0;
    cam.setViewOffset(W, H, -x * W / 2, up * H, W, H); cam.updateMatrixWorld(); cam.updateProjectionMatrix();

    // he watches the pointer; the lone visor spins once as it flies
    const look = az + sx * .75 * (1 - dive), idle = Math.abs(sx) < .02 ? .12 * Math.sin(time * .5) * Math.sin(time * .23) : 0, limit = mix(.75, 1.2, dive);
    body.rotation.y = sx * .06 + .012 * Math.sin(time * .6);
    yaw += (clamp(look + idle - body.rotation.y, -limit, limit) - yaw) * (calm ? 1 : 1 - Math.exp(-d * (5 + dive * 20)));
    pitch += (((sy * .3 - .05) * (1 - dive) + hit * .28 * Math.sin(hit * 9)) - pitch) * (calm ? 1 : 1 - Math.exp(-d * 8));
    head.rotation.set(pitch, yaw + (travels ? TAU * step01(.32, .68, raw) : 0), (.07 * Math.sin(time * .37) - .07) * (1 - dive));
    head.position.y = HEAD[1] + gone * .06 * Math.sin(raw * TAU);
    blink -= d; if (blink < -.16) blink = 2 + Math.random() * 3.5;
    U.open.value = (blink < 0 && !calm ? .12 : 1) * (1 + hit * .9); U.tilt.value = .23 + .09 * Math.sin(time * .4) - hit * .12;
    const show = Math.max(0, p - 2), near = n => clamp(1 - Math.abs(show - n) * 2.4); // the projects start after About and the dial
    U.mode.value.set(clamp(1 - near(1) - near(2) - near(3) - near(4)), near(1), near(2), near(3)); U.win.value = near(4);

    // light: flickers on, sweeps slowly, flares on a click
    const on = born < 1 ? (Math.sin(born * 70) > -.35 + born ? .25 : 1) * born : 1, dim = small ? mix(1, .55, ease(clamp(p)) * (1 - clamp(p - LAST + 1))) : 1;
    lamps[0].position.x = -2.2 + .7 * Math.sin(time * .5); lamps[1].position.x = 2.2 + .7 * Math.sin(time * .43 + 1);
    for (const l of lamps) l.intensity = l.userData.power * (on + hit * 1.2) * dim;
    const masked = 1 - step01(.55, .9, U.me.value);
    glow.material.uniforms.k.value = (.3 + hit * .7 + gone * .5) * masked; eyeLight.intensity = .055 * masked;
    me.u.on.value = on * mix(1, dim, .5) * (small ? mix(1, .2, clamp((scrollY - sections[LAST].offsetTop) / H * 3.5)) : 1); // on phones the form scrolls over him
    me.u.sweep.value.set(1.15 + .4 * Math.sin(time * .5) + hit, 1.15 + .4 * Math.sin(time * .43 + 1) + hit);

    // the dots stand in front of him, beside the words
    const front = D * .72, u = dots.u;
    place(u.at.value[0], small ? 0 : .14, small ? .3 : 0, front); place(u.at.value[1], small ? 0 : -.3, small ? .3 : 0, front);
    u.face.value.setFromMatrix4(cam.matrixWorld); u.p.value = show;
    u.size.value = front * Math.tan(FOV * Math.PI / 360) * 2 * (small ? .078 : .15 * Math.min(1, W / H / 1.5));
    u.px.value = gl.getPixelRatio() * H / 760 * D / 2.4 * (small ? .8 : Math.min(1, W / H / 1.5));
    dots.points.visible = dive < .6;
    // a lamp in the visitor's hand
    place(torch.position, mx, -my, D * .6); torch.intensity = moved && !calm ? .16 * D * D * (1 - dive) * dim : 0;
    if (!lens) return gl.render(scene, cam);
    const l = lens.u; ring.age += d * 1.5; ring.power *= Math.exp(-d * 1.9);
    l.ring.value.set(ring.x, ring.y, ring.age, ring.power);
    speed += (Math.min(1, Math.abs(where() - p) * 1.4) - speed) * (1 - Math.exp(-d * 9));
    l.split.value = .03 + hit * .9 + dive * 1.4 + gone * .45 + speed * .3 + (1 - born) * .8;
    l.rush.value = Math.min(1, dive * 1.1 + gone * speed * 1.2);
    l.tear.value = Math.min(1, jolt * jolt * .9);
    l.focus.value.set(.5 + x * .5, small ? .8 : .58);
    lens.draw(scene, cam);
  }

  // a slow device gets a lighter picture
  let late = 0, count = 0, level = 0;
  const pace = d => {
    if (document.hidden || !document.hasFocus() || born < 1 || level > 2) return; // browsers slow down pages nobody is using
    count++; if (d > .03) late++;
    if (count < 60) return;
    if (late > 30) {
      cap = [1.1, .85, .7][level++];
      if (level === 3) lens = null;
      if (level === 1 && gl.shadowMap.enabled) { gl.shadowMap.enabled = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
      size();
    }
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
    arrive: () => { p = where(); scene_ = Math.round(p); dive = 1; jolt = 1; born = 0; wake = false; shown = 0; act = -1; passed = half(p); },
    me: () => U.me.value, at: () => film_, later, skip: () => { born = 1; shown = 1; seen = true; wake = true; played = 3; }, frame, hold: false, finish: () => gl.getContext().finish()
  };
  window.boss = api;
  requestAnimationFrame(loop);
  return api;
}
