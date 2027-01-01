// Mundo "Acá adentro está todo bien": el parasol se pliega y el auto se inunda. Unidades de imagen (ancho del target = 1): x derecha, y arriba, -z hacia adentro del auto. El 0 es el centro del carton entero (1.3 de ancho), corrido `shift` respecto de la imagen de tracking.
// El agua no es un objeto: cada cosa calcula cuanto agua hay entre el vidrio y ella, y se tiñe segun eso. Aparte se dibuja la superficie.
import * as THREE from 'three';
import { LUZ, MOVE, around } from '../../js/luz.js';
const OPEN = { w: 1.284, h: .584, r: .052 }, LOW = -.42, START = -.10, HIGH = .200;
const T = { hop: .25, land: 1.75, full: 5.5, ask: 3.8, answer: 6.8, bye: 12, drain: 21, dry: 25, loop: 26.5 };      // segundos desde que se abre. Primero el salto, el remate antes de los 7, y despues queda el auto flotando para el que mira
const CUE = { gota: [[.2, .189], [.589, .159]], carton: [.948, 2.659], golpe: [3.807, 1.259], pop: [5.266, .579], marca: [6.045, 1.759], desague: [8.004, 5.559] };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
const spring = x => x <= 0 ? 0 : 1 - Math.exp(-6 * x) * Math.cos(9 * x);      // entra con rebote
const inside = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp };
window.__seg ??= new URLSearchParams(location.search).get('seg');      // ?seg=20 = congelar la historia en ese segundo, para mirarla en la compu

const WATER = `uniform float level, time, agit, day, calm; uniform vec3 eye, scatter, light;
  float wave(vec2 p) { return agit * (sin(p.x * 11.0 + time * 3.1) * 0.0045 + sin(p.x * 23.0 - time * 4.3 + p.y * 9.0) * 0.0022 + sin(p.y * 14.0 + time * 2.6 + p.x * 4.0) * 0.0035); }
  float wet(vec3 p, out float under) { vec3 g = eye + (p - eye) * (eye.z / max(eye.z - p.z, 1e-4)); float a = g.y - level - wave(g.xz), b = p.y - level - wave(p.xz), l = length(p - g); under = smoothstep(0.004, -0.012, b); if (a < 0.0 && b < 0.0) return l; if (a >= 0.0 && b >= 0.0) return 0.0; float k = a / (a - b); return l * (a < 0.0 ? k : 1.0 - k); }
  float net(vec2 p) { float s = 0.0; vec2 q = p * 17.0; for (int i = 0; i < 3; i++) { float t = time * (0.55 + 0.17 * float(i)); q += vec2(sin(q.y + t) + cos(q.x * 0.7 - t), cos(q.x - t * 1.1) + sin(q.y * 0.8 + t)) * 0.75; s += 1.0 / (0.35 + abs(sin(q.x) + cos(q.y)) * 2.6); } return pow(s / 5.2, 3.0); }
  vec3 soak(vec3 c, vec3 p) { float u, d = wet(p, u); c *= mix(1.0, 0.80, u * 0.6); c += c * net(p.xz + p.y * vec2(0.35, 0.5)) * u * calm * mix(0.35, 1.15, day); return c * exp(-d * vec3(0.62, 0.22, 0.20)) + scatter * (1.0 - exp(-d * 0.55)); }`;

