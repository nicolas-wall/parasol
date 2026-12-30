// Tapa en acordeon: el carton se pliega hacia los dos costados, como un parasol de auto. El frente es una foto del propio papel, igual que en la puerta.
import * as THREE from 'three';
import { Door } from './puerta.js';
const FOLDS = 2, SHUT = 84 * Math.PI / 180, DOOR = 122 * Math.PI / 180;

/** Alto del carton sobre su plano medio: rx = donde estan los pliegues, rz = cuanto sobresale cada uno. */
export const RELIEF = 'uniform float rx[5], rz[5]; float relief(float x) { float z = rz[4]; for (int i = 3; i >= 0; i--) if (x < rx[i + 1]) z = mix(rz[i], rz[i + 1], (x - rx[i]) / (rx[i + 1] - rx[i])); return z; }';
// lo que no es carton: muesca del espejo, manijas y puntas (metros desde el centro del carton de 1.3 x .6; los mismos numeros estan en tools/arte.py)
export const HOLES = `float cut(vec2 p) { p.y = 0.3 - p.y; float d = p.y < 0.022 ? abs(p.x) - 0.06 : length(p - vec2(0.0, 0.022)) - 0.06; for (int i = 0; i < 4; i++) { float x = i == 0 ? -0.50 : i == 1 ? -0.19 : i == 2 ? 0.19 : 0.50; d = min(d, length(vec2(max(abs(p.x - x) - 0.037, 0.0), p.y - 0.051)) - 0.013); } vec2 q = abs(p - vec2(0.0, 0.3)) - vec2(0.60, 0.25); return min(d, 0.05 - length(max(q, 0.0))); }`;

export class Shade extends Door {
  /** size: hueco que se abre; x: cuanto se corre su centro respecto de la imagen de tracking; board: dibujo del carton entero, por si una parte quedo fuera de la foto; folds: x de los pliegues reales, que son los mismos por donde se dobla */
  constructor(size, x = 0, board = null, folds = [-.65, -.325, 0, .325, .65]) {
    super(size); const [w, h] = size, W = w / 2, V = [], S = [], I = []; for (const l of this.leaves) { this.group.remove(l.pivot); l.m.geometry.dispose(); l.m.material.dispose(); } this.leaves = [];
    // cada panel tiene sus propios vertices, para que el pliegue quede marcado
    for (const s of [-1, 1]) for (let i = 0; i < FOLDS; i++) { const o = V.length / 3; for (const [u, v] of [[0, -.5], [1, -.5], [1, .5], [0, .5]]) { V.push((i + u) / FOLDS, v * h, 0); S.push(s, i); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('half2', new THREE.Float32BufferAttribute(S, 2)); g.setIndex(I);
    this.fold = { value: new THREE.Vector2() }; this.rz = { value: [0, 0, 0, 0, 0] }; this.at = { value: new THREE.Vector3(0, 0, 2) }; this.group.position.x = x; if (board) board.colorSpace = THREE.NoColorSpace;
    this.sheet = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { ...this.u, fold: this.fold, rx: { value: folds }, rz: this.rz, at: this.at, shift: { value: x }, board: { value: board }, span: { value: board ? new THREE.Vector2(board.userData.width, board.userData.height) : new THREE.Vector2(1, 1) }, has: { value: board ? 1 : 0 } },
      vertexShader: `${RELIEF} attribute vec2 half2; uniform vec2 size, fold; uniform float shift; varying vec2 paper, q; varying float lit, bend, sd; void main() { float a = half2.x < 0.0 ? fold.x : fold.y, u = position.x * size.x, pw = size.x / ${FOLDS}.0, odd = mod(half2.y, 2.0), e = position.x * ${FOLDS}.0 - half2.y;
        paper = vec2(half2.x * (size.x - u) + shift, position.y); q = vec2(e, position.y / size.y + 0.5); sd = half2.x; bend = sin(a); lit = (odd < 0.5 ? 1.0 : -1.0) * half2.x;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(half2.x * (size.x - u * cos(a)), position.y, pw * mix(e, 1.0 - e, odd) * sin(a) + relief(paper.x) * cos(a), 1.0); }`,
      fragmentShader: `${RELIEF} ${HOLES} uniform vec3 at; uniform sampler2D map, board; uniform vec2 span; uniform float has, shift; uniform mat3 H; uniform vec3 light; varying vec2 paper, q; varying float lit, bend, sd;
        void main() { if (cut(vec2(paper.x - shift, paper.y)) < 0.0) discard; float z = relief(paper.x); vec3 p = H * vec3(paper + (paper - at.xy) * z / (at.z - z), 1.0); vec2 m = min(p.xy / p.z, 1.0 - p.xy / p.z); float off = has * smoothstep(0.03, 0.0, min(m.x, m.y)); vec3 c = mix(texture2D(map, p.xy / p.z).rgb, texture2D(board, vec2((paper.x + 0.5) / span.x, paper.y / span.y + 0.5)).rgb, off) * (1.0 + bend * (lit > 0.0 ? -0.34 : -0.06)); bool front = gl_FrontFacing == (sd < 0.0);
          if (!front) { float r = sin(q.y * 190.0 + sin(q.x * 9.0) * 1.5) * 0.5 + 0.5; c = mix(vec3(0.52, 0.56, 0.60), vec3(0.93, 0.95, 0.97), 0.35 + 0.35 * r + 0.3 * sin(q.x * 3.0 + q.y * 5.0)) * mix(vec3(0.6), light, 0.8) * (lit > 0.0 ? 0.80 : 1.0); }      // reverso de aluminio
          float d = min(q.x, 1.0 - q.x); c *= 1.0 - 0.30 * bend * (1.0 - smoothstep(0.0, 0.05, d)); gl_FragColor = vec4(c, 1.0); }` }));
    this.sheet.frustumCulled = false; this.sheet.renderOrder = 40; this.group.add(this.sheet); this.pose(0);
  }
  /** shot trae ademas como estaba plegado el carton en la foto (z) y desde donde se lo miraba (eye). */
  open(shot) { super.open(shot); if (shot.z) { this.rz.value = [...shot.z]; this.at.value.fromArray(shot.eye); } }
  update(dt, loading) { super.update(this.t < 0 ? dt : dt * 1.9, loading); }      // se abre mas rapido que una puerta: en un segundo ya se ve el auto
  pose(a, b = a) { if (!this.sheet) return super.pose(a, b); this.fold.value.set(a, b).multiplyScalar(SHUT / DOOR); this.sheet.visible = this.t >= 0; }
}
