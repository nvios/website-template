// Ambient particle field (WebGL). Visual port of the reference site's starfield, without pointer tracking.
// Usage: <ParticleField ground="dark|light" />  ->  <div data-particles data-ground=".." data-density=".." ...>
// The container needs a size (e.g. "absolute inset-0"). Pauses off-screen / hidden tab; static if reduced motion.

const VERT = `precision highp float;
attribute vec3 position;
uniform float uTime;
uniform vec2 uResolution;
uniform float uPixelRatio;
uniform float uSpeedPx;
uniform float uSwirlPx;
uniform float uReveal;
attribute float aSize;
attribute float aAlpha;
attribute float aPhase;
attribute float aFreq;
attribute float aTint;
attribute float aSpeed;
varying float vAlpha;
varying float vTint;

vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

void main() {
  vec2 uv = position.xy;
  float t = uTime;
  // layered swirl: two decorrelated noise fields plus a finer octave give
  // organic curving paths; time coefficients are high enough to watch
  vec2 p = uv * 3.0 + aPhase * 0.13;
  float n1 = snoise(p + vec2(0.0, t * 0.11));
  float n2 = snoise(p + vec2(t * 0.09, 37.7));
  float n3 = snoise(p * 2.6 + vec2(t * 0.16, -11.3));
  vec2 swirl = vec2(n1, n2) + vec2(n3, -n3) * 0.5;
  uv += swirl * (uSwirlPx * (0.35 + 0.65 * aSpeed)) / uResolution;
  // constant drift, px/s scaled per layer: the near layer visibly flows
  uv += (vec2(0.83, -0.55) * uSpeedPx * aSpeed * t) / uResolution;
  uv = fract(uv);
  vec2 clip = vec2(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  // tinted (blue) points get an oversized sprite so the fragment can
  // draw a compact core plus a soft glow halo around it
  gl_PointSize = aSize * uPixelRatio * mix(0.35, 1.0, uReveal) * mix(1.0, 2.6, aTint);
  float twinkle = 0.7 + 0.3 * sin(t * aFreq + aPhase);
  vAlpha = aAlpha * twinkle;
  vTint = aTint;
}`;
const FRAG = `precision highp float;
uniform float uReveal;
uniform vec3 uBaseColor;
uniform vec3 uTintColor;
varying float vAlpha;
varying float vTint;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  // filled disc with a gentle radial fade: solid core, soft rim.
  // uReveal pulls the rim in from a fully blurred blob to the focused
  // disc, so the field sharpens as the section scrolls in.
  float d = length(c) * 2.0;
  float rim = mix(0.02, 0.45, uReveal);
  // blue points: compact core inside the oversized sprite + soft halo
  float dCore = d * mix(1.0, 2.6, vTint);
  float a = (1.0 - smoothstep(rim, 1.0, dCore)) * vAlpha;
  float halo = vTint * vAlpha * 0.55 * pow(max(0.0, 1.0 - d), 1.8);
  a = min(1.0, a + halo);
  if (a < 0.003) {
    discard;
  }
  vec3 color = mix(uBaseColor, uTintColor, vTint);
  // additive blending already multiplies rgb by src alpha; premultiplying
  // here too would render every particle at alpha squared
  gl_FragColor = vec4(color, a);
}`;

const LAYERS = [
  { alpha: [0.15, 0.5], freq: [0.6, 1.6], share: 0.8, size: [0.6, 1.4], speed: 0.2 },
  { alpha: [0.4, 0.85], freq: [0.4, 1], share: 0.2, size: [1.2, 2.2], speed: 0.6 },
];
const DEFAULTS = { density: 1 / 75, edgePower: 1.6, ground: "dark", maxCount: 15000, minCount: 8000, speedPx: 32, swirlPx: 30, tintShare: 0.18 };
const rand = (r) => r[0] + Math.random() * (r[1] - r[0]);

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

