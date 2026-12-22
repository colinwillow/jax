// THE FIRST CITY STREET SECTION: the layout table (metres). x = east, y = north, the crossroads' middle at 0, 0; h = height. One table for the plan drawing, the blockout and (later) the game part.
// Sized from OUR things: the truck is ~4 m wide, the Rambler 2.5 m, the tightest circle R 4.2 m; she runs 6.8 m/s, jumps 2.4 m, ~4.8 m with the second jump. Kit walls: 3 m tiles, 2.5 m levels.
export const L = {
  lane: 5, park: 3.4, walk: 6, kerb: .15,
  roads: [
    { id: 'main', name: 'TOWER STREET', lanes: 2, parkL: 1, parkR: 1, walk: 6, pts: [[0, 5, 0], [0, 30, 0], [0, 60, 1.7], [0, 95, 3.8], [-2, 115, 4.6], [-9, 136, 5], [-22, 154, 5]] },
    { id: 'west', name: 'MARKET STREET', lanes: 2, parkL: 1, parkR: 0, walk: 6, pts: [[-8.4, 0, 0], [-40, 0, 0], [-74, 0, 0]] },
    { id: 'ramp', name: 'HIGHWAY RAMP', lanes: 2, parkL: 0, parkR: 0, walk: 0, deck: 1, pts: [[8.4, 0, 0], [24, 0, 0], [44, 1, 1.6], [62, 7, 3.4], [75, 21, 5.2], [79, 40, 7], [74, 60, 8.6], [61, 77, 9.8], [42, 89, 10.6], [20, 95, 10.8], [0, 97, 10.8], [-24, 97, 10.8], [-50, 96, 10.8]] },
    { id: 'south', name: 'CANAL STREET', lanes: 2, parkL: 0, parkR: 0, walk: 4.5, pts: [[4, -8.4, 0], [13, -24, 0], [19.6, -35.4, 0]] } ],
  // footprints: [x0, y0, x1, y1] or a polygon, h, storeys of 2.5 m
  b: [
    { id: 'MART', n: 'THE MART', r: [-11, -28.8, -1, -14.4], h: 12.5, hero: 1, c: '#ff4fa3' },
    { id: 'S1', n: 'noodle bar + rooms', r: [-30, -29.4, -15, -14.4], h: 17.5, c: '#ff7a3a' },
    { id: 'S2', n: 'pawn / repair', r: [-48, -29.4, -30, -14.4], h: 10, c: '#38e1ff' },
    { id: 'S3', n: 'parking deck (open, climbable)', r: [-69, -32.4, -48, -14.4], h: 7.5, c: '#ffd23a' },
    { id: 'S4', n: 'THE WEDGE: big corner screen', p: [[24.5, -14.4], [45, -14.4], [45, -39], [38.7, -39]], h: 27.5, hero: 1, c: '#b56bff' },
    { id: 'S5', n: 'laundry + rooms', r: [45, -32.4, 63, -14.4], h: 12.5, c: '#38e1ff' },
    { id: 'N1', n: 'corner arcade', r: [-32.4, 11, -14.4, 29], h: 22.5, c: '#ff4fa3' },
    { id: 'N2', n: 'shops + rooms', r: [-32.4, 29, -14.4, 47], h: 15, c: '#ff7a3a' },
    { id: 'N3', n: 'tall block', r: [-32.4, 51, -14.4, 69], h: 30, c: '#38e1ff' },
    { id: 'N4', n: 'shops + rooms', r: [-29.4, 69, -14.4, 87], h: 17.5, c: '#b56bff' },
    { id: 'N5', n: 'clinic', r: [-50.4, 11, -32.4, 29], h: 12.5, c: '#38e1ff' },
    { id: 'N6', n: 'tall block', r: [-69, 11, -50.4, 29], h: 25, c: '#ff4fa3' },
    { id: 'E1', n: 'low corner: records', r: [14.4, 11, 32.4, 26], h: 10, c: '#38e1ff' },
    { id: 'E3', n: 'hotel', r: [14.4, 44, 32.4, 62], h: 22.5, c: '#ff4fa3' },
    { id: 'E4', n: 'shops', r: [14.4, 62, 26.4, 77], h: 12.5, c: '#ff7a3a' },
    { id: 'E5', n: 'workshops under the ramp', r: [38, 26, 59, 44], h: 7.5, c: '#ffd23a' } ],
  alleys: [ { n: 'ALLEY MOUTH (side alley, fire escape to the roofs)', r: [-15, -34, -11, -14.4] }, { n: 'alley 2', r: [-46, 47, -14.4, 51] } ],
  yard: { n: 'back court', r: [-27, -34, -11, -29.4] },
  comeFrom: { n: 'from the NIGHT ALLEY (puzzle door, tunnel, back door)', p: [[-6, -62], [-6, -29]] },
  plaza: { n: 'POCKET PARK: steps, trees, bushes, cover', r: [14.4, 26, 34, 44] },
  tower: { n: 'THE TOWER', x: -5, y: 238, r: 17, top: 23, h: 128 },
  door: [-6, -14.4],
  cars: [[-19, -6.5, 90], [-34, -6.5, 90], [-6.7, 26, 0], [6.7, 40, 0], [-6.7, 58, 0], [6.7, 20, 0]],
  stops: [{ n: 'bus stop', x: 11, y: 34 }],
  lamps: [], trees: [[18, 30], [25, 29], [31, 34], [20, 40], [29, 41], [11.6, 50], [11.6, 66], [-11.6, 40], [-11.6, 62], [-11.6, 80], [-24, 8], [-44, 8]],
  hero: [
    [1, -6, -11, 'MART DOOR: the first view. Tower dead ahead, ramp rising on the right'],
    [2, 0, -1.5, 'CROSSROADS: 3 crossings, signals; the open fight floor, ~29 m face to face'],
    [3, 27.5, -11, 'THE WEDGE: a knife-edge corner with the biggest screen'],
    [4, 24, 35, 'POCKET PARK: cover on foot, the quiet spot'],
    [5, 0, 88, 'UNDER THE HIGHWAY: 6 m clear, pillars, dripping light'],
    [6, -13, -24, 'ROOF ROUTE: fire escape, mart roof, over the alley, onto the noodle bar'],
    [7, -46, 101, 'ROADWORKS GAP: the deck stops. A jump now, the join later'] ],
  joins: [[-58, 96, 'LATER: the deck runs on to the RACE TRACK', -1, 0], [-80, 0, 'LATER: next city section (west)', -1, 0], [21.5, -38.5, 'LATER: canal side (south)', .5, -.87], [-28, 161, 'LATER: tower plaza', -.6, .8]] };
