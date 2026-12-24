// THE SKATE DISTRICT: three top-down plans (docs/SKATETOWN.md). Metres, y = south on the map, heights in metres.
//   V: street corners [x, y, radius, height]   P: park pieces { k, n, p: [[x, y, h]...], w, h, d: 1 easy 2 mid 3 daring }   L: ways through the park for the race { n, a, b: [x, y] near the street, p: [[x, y]...], how }
export const CANAL = { id: 'canal', name: 'CANAL STREET', hook: 'A drained canal cuts through the whole block: drop in anywhere, carve it, pop out where you like.', hw: 3.5, start: [-44, 42],
  V: [[70, 42, 13, 0], [70, 12, 7.5, 0], [38, 12, 6.8, .5], [38, -6, 6.8, 1], [70, -6, 7.5, 1.5], [70, -50, 24, 3], [20, -50, 8, 4], [20, -26, 8, 4.4], [-14, -26, 8, 5.4], [-14, -50, 8, 7], [-64, -50, 14, 8.5], [-64, 26, 0, 5.5], [-64, 50, 0, 5], [-64, 72, 9, 3], [-96, 72, 11, .8], [-96, 42, 9, 0]],
  country: [[-100, -64], [-44, -64], [-44, -30], [-100, -30]],
  P: [
    { k: 'canal', n: 'THE CANAL', p: [[-52, -19], [-46, -14], [-39, -7.5], [-31, -2], [-22, 1], [-12, 2.5], [-2, 5.5], [7, 11.5], [15, 19.5], [22, 28]], w: 10, h: 3, d: 1 }, { k: 'bowl', n: 'THE POOL', p: [[-38, 21], [-24, 21]], w: 11, h: 2.6, d: 2 },
    { k: 'rail', n: 'BRIDGE RAIL', p: [[-60, 24, 5.6], [-54, 32, 3.8], [-42, 38.4, .9]], d: 3 }, { k: 'stair', n: 'STAIRS, THREE RAILS', p: [[-6, 33], [-6, 22]], w: 6, h: 1.8, d: 1 },
    { k: 'dock', n: 'DOCK GAP', p: [[46, 25], [60, 25]], w: 6, h: 1.4, d: 2 }, { k: 'roof', n: 'ROOF TO ROOF', p: [[27, -16, 4], [6, -14, 4.6]], w: 9, h: 4.5, d: 3 },
    { k: 'qp', n: 'QUARTER PIPES', p: [[-46, 34], [-20, 34]], w: 2.4, h: 2.4, d: 1 }, { k: 'pipe', n: 'UNDER THE BRIDGE', p: [[-83, 57], [-48, 57]], w: 8, h: 2.6, d: 2 },
    { k: 'ledge', n: 'KERBS + PLANTERS', p: [[8, 8], [30, 6]], w: 1, h: .5, d: 1 }, { k: 'wall', n: 'WALL RIDE', p: [[54, -14], [54, -40]], w: 1, h: 5, d: 2 }, { k: 'dirt', n: 'DIRT JUMPS + BARN', p: [[-52, -40], [-24, -36]], w: 7, h: 1.6, d: 1 }, { k: 'rail', n: 'THE LONG RAIL', p: [[4, -14, 5.2], [-10, -9, 3.6], [-26, 8, 1.6], [-46, 11, .7]], d: 3 }],
  props: [['tower', -80, -48], ['barn', -84, -20, 14, 9], ['green', -36, -60, 18, 7]],
  L: [{ n: 'A', p: [[14, 40], [22, 28], [31, 14]], how: 'out of the straight, up the canal end' }, { n: 'B', p: [[40, -8], [27, -16], [6, -14], [-10, -24]], how: 'kicker, roof to roof' }, { n: 'C', p: [[-14, -26], [-24, -10], [-31, -2], [-46, -14], [-62, -12]], how: 'through the canal' }, { n: 'D', p: [[-62, 22], [-54, 32], [-42, 40]], how: 'the rail down off the bridge' }] };
