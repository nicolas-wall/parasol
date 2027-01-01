// Mundo "Lavame, hay premio": el auto esta mugriento por fuera. Se limpia el vidrio con el dedo, el limpiaparabrisas termina el trabajo y aparece el premio. El formulario del mail esta en js/premio.js.
// Unidades de imagen (ancho del target = 1): x derecha, y arriba, -z hacia adentro del auto. El 0 es el centro del carton entero, corrido `shift` respecto de la imagen de tracking.
import * as THREE from 'three';
import { LUZ, MOVE, around } from '../../js/luz.js';
const OPEN = { w: 1.284, h: .584, r: .052 }, GOAL = .50, BRUSH = .062;      // parte del vidrio que hay que limpiar, y radio del dedo
const T = { sweep: 1.5, clear: .55, out: .7, form: 3.0 };      // segundos desde que se llega a GOAL
const CUE = { carton: [.948, 2.659], golpe: [3.807, 1.259], pop: [5.266, .579], marca: [6.045, 1.759] };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
const spring = x => x <= 0 ? 0 : 1 - Math.exp(-6 * x) * Math.cos(9 * x);
const inside = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp };
const RELIEF = 'uniform float rz[5]; float relief(float x) { float k = clamp((x + 0.65) / 0.325, 0.0, 3.999); int i = int(k); return i == 0 ? mix(rz[0], rz[1], fract(k)) : i == 1 ? mix(rz[1], rz[2], fract(k)) : i == 2 ? mix(rz[2], rz[3], fract(k)) : mix(rz[3], rz[4], fract(k)); }';
const BASE = 'uniform float time, day, clear; uniform vec3 eye, light;' + LUZ;
const NOISE = `float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return vn(p) * 0.55 + vn(p * 2.1 + 7.3) * 0.28 + vn(p * 4.3 + 1.7) * 0.17; }`;
// "LAVAME" escrito con el dedo: trazos en una celda de .8 x 1
const A = [[[0, 0], [.35, 1], [.7, 0]], [[.13, .36], [.57, .36]]], WORD = [[[[0, 1], [0, 0], [.55, .03]]], A, [[[0, 1], [.35, 0], [.7, 1]]], A, [[[0, 0], [.05, 1], [.4, .35], [.75, 1], [.8, 0]]], [[[.58, 1], [0, .98], [0, 0], [.6, .02]], [[0, .5], [.48, .52]]]];