const SEA = WATER + LUZ;
const RELIEF = 'uniform float rz[5]; float relief(float x) { float k = clamp((x + 0.65) / 0.325, 0.0, 3.999); int i = int(k); return i == 0 ? mix(rz[0], rz[1], fract(k)) : i == 1 ? mix(rz[1], rz[2], fract(k)) : i == 2 ? mix(rz[2], rz[3], fract(k)) : mix(rz[3], rz[4], fract(k)); }';      // el carton real queda en zigzag: el borde del hueco lo copia
export async function create({ gltf, texture, sound, shift = 0 }) {
  const root = new THREE.Group(), car = new THREE.Group(), geo = {}; car.matrixAutoUpdate = false; root.add(car); root.position.x = shift; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(o => { if (o.isMesh) { geo[o.name.replace(/[._]\d+$/, '')] = o.geometry; o.geometry.applyMatrix4(o.matrixWorld); } });
  const U = { level: { value: LOW }, time: { value: 0 }, agit: { value: 1 }, day: { value: 1 }, calm: { value: 1 }, eye: { value: new THREE.Vector3(0, 0, 2) }, scatter: { value: new THREE.Color() }, light: { value: new THREE.Color(1, 1, 1) }, tint: { value: new THREE.Color(1, 1, 1) }, flow: { value: 0 }, leak: { value: 0 }, hop: { value: 0 }, rz: { value: [0, 0, 0, 0, 0] }, mapA: { value: null }, mapB: { value: null }, roomA: { value: null }, roomB: { value: null }, calle: { value: null } }; U.tone = U.tint;
  const [signs] = await Promise.all([texture('carteles.webp'), around(U, texture)]); signs.anisotropy = 4; signs.premultiplyAlpha = false;
  const put = (g, m, order) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; car.add(o); return o; };
  const glass = { transparent: true, depthWrite: false, side: THREE.DoubleSide }, POS = 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

  // ───────── el auto, con la luz horneada
  put(geo.ve, new THREE.ShaderMaterial({ ...inside, side: THREE.DoubleSide, uniforms: U,
    vertexShader: `${WATER} attribute vec3 color; varying vec3 vP, vN; varying vec2 vU; varying float vG; void main() { vP = position; vU = uv; vN = normal; vG = color.r; vec3 p = position; float d = smoothstep(0.0, 0.10, level - p.y); p.x += sin(p.y * 38.0 + time * 2.3 + p.z * 7.0) * 0.0022 * d; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `${SEA} ${MOVE} uniform sampler2D mapA, mapB; varying vec3 vP, vN; varying vec2 vU; varying float vG; void main() { vec3 c = shift(mix(texture2D(mapB, vU).rgb, texture2D(mapA, vU).rgb * tone, day), vP, normalize(vN), vG); gl_FragColor = vec4(soak(c, vP), 1.0); }` }), 4);

  // ───────── ventanas: la calle, desenfocada
  geo.ve.computeBoundingBox(); const bb = geo.ve.boundingBox.clone().expandByScalar(.04), hull = bb.getSize(new THREE.Vector3()), mid = bb.getCenter(new THREE.Vector3());      // fondo oscuro por detras de todo: si al modelo le falta un pedacito, no se ve el carton
  put(new THREE.BoxGeometry(hull.x, hull.y, hull.z).translate(mid.x, mid.y, mid.z), new THREE.ShaderMaterial({ ...inside, side: THREE.BackSide, uniforms: U, vertexShader: POS, fragmentShader: `${WATER} varying vec3 vP; void main() { gl_FragColor = vec4(soak(vec3(0.05), vP), 1.0); }` }), 3);
  put(geo.vidrio, new THREE.ShaderMaterial({ ...inside, side: THREE.DoubleSide, uniforms: U, vertexShader: POS,
    fragmentShader: `${SEA} uniform sampler2D calle; varying vec3 vP; void main() { vec3 d = normalize(vP - vec3(eye.xy * 0.4, 0.6)), c = street(calle, d); if (vP.z < -1.4) c *= 1.0 - 0.35 * smoothstep(0.06, 0.02, abs(fract(vP.y * 42.0) - 0.5)); c = mix(c, film(room(reflect(d, vec3(vP.z < -1.4 ? 0.0 : -sign(vP.x), 0.0, vP.z < -1.4 ? 1.0 : 0.0)), 3.0) * 0.5), 0.12); gl_FragColor = vec4(soak(c, vP), 1.0); }` }), 3);

  // ───────── lo que flota y los peces
  const CUT = '\n#ifdef OUT\n if (vP.z < 0.0) discard;\n#else\n if (vP.z >= 0.0) discard;\n#endif\n';      // lo que paso el papel se dibuja sin mascara
  const solid = (extra = '', out = null, gloss = .5) => new THREE.ShaderMaterial({ ...(out ? {} : inside), defines: out ? { OUT: 1 } : {}, side: THREE.DoubleSide, uniforms: { ...U, local: { value: new THREE.Matrix4() }, wig: { value: 0 }, gloss: { value: gloss } },
    vertexShader: `uniform mat4 local; uniform float wig; attribute vec3 color; varying vec3 vP, vN, vC; void main() { vec3 p = position; ${extra} vC = color; vP = (local * vec4(p, 1.0)).xyz; vN = mat3(local) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `${SEA} uniform float gloss; varying vec3 vP, vN, vC; void main() { ${extra ? CUT : ''} vec3 n = normalize(vN), V = normalize(eye - vP); if (dot(n, V) < 0.0) n = -n; vec3 c = film(lit(vC, n, V, gloss, 0.0, vec3(0.0)) * 0.62); gl_FragColor = vec4(vP.z < 0.0 ? soak(c, vP) : c, 1.0); }` });
  const thing = (name, m = solid()) => { const o = put(geo[name], m, 5); o.matrixAutoUpdate = false; m.uniforms.local.value = o.matrix; return o; };
  // rest: donde esta en seco; to: por donde anda cuando flota; sink: cuanto se hunde
  const floats = [
    { o: thing('pato', solid('', null, .6)), rest: [-.19, -.278, -.120], rot: [0, -.95, 0], to: [-.33, -.30], sink: .022, sway: [.10, .06], tip: .16, spin: .22, p: 0 },
    { o: thing('vaso', solid('', null, .45)), rest: [.03, -.274, -.135], rot: [0, 0, 0], to: [.27, -.42], sink: .030, sway: [.09, .08], tip: .25, lay: [.2, 0, 1.25], spin: -.18, p: 2 },
    { o: thing('paraguas', solid('', null, .15)), rest: [-.22, -.262, -.52], rot: [0, .35, 1.50], to: [-.16, -.56], sink: .008, sway: [.05, .04], tip: .07, spin: .05, p: 4 },
    { o: thing('pelota', solid('', null, 0)), rest: [.46, -.262, -.50], rot: [.4, 0, .3], to: [.50, -.34], sink: .010, sway: [.06, .09], tip: .5, spin: .5, p: 5 },
  ];
  const pine = thing('pino', solid('', null, .1)), hang = new THREE.Vector3(.085, .186, -.088);
  const wiggle = 'float tail = smoothstep(0.045, -0.08, p.x); p.z += sin(wig - p.x * 38.0) * 0.016 * tail * tail + sin(wig) * 0.002;';
  // el pez payaso salta hacia afuera del carton apenas se abre, cae al agua y sigue nadando; el azul entra por la izquierda. Dan vueltas hasta que se vacia
  const fish = [{ name: 'payaso', s: 1.95, at: T.land, y: .055, p: 0, a0: 1 }, { name: 'cirujano', s: 2.0, at: 2, y: -.085, p: 2.2, a0: -1.45 }].map(f => ({ ...f, o: thing(f.name, solid(wiggle, null, .7)) }));
  const flyer = thing('payaso', solid(wiggle, true, .7)); flyer.renderOrder = 41;
  const leap = (q, out, a = START) => out.set(lerp(-.40, .42, q), a - .10 + 4 * q * (1 - q) * .33 + q * .08, lerp(-.26, -.183, q) + .60 * Math.sin(Math.PI * clamp(q / .84)));      // vuelve a pasar el vidrio antes de tocar el agua
  const swim = (f, s, level, out) => { const a = (s - f.at) * .52 + f.a0; return out.set(.50 * Math.sin(a) - (f.a0 < 0 ? .62 * (1 - smooth(f.at, f.at + 2.6, s)) : 0) + 1.5 * smooth(T.drain - 1.6, T.drain + .9, s), Math.min(level - .10, f.y + Math.sin(s * .9 + f.p) * .030), -.245 + .115 * Math.cos(a)); };
  // una aleta cruza por atras mientras sube el agua: solo la ve quien mira entre los asientos
  const finGeo = new THREE.ExtrudeGeometry(new THREE.Shape().moveTo(-.055, -.05).bezierCurveTo(-.03, .01, -.01, .055, .040, .070).bezierCurveTo(.022, .035, .025, 0, .045, -.05), { depth: .004, bevelSize: .004, bevelThickness: .004, bevelSegments: 3, curveSegments: 16 }); finGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(finGeo.attributes.position.count * 3).map((_, i) => [.085, .115, .15][i % 3]), 3)); geo.aleta = finGeo; const shark = thing('aleta');

  // ───────── superficie
  put(new THREE.PlaneGeometry(1.74, 1.72, 72, 60).rotateX(-Math.PI / 2).translate(0, 0, -.86), new THREE.ShaderMaterial({ ...inside, ...glass, uniforms: U,
    vertexShader: `${WATER} varying vec3 vP; void main() { vec3 p = position; p.y = level + wave(p.xz); vP = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `${SEA} varying vec3 vP; float f(vec2 p) { return sin(p.x * 31.0 + time * 2.2 + sin(p.y * 17.0 - time)) + sin(p.y * 37.0 - time * 2.7 + sin(p.x * 23.0 + time * 1.3)) + 0.6 * sin((p.x + p.y) * 61.0 + time * 3.4); }
      void main() { float w = 0.860 - (vP.y > -0.015 ? 0.115 * pow((vP.y + 0.015) / 0.29, 1.25) : 0.0); if (abs(vP.x) > w) discard; vec2 e = vec2(0.004, 0.0), q = vP.xz; float a = f(q); vec3 n = normalize(vec3((a - f(q + e.xy)) * 0.55, 1.0, (a - f(q + e.yx)) * 0.55)), V = normalize(eye - vP); bool below = V.y < 0.0; if (below) n.y = -n.y;
        float F = 0.06 + 0.94 * pow(1.0 - clamp(dot(n, V), 0.0, 1.0), below ? 2.0 : 4.0); vec3 r = reflect(-V, n), c = below ? mix(scatter * 1.05, light * vec3(0.80, 0.97, 0.98), smoothstep(0.1, 0.9, a * 0.22 + 0.45)) : mix(scatter, film(room(r, 1.5) * 0.9), 0.80);
        float s = pow(max(dot(r, normalize(vec3(-0.3, 0.7, -0.6))), 0.0), 60.0), foam = smoothstep(1.55, 2.4, a) * 0.35 * agit; gl_FragColor = vec4(c + light * (s + foam), clamp(F * 0.85 + foam + s, 0.12, 0.92)); }` }), 10);
  // corte del agua contra el vidrio, gotas y reflejo del parabrisas
  const pane = new THREE.PlaneGeometry(OPEN.w, OPEN.h).translate(0, 0, -.002);
  put(pane, new THREE.ShaderMaterial({ ...inside, ...glass, uniforms: U, vertexShader: POS,
    fragmentShader: `${WATER} varying vec3 vP; float h(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
      void main() { float d = vP.y - level - wave(vP.xz), l = smoothstep(0.0045, 0.001, abs(d)) * 0.85 + smoothstep(-0.030, 0.0, d) * step(d, 0.0) * 0.28; vec3 c = light * vec3(0.90, 1.0, 1.0);
        vec2 q = vP.xy * vec2(26.0, 20.0); float drops = 0.0; for (int i = 0; i < 2; i++) { vec2 g = q * (1.0 + 0.6 * float(i)); g.y += time * (0.10 + 0.35 * h(vec2(floor(g.x), 3.0))); vec2 id = floor(g), o = fract(g) - 0.5 - (vec2(h(id), h(id + 7.0)) - 0.5) * 0.6; float r = 0.10 * h(id + 3.0); drops += step(0.80, h(id + 11.0)) * smoothstep(r, r * 0.4, length(o * vec2(1.0, 0.8))) * (0.35 + 0.65 * smoothstep(0.0, r, o.y)); }
        float glare = smoothstep(0.10, 0.0, abs(vP.x + vP.y * 0.55 - 0.38 - eye.x * 0.18) - 0.03) * 0.055 + smoothstep(0.03, 0.0, abs(vP.x + vP.y * 0.55 - 0.55 - eye.x * 0.18)) * 0.045; float a = clamp(l + drops * 0.55 * smoothstep(0.0, 0.02, d) * agit + glare, 0.0, 1.0); gl_FragColor = vec4(c, a); }` }), 22);

  // ───────── chorros: tubos que siguen la caida. Adentro llenan el auto; afuera se escapan por el borde de abajo del parasol y caen por delante del papel
  const jet = (p0, v, r, len, out) => {
    const N = 26, K = 8, V = [], Q = [], I = [], at = s => new THREE.Vector3(p0[0] + v[0] * s, p0[1] + v[1] * s - 1.6 * s * s, p0[2] + v[2] * s);
    for (let i = 0; i <= N; i++) { const s = i / N * len, c = at(s), d = at(s + .01).sub(c).normalize(), u = new THREE.Vector3(0, 0, 1).cross(d).normalize(), w = d.clone().cross(u); if (u.lengthSq() < .1) { u.set(1, 0, 0); w.copy(d).cross(u); } for (let k = 0; k <= K; k++) { const a = k / K * Math.PI * 2, R = r * (1 + .9 * i / N); V.push(...c.clone().addScaledVector(u, Math.cos(a) * R).addScaledVector(w, Math.sin(a) * R).toArray()); Q.push(s, k / K, i / N); } }
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I); g.computeVertexNormals();
    return put(g, new THREE.ShaderMaterial({ ...(out ? {} : inside), ...glass, defines: out ? { OUT: 1 } : {}, uniforms: { ...U, on: out ? U.leak : U.flow, seed: { value: p0[0] * 37 } },
      vertexShader: RELIEF + 'attribute vec3 q; uniform float time, seed; varying vec3 vP, vQ, vN, vV; void main() { vQ = q; vec3 p = position + normal * 0.004 * sin(q.x * 60.0 - time * 26.0 + q.y * 12.0 + seed) * q.z;' + (out ? 'p.z += relief(seed / 37.0);' : '') + ' vP = p; vec4 m = modelViewMatrix * vec4(p, 1.0); vN = normalMatrix * normal; vV = -m.xyz; gl_Position = projectionMatrix * m; }',
      fragmentShader: `${WATER} uniform float on, seed; varying vec3 vP, vQ, vN, vV; void main() { if (vQ.z > on * 1.05) discard;
        #ifndef OUT
          if (vP.y < level + wave(vP.xz) - 0.01) discard;
        #endif
          float f = abs(dot(normalize(vN), normalize(vV))), s = sin(vQ.x * 85.0 - time * 34.0 + sin(vQ.y * 18.8 + seed) * 2.0) * 0.5 + 0.5, t = sin(vQ.y * 37.0 + vQ.x * 20.0 - time * 9.0) * 0.5 + 0.5; float a = (0.42 + 0.45 * s * t) * smoothstep(0.0, 0.5, f) * smoothstep(1.0, 0.55, vQ.z / max(on, 0.01));
          gl_FragColor = vec4(mix(scatter * 1.3, light * vec3(0.94, 1.0, 1.0), 0.45 + 0.55 * s * t), a); }` }), out ? 33 : 14);
  };
  const JETS = [[[-.750, .205, -.42], [.70, .12, .10], .011, .72], [[.745, .215, -.50], [-.60, .20, .14], .013, .74], [[-.490, -.278, -.055], [.10, 1.18, -.36], .009, .78], [[.090, -.278, -.055], [-.05, 1.05, -.42], .007, .72]], LEAKS = [[-.50, .30, .009], [-.22, .22, .006], [.12, .34, .011], [.36, .20, .006], [.55, .28, .008]];
  JETS.forEach(j => jet(...j)); LEAKS.forEach(([x, v, r]) => jet([x, -OPEN.h / 2 + .006, .004], [x * .12, .10, v], r, .52, true));

  // ───────── gotas y burbujas
  const dots = (list, vert, frag, order, out) => {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 1, 3, 2]); g.instanceCount = list.length; g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(l => l.slice(0, 3))), 3)); g.setAttribute('v', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(l => l.slice(3, 6))), 3)); g.setAttribute('q', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(l => l.slice(6, 9))), 3));
    return put(g, new THREE.ShaderMaterial({ ...(out ? {} : inside), ...glass, uniforms: { ...U }, vertexShader: `${WATER} ${RELIEF} uniform float flow, leak, hop; attribute vec3 at, v, q; varying vec2 vU; varying float vA; void main() { vU = position.xy; vec3 p = at; float s = q.x, l = fract(q.y + time * q.z); vA = 1.0; ${vert} vec4 m = modelViewMatrix * vec4(p, 1.0); m.xy += position.xy * s * length(modelViewMatrix[0].xyz); gl_Position = projectionMatrix * m; if (vA < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`, fragmentShader: `uniform vec3 light; varying vec2 vU; varying float vA; void main() { float d = length(vU); ${frag} }` }), order);
  };
  const DROP = 'float a = smoothstep(1.0, 0.5, d) * vA; gl_FragColor = vec4(light * (0.80 + 0.25 * smoothstep(0.6, 0.0, length(vU - vec2(-0.3, 0.35)))), a * 0.8);', BUB = 'float a = smoothstep(1.0, 0.88, d) * (0.10 + 0.75 * smoothstep(0.55, 0.95, d) + smoothstep(0.35, 0.10, length(vU - vec2(-0.35, 0.4)))); gl_FragColor = vec4(light * vec3(0.88, 1.0, 1.0), a * vA * 0.75);';
  dots(JETS.flatMap(([p, v, , len]) => Array.from({ length: 26 }, () => [...p, v[0] * rnd(.75, 1.2) + rnd(-.09, .09), v[1] * rnd(.8, 1.15) + rnd(-.09, .09), v[2] * rnd(.7, 1.3) + rnd(-.09, .09), rnd(.0018, .0050), Math.random(), rnd(1.1, 1.5) / len])), 'float t = l * 0.75; p += v * t; p.y -= 1.6 * t * t; vA = flow * step(level, p.y) * smoothstep(0.0, 0.05, l);', DROP, 15);
  dots(LEAKS.flatMap(([x, v]) => Array.from({ length: 16 }, () => [x + rnd(-.01, .01), -OPEN.h / 2, .006, x * .12 + rnd(-.10, .10), rnd(0, .20), v * rnd(.6, 1.4), rnd(.0018, .0055), Math.random(), rnd(1.3, 1.9)])), 'float t = l * 0.62; p += v * t; p.z += relief(at.x); p.y -= 1.6 * t * t; vA = leak * smoothstep(1.0, 0.7, l) * smoothstep(0.0, 0.06, l);', DROP, 34, true);
  dots(Array.from({ length: 5 }, (_, i) => [[-.45, .02, .30, -.16, .52][i], .275, -.22 - .08 * i, 0, 0, 0, .0045, i * .37 % 1, .55]), 'float f = max(0.0, l - 0.35); s *= smoothstep(0.0, 0.35, l); p.y -= 3.2 * f * f; vA = (1.0 - flow) * step(level, p.y) * step(p.y, 0.9);', DROP, 15);
  // salpicaduras del salto: cada gota nace en un momento y un lugar del recorrido del pez
  const splash = (n, q0, up, wide) => Array.from({ length: n }, () => { const q = q0 ?? Math.random(), p = leap(q, new THREE.Vector3()), at = T.hop + q * (T.land - T.hop); if (q0 !== undefined) p.y = START + q0 * .08; const a = rnd(0, 6.283), k = rnd(.2, 1) * wide; return [p.x + rnd(-.03, .03), p.y, p.z, Math.cos(a) * k + .12, rnd(.3, 1) * up, Math.sin(a) * k, rnd(.0025, .0085), 0, at + (q0 !== undefined ? rnd(0, .10) : 0)]; });
  const BURST = 'float t = hop - q.z; p += v * t; p.y -= 1.6 * t * t; vA = step(0.0, t) * smoothstep(1.1, 0.6, t);';
  dots([...splash(70, .10, 1.0, .34), ...splash(90, .97, 1.1, .38)], BURST + ' vA *= step(level - 0.01, p.y);', DROP, 23); dots(splash(80, undefined, .12, .10).filter(d => d[2] > .01), BURST, DROP, 42, true);
  const bubbles = dots(Array.from({ length: 74 }, (_, i) => { const k = i % 5, s = [[-.49, -.27, -.07], [.09, -.27, -.07], [-.02, -.33, -.45], [.48, -.30, -.55], [-.60, -.32, -.40]][k]; return [s[0] + rnd(-.05, .05), s[1], s[2] + rnd(-.05, .03), rnd(-.02, .02), rnd(.42, .60), rnd(4, 9), rnd(.0022, .0085) * (Math.random() < .12 ? 1.6 : 1), Math.random(), rnd(.16, .34)]; }), 'p.y += v.y * l; p.x += v.x + sin(l * 14.0 + q.y * 40.0) * 0.012; s *= 0.6 + 0.6 * l; vA = smoothstep(0.0, 0.015, level - p.y) * smoothstep(0.0, 0.06, l);', BUB, 12);

  // ───────── simbolo de la marca y carteles: vienen de adentro y salen del vidrio. Lo que paso el papel se dibuja sin mascara
  const cross = (g, m) => [0, 1].map(out => { const o = put(g, m(out ? { defines: { OUT: 1 } } : { ...inside, defines: {} }), out ? 36 : 28); o.matrixAutoUpdate = false; return o; }), LOCAL = 'uniform mat4 local; varying vec3 vP, vN; varying vec2 vU; void main() { vU = uv; vP = (local * vec4(position, 1.0)).xyz; vN = mat3(local) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  // simbolo de la marca: disco blanco y, en relieve de los dos lados, el circulo magenta con la S calada (mismos puntos que simbolo() de tools/arte.py)
  const emblem = () => {
    const R = .124, at = Math.asin, s = new THREE.Shape(), line = list => { for (const [x, y] of list) s.lineTo(x * R, y * R); };
    s.absarc(0, 0, R, at(.162), Math.PI + at(.107)); line([[.325, -.107], [.005, -.777], [-.294, -.178]]); s.absarc(0, 0, R, Math.PI + at(.178), Math.PI * 2 + at(.076)); line([[-.315, .076], [.005, .80], [.294, .162]]); s.closePath();
    const face = new THREE.ExtrudeGeometry(s, { depth: .006, curveSegments: 40, bevelThickness: .003, bevelSize: .0022, bevelOffset: -.0022, bevelSegments: 2 }).translate(0, 0, .013), prof = [[0, -.013], [.139, -.013], [.146, -.010], [.149, -.004], [.149, .004], [.146, .010], [.139, .013], [0, .013]].map(q => new THREE.Vector2(...q));
    const P = [], N = [], K = []; for (const [g, k] of [[new THREE.LatheGeometry(prof, 80).rotateX(Math.PI / 2).toNonIndexed(), 0], [face, 1], [face.clone().rotateY(Math.PI), 1]]) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) K.push(k); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 1)); return g;
  };
  const mBadge = { value: new THREE.Matrix4() }, badge = cross(emblem(), o => new THREE.ShaderMaterial({ ...o, side: THREE.DoubleSide, uniforms: { ...U, local: mBadge }, vertexShader: 'attribute float k; varying float vK; ' + LOCAL.replace('vU = uv;', 'vK = k;'),
    fragmentShader: `${SEA} varying vec3 vP, vN; varying float vK; void main() { ${CUT} vec3 n = normalize(vN), V = normalize(eye - vP); if (dot(n, V) < 0.0) n = -n; vec3 b = mix(vec3(0.95), vec3(0.58, 0.0, 0.14), step(0.5, vK)), c = film(lit(b, n, V, 0.55, 0.0, vec3(0.25) * light) * 0.75); c = mix(c, pow(b, vec3(0.4545)) * (0.8 + 0.2 * n.y + 0.2 * n.z), 0.65 * (1.0 - day)); gl_FragColor = vec4(vP.z < 0.0 ? soak(c, vP) : c, 1.0); }` }));
  const sign = (row, w) => { const m = { value: new THREE.Matrix4() }, a = { value: 0 }, g = new THREE.PlaneGeometry(w, w / 2.281), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, .215 + .570 * uv.getX(i), (2 - row + uv.getY(i)) / 3); return { m, a, o: cross(g, o => new THREE.ShaderMaterial({ ...o, ...glass, depthTest: false, uniforms: { local: m, map: { value: signs }, a }, vertexShader: LOCAL, fragmentShader: `uniform sampler2D map; uniform float a; varying vec3 vP; varying vec2 vU; void main() { ${CUT} vec4 c = texture2D(map, vU); gl_FragColor = vec4(c.rgb, c.a * a); if (c.a * a < 0.01) discard; }` })) }; };
  const ask = sign(0, .98), answer = sign(1, .78), place = (list, m) => { for (const o of list) { o.matrix.copy(m); o.matrixWorldNeedsUpdate = true; } };

  // ───────── hueco del parabrisas
  const { w, h, r } = OPEN, X = w / 2, Y = h / 2, shape = new THREE.Shape().moveTo(-X + r, -Y).lineTo(-.325, -Y).lineTo(0, -Y).lineTo(.325, -Y).lineTo(X - r, -Y).absarc(X - r, -Y + r, r, -Math.PI / 2, 0).lineTo(X, Y - r).absarc(X - r, Y - r, r, 0, Math.PI / 2).lineTo(.325, Y).lineTo(0, Y).lineTo(-.325, Y).lineTo(-X + r, Y).absarc(-X + r, Y - r, r, Math.PI / 2, Math.PI).lineTo(-X, -Y + r).absarc(-X + r, -Y + r, r, Math.PI, Math.PI * 1.5);
  put(new THREE.ShapeGeometry(shape, 10), new THREE.ShaderMaterial({ uniforms: U, vertexShader: RELIEF + 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, relief(position.x), 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(0.0); }', colorWrite: false, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }), 0);
  const edge = shape.getPoints(10), V = [], K = []; edge.forEach((a, i) => { const b = edge[(i + 1) % edge.length]; for (const [q, z] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]) { V.push(q.x, q.y, -.022 * z); K.push(z); } }); const rim = new THREE.BufferGeometry(); rim.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); rim.setAttribute('k', new THREE.Float32BufferAttribute(K, 1));
  put(rim, new THREE.ShaderMaterial({ ...inside, side: THREE.DoubleSide, uniforms: U, vertexShader: RELIEF + 'attribute float k; varying float v; void main() { v = k; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, 0.0, relief(position.x)), 1.0); }', fragmentShader: 'varying float v; void main() { gl_FragColor = vec4(vec3(0.07, 0.08, 0.10) * (1.6 - v), 1.0); }' }), 6);

  // ───────── hora: de dia entra el sol; de noche queda la luz de techo y la calle
  const cache = {}, load = k => cache[k] ??= texture(k + '.webp').then(t => { t.flipY = false; t.anisotropy = 4; return t; }); let want = 0;
  async function setSun(alt) {
    const id = ++want, d = smooth(-7, 5, alt), [a, b] = await Promise.all([load(d > .004 ? 'dia' : 'noche'), load(d < .996 ? 'noche' : 'dia')]); if (id !== want) return; const warm = 1 - smooth(3, 20, alt);
    U.mapA.value = a; U.mapB.value = b; U.day.value = d; U.tint.value.setRGB(1, lerp(1, .84, warm), lerp(1, .66, warm)); U.light.value.setRGB(lerp(.60, 1, d), lerp(.56, lerp(1, .88, warm), d), lerp(.58, lerp(1, .74, warm), d)); U.scatter.value.setRGB(lerp(.015, .07, d), lerp(.17, lerp(.55, .46, warm), d), lerp(.26, lerp(.62, .48, warm), d));
  }

  // ───────── sonido
  let bits = null, pour = null, deep = null; const said = new Set();
  const heard = !sound ? Promise.resolve() : Promise.all([sound.load('agua.mp3'), sound.load('sonidos.mp3')]).then(([a, s]) => { if (a) { pour = sound.loop(a, .15, 8.15); deep = sound.loop(a, 8.55, 16.55); bits = s; } }).catch(e => console.error('sonido', e));
  const once = (k, on, cue, o) => { if (on && !said.has(k)) { said.add(k); if (bits) sound.shot(bits, ...cue, o); } };

  // ───────── la historia
  let t0 = null, before = 0, laps = 0; const pos = new THREE.Vector3(), quat = new THREE.Quaternion(), eul = new THREE.Euler(), size = new THREE.Vector3(), m4 = new THREE.Matrix4(), hold = new THREE.Vector3(), way = new THREE.Vector3();
  const set = (o, x, y, z, a, b, c, s = 1) => { o.matrix.compose(pos.set(x, y, z), quat.setFromEuler(eul.set(a, b, c)), size.setScalar(s)); o.matrixWorldNeedsUpdate = true; };
  function update(t, eye, door = 1) {
    const dt = clamp(t - before, 0, .1); before = t; if (door < .5) { t0 = null; laps = 0; said.clear(); } else if (t0 === null) t0 = t; let s = t0 === null ? 0 : t - t0; if (window.__seg !== null) s = +window.__seg; else if (s > T.loop) { t0 = t; s = 0; laps++; said.clear(); }
    const up = clamp(s / T.full), base = laps ? lerp(LOW, START, smooth(0, .5, s)) : START, down = smooth(T.drain, T.dry, s), level = lerp(lerp(base, HIGH, up * up * (3 - 2 * up)), LOW, down), flow = (laps ? smooth(0, .4, s) : 1) * (1 - smooth(T.full - 1.2, T.full, s)), full = smooth(T.full - 1, T.full + 1.5, s) * (1 - down);
    // un parabrisas esta muy inclinado: parado frente al auto se miraria casi solo el techo. Pasados unos 9 grados el interior se inclina para acompaniar (el plano del papel no se mueve)
    const ex = eye.x - shift, tilt = clamp(eye.y / Math.max(eye.z, .05), -2, 2), lean = -Math.sign(tilt) * Math.max(0, Math.abs(tilt) - .15) * .8; car.matrix.elements[9] = -lean; car.matrixWorldNeedsUpdate = true;
    U.time.value = t % 1000; U.eye.value.set(ex, eye.y + lean * eye.z, eye.z); U.level.value = level; U.flow.value = flow; U.hop.value = s; U.leak.value = smooth(-.28, .02, level) * (s < T.drain ? 1 : 1 - smooth(T.drain + 1, T.drain + 3, s)); U.agit.value = lerp(1.5, .7, full) * smooth(LOW, LOW + .08, level) + .35 * smooth(0, .2, down) * (1 - down);
    for (const f of floats) {
      const L = level - f.sink, k = smooth(0, .10, L - f.rest[1]), a = t * .33 + f.p, y = Math.max(f.rest[1], L) + k * Math.sin(t * 2.1 + f.p) * .005, lay = f.lay || f.rot, mv = smooth(0, .30, L - f.rest[1]);
      set(f.o, lerp(f.rest[0], f.to[0] + Math.sin(a) * f.sway[0], mv), y, lerp(f.rest[2], f.to[1] + Math.cos(a * 1.3) * f.sway[1], mv), lerp(f.rot[0], lay[0], k) + k * Math.sin(t * 1.7 + f.p) * f.tip, lerp(f.rot[1], lay[1] + Math.sin(t * f.spin + f.p) * .8, mv) , lerp(f.rot[2], lay[2], k) + k * Math.cos(t * 1.4 + f.p) * f.tip);
    }
    // el pinito cuelga, y bajo el agua se da vuelta porque flota
    const sub = smooth(hang.y - .20, hang.y - .02, level), ang = Math.sin(t * 1.9) * lerp(.16, .10, sub) + sub * (1.85 + .10 * Math.sin(t * .7)); m4.makeTranslation(0, -.055, 0); set(pine, hang.x, hang.y, hang.z, .12, Math.sin(t * .8) * .5 * (1 - sub), ang); pine.matrix.multiply(m4);
    for (const f of fish) {
      if (f.a0 > 0 && s < T.land) {
        const q = (s - T.hop) / (T.land - T.hop); f.o.visible = flyer.visible = q > 0; if (q <= 0) continue; leap(q, hold); leap(q + .03, way).sub(hold); const wig = t * 22; f.o.material.uniforms.wig.value = flyer.material.uniforms.wig.value = wig;
        // cae donde despues sigue nadando
        hold.y = lerp(hold.y, level - .10, smooth(.6, 1, q)); set(f.o, hold.x, hold.y, hold.z, 0, Math.atan2(-way.z, way.x) * .45, Math.atan2(way.y, Math.hypot(way.x, way.z)) * .8, f.s); place([flyer], f.o.matrix); continue;
      }
      if (f.a0 > 0) flyer.visible = false;
      f.o.visible = s > f.at && s < T.drain + 1; if (!f.o.visible) continue; swim(f, s, level, hold); swim(f, s + .08, level, way).sub(hold); f.o.material.uniforms.wig.value = t * 9 + f.p;
      set(f.o, hold.x, hold.y, hold.z, 0, Math.atan2(-way.z, way.x), clamp(way.y * 6, -.25, .25), f.s);
    }
    const q = (s - T.drain - .2) / 3; shark.visible = q > 0 && q < 1; if (shark.visible) set(shark, lerp(-.78, .78, q), level + .004 + Math.sin(t * 1.4) * .004, -1.0 + Math.sin(q * 6) * .02, 0, Math.PI, Math.sin(t * 2) * .05);
    // pregunta, y despues la marca que contesta
    const inA = spring((s - T.ask) * .8), outA = smooth(T.answer - .5, T.answer, s), inB = spring((s - T.answer) * .8), outB = smooth(T.bye, T.bye + 1.1, s), bob = Math.sin(t * 1.6) * .008;
    ask.a.value = smooth(T.ask, T.ask + .3, s) * (1 - outA); answer.a.value = smooth(T.answer + .15, T.answer + .5, s) * (1 - outB); set(ask.o[0], 0, .0 + bob + outA * .10, lerp(-.30, .085, inA), 0, Math.sin(t * .9) * .05, -.035, lerp(.4, 1, clamp(inA, 0, 1.2))); set(answer.o[0], .165, .005 + bob, lerp(-.30, .085, inB), 0, Math.sin(t * .9) * .05, -.03, lerp(.4, 1, clamp(inB, 0, 1.2)) * (1 - .3 * outB)); ask.m.value.copy(ask.o[0].matrix); answer.m.value.copy(answer.o[0].matrix); place([ask.o[1]], ask.m.value); place([answer.o[1]], answer.m.value);
    for (const o of ask.o) o.visible = ask.a.value > .01; for (const o of answer.o) o.visible = answer.a.value > .01;
    set(badge[0], -.385, lerp(lerp(-.42, .005, clamp(inB, 0, 1.15)), -.55, outB) + bob * 1.4, lerp(lerp(-.32, .09, clamp(inB, 0, 1.1)), -.20, outB), Math.sin(t * 1.1) * .08, lerp(-7.2, 0, clamp(inB, 0, 1.05)) + Math.sin(t * .8) * .25, Math.sin(t * .7) * .04); mBadge.value.copy(badge[0].matrix); place([badge[1]], mBadge.value); for (const o of badge) o.visible = s > T.answer && outB < .99;
    if (pour) { pour(.75 * flow + .16 * U.leak.value * (1 - flow)); deep(.85 * smooth(-.15, .15, level)); }
    if (t0 !== null && window.__seg === null) { once('golpe', s > .05, CUE.golpe, { gain: .9 }); once('salto', s > T.hop, CUE.pop, { gain: .5, rate: 1.4 }); once('plaf', s > T.land - .08, CUE.golpe, { gain: .8, rate: 1.35 }); once('ask', s > T.ask, CUE.pop, { gain: .8 }); once('pop', s > T.answer, CUE.pop, { gain: .7, rate: .85 }); once('marca', s > T.answer + .35, CUE.marca, { gain: .7, fx: true }); once('des', s > T.drain, CUE.desague, { gain: .85 }); }
  }
  return { root, setSun, relief(z) { U.rz.value = z; }, update, heard, light: U.light.value, log: () => ({ title: 'Sancor Seguros', text: 'Incendio, granizo e inundación, según el plan. El pato va gratis. (Propuesta de demostración, no oficial.)' }), opening() { if (bits) sound.shot(bits, ...CUE.carton, { gain: .9, rate: 1.7, fx: true }); }, lite(on) { U.calm.value = on ? 0 : 1; bubbles.visible = !on; } };
}
