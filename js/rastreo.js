// Seguimiento fino de una imagen plana. MindAR la encuentra; esto la sigue cuadro a cuadro con precision menor a un pixel:
// compara zonas del grabado con el video (Lucas-Kanade con brillo y contraste normalizados) y ajusta una homografia robusta.
// Coordenadas del marcador: ancho = 1, x derecha, y arriba, centro en 0. Homografias 3x3 por filas: (x, y, 1) -> pixel del cuadro, medido desde su centro (y hacia abajo).
const R = 6, N = (2 * R + 1) ** 2, WIDTHS = [48, 96, 192, 384], CELLS = [[3, 4], [4, 5], [6, 8], [8, 10]];

export const mul3 = (a, b) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return o; };
export const inv3 = m => { const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C; return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(v => v / D); };
export const at3 = (m, x, y) => { const w = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w]; };
/** Homografia que lleva 4 puntos a otros 4. */
export function quad(src, dst) {
  const A = []; src.forEach(([x, y], i) => { const [u, v] = dst[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
  const h = solve(A); return h && [...h, 1];
}
function solve(A) {      // Gauss con pivoteo; A = [matriz | termino]
  const n = A.length; for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (Math.abs(A[p][c]) < 1e-12) return null; [A[c], A[p]] = [A[p], A[c]];
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; if (f) for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; }
  }
  const x = new Array(n); for (let r = n - 1; r >= 0; r--) { let s = A[r][n]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r]; } return x;
}
const half = ({ d, w, h }) => { const W = w >> 1, H = h >> 1, o = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0, i = y * 2 * w, j = y * W; x < W; x++, i += 2, j++) o[j] = (d[i] + d[i + 1] + d[i + w] + d[i + w + 1] + 2) >> 2; return { d: o, w: W, h: H }; };

/** Lienzo de lectura, en la pagina o en un hilo. */
export function canvas(w, h) { const c = typeof document === 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }); return [c, c.getContext('2d', { willReadFrequently: true })]; }

