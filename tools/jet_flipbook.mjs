// JET FLIPBOOKS (build 413): draws the two looping jet sprite sheets procedurally in a headless Chromium canvas and writes
// textures/fx/jet_boot.webp + textures/fx/jet_pack.webp. 8 x 4 frames of 128 x 256 (1024 x 1024), flame pointing DOWN from the nozzle at the
// top centre, black background (drawn additive). Stylised: the intensity is banded into cel steps (white-hot core -> cyan -> magenta tips) with
// soft band edges, shock diamonds pulse down the axis, turbulence is a looping (cross-faded) value noise.  Run: node tools/jet_flipbook.mjs
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..');
const { chromium } = createRequire(root + '/')('playwright');
const browser = await chromium.launch(); const page = await browser.newPage();
const draw = (P) => page.evaluate((P) => {
  const C = 8, R = 4, W = 128, H = 256, N = C * R, cv = document.createElement('canvas'); cv.width = C * W; cv.height = R * H; const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
  let s = P.seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, T = new Float32Array(64 * 64 * 64); for (let i = 0; i < T.length; i++) T[i] = rnd();
  const fr = x => x - Math.floor(x), sm = t => t * t * (3 - 2 * t), at = (x, y, z) => T[((x & 63) * 64 + (y & 63)) * 64 + (z & 63)];
  const vn = (x, y, z) => { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = sm(fr(x)), v = sm(fr(y)), w = sm(fr(z)); let r = 0;
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) r += at(xi + a, yi + b, zi + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); return r; };
  const fbm = (x, y, z) => .55 * vn(x, y, z) + .3 * vn(x * 2.1, y * 2.1, z * 1.7 + 9) + .15 * vn(x * 4.3, y * 4.3, z * 2.9 + 21);
  const ramp = [[0, 0, 0, 0], [.16, .55, .05, .5], [.34, 1, .2, .85], [.52, .15, .85, 1], [.72, .55, 1, 1], [.88, 1, 1, 1]]; // [I, r, g, b]: magenta -> cyan -> white
  const col = I => { let k = 0; for (let i = 0; i < ramp.length; i++) if (I >= ramp[i][0]) k = i; const a = ramp[k], b = ramp[Math.min(k + 1, ramp.length - 1)];
    const t = b === a ? 0 : (I - a[0]) / (b[0] - a[0]), e = Math.min(1, Math.max(0, (t - .82) / .18)); /* cel bands with a soft step */ const m = e * e * (3 - 2 * e);
    const f = I < ramp[1][0] ? I / ramp[1][0] : 1; return [(a[1] + (b[1] - a[1]) * m) * f, (a[2] + (b[2] - a[2]) * m) * f, (a[3] + (b[3] - a[3]) * m) * f]; };
  const img = g.getImageData(0, 0, cv.width, cv.height), D = img.data;
  for (let f = 0; f < N; f++) { const ph = f / N, ox = (f % C) * W, oy = Math.floor(f / C) * H;
    const tl = P.len * (1 + P.flick * Math.sin(ph * 6.283 * 3) * .5); // tail length flicker (loops: 3 cycles)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = (x + .5 - W / 2) / (W / 2), v = (y + .5) / H; if (v > tl + .08) continue;
      const q = v / tl; /* 0 at the mouth, 1 at the tip */
      const noise = (z0) => fbm(u * P.nx, v * P.ny - (ph + z0) * P.spd, (ph + z0) * 2) ; const nz = noise(0) * (1 - ph) + noise(-1) * ph; // looping cross-fade
      const dia = .5 + .5 * Math.cos(q * P.dia * 6.283 - ph * 6.283 * P.diaR); // shock diamonds travelling down
      let w = P.w0 * Math.pow(Math.max(0, 1 - q), P.taper) * (1 + P.bulge * Math.sin(Math.min(1, q * 2.2) * 3.1416)) * (1 - P.pinch * (1 - dia) * (1 - q));
      w *= 1 + (nz - .5) * P.turb * (.3 + q); const xo = (vn(v * 3 - ph * 4, ph * 2, 5) - .5) * P.wob * q; const r = Math.abs(u - xo) / Math.max(.001, w);
      let I = Math.pow(Math.max(0, 1 - r), 1.15) * Math.pow(Math.max(0, 1 - q), P.fall); I *= .75 + .5 * nz; I *= 1 + P.diaK * (dia - .5) * (1 - q);
      if (q < .03) I *= q / .03 * .5 + .5; I = Math.min(1, I * P.gain); if (I < .02) continue;
      const c = col(I), o = ((oy + y) * cv.width + ox + x) * 4; D[o] = Math.min(255, c[0] * 255); D[o + 1] = Math.min(255, c[1] * 255); D[o + 2] = Math.min(255, c[2] * 255); } }
  g.putImageData(img, 0, 0); return cv.toDataURL('image/webp', .9);
}, P);
const sheets = {
  jet_boot: { seed: 7, len: .62, flick: .12, w0: .5, taper: .9, bulge: .25, pinch: .45, dia: 3, diaR: 2, diaK: 1.1, turb: .5, wob: .12, nx: 3, ny: 5, spd: 2, fall: .8, gain: 1.25 },
  jet_pack: { seed: 11, len: .9, flick: .14, w0: .55, taper: .7, bulge: .35, pinch: .3, dia: 4, diaR: 3, diaK: .8, turb: 1.1, wob: .3, nx: 3.5, ny: 6, spd: 3, fall: .55, gain: 1.3 } };
for (const k in sheets) { const url = await draw(sheets[k]); const out = path.join(root, 'textures/fx', k + '.webp'); fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log(out, fs.statSync(out).size); }
await browser.close();