/* WHERE IT SITS IN THE NIGHT ALLEY'S WORLD (agreed with the mart: its shop is x -39.3..-24.6, z 29.8..39.8, floor y 600; the front doors x -39, z 34.8, 2.4 m wide, she walks out toward -x):
   north here = -x there, east here = -z there, no mirroring. The SIDEWALK is y 600 (flush with the shop's sill), the asphalt .15 lower. Keep everything south of n -36 clear: the alley's own walls start at x -18 */
export const world = (e, n, h = 0) => [-53.7 - n, 599.85 + h, 28.8 - e];
/* helpers shared by both views */
export const half = r => ({ l: r.lanes * L.lane / 2 + (r.parkL ? L.park : 0), r: r.lanes * L.lane / 2 + (r.parkR ? L.park : 0) });
export function curve(p, step = 2) { const o = [], P = i => p[Math.max(0, Math.min(p.length - 1, i))]; for (let i = 0; i < p.length - 1; i++) { const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let k = 0; k < n; k++) { const t = k / n; o.push([0, 1, 2].map(q => { const m0 = (c[q] - a[q]) / 2, m1 = (d[q] - b[q]) / 2, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[q] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[q] + (t3 - t2) * m1; })); } } o.push(p.at(-1).slice()); return o; }
export function side(c, u) { return c.map((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + (b[1] - a[1]) / l * u, p[1] - (b[0] - a[0]) / l * u, p[2]]; }); }   /* u > 0 = to the right of travel */