export class Tracker {
  /** img: imagen del marcador ya cargada. folds: x de los pliegues del carton, bordes incluidos (null = papel plano). */
  constructor(img, folds = null) {
    this.folds = folds; this.z = folds && folds.map(() => 0); this.K = folds ? folds.findIndex(x => x >= .5) : 0;      // K = pliegues que la imagen deja medir; los de mas alla se copian del zigzag
    this.aspect = img.width / img.height; const H = 1 / this.aspect; this.corners = [[-.5, H / 2], [.5, H / 2], [.5, -H / 2], [-.5, -H / 2]]; this.reset();
    this.levels = WIDTHS.map((tw, l) => {
      const th = Math.round(tw * H), [, x] = canvas(tw, th);
      // achicado de a mitades: el navegador, de un solo salto, deja dientes
      let src = img, sw = img.width, sh = img.height; while (sw > tw * 2) { const [c, q] = canvas(sw = sw >> 1, sh = sh >> 1); q.drawImage(src, 0, 0, sw, sh); src = c; }
      x.drawImage(src, 0, 0, tw, th); const px = x.getImageData(0, 0, tw, th).data, g = new Float32Array(tw * th); for (let i = 0; i < g.length; i++) g[i] = px[i * 4 + 1];
      const b = new Float32Array(g.length), K = [1, 2, 1]; for (let y = 0; y < th; y++) for (let X = 0; X < tw; X++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += K[i + 1] * K[j + 1] * g[Math.min(th - 1, Math.max(0, y + j)) * tw + Math.min(tw - 1, Math.max(0, X + i))]; b[y * tw + X] = s / 16; }
      const [nx, ny] = CELLS[l], out = [], m = R + 1, SW = tw + 1, S = [0, 1, 2].map(() => new Float64Array(SW * (th + 1)));
      for (let y = 0; y < th; y++) for (let X = 0, r = [0, 0, 0]; X < tw; X++) { const k = y * tw + X, e = X && X < tw - 1 && y && y < th - 1, gx = e ? b[k + 1] - b[k - 1] : 0, gy = e ? b[k + tw] - b[k - tw] : 0, o = (y + 1) * SW + X + 1; r[0] += gx * gx; r[1] += gx * gy; r[2] += gy * gy; for (let q = 0; q < 3; q++) S[q][o] = S[q][o - SW] + r[q]; }
      for (let cy = 0; cy < ny; cy++) for (let cx = 0; cx < nx; cx++) {
        let best = null; const x0 = m + cx * (tw - 2 * m) / nx, x1 = m + (cx + 1) * (tw - 2 * m) / nx, y0 = m + cy * (th - 2 * m) / ny, y1 = m + (cy + 1) * (th - 2 * m) / ny;
        for (let y = Math.ceil(y0); y < y1; y++) for (let X = Math.ceil(x0); X < x1; X++) { const o = (y - R) * SW + X - R, p = o + 2 * R + 1, o2 = o + SW * (2 * R + 1), p2 = o2 + 2 * R + 1, [a, c, d] = S.map(s => s[p2] - s[p] - s[o2] + s[o]), e = (a + d) / 2 - Math.sqrt((a - d) ** 2 / 4 + c * c); if (!best || e > best.e) best = { e, X, y }; }
        if (best) out.push(this.patch(b, tw, th, best.X, best.y));
      }
      return { tw, patches: out.filter(Boolean) };
    });
    this.buf = new Float32Array(N); this.obs = new Float64Array(6 * 100); this.res_ = new Float64Array(100);
  }
  patch(b, tw, th, X, Y) {
    const t = new Float32Array(N), gx = new Float32Array(N), gy = new Float32Array(N); let m = 0, k = 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++, k++) { const q = (Y + j) * tw + X + i; t[k] = b[q]; gx[k] = (b[q + 1] - b[q - 1]) / 2; gy[k] = (b[q + tw] - b[q - tw]) / 2; m += t[k]; }
    m /= N; let s = 0; for (k = 0; k < N; k++) { t[k] -= m; s += t[k] * t[k]; } s = Math.sqrt(s); if (s < 40) return null; let mx = 0, my = 0; for (k = 0; k < N; k++) { t[k] /= s; gx[k] /= s; gy[k] /= s; mx += gx[k]; my += gy[k]; }
    let a = 0, c = 0, d = 0; for (k = 0; k < N; k++) { gx[k] -= mx / N; gy[k] -= my / N; a += gx[k] * gx[k]; c += gx[k] * gy[k]; d += gy[k] * gy[k]; } const D = a * d - c * c; if (D < 1e-9) return null;
    return { x: (X + .5) / tw - .5, y: ((th / 2) - (Y + .5)) / tw, t, gx, gy, I: [d / D, -c / D, a / D] };
  }
  /** Tramo de carton en x: [pliegue, avance dentro del tramo, largo]. */
  span(x) { const F = this.folds; let k = 0; while (k < F.length - 2 && x > F[k + 1]) k++; return [k, (x - F[k]) / (F[k + 1] - F[k]), F[k + 1] - F[k]]; }
  col(k) { return k < this.K ? k : k - 2; }
  reset() { if (this.folds) this.z = this.folds.map(() => 0); this.H = null; this.vel = null; this.last = null; this.miss = 0; this.score = 0; this.firm = 0; }
  /** Prepara el cuadro: gris (Uint8Array) de w x h; cx, cy = donde cae el centro del video dentro de ese recorte. */
  frame(gray, w, h, cx = w / 2, cy = h / 2, f = Math.max(w, h) * .8) { this.f = f; this.cx = cx; this.cy = cy; this.pyr = [{ d: gray, w, h }]; }
  level(l) { while (this.pyr.length <= l) this.pyr.push(half(this.pyr[this.pyr.length - 1])); return this.pyr[l]; }      // los tamanos chicos se calculan solo si hacen falta

  /** Mejora H en un nivel. Devuelve la homografia nueva, o null si no hay de donde agarrarse. */
  refine(H, l, its, reach) {
    const { tw, patches } = this.levels[l], c = this.corners.map(q => at3(H, ...q)), size = Math.sqrt(Math.abs((c[2][0] - c[0][0]) * (c[3][1] - c[1][1]) - (c[2][1] - c[0][1]) * (c[3][0] - c[1][0])) / 2 * this.aspect);
    const lv = Math.min(3, Math.max(0, Math.round(Math.log2(size / tw)))), im = this.level(lv), sc = 1 / (1 << lv), W = im.w - 2, HH = im.h - 2, D = im.d, st = 1 / tw, buf = this.buf, cx = this.cx, cy = this.cy, O = this.obs, FO = this.folds, Z = this.z, E = FO ? eyeFrom(H, this.f) : [0, 0, 1]; let cnt = 0; let seen = 0;
    const iw = im.w, h0 = H[0], h1 = H[1], h2 = H[2], h3 = H[3], h4 = H[4], h5 = H[5], h6 = H[6], h7 = H[7], h8 = H[8];
    for (const p of patches) {
      // dentro de una zona tan chica la perspectiva es practicamente lineal: centro (u0, v0) y pasos por pixel del grabado
      // lo que sobresale del plano se ve corrido, alejandose del punto que esta justo frente al ojo: (X, Y) = donde cae sobre el plano
      let X = p.x, Y = p.y, g1 = 1, gk = 0, dk = 0; if (FO) { const [k, a, len] = this.span(X), z = Z[k] + a * (Z[k + 1] - Z[k]), e = E[2] - z; gk = z / e; dk = (Z[k + 1] - Z[k]) / len * E[2] / (e * e) * (p.y - E[1]); g1 = 1 + gk + (Z[k + 1] - Z[k]) / len * E[2] / (e * e) * (p.x - E[0]); X += gk * (p.x - E[0]); Y += gk * (p.y - E[1]); }
      const q = h6 * X + h7 * Y + h8, pu = (h0 * X + h1 * Y + h2) / q, pv = (h3 * X + h4 * Y + h5) / q, u0 = (pu + cx) * sc - .5, v0 = (pv + cy) * sc - .5, k0 = st * sc / q;
      const jx = -(h1 - pu * h7) * k0, jy = -(h4 - pv * h7) * k0, ax = (h0 - pu * h6) * k0 * g1 - jx * dk, ay = (h3 - pv * h6) * k0 * g1 - jy * dk, bx = jx * (1 + gk), by = jy * (1 + gk), mx = R * (Math.abs(ax) + Math.abs(bx)) + 1, my = R * (Math.abs(ay) + Math.abs(by)) + 1; if (u0 < mx || v0 < my || u0 > W - mx || v0 > HH - my) continue;
      let dx = 0, dy = 0, ncc = 0, ok = true; const t = p.t, gx = p.gx, gy = p.gy, I0 = p.I[0], I1 = p.I[1], I2 = p.I[2];
      for (let it = 0; it < its; it++) {
        const uc = u0 + dx * ax + dy * bx, vc = v0 + dx * ay + dy * by; if (uc < mx || vc < my || uc > W - mx || vc > HH - my) { ok = false; break; }
        let k = 0, m = 0, ss = 0;
        for (let j = -R; j <= R; j++) { let u = uc + j * bx - R * ax, v = vc + j * by - R * ay;
          for (let i = 0; i <= 2 * R; i++, k++, u += ax, v += ay) { const ui = u | 0, vi = v | 0, fu = u - ui, o = vi * iw + ui, a = D[o], c = D[o + iw], e = a + (D[o + 1] - a) * fu, s = e + (c + (D[o + iw + 1] - c) * fu - e) * (v - vi); buf[k] = s; m += s; ss += s * s; } }
        m /= N; const n = 1 / (Math.sqrt(Math.max(0, ss - N * m * m)) || 1); let ex = 0, ey = 0; ncc = 0;
        for (k = 0; k < N; k++) { const e = (buf[k] - m) * n, r = e - t[k]; ncc += e * t[k]; ex += gx[k] * r; ey += gy[k] * r; }
        const sx = I0 * ex + I1 * ey, sy = I1 * ex + I2 * ey; dx -= sx; dy -= sy; if (Math.abs(dx) > reach || Math.abs(dy) > reach) { ncc = 0; break; } if (sx * sx + sy * sy < 3e-4) break;
      }
      if (!ok) continue; seen++; if (ncc > .45) { const k = cnt++ * 6; O[k] = X * tw; O[k + 1] = Y * tw; O[k + 2] = X * tw + dx * g1; O[k + 3] = Y * tw + dx * dk - dy * (1 + gk); O[k + 4] = ncc * ncc; O[k + 5] = p.x; }
    }
    if (cnt < Math.max(5, seen * .22)) return null;
    // movimiento dentro del plano del marcador: x' = G x, con G cerca de la identidad (minimos cuadrados con pesos de Tukey)
    // si el carton esta plegado, de paso ajusta cuanto sobresale cada pliegue: es la misma cuenta con unas incognitas mas
    let G = [1, 0, 0, 0, 1, 0, 0, 0, 1], inl = 0, lim = 6, qual = 0; const u = 1 / (tw / 2), res = this.res_, K = FO ? this.K : 0, n = 8 + K, rx = new Float64Array(n + 1), ry = new Float64Array(n + 1), dz = new Float64Array(K), ex = E[0] * 2, ey = E[1] * 2;
    const relief = (i, x, y) => { let a = 0, b = 0; if (K) { const [k, t] = this.span(O[i * 6 + 5]), d = ((1 - t) * dz[this.col(k)] + t * dz[this.col(k + 1)]) / E[2]; a = d * (x - ex); b = d * (y - ey); } return [a, b]; };
    for (let it = 0; it < 4; it++) {
      for (let i = 0; i < cnt; i++) { const x = O[i * 6] * u, y = O[i * 6 + 1] * u, q = G[6] * x + G[7] * y + 1, [ra, rb] = relief(i, x, y), a = ((G[0] * x + G[1] * y + G[2]) / q + ra) / u - O[i * 6 + 2], b = ((G[3] * x + G[4] * y + G[5]) / q + rb) / u - O[i * 6 + 3]; res[i] = Math.sqrt(a * a + b * b); }
      const med = res.slice(0, cnt).sort()[cnt >> 1]; lim = Math.max(.6, Math.min(lim, med * 4 + .1)); inl = 0; qual = 0; const A = Array.from({ length: n }, () => new Float64Array(n + 1));
      for (let i = 0; i < cnt; i++) {
        const r = res[i] / lim; if (r >= 1) continue; inl++; qual += O[i * 6 + 4]; const k = 1 - r * r, w = O[i * 6 + 4] * k * k, x = O[i * 6] * u, y = O[i * 6 + 1] * u, X = O[i * 6 + 2] * u, Y = O[i * 6 + 3] * u;
        rx.fill(0); ry.fill(0); rx[0] = ry[3] = x; rx[1] = ry[4] = y; rx[2] = ry[5] = 1; rx[6] = -x * X; rx[7] = -y * X; ry[6] = -x * Y; ry[7] = -y * Y; rx[n] = X - x; ry[n] = Y - y;
        if (K) { const [q, t] = this.span(O[i * 6 + 5]); for (const [c, v] of [[this.col(q), 1 - t], [this.col(q + 1), t]]) { rx[8 + c] += v * (x - ex) / E[2]; ry[8 + c] += v * (y - ey) / E[2]; } }
        for (let a = 0; a < n; a++) { const p = w * rx[a], q = w * ry[a]; if (p || q) for (let b = a; b <= n; b++) A[a][b] += p * rx[b] + q * ry[b]; }
      }
      if (inl < 5) return null; for (let a = 0; a < n; a++) { A[a][a] += a < 6 ? 1e-4 : a < 8 ? .02 : 0; for (let b = 0; b < a; b++) A[a][b] = A[b][a]; }      // apenas atada a no deformarse, por si se ve solo una parte
      // el carton esta quieto: cuanto mas se lo mira, menos se le permite cambiar de forma
      for (let k = 0; k < K; k++) { A[8 + k][8 + k] += .02 + this.firm; A[8 + k][n] -= .02 * Z[k]; }
      const g = solve(A); if (!g) return null; G = [1 + g[0], g[1], g[2], g[3], 1 + g[4], g[5], g[6], g[7], 1]; for (let k = 0; k < K; k++) dz[k] = g[8 + k];
    }
    if (K) this.z = Z.map((_, k) => Math.max(-.2, Math.min(.2, Z[this.col(k)] + dz[this.col(k)])));
    const M = [tw * u, 0, 0, 0, tw * u, 0, 0, 0, 1], Mi = [1 / (tw * u), 0, 0, 0, 1 / (tw * u), 0, 0, 0, 1], out = mul3(mul3(mul3(H, Mi), G), M); this.move = Math.max(Math.abs(G[2]), Math.abs(G[5]), Math.abs(G[0] - 1), Math.abs(G[1]), Math.abs(G[3]), Math.abs(G[4] - 1)) / u; this.inl = inl; this.seen = seen; this.qual = Math.sqrt(qual / inl); this.lim = lim; return out.map(v => v / out[8]);
  }
  fit(H, from) { const z = this.z, out = this.adjust(H, from); if (!out) this.z = z; return out; }
  adjust(H, from) {
    const c = this.corners.map(q => at3(H, ...q)), size = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]), top = size > 260 ? 3 : 2; let good = null;
    for (let l = from; l <= top; l++) { const last = l === top; for (let k = 0; k < (from < 2 && l === from ? 2 : last ? 5 : 1); k++) { if (last && k && this.move < .35) break; const h = this.refine(H, l, l === from ? 6 : 4, l === from ? 7 : 4); if (!h || this.inl < this.seen * .35) { if (l === from) return null; this.inl = good[0]; this.seen = good[1]; l = 9; break; } H = h; good = [this.inl, this.seen]; } }      // con desenfoque lo fino no se ve: alcanza con lo grueso
    // un agarre dudoso es peor que ninguno: pocas zonas de acuerdo, o de acuerdo a medias, no cuentan
    if (this.inl < Math.max(8, this.seen * .45) || this.lim > (this.inl > this.seen * .7 ? 3 : 1.8) || this.qual < .68) return null; const q = this.corners.map(k => at3(H, ...k)); let s = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4], d = q[(i + 2) % 4], k = (b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]); if (k <= 100) return null; s += k; } return H;
  }
  /** Busqueda gruesa alrededor de H: prueba corrimientos y se queda con el que mas se parece. */
  seek(H) {
    const { tw, patches } = this.levels[0], c = this.corners.map(q => at3(H, ...q)), size = Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]), lv = Math.min(3, Math.max(0, Math.round(Math.log2(size / tw)))), im = this.level(lv), sc = 1 / (1 << lv), D = im.d, iw = im.w, st = sc * 2 / tw, step = size * .055; let best = null;
    const P = patches.map(p => { const q = H[6] * p.x + H[7] * p.y + H[8], u = (H[0] * p.x + H[1] * p.y + H[2]) / q, v = (H[3] * p.x + H[4] * p.y + H[5]) / q; return { t: p.t, u, v, ax: (H[0] - u * H[6]) / q * st, ay: (H[3] - v * H[6]) / q * st, bx: -(H[1] - u * H[7]) / q * st, by: -(H[4] - v * H[7]) / q * st }; });
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) {
      let s = 0, n = 0; for (const p of P) { const u0 = (p.u + i * step + this.cx) * sc, v0 = (p.v + j * step + this.cy) * sc; let m = 0, ss = 0, x = 0, k = 0, ok = true;
        for (let b = 0; b <= 2 * R && ok; b += 2) for (let a = 0; a <= 2 * R; a += 2) { const u = u0 + (a - R) / 2 * p.ax + (b - R) / 2 * p.bx | 0, v = v0 + (a - R) / 2 * p.ay + (b - R) / 2 * p.by | 0; if (u < 0 || v < 0 || u >= iw || v >= im.h) { ok = false; break; } const g = D[v * iw + u]; m += g; ss += g * g; x += g * p.t[b * (2 * R + 1) + a]; k++; }
        if (!ok) continue; n++; const sd = Math.sqrt(Math.max(1, ss - m * m / k)); s += (x - m / k * this.tsum(p.t)) / sd; }
      if (n >= 6) { s /= n; if (!best || s > best.s) best = { s, i, j }; } }
    if (!best) return null; const x = best.i * step, y = best.j * step; return [H[0] + x * H[6], H[1] + x * H[7], H[2] + x * H[8], H[3] + y * H[6], H[4] + y * H[7], H[5] + y * H[8], H[6], H[7], H[8]];
  }
  tsum(t) { this.sums ??= new Map(); let s = this.sums.get(t); if (s === undefined) { s = 0; for (let b = 0; b <= 2 * R; b += 2) for (let a = 0; a <= 2 * R; a += 2) s += t[b * (2 * R + 1) + a]; this.sums.set(t, s); } return s; }
  /** Para dibujar: el plano medio del carton ENTERO (no solo de la imagen) y cuanto sobresale de el cada pliegue. */
  board() {
    if (!this.folds) return { H: this.H, z: null }; const F = this.folds, z = [...this.z], n = F.length; for (let k = this.K; k < n; k++) z[k] = z[k - 1] + z[k - 2] - z[k - 3];
    const mx = F.reduce((a, b) => a + b) / n, mz = z.reduce((a, b) => a + b) / n, b = F.reduce((s, x, k) => s + (x - mx) * (z[k] - mz), 0) / F.reduce((s, x) => s + (x - mx) ** 2, 0), a = mz - b * mx, [ex, ey, ez] = eyeFrom(this.H, this.f);
    const H = mul3(this.H, [ez - b * ex, 0, -a * ex, -b * ey, ez, -a * ey, -b, 0, ez - a]); return { H: H.map(v => v / H[8]), z: z.map((v, k) => v - a - b * F[k]) };
  }
  /** Zona del video donde se espera el marcador (pixeles centrados), con aire alrededor; null = mirar todo. */
  area() {
    if (!this.H) return null; const c = this.corners.map((q, i) => { const p = at3(this.H, ...q), v = this.vel?.[i] || [0, 0]; return [p[0] + v[0], p[1] + v[1]]; }), xs = c.map(p => p[0]), ys = c.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), d = Math.min(...ys), e = Math.max(...ys), m = 12 + (.08 + Math.min(.25, 1.2 * Math.hypot(...(this.vel?.[0] || [0, 0])) / Math.max(b - a, 1))) * Math.max(b - a, e - d); return [a - m, d - m, b + m, e + m];
  }
  /** Sigue el marcador en el cuadro actual. guess: homografia de MindAR, para arrancar o recuperarse. */
  track(guess) {
    let out = null; const old = this.H;
    if (old) { const c0 = this.corners.map(q => at3(old, ...q)); if (this.vel) { const h = quad(this.corners, c0.map((q, i) => [q[0] + this.vel[i][0], q[1] + this.vel[i][1]])); out = h && (this.fit(h, 2) || this.fit(h, 1)); } out ||= this.fit(old, 1) || this.fit(old, 0); }
    if (!out && guess) {
      out = this.fit(guess, 1) || this.fit(guess, 0);
      // muy plegado no alcanza con suponerlo plano: prueba arrancar del zigzag, para un lado y para el otro
      for (const a of this.folds ? [.045, -.045] : []) { if (out) break; const z = this.z; this.z = this.folds.map((_, k) => k % 2 ? -a : a); this.firm = 0; out = this.fit(guess, 1) || this.fit(guess, 0); if (!out) this.z = z; }
      if (out) this.vel = null;
    }
    // perdido hace muy poco: suele seguir cerca de donde estaba
    if (!out && (old || this.last)) { const near = this.seek(old || this.last); out = near && this.fit(near, 0); }
    if (!out) { const l = old || this.last, m = this.miss + 1; this.reset(); if (m < 20) { this.last = l; this.miss = m; } return null; }
    this.last = null; this.miss = 0;
    if (old) { const a = this.corners.map(q => at3(old, ...q)), b = this.corners.map(q => at3(out, ...q)); this.vel = b.map((q, i) => [(q[0] - a[i][0]) * .85, (q[1] - a[i][1]) * .85]); }
    this.firm = Math.min(3, this.firm + .05); this.H = out; this.score = this.inl / this.seen; return out;
  }
}