export const HILL = { id: 'hill', name: 'TWELVE STEPS', hook: 'The block lies on a hill: roll in at the farm on top and every stair, roof and rail carries you down to the plaza.', hw: 3.5, start: [-20, -48],
  V: [[66, -48, 18, 9], [66, -2, 14, 5], [14, -2, 0, 3.2], [-44, -2, 0, .9], [-78, -2, 12, .4], [-78, 46, 14, 0], [26, 46, 12, 0], [26, 20, 7, 1], [-44, 20, 9, 3.4], [-44, -2, 0, 5.8], [-44, -48, 12, 9]],
  country: [[-100, -66], [84, -66], [84, -56], [-100, -56]],
  P: [
    { k: 'stair', n: 'THE BIG STAIRS', p: [[10, -39], [10, -11]], w: 8, h: 5, d: 2 }, { k: 'rail', n: 'HILL RAIL', p: [[30, -42, 9.6], [36, -26, 7.4], [28, -8, 4.8]], d: 3 }, { k: 'roof', n: 'ROOF STEPS', p: [[-28, -36, 9.4], [-20, -24, 7], [-14, -13, 5]], w: 9, h: 5, d: 3 }, { k: 'wall', n: 'RETAINING WALL', p: [[-30, 9], [6, 9]], w: 1, h: 3, d: 2 },
    { k: 'bowl', n: 'PLAZA BOWL', p: [[46, 30], [62, 30]], w: 11, h: 3, d: 1 }, { k: 'qp', n: 'QUARTER PIPES', p: [[40, 48], [74, 48]], w: 2.4, h: 2.4, d: 1 }, { k: 'ledge', n: 'TERRACE LEDGES', p: [[-34, 33], [0, 33]], w: 1, h: .6, d: 1 }, { k: 'pipe', n: 'HALF PIPE UNDERPASS', p: [[-54, 10], [-34, 10]], w: 8, h: 3, d: 2 }, { k: 'dock', n: 'DOCK GAP', p: [[-66, 14], [-66, 34]], w: 7, h: 1.4, d: 2 }, { k: 'dirt', n: 'FARM DIRT JUMPS', p: [[48, -34], [48, -16]], w: 8, h: 1.6, d: 1 }],
  props: [['tower', -66, -44], ['barn', 6, -61, 16, 8], ['green', -84, -30, 8, 16]],
  L: [{ n: 'A', p: [[22, -46], [36, -26], [28, -4]], how: 'the hill rail' }, { n: 'B', p: [[-54, -4], [-62, 12], [-66, 24], [-60, 44]], how: 'off the kerb, the dock gap' }, { n: 'C', p: [[-6, 44], [-10, 33], [-18, 22]], how: 'up over the ledges' }] };
export const CROSS = { id: 'cross', name: 'UNDER THE FLYOVER', hook: 'Two streets cross in the middle and everything happens under the flyover: pipe, bowl, wall rides, all lines meet there.', hw: 3.5, start: [-32, 28],
  V: [[24, -46, 13, 0], [70, -46, 16, .5], [70, 2, 9, 1.5], [44, 2, 7, 1.5], [44, 46, 10, 0], [20, 46, 12, .5], [-11, 2, 0, 5.4], [-44, -46, 13, 3], [-80, -46, 13, 2], [-80, -8, 8, 1.5], [-56, -8, 7, 1.5], [-56, 16, 7, 1], [-80, 16, 7, .5], [-80, 46, 10, 0], [-44, 46, 13, 0]],
  country: [[-100, -64], [-52, -64], [-52, -56], [-100, -56]],
  P: [
    { k: 'pipe', n: 'FLYOVER PIPE', p: [[-24, 4], [-10, 24]], w: 8, h: 3, d: 2 }, { k: 'bowl', n: 'THE CLOVER', p: [[-12, 38], [-2, 38]], w: 11, h: 2.8, d: 1 }, { k: 'wall', n: 'PIER WALL RIDES', p: [[4, 12], [14, 26]], w: 1, h: 5, d: 2 }, { k: 'roof', n: 'MARKET ROOFS', p: [[-22, -40, 4], [-6, -40, 4.6], [-12, -24, 5.2]], w: 9, h: 4.6, d: 3 },
    { k: 'rail', n: 'LONG RAIL', p: [[14, 30, 4], [24, 22, 2.4], [38, 12, .9]], d: 3 }, { k: 'dock', n: 'DOCK GAP', p: [[52, -28], [52, -10]], w: 7, h: 1.4, d: 2 }, { k: 'stair', n: 'STATION STAIRS', p: [[22, -20], [38, -20]], w: 8, h: 2, d: 1 }, { k: 'ledge', n: 'BENCHES + KERBS', p: [[18, -4], [34, -4]], w: 1, h: .5, d: 1 }, { k: 'qp', n: 'QUARTER PIPES', p: [[56, 14], [56, 42]], w: 2.4, h: 2.4, d: 1 }, { k: 'dirt', n: 'DIRT + GREENHOUSE', p: [[-68, -32], [-52, -32]], w: 8, h: 1.6, d: 1 }],
  props: [['tower', -92, -56], ['barn', -62, -61, 14, 7], ['green', -40, -14, 8, 14]],
  L: [{ n: 'A', p: [[4, -18], [22, -20], [52, -12], [66, 0]], how: 'stairs and dock gap' }, { n: 'B', p: [[20, 42], [2, 38], [-20, 10], [-36, -12], [-52, -10]], how: 'through the pipe' }, { n: 'C', p: [[-58, 16], [-60, 32], [-52, 44]], how: 'over the yard wall' }] };
export const ALL = [CANAL, HILL, CROSS];