class ParticleField {
  constructor(el, opts = {}) {
    this.el = el;
    this.o = { ...DEFAULTS, ...Object.fromEntries(Object.entries(opts).filter(([, v]) => v !== undefined)) };
    this.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.t0 = performance.now(); this.inView = true; this.frame = 0;

    const canvas = (this.canvas = document.createElement("canvas"));
    Object.assign(canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none", display: "block" });
    const gl = (this.gl = canvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" }));
    if (!gl) return;
    el.appendChild(canvas);

    const prog = (this.prog = gl.createProgram());
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    this.u = (n) => gl.getUniformLocation(prog, n);

    const light = this.o.ground === "light";
    gl.enable(gl.BLEND);
    if (light) gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    else gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.uniform3f(this.u("uBaseColor"), 1, 1, 1);
    gl.uniform3f(this.u("uTintColor"), ...(light ? [0.8, 0.88, 1] : [0.68, 0.8, 1]));
    gl.uniform1f(this.u("uSpeedPx"), this.reduced ? 0 : this.o.speedPx);
    gl.uniform1f(this.u("uSwirlPx"), this.o.swirlPx);
    gl.uniform1f(this.u("uReveal"), 1);

    this.build();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el); this.resize();
    this.io = new IntersectionObserver(([e]) => { this.inView = e.isIntersecting; this.schedule(); }); this.io.observe(el);
    document.addEventListener("visibilitychange", () => this.schedule());
    this.tick = this.tick.bind(this); this.schedule();
  }

  build() {
    const { gl, o } = this;
    const W = this.el.clientWidth || 1280, H = this.el.clientHeight || 800, light = o.ground === "light";
    let n = Math.min(o.maxCount, Math.max(o.minCount, Math.round(W * H * o.density)));
    if (this.reduced) n = Math.min(1500, n);
    const pos = new Float32Array(n * 3);
    const A = Object.fromEntries(["aSize", "aAlpha", "aPhase", "aFreq", "aTint", "aSpeed"].map((k) => [k, new Float32Array(n)]));
    const clusters = Array.from({ length: 14 }, () => ({ spread: 60 + Math.random() * 260, x: Math.random() * W, y: Math.random() * H }));
    const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
    // particles gather toward the top/bottom edges, with soft clusters on the primary layer
    const sample = (clustered) => {
      for (let i = 0; i < 40; i++) {
        let x = Math.random(), y = Math.random();
        if (clustered && Math.random() < 0.6) {
          const c = clusters[Math.floor(Math.random() * clusters.length)];
          x = ((((c.x + gauss() * c.spread) / W) % 1) + 1) % 1;
          y = ((((c.y + gauss() * c.spread) / H) % 1) + 1) % 1;
        }
        const edge = Math.max(0, (Math.abs(y - 0.5) * 2 - 0.3) / 0.7), q = Math.abs(x - 0.5) * 2;
        if (Math.random() < edge ** o.edgePower * (y > 0.5 ? 1 : 0.4) * (0.5 + 0.5 * q ** 0.8)) return [x, y];
      }
      return Math.random() < 0.75 ? [Math.random(), 1 - Math.random() * 0.2] : [Math.random(), Math.random() * 0.14];
    };
    const mul = light ? 1.6 : 1;
    for (let i = 0; i < n; i++) {
      const L = LAYERS[Math.random() < LAYERS[0].share ? 0 : 1];
      const [x, y] = sample(L === LAYERS[0]);
      pos.set([x, y, 0], i * 3);
      const edge = Math.max(0, (Math.abs(y - 0.5) * 2 - 0.3) / 0.7);
      A.aSize[i] = rand(L.size) * mul;
      A.aAlpha[i] = Math.min(1, rand(L.alpha) * (0.4 + 0.6 * edge ** 0.7) * mul);
      A.aPhase[i] = Math.random() * Math.PI * 2;
      A.aFreq[i] = rand(L.freq);
      A.aTint[i] = Math.random() < o.tintShare ? 1 : 0;
      A.aSpeed[i] = L.speed * (0.85 + Math.random() * 0.3);
    }
    this.count = n;
    const bind = (name, data, size) => {
      const loc = gl.getAttribLocation(this.prog, name);
      if (loc < 0) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };
    bind("position", pos, 3);
    for (const [k, v] of Object.entries(A)) bind(k, v, 1);
  }

  resize() {
    const { gl, canvas } = this;
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1, dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(this.u("uResolution"), w, h);
    gl.uniform1f(this.u("uPixelRatio"), dpr);
    this.draw();
  }

  draw() {
    const { gl } = this;
    gl.uniform1f(this.u("uTime"), (performance.now() - this.t0) / 1000);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, this.count);
  }

  schedule() { if (!this.frame && this.inView && !document.hidden && !this.reduced) this.frame = requestAnimationFrame(this.tick); }
  tick() { this.frame = 0; if (!this.inView || document.hidden) return; this.draw(); this.schedule(); }
}

document.querySelectorAll("[data-particles]").forEach((el) => {
  const d = el.dataset, num = (v) => (v ? Number(v) : undefined);
  try { new ParticleField(el, { ground: d.ground, density: num(d.density), maxCount: num(d.max), minCount: num(d.min) }); }
  catch (e) { console.warn("particles disabled:", e); }
});