/** Distancia focal del telefono, estimada sola a partir de como se deforma el marcador al inclinarlo. */
export class Focal {
  constructor(guess) { this.guess = guess; this.a = this.b = 0; }
  get value() { const x = (this.b + .02) / (this.a + .02); return this.guess / Math.sqrt(Math.min(2.2, Math.max(.45, x))); }
  /** H con el origen de pixeles en el centro del cuadro. */
  add(H) {
    const f = this.guess, c1 = [H[0] / f, H[3] / f, H[6]], c2 = [H[1] / f, H[4] / f, H[7]], s = (c1[0] ** 2 + c1[1] ** 2 + c2[0] ** 2 + c2[1] ** 2) / 2;
    const A = [(c1[0] * c2[0] + c1[1] * c2[1]) / s, (c1[0] ** 2 + c1[1] ** 2 - c2[0] ** 2 - c2[1] ** 2) / s / 2], B = [-c1[2] * c2[2] / s, (c2[2] ** 2 - c1[2] ** 2) / s / 2]; const dk = .997; this.a *= dk; this.b *= dk; for (const i of [0, 1]) { this.a += A[i] * A[i] * .1; this.b += A[i] * B[i] * .1; }
  }
}
/** Posicion del ojo en el sistema del marcador. H centrada en el medio del cuadro. */
export function eyeFrom(H, f) {
  let a = [H[0] / f, -H[3] / f, -H[6]], b = [H[1] / f, -H[4] / f, -H[7]], t = [H[2] / f, -H[5] / f, -H[8]]; const n = v => Math.hypot(...v), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], s = (t[2] < 0 ? 2 : -2) / (n(a) + n(b)); a = a.map(v => v * s); b = b.map(v => v * s); t = t.map(v => v * s);
  const na = n(a), nb = n(b), p = a.map((v, i) => v / na + b[i] / nb), q = a.map((v, i) => v / na - b[i] / nb), np = n(p), nq = n(q), r1 = p.map((v, i) => (v / np + q[i] / nq) / Math.SQRT2), r2 = p.map((v, i) => (v / np - q[i] / nq) / Math.SQRT2), r3 = [r1[1] * r2[2] - r1[2] * r2[1], r1[2] * r2[0] - r1[0] * r2[2], r1[0] * r2[1] - r1[1] * r2[0]];
  return [-dot(r1, t), -dot(r2, t), -dot(r3, t)];
}
/** Suavizado que frena mucho lo quieto y casi nada lo que se mueve (One Euro, con una sola velocidad para todo el grupo). */
export class Smooth {
  constructor(min, beta, dcut = 1.5) { Object.assign(this, { min, beta, dcut, x: null }); }
  reset() { this.x = null; }
  push(x, dt) {
    if (!this.x) { this.x = [...x]; this.last = [...x]; this.d = x.map(() => 0); return this.x; } const k = c => 1 - Math.exp(-2 * Math.PI * c * dt), kd = k(this.dcut);
    this.d = this.d.map((d, i) => d + kd * ((x[i] - this.last[i]) / dt - d)); const v = Math.sqrt(this.d.reduce((s, d) => s + d * d, 0) / x.length), a = k(this.min + this.beta * v); this.x = this.x.map((p, i) => p + a * (x[i] - p)); this.last = [...x]; return this.x;
  }
}