export async function create({ gltf, texture, sound, shift = 0 }) {
  const root = new THREE.Group(), car = new THREE.Group(), geo = {}; car.matrixAutoUpdate = false; root.add(car); root.position.x = shift; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(o => { if (o.isMesh) { geo[o.name.replace(/[._]\d+$/, '')] = o.geometry; o.geometry.applyMatrix4(o.matrixWorld); } });
  const val = value => ({ value }), U = { time: val(0), day: val(1), clear: val(0), soap: val(.35), eye: val(new THREE.Vector3(0, 0, 2)), light: val(new THREE.Color(1, 1, 1)), tone: val(new THREE.Color(1, 1, 1)), rz: val([0, 0, 0, 0, 0]), mapA: val(null), mapB: val(null), roomA: val(null), roomB: val(null), calle: val(null) };
  const [signs] = await Promise.all([texture('carteles.webp'), around(U, u => texture('../auto/' + u))]); signs.anisotropy = 4; signs.premultiplyAlpha = false;
  const put = (g, m, order) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; car.add(o); return o; };
  const glass = { transparent: true, depthWrite: false, side: THREE.DoubleSide }, POS = 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

  // ───────── el auto, con la luz horneada, y la calle por las ventanas
  put(geo.ve, new THREE.ShaderMaterial({ ...inside, side: THREE.DoubleSide, uniforms: U,
    vertexShader: 'attribute vec3 color; varying vec3 vP, vN; varying vec2 vU; varying float vG; void main() { vP = position; vU = uv; vN = normal; vG = color.r; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${BASE} ${MOVE} uniform sampler2D mapA, mapB; varying vec3 vP, vN; varying vec2 vU; varying float vG; void main() { gl_FragColor = vec4(shift(mix(texture2D(mapB, vU).rgb, texture2D(mapA, vU).rgb * tone, day), vP, normalize(vN), vG), 1.0); }` }), 4);
  geo.ve.computeBoundingBox(); const bb = geo.ve.boundingBox.clone().expandByScalar(.04), hull = bb.getSize(new THREE.Vector3()), mid = bb.getCenter(new THREE.Vector3());
  put(new THREE.BoxGeometry(hull.x, hull.y, hull.z).translate(mid.x, mid.y, mid.z), new THREE.ShaderMaterial({ ...inside, side: THREE.BackSide, vertexShader: POS, fragmentShader: 'void main() { gl_FragColor = vec4(vec3(0.05), 1.0); }' }), 3);
  put(geo.vidrio, new THREE.ShaderMaterial({ ...inside, side: THREE.DoubleSide, uniforms: U, vertexShader: POS,
    fragmentShader: `${BASE} uniform sampler2D calle; varying vec3 vP; void main() { vec3 d = normalize(vP - vec3(eye.xy * 0.4, 0.6)), c = street(calle, d); c = mix(c, film(room(reflect(d, vec3(vP.z < -1.4 ? 0.0 : -sign(vP.x), 0.0, vP.z < -1.4 ? 1.0 : 0.0)), 3.0) * 0.5), 0.12); gl_FragColor = vec4(c, 1.0); }` }), 3);

  // ───────── el pato se bania mientras espera
  const solid = gloss => new THREE.ShaderMaterial({ ...inside, side: THREE.DoubleSide, uniforms: { ...U, local: val(new THREE.Matrix4()), gloss: val(gloss) },
    vertexShader: 'uniform mat4 local; attribute vec3 color; varying vec3 vP, vN, vC; void main() { vC = color; vP = (local * vec4(position, 1.0)).xyz; vN = mat3(local) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${BASE} uniform float gloss; varying vec3 vP, vN, vC; void main() { vec3 n = normalize(vN), V = normalize(eye - vP); if (dot(n, V) < 0.0) n = -n; gl_FragColor = vec4(film(lit(vC, n, V, gloss, 0.0, vec3(0.0)) * 0.62), 1.0); }` });
  const thing = (g, gloss) => { const o = put(g, solid(gloss), 5); o.matrixAutoUpdate = false; o.material.uniforms.local.value = o.matrix; return o; };
  const merge = list => { const P = [], N = [], C = []; for (const [g0, c] of list) { const g = g0.index ? g0.toNonIndexed() : g0; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) C.push(...c); } const g = new THREE.BufferGeometry(); [['position', P], ['normal', N], ['color', C]].forEach(([k, v]) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3))); return g; };
  const ball = (x, y, z, r, c = [.92, .95, .97]) => [new THREE.SphereGeometry(r, 18, 12).translate(x, y, z), c];
  const pillow = new THREE.Shape().moveTo(-.040, -.022).quadraticCurveTo(0, -.028, .040, -.022).quadraticCurveTo(.045, 0, .040, .022).quadraticCurveTo(0, .028, -.040, .022).quadraticCurveTo(-.045, 0, -.040, -.022);
  const duck = thing(geo.pato, .6), pine = thing(geo.pino, .1), hang = new THREE.Vector3(.085, .186, -.088);
  const sponge = thing(merge([[new THREE.ExtrudeGeometry(pillow, { depth: .030, bevelSize: .006, bevelThickness: .006, bevelSegments: 4, curveSegments: 10 }).translate(0, 0, -.015), [.52, .0, .13]], ball(-.03, .032, .01, .015), ball(-.008, .036, 0, .018), ball(.018, .032, .012, .013), ball(.036, .030, -.004, .010)]), .1);
  duck.geometry.computeBoundingBox(); const top = duck.geometry.boundingBox, hat = thing(merge([ball(0, .010, 0, .026), ball(-.022, .002, .006, .018), ball(.021, .003, .008, .017), ball(.004, .028, -.004, .018), ball(-.012, .020, .014, .014), ball(.012, .016, .018, .012), ball(.0, .004, .024, .013)]), .5);
  // espuma sobre el tablero
  thing(merge(Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, r = .018 * Math.sqrt(i); return ball(-.20 + Math.cos(a) * r * 1.5, -.276, -.115 + Math.sin(a) * r * .5, .010 + (i * 37 % 11) * .0012); })), .5);

  // ───────── burbujas: adentro siempre hay algunas; con el premio salen para este lado
  const dots = (list, vert, order, out) => {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.instanceCount = list.length; ['at', 'v', 'q'].forEach((n, i) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(l => l.slice(i * 3, i * 3 + 3))), 3)));
    return put(g, new THREE.ShaderMaterial({ ...(out ? {} : inside), ...glass, uniforms: U, vertexShader: `${RELIEF} uniform float time, soap; attribute vec3 at, v, q; varying vec2 vU; varying float vA, vH; void main() { vU = position.xy; vH = q.y; vec3 p = at; float s = q.x, l = fract(q.y + time * q.z); vA = 1.0; ${vert} vec4 m = modelViewMatrix * vec4(p, 1.0); m.xy += position.xy * s * length(modelViewMatrix[0].xyz); gl_Position = projectionMatrix * m; if (vA < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: 'uniform vec3 light; uniform float time; varying vec2 vU; varying float vA, vH; void main() { float d = length(vU), rim = smoothstep(0.50, 0.96, d), hot = smoothstep(0.24, 0.10, length(vU - vec2(-0.38, 0.42))) + 0.5 * smoothstep(0.16, 0.05, length(vU - vec2(0.42, -0.40))); vec3 c = 0.72 + 0.28 * cos(6.283 * (vec3(0.0, 0.33, 0.67) + d * 0.9 + vU.y * 0.35 + vH + time * 0.07)); gl_FragColor = vec4(mix(c, vec3(1.0), clamp(hot, 0.0, 1.0)) * mix(vec3(0.75), light, 0.6), smoothstep(1.0, 0.95, d) * clamp(0.08 + 0.72 * rim + hot, 0.0, 1.0) * vA); }' }), order);
  };
  dots(Array.from({ length: 34 }, () => [rnd(-.42, .10), -.27, rnd(-.30, -.07), rnd(-.05, .14), rnd(.40, .56), rnd(-.05, .03), rnd(.005, .016), Math.random(), rnd(.10, .20)]), 'p += v * l; p.x += sin(l * 9.0 + q.y * 40.0) * 0.02; vA = smoothstep(0.0, 0.08, l) * step(l, 0.96);', 12);
  const party = dots(Array.from({ length: 60 }, () => [rnd(-.58, .58), rnd(-.26, .18), .01, rnd(-.14, .14), rnd(.12, .42), rnd(.12, .62), rnd(.007, .026), Math.random(), rnd(.14, .28)]), 'p += v * l; p.x += sin(l * 8.0 + q.y * 40.0) * 0.03; p.z += relief(at.x); vA = soap * smoothstep(0.0, 0.10, l) * step(l, 0.95);', 44, true);

  // ───────── cartel del premio: espera adentro, tapado por la mugre, y despues sale del vidrio
  const CUT = '\n#ifdef OUT\n if (vP.z < 0.0) discard;\n#else\n if (vP.z >= 0.0) discard;\n#endif\n', mSign = val(new THREE.Matrix4()), plate = new THREE.PlaneGeometry(1, 1 / 2.281), uv = plate.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, .215 + .570 * uv.getX(i));
  const sign = [0, 1].map(out => { const o = put(plate, new THREE.ShaderMaterial({ ...(out ? { defines: { OUT: 1 } } : inside), ...glass, depthTest: false, uniforms: { local: mSign, map: val(signs) }, vertexShader: 'uniform mat4 local; varying vec3 vP; varying vec2 vU; void main() { vU = uv; vP = (local * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform sampler2D map; varying vec3 vP; varying vec2 vU; void main() { ${CUT} vec4 c = texture2D(map, vU); if (c.a < 0.01) discard; gl_FragColor = c; }` }), out ? 36 : 28); o.matrixAutoUpdate = false; return o; });

  // ───────── la mugre: una mascara que se pinta con el dedo (blanco = limpio)
  const W = 640, H = Math.round(W * OPEN.h / OPEN.w), cv = document.createElement('canvas'), x2 = cv.getContext('2d'), mask = new THREE.CanvasTexture(cv), GX = 40, GY = 18, cells = new Uint8Array(GX * GY); cv.width = W; cv.height = H; mask.generateMipmaps = false; mask.minFilter = THREE.LinearFilter; x2.lineCap = x2.lineJoin = 'round';
  const px = (x, y) => [(x / OPEN.w + .5) * W, (.5 - y / OPEN.h) * H], rub = (list, r, c = '#fff') => { x2.strokeStyle = c; x2.lineWidth = r * 2 / OPEN.w * W; x2.beginPath(); list.forEach((q, i) => x2[i ? 'lineTo' : 'moveTo'](...px(...q))); if (list.length < 2) x2.lineTo(...px(...list[0])); x2.stroke(); mask.needsUpdate = true; };
  let done = 0, lastRub = -9, prev = null, rubbed = false; const soil = () => { x2.fillStyle = '#000'; x2.fillRect(0, 0, W, H); cells.fill(0); done = 0; rubbed = false; WORD.forEach((l, i) => l.forEach(s => rub(s.map(([a, b]) => [-.47 + i * .163 + a * .135 + b * .008, -.085 + b * .165 + i * .004]), .0105, '#0f0'))); }; soil();      // verde = escrito: saca la tierra suelta pero no deja ver el premio
  const count = (x, y) => { const c = (x / OPEN.w + .5) * GX, r = (.5 + y / OPEN.h) * GY, R = BRUSH / OPEN.w * GX; for (let j = Math.max(0, Math.floor(r - R)); j <= Math.min(GY - 1, r + R); j++) for (let i = Math.max(0, Math.floor(c - R)); i <= Math.min(GX - 1, c + R); i++) if (!cells[j * GX + i] && Math.hypot(i + .5 - c, j + .5 - r) < R) { cells[j * GX + i] = 1; done++; } };
  put(new THREE.PlaneGeometry(OPEN.w, OPEN.h, 40, 1), new THREE.ShaderMaterial({ ...inside, ...glass, depthTest: false, uniforms: { ...U, mask: val(mask) }, vertexShader: RELIEF + 'varying vec3 vP; varying vec2 vU; void main() { vP = position; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, relief(position.x) - 0.002, 1.0); }',
    fragmentShader: `${BASE} ${NOISE} uniform sampler2D mask; varying vec3 vP; varying vec2 vU; void main() { float m = texture2D(mask, vU).r, n = fbm(vP.xy * 9.0), g = vn(vP.xy * 210.0), f = vn(vP.xy * vec2(60.0, 75.0) + 3.0), pen = smoothstep(0.35, 0.65, texture2D(mask, vU).g + (f - 0.5) * 0.3), b = 0.0; for (int i = 0; i < 6; i++) { float a = float(i) * 1.047; b += texture2D(mask, vU + vec2(cos(a), sin(a) * 2.2) * 0.009).g / 6.0; }
      float keep = 1.0 - smoothstep(0.30, 0.62, m + (f - 0.5) * 0.35), ridge = smoothstep(0.02, 0.45, b) * keep, drop = smoothstep(0.60, 0.66, fbm(vP.xy * 15.0 + 11.0)), run = smoothstep(0.62, 0.9, vn(vec2(vP.x * 38.0, vP.y * 2.2)));
      vec3 c = mix(vec3(0.50, 0.37, 0.23), vec3(0.76, 0.62, 0.43), n * 1.15) * (0.86 + 0.24 * g); c = mix(c, c * 0.80, drop * 0.7); c = mix(c, c * 1.12, run * 0.6); c *= 1.0 - 0.34 * ridge; c = mix(c, vec3(0.13, 0.10, 0.08) * (0.8 + 0.5 * g), pen * 0.94); c *= mix(vec3(0.58, 0.54, 0.56), light, day);
      float a = keep * 0.995 + (1.0 - keep) * 0.10 * smoothstep(0.35, 0.8, f) * (1.0 - clear); a *= 1.0 - clear * smoothstep(0.0, 0.3, clear * 1.3 - n * 0.3);
      float glare = smoothstep(0.10, 0.0, abs(vP.x + vP.y * 0.55 - 0.38 - eye.x * 0.18) - 0.03) * 0.06 + smoothstep(0.03, 0.0, abs(vP.x + vP.y * 0.55 - 0.55 - eye.x * 0.18)) * 0.05; glare *= 1.0 - keep * (1.0 - clear); gl_FragColor = vec4(mix(c, light, glare / max(a + glare, 0.001)), clamp(a + glare, 0.0, 1.0)); }` }), 29);

  // ───────── tierra que cae del dedo
  const NC = 90, crumb = new THREE.InstancedBufferGeometry(), cAt = new THREE.InstancedBufferAttribute(new Float32Array(NC * 4).fill(-99), 4), cV = new THREE.InstancedBufferAttribute(new Float32Array(NC * 4), 4); let nc = 0; crumb.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); crumb.setIndex([0, 1, 2, 1, 3, 2]); crumb.instanceCount = NC; crumb.setAttribute('at', cAt); crumb.setAttribute('v', cV);
  put(crumb, new THREE.ShaderMaterial({ ...glass, uniforms: U, vertexShader: 'uniform float time; attribute vec4 at, v; varying vec2 vU; varying float vA, vK; void main() { vU = position.xy; vK = v.w; float t = time - at.w; vec3 p = at.xyz + v.xyz * t; p.y -= 0.8 * t * t; vA = step(0.0, t) * smoothstep(0.75, 0.45, t); vec4 m = modelViewMatrix * vec4(p, 1.0); m.xy += position.xy * v.w * length(modelViewMatrix[0].xyz); gl_Position = projectionMatrix * m; if (vA < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }', fragmentShader: 'uniform vec3 light; varying vec2 vU; varying float vA, vK; void main() { gl_FragColor = vec4(mix(vec3(0.46, 0.33, 0.20), vec3(0.72, 0.58, 0.39), fract(vK * 9000.0)) * light, smoothstep(1.0, 0.6, length(vU)) * vA); }' }), 43);

  // ───────── limpiaparabrisas
  const ARM = .62, blades = [[-.47, -.318], [.13, -.318]].map(([x, y]) => { const o = thing(merge([[new THREE.BoxGeometry(.50, .010, .010).translate(.37, 0, 0), [.012, .012, .014]], [new THREE.BoxGeometry(.38, .014, .008).translate(.19, .012, .008), [.05, .05, .055]]]), .5); o.renderOrder = 31; o.material.depthTest = false; return { o, x, y }; });

  // ───────── hueco del parabrisas
  const { w, h, r } = OPEN, X = w / 2, Y = h / 2, Q = Math.PI / 2, shape = new THREE.Shape().moveTo(-X + r, -Y).lineTo(-.325, -Y).lineTo(0, -Y).lineTo(.325, -Y).lineTo(X - r, -Y).absarc(X - r, -Y + r, r, -Q, 0).lineTo(X, Y - r).absarc(X - r, Y - r, r, 0, Q).lineTo(.325, Y).lineTo(0, Y).lineTo(-.325, Y).lineTo(-X + r, Y).absarc(-X + r, Y - r, r, Q, Math.PI).lineTo(-X, -Y + r).absarc(-X + r, -Y + r, r, Math.PI, Math.PI * 1.5);
  put(new THREE.ShapeGeometry(shape, 10), new THREE.ShaderMaterial({ uniforms: U, vertexShader: RELIEF + 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, relief(position.x), 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }', colorWrite: false, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }), 0);
  const edge = shape.getPoints(10), V = [], K = []; edge.forEach((a, i) => { const b = edge[(i + 1) % edge.length]; for (const [q, z] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]) { V.push(q.x, q.y, -.022 * z); K.push(z); } }); const rim = new THREE.BufferGeometry(); rim.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); rim.setAttribute('k', new THREE.Float32BufferAttribute(K, 1));
  put(rim, new THREE.ShaderMaterial({ ...inside, side: THREE.DoubleSide, uniforms: U, vertexShader: RELIEF + 'attribute float k; varying float v; void main() { v = k; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, 0.0, relief(position.x)), 1.0); }', fragmentShader: 'varying float v; void main() { gl_FragColor = vec4(vec3(0.07, 0.08, 0.10) * (1.6 - v), 1.0); }' }), 6);

  // ───────── hora: las mismas luces horneadas que los otros autos
  const cache = {}, load = k => cache[k] ??= texture('../auto/' + k + '.webp').then(t => { t.flipY = false; t.anisotropy = 4; return t; }); let want = 0;
  async function setSun(alt) {
    const id = ++want, d = smooth(-7, 5, alt), [a, b] = await Promise.all([load(d > .004 ? 'dia' : 'noche'), load(d < .996 ? 'noche' : 'dia')]); if (id !== want) return; const warm = 1 - smooth(3, 20, alt);
    U.mapA.value = a; U.mapB.value = b; U.day.value = d; U.tone.value.setRGB(1, lerp(1, .84, warm), lerp(1, .66, warm)); U.light.value.setRGB(lerp(.60, 1, d), lerp(.56, lerp(1, .88, warm), d), lerp(.58, lerp(1, .74, warm), d));
  }

  // ───────── sonido
  let bits = null, lastNoise = 0; const said = new Set(), heard = !sound ? Promise.resolve() : sound.load('../auto/sonidos.mp3').then(s => { bits = s; }).catch(e => console.error('sonido', e));
  const once = (k, on, cue, o) => { if (on && !said.has(k)) { said.add(k); if (bits) sound.shot(bits, ...cue, o); } };

  // ───────── la historia
  let wonAt = null, now = 0, told = false; const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), eul = new THREE.Euler(), size = new THREE.Vector3(), hung = new THREE.Matrix4().makeTranslation(0, -.055, 0);
  const set = (o, x, y, z, a, b, c, s = 1) => { o.matrix.compose(pos.set(x, y, z), quat.setFromEuler(eul.set(a, b, c)), size.setScalar(s)); o.matrixWorldNeedsUpdate = true; };
  function update(t, eye, door = 1) {
    now = t; if (door < .5 && wonAt !== null) { wonAt = null; told = false; said.clear(); soil(); }      // si se pierde la imagen a mitad de camino, lo limpiado queda; despues de ganar se empieza de nuevo
    if (door < .5) prev = null; const s = wonAt === null ? -1 : t - wonAt;
    const ex = eye.x - shift, tilt = clamp(eye.y / Math.max(eye.z, .05), -2, 2), lean = -Math.sign(tilt) * Math.max(0, Math.abs(tilt) - .15) * .8; car.matrix.elements[9] = -lean; car.matrixWorldNeedsUpdate = true;
    U.time.value = t % 1000; U.eye.value.set(ex, eye.y + lean * eye.z, eye.z); U.clear.value = s < 0 ? 0 : smooth(T.clear, T.sweep, s); U.soap.value = s < 0 ? 0 : smooth(T.out, T.out + .5, s);
    // ida y vuelta de los dos brazos, limpiando lo que tocan
    const k = s < 0 ? 0 : Math.sin(Math.PI * clamp(s / T.sweep)); for (const b of blades) { const a = lerp(-.03, 1.95, k); b.o.visible = s >= 0 && s < T.sweep; if (!b.o.visible) continue; set(b.o, b.x, b.y, .012, 0, 0, a); rub([[b.x + Math.cos(a) * .12, b.y + Math.sin(a) * .12], [b.x + Math.cos(a) * ARM, b.y + Math.sin(a) * ARM]], .030); }
    const scrub = Math.sin(t * 7), bob = Math.abs(Math.sin(t * 3.5)) * .006; set(duck, -.20, -.272 + bob, -.120, 0, -.95 + .10 * Math.sin(t * 1.3), scrub * .05); set(hat, -.20 + HEAD[0] + scrub * .003, -.272 + top.max.y * .95 + bob, -.120 + HEAD[1], 0, t * .3, scrub * .1); set(sponge, -.045, -.235 + Math.abs(scrub) * .008, -.105, 0, -.35, .25 + scrub * .18);
    set(pine, hang.x, hang.y, hang.z, .12, Math.sin(t * .8) * .5, Math.sin(t * 1.9) * .10); pine.matrix.multiply(hung);
    const go = spring((s - T.out) * .8); set(sign[0], 0, .020 + Math.sin(t * 1.6) * .008 * go, lerp(-.16, .085, go), 0, Math.sin(t * .9) * .05 * go, -.035, lerp(.96, .94, go)); mSign.value.copy(sign[0].matrix); sign[1].matrix.copy(sign[0].matrix); sign[1].matrixWorldNeedsUpdate = true; sign[1].visible = s > 0; party.visible = s > 0;
    if (s >= 0) { once('limpia', true, CUE.golpe, { gain: .8 }); once('pop', s > T.out, CUE.pop, { gain: .9 }); once('marca', s > T.out + .3, CUE.marca, { gain: .8, fx: true }); }
  }
  const HEAD = [-.014, .012];      // donde queda la cabeza del pato respecto de su base, girado
  /** El dedo toca el vidrio en (x, y), en unidades de la imagen de tracking. start: recien apoya. */
  function wipe(x, y, start) {
    x -= shift; if (wonAt !== null) return; if (Math.abs(x) > OPEN.w / 2 + .05 || Math.abs(y) > OPEN.h / 2 + .05) { prev = null; return; }
    const from = start || !prev ? [x, y] : prev, n = Math.max(1, Math.ceil(Math.hypot(x - from[0], y - from[1]) / (BRUSH * .6))); rub([from, [x, y]], BRUSH); for (let i = 1; i <= n; i++) count(lerp(from[0], x, i / n), lerp(from[1], y, i / n)); prev = [x, y]; lastRub = now; rubbed = true;
    for (let i = 0; i < Math.min(4, n + 1); i++) { nc = (nc + 1) % NC; cAt.setXYZW(nc, x + rnd(-.05, .05), y + rnd(-.05, .03), .012, now % 1000); cV.setXYZW(nc, rnd(-.08, .08), rnd(-.05, .10), rnd(.02, .14), rnd(.0018, .0052)); } cAt.needsUpdate = cV.needsUpdate = true;
    if (bits && now - lastNoise > .11 && (n > 1 || start)) { lastNoise = now; sound.shot(bits, CUE.carton[0] + rnd(.1, .6), .16, { gain: .35, rate: rnd(1.5, 2.1), pan: clamp(x, -.6, .6) }); }
    if (done / (GX * GY) > GOAL) { wonAt = now; prev = null; }
  }
  return { root, setSun, relief(z) { U.rz.value = z; }, update, heard, wipe, light: U.light.value,
    /** Lo que falta hacer, para la ayuda en pantalla. */
    hint: () => wonAt !== null || rubbed && now - lastRub < 3 ? '' : rubbed ? 'Seguí limpiando, falta poco' : 'Limpiá el vidrio con el dedo',
    /** true una sola vez, cuando hay que ofrecer el premio. */
    won: () => !told && wonAt !== null && now - wonAt > T.form && (told = true), cleaned: () => done / (GX * GY),
    log: () => ({ title: 'Sancor Seguros', text: 'El pato ya se bañó. Falta el auto. (Propuesta de demostración, no oficial.)' }), opening() { if (bits) sound.shot(bits, ...CUE.carton, { gain: .9, rate: 1.7, fx: true }); }, lite(on) { party.geometry.instanceCount = on ? 20 : 60; } };
}
