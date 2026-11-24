/* Facilities screen art: a cartoon of each upgrade, traced from a reference
   photo in the style of the hub's weight room (flat shapes, soft edges,
   team colors on the parts a school would brand). Each builder returns a
   decorative 240 x 135 SVG. Fixed colors are fill attributes; team colors
   come from CSS classes (fa-team…) so they follow ui.setTheme. */
(function (XC) {
  'use strict';

  const U = XC.util;
  const s = U.svg;

  let artCount = 0;
  const pts = (list) => list.map(([x, y]) => `${U.round(x, 2)},${U.round(y, 2)}`).join(' ');
  // A fill: '.name' is a CSS class (team colors), anything else a color.
  const paint = (fill) => (fill && fill[0] === '.' ? { class: fill.slice(1) } : { fill });
  // `soft` rounds the corners by stroking the shape in its own color.
  const softly = (fill, soft) => (soft ? (fill[0] === '.' ? { 'stroke-width': soft, 'stroke-linejoin': 'round', class: `${fill.slice(1)} fa-soft` } : { stroke: fill, 'stroke-width': soft, 'stroke-linejoin': 'round' }) : {});
  const P = (list, fill, extra = {}) => s('polygon', Object.assign({ points: pts(list) }, paint(fill), softly(fill, extra.soft), extra.attrs));
  const R = (x, y, width, height, fill, extra = {}) => s('rect', Object.assign({ x, y, width, height }, paint(fill), extra));
  const Ln = (x1, y1, x2, y2, stroke, width = 0.6, extra = {}) => s('line', Object.assign({ x1, y1, x2, y2, stroke, 'stroke-width': width, 'stroke-linecap': 'round' }, extra));
  const Path = (d, fill, extra = {}) => s('path', Object.assign({ d }, paint(fill), extra));
  const Stroke = (d, stroke, width, extra = {}) => s('path', Object.assign({ d, fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, extra));

  const frame = (kind, title, ...children) => s('svg', {
    viewBox: '0 0 240 135',
    class: `fac-art__svg fac-art__svg--${kind}`,
    preserveAspectRatio: 'xMidYMid slice',
    'aria-hidden': 'true',
    focusable: 'false',
    'data-title': title
  }, ...children);

  const nameOf = (school) => (school.short || school.name || '').toUpperCase();

  // A smooth curve through the points (Catmull-Rom), as a list of points.
  function spline(list, steps = 8) {
    const out = [];
    for (let i = 0; i < list.length - 1; i++) {
      const p0 = list[i - 1] || list[i];
      const p1 = list[i];
      const p2 = list[i + 1];
      const p3 = list[i + 2] || p2;
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        const t2 = t * t;
        const t3 = t2 * t;
        out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3)));
      }
    }
    out.push(list[list.length - 1]);
    return out;
  }

  // A painted line that widens as it comes toward the viewer: width(y).
  function ribbon(list, width) {
    const line = spline(list);
    const a = [];
    const b = [];
    line.forEach((p, i) => {
      const p0 = line[Math.max(0, i - 1)];
      const p1 = line[Math.min(line.length - 1, i + 1)];
      const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1;
      const nx = -(p1[1] - p0[1]) / len;
      const ny = (p1[0] - p0[0]) / len;
      const w = width(p[1]) / 2;
      a.push([p[0] + nx * w, p[1] + ny * w]);
      b.push([p[0] - nx * w, p[1] - ny * w]);
    });
    return a.concat(b.reverse());
  }

  /* ---------- Training room ---------- */

  // Two oak treatment tables with gray pads and black wedges, a red stim
  // cart between them, resistance bands and ice sleeves on a painted block
  // wall, a TV, hanging towels, and a third table and hamper at the back.
  const OAK = '#CD8F47';
  const OAK_SIDE = '#B47634';
  const OAK_DARK = '#7A4A1E';
  const PAD = '#C9CBCD';
  const PAD_EDGE = '#9DA1A5';
  const WEDGE = '#25282C';

  function trainingRoom() {
    const rnd = U.mulberry32(41);
    const wall = [R(0, 0, 240, 99, '#EEEEEA')];
    for (let y = 3, row = 0; y < 99; y += 9, row++) {
      wall.push(Ln(0, y, 240, y, '#D6D7D2', 0.45));
      for (let x = row % 2 ? 0 : 9.5; x < 240; x += 19) wall.push(Ln(x, y, x, Math.min(99, y + 9), '#D6D7D2', 0.45));
    }
    const floor = [R(0, 98, 240, 37, '#24272B')];
    for (let i = 0; i < 160; i++) {
      floor.push(s('circle', { cx: U.round(rnd() * 240, 1), cy: U.round(99 + rnd() * 36, 1), r: U.round(0.2 + rnd() * 0.25, 2), fill: rnd() < 0.5 ? '#3A3E44' : '#4A4F55' }));
    }
    floor.push(R(0, 96.5, 240, 2.5, '#141619'));

    // Resistance bands on the left wall rack.
    const coil = (d, w = 2.4) => [Stroke(d, '#1C1E21', w), Stroke(d, '#4B5057', w, { 'stroke-dasharray': '0.7 1.1', 'stroke-linecap': 'butt' })];
    const bands = [
      R(0, 0, 16, 4.5, '#A7ADB3'), R(1, 1, 5, 2, '#D8DBDE'),
      R(0, 22, 7, 75, '#9AA0A6'), R(2, 24, 3, 71, '#7C8288'),
      ...coil('M1.5 40 L1.8 96'), ...coil('M4.5 44 L5 95'),
      R(0, 68, 2.5, 5, '#C6302F'), R(12, 82, 4, 4.5, '#2E8B4A'),
      ...coil('M5 4 C 6 30, 9 60, 11.5 96'),
      ...coil('M11 4 C 13 30, 18 55, 21 74', 2.1),
      Stroke('M21 74 L 24 79', '#6B3FA0', 1),
      Stroke('M19.5 75 L 28 78.5 L 24.5 82 Z', '#6B3FA0', 0.9),
      R(22, 80.5, 6, 1.8, '#1C1E21', { transform: 'rotate(-35 25 81.4)' }),
      Stroke('M18.5 82 L 26 85.5 L 22 89 Z', '#5B3590', 0.9),
      Stroke('M10.5 96 L 9 108 M 13 96 L 16.5 107', '#E3BE1C', 1.2),
      R(7, 107, 12, 2, '#1C1E21', { rx: 1 })
    ];

    // Ice compression sleeves on a rail.
    const sleeve = (x, w, y2, rim) => [
      R(x, 5, w, y2 - 5, '#1C1E21', { rx: 2.4 }),
      rim ? s('ellipse', { cx: x + w / 2, cy: y2 - 1.6, rx: w / 2 - 1, ry: 1.3, fill: 'none', stroke: '#2C9C9A', 'stroke-width': 0.9 }) : null,
      Ln(x + 1.2, 7, x + 1.2, y2 - 3, '#2C9C9A', 0.5)
    ];
    const sleeves = [
      R(70, 4.2, 55, 2, '#8E949A'),
      ...sleeve(73, 8, 21, false), R(75.5, 20, 2, 3.5, '#C0282E'),
      ...sleeve(81.5, 8, 21, false), R(84, 20, 2, 3, '#C0282E'),
      ...sleeve(90, 7.5, 14, true),
      ...sleeve(97.5, 8.5, 15.5, true),
      ...sleeve(103, 11, 19.5, true),
      ...sleeve(111, 13, 21.5, true), R(122, 9, 1.8, 4.5, '#C0282E')
    ];

    // TV, its cables, and notes on the wall.
    const tv = [
      R(119, -4, 42, 10.5, '#151719', { rx: 0.8 }),
      R(120.6, -4, 38.8, 8.6, '#2E6FB7'),
      R(120.6, 1.6, 38.8, 3, '#4A93DA'),
      R(130, -1, 1.2, 3, '#F4F4F4'), R(137, 0, 1.2, 2.6, '#1A1A1A'), R(146, -1, 1.2, 3, '#F4F4F4'),
      Stroke('M126 6.5 C 128 13, 136 13, 138.5 7', '#C9CDD2', 0.6),
      Stroke('M133.5 6.5 L 134 28', '#16181B', 0.55),
      Stroke('M142 6.5 L 142 27', '#16181B', 0.55),
      R(170, 10, 13, 10.5, '#FAFAF7'), Ln(172, 13, 181, 13, '#9AA0A6', 0.4), Ln(172, 15.5, 179, 15.5, '#9AA0A6', 0.4), Ln(172, 18, 180, 18, '#9AA0A6', 0.4),
      R(145, 13.5, 8.5, 7, '#FAFAF7'), Ln(146.5, 16, 152, 16, '#9AA0A6', 0.4), Ln(146.5, 18.2, 151, 18.2, '#9AA0A6', 0.4)
    ];

    // Back right: curtain, towels on a rail, cabinets, a third table, a hamper.
    const towel = (x0, x1, bottom, fill) => [
      Path(`M${x0} 21 L${x1} 21 L${x1 - 0.6} ${bottom - 2.5} Q ${(x0 + x1) / 2} ${bottom + 1.2} ${x0 + 0.6} ${bottom - 1.5} Z`, fill),
      Ln((x0 + x1) / 2 + 1, 23, (x0 + x1) / 2 - 0.5, bottom - 2, 'rgba(120, 95, 60, 0.35)', 0.5)
    ];
    const back = [
      P([[208, 0], [240, 0], [240, 44], [226, 46], [215, 30]], '#F6F6F3'),
      Ln(219, 6, 222, 38, '#E0E0DC', 0.5), Ln(228, 2, 230, 42, '#E0E0DC', 0.5), Ln(235, 4, 236, 40, '#E0E0DC', 0.5),
      R(149, 19.6, 69, 1.8, '#A0A6AC'),
      ...towel(151, 165, 36, '#EFE7DA'), ...towel(163, 171, 33, '#E5D7C1'), ...towel(170, 180, 38, '#D8C3A5'),
      ...towel(179, 188, 37, '#E9DECD'), ...towel(187, 196, 36, '#DCC9AE'), ...towel(195, 203, 36, '#EEE5D6'),
      ...towel(202, 211, 33, '#E3D4BD'), ...towel(209, 218, 31, '#F3EEE6'),
      // Third table and a box.
      P([[210, 47], [211.5, 29], [226, 28], [228, 47]], WEDGE, { soft: 1 }),
      R(216, 53, 24, 25, OAK), R(216, 53, 24, 2, OAK_DARK),
      R(211, 46.5, 29, 6.5, PAD, { rx: 1.6 }), R(211, 51, 29, 2, PAD_EDGE),
      P([[222, 44], [240, 43], [240, 51], [222, 51.5]], '#C99B55'), P([[222, 44], [240, 43], [240, 44.6], [222, 45.6]], '#DDB577'),
      // Drawer cabinet with a modality unit and a pile of towels.
      R(186, 52, 31, 26, OAK), R(186, 52, 31, 1.6, OAK_SIDE),
      ...[59, 66, 72].map((y) => Ln(187, y, 216, y, OAK_DARK, 0.5)),
      ...[55.5, 62.5, 69, 75].map((y) => R(199, y, 5, 0.9, '#8C8F93')),
      R(204, 46.5, 13.5, 6.5, '#E4E6E8', { rx: 0.8 }), R(208.5, 47.8, 6.5, 3, '#4A6A8A'),
      Path('M177 58 Q 177 50, 185 50.5 L 199 50 Q 206 51, 205 57 Q 200 61, 190 60 Q 180 61, 177 58 Z', '#F3F3F0'),
      Stroke('M181 55 Q 190 53, 200 55.5', '#D9D9D4', 0.5),
      // Steel cart.
      R(153, 52, 33, 21, '#B9BFC5'), R(153, 52, 33, 2.4, '#D7DBDF'), R(155, 56, 29, 15, '#AEB4BA'),
      Stroke('M161 51.5 L 162 49.8 L 176 49.8 L 177 51.5', '#8E949A', 0.7),
      // Hamper on a frame, with the curtain's foot.
      Stroke('M214 97 L 240 112 M 223 108 L 240 92', '#9AA0A6', 0.8),
      s('circle', { cx: 216, cy: 99.5, r: 1.6, fill: '#1C1E21' }), s('circle', { cx: 233, cy: 113, r: 1.6, fill: '#1C1E21' }),
      Path('M223 60 Q 230 55, 240 57 L 240 106 Q 230 108, 224 102 Z', '#F2F3F1'),
      Stroke('M223 61 Q 226 64, 229 61 Q 232 64, 235 60 Q 238 63, 240 60', '#D7D9D6', 0.6),
      Ln(230, 66, 231, 100, '#DCDEDB', 0.6)
    ];

    // The red cart with a stim unit, a bottle and its cable.
    const cart = [
      P([[81, 59], [90, 68], [90, 101], [82, 96]], OAK_SIDE),
      P([[90, 68], [123, 66], [122, 101], [90, 101]], OAK),
      P([[81, 58], [117, 57], [123, 66], [90, 68]], '#D3313A', { soft: 0.8 }),
      R(84, 61.5, 4, 1.3, '#F4F4F4', { transform: 'rotate(40 86 62)' }), R(97, 65.6, 6, 1.2, '#F4F4F4'), R(116, 61, 4, 1.2, '#F4F4F4'),
      P([[91.5, 69.5], [121.5, 68], [121.5, 71.5], [91.5, 72.5]], '#3A2A18'),
      R(92.5, 74, 28, 10, 'none', { stroke: OAK_DARK, 'stroke-width': 0.6 }),
      R(92.5, 86.5, 28, 12.5, 'none', { stroke: OAK_DARK, 'stroke-width': 0.6 }),
      R(103.5, 78.5, 6, 0.9, '#8C8F93'),
      P([[90, 101], [122, 101], [122, 103], [90, 103]], '#15171A'),
      Stroke('M98 51 V 48.2 H 109.5 V 51', '#A51F25', 1.4),
      R(95, 50.5, 17.5, 12, '#C1272D', { rx: 1 }), R(95, 50.5, 17.5, 2.2, '#D84A4F', { rx: 1 }),
      s('circle', { cx: 100.5, cy: 55.5, r: 1.7, fill: '#F0EDEA' }), s('circle', { cx: 106.5, cy: 55.5, r: 1.7, fill: '#F0EDEA' }),
      R(103, 58.5, 5, 1.6, '#5BA4E6'),
      P([[113, 57.2], [122, 60.2], [121.2, 62.8], [112.2, 59.8]], '#2A6FD6', { soft: 0.6 }),
      P([[115.5, 58], [118.5, 59], [117.7, 61.6], [114.7, 60.6]], '#F4F4F4'),
      Stroke('M101 61.5 C 96 74, 98 90, 103.5 92.5 C 108.5 94, 110.5 80, 108 62', '#141518', 0.9)
    ];

    // Left table: wedge, a long back pad, two foot pads, oak cabinet.
    const leftTable = [
      P([[96, 100], [108, 107], [108, 135], [96, 135]], OAK_SIDE),
      Ln(98, 104, 98, 135, '#5D6368', 1),
      P([[38, 120], [106, 114], [106, 135], [38, 135]], OAK),
      ...[48, 60, 72, 86].map((x) => Stroke(`M${x} ${121 - (x - 38) * 0.09} q 2 8 -1 16`, OAK_SIDE, 0.6)),
      Ln(56, 120, 56, 135, '#5D6368', 1.1),
      R(31, 27, 44, 37, WEDGE, { rx: 1.5 }),
      R(31, 27, 44, 2, '#3A3E43', { rx: 1 }),
      P([[76, 63], [91, 82], [91, 85.5], [76, 66.5]], PAD_EDGE, { soft: 1.2 }),
      P([[30, 63], [76, 63], [91, 82], [30, 86]], PAD, { soft: 1.4 }),
      Ln(32, 64.5, 75, 64.5, '#DADCDE', 0.7),
      Ln(30.5, 86.3, 91, 82.2, PAD_EDGE, 1.1),
      P([[28, 127], [79, 121], [79, 125.5], [28, 132]], PAD_EDGE, { soft: 1.4 }),
      P([[31, 86], [64, 84.5], [79, 121], [28, 127]], PAD, { soft: 1.6 }),
      P([[91, 82], [120, 112], [120, 116.5], [91, 86]], PAD_EDGE, { soft: 1.4 }),
      P([[80, 121], [120, 112], [120, 116.5], [80, 125.5]], PAD_EDGE, { soft: 1.4 }),
      P([[64.5, 84.5], [91, 82], [120, 112], [80.5, 121]], PAD, { soft: 1.6 }),
      Ln(64.2, 84.6, 79.8, 121.2, '#8C9095', 0.8),
      Ln(34, 89, 62, 87.6, '#D8DADC', 0.7), Ln(68, 87, 89, 85, '#D8DADC', 0.7)
    ];

    // Right table: wedge, open-shelf oak cabinet, long pads toward the right.
    const near = (t) => [120 + 80 * t, 57 + 35 * t];
    const far = (t) => [151 + 78 * t, 53 + 32 * t];
    const rightTable = [
      // Cabinet: near face with shelves, then the end panel.
      P([[122, 62], [177, 88], [178, 130], [124, 96]], OAK),
      P([[124.5, 66.5], [132, 70], [132, 95.5], [124.5, 92]], '#3B2A19'),
      P([[134, 71], [150, 78.5], [150, 93], [134, 86]], '#3B2A19'),
      P([[134, 89], [150, 96.5], [150, 109.5], [134, 101.5]], '#4A341E'),
      P([[152, 95.5], [174, 106], [174.5, 125], [152, 112.5]], '#4A341E'),
      P([[154, 105], [172, 113], [172.3, 123], [154, 113.5]], '#F4F1EC'),
      ...[[159, 112], [165, 115], [169.5, 119]].map(([x, y]) => s('circle', { cx: x, cy: y, r: 1, fill: '#C23A4A' })),
      Path('M136 80 Q 140 76, 147 79 L 149 88 Q 142 90, 136 85 Z', '#1D1F22'),
      P([[124, 96], [178, 130], [178, 133], [124, 99]], '#15171A'),
      P([[177, 91], [208, 89], [207, 123], [178, 130]], OAK_SIDE),
      ...[186, 194].map((x) => Stroke(`M${x} 92 q 2 14 -1 34`, '#9E6229', 0.6)),
      P([[178, 130], [207, 123], [207, 126], [178, 133]], '#15171A'),
      Ln(184, 92, 184, 129, '#6D7378', 1.1), Ln(205, 91, 205, 123.5, '#6D7378', 1.1),
      // Wedge and pads.
      P([[121, 28], [148, 27], [151, 53], [121, 54]], WEDGE, { soft: 1.2 }),
      Ln(122, 29, 147, 28.2, '#3A3E43', 0.8),
      P([near(0), near(1), [200, 96.5], [120, 61]], PAD_EDGE, { soft: 1.2 }),
      P([near(1), far(1), [229, 89], [200, 96.5]], PAD_EDGE, { soft: 1.2 }),
      P([near(0), far(0), far(1), near(1)], PAD, { soft: 1.4 }),
      Ln(...near(0.33), ...far(0.22), PAD_EDGE, 0.8),
      Ln(...[(near(0.33)[0] + far(0.22)[0]) / 2, (near(0.33)[1] + far(0.22)[1]) / 2], ...[(near(1)[0] + far(1)[0]) / 2, (near(1)[1] + far(1)[1]) / 2], PAD_EDGE, 0.8),
      Ln(124, 56.5, 150, 54.2, '#DADCDE', 0.7)
    ];

    return frame('training', 'Training room', ...wall, ...floor, ...back, ...tv, ...sleeves, ...bands, ...cart, ...rightTable, ...leftTable);
  }

  /* ---------- Track ---------- */

  // A red eight-lane track curving off to the left, with lane numbers and
  // yellow stagger marks, a black fence and parked cars on the left, and the
  // infield grass, a brick fieldhouse and the home stands at the back.
  function track() {
    const id = `fa-${++artCount}`;
    const rnd = U.mulberry32(7);
    const trees = [];
    for (let i = 0; i < 70; i++) {
      const x = rnd() * 150;
      const y = rnd() * 26;
      trees.push(s('circle', { cx: U.round(x, 1), cy: U.round(y, 1), r: U.round(4 + rnd() * 6, 1), fill: ['#2F4A22', '#3D5C2A', '#4F6F33', '#26391C'][i % 4] }));
    }
    for (let i = 0; i < 16; i++) {
      trees.push(s('circle', { cx: U.round(214 + rnd() * 28, 1), cy: U.round(rnd() * 18, 1), r: U.round(3 + rnd() * 5, 1), fill: ['#3D5C2A', '#2F4A22', '#4F6F33'][i % 3] }));
    }
    const width = (y) => 0.25 + Math.max(0, y - 30) / 105 * 2.5;
    const lane = (list) => P(ribbon(list, width), '#F7F4EE');
    // Lane lines, sampled from the reference photo.
    const lines = [
      [[131, 31], [105, 35], [81, 40], [63.6, 44], [45.7, 52], [31.3, 60], [21.2, 68], [13.1, 76], [6.4, 84], [0.8, 92], [-3, 99]],
      [[132, 31], [110, 37], [85, 45], [66.1, 52], [58.2, 60], [54.7, 68], [53.3, 80], [54.5, 92], [57.1, 104], [60.6, 116], [64.2, 128], [67, 138]],
      [[133, 31], [110, 39], [95, 45], [85.8, 52], [84.3, 60], [87.2, 68], [92.2, 76], [98.7, 84], [106.3, 92], [114.3, 100], [122.9, 108], [132, 116], [141.1, 124], [150.1, 132], [155, 138]],
      [[135, 31], [118, 40], [109, 45], [104.8, 52], [109.1, 60], [118.1, 68], [129.1, 76], [142.1, 84], [156.3, 92], [170.6, 100], [185.5, 108], [201.1, 116], [216.4, 124], [231.9, 132], [244, 138]],
      [[137, 31], [128, 38], [121.8, 48], [127.3, 56], [133.2, 60], [148.1, 68], [165.1, 76], [184.2, 84], [204.1, 92], [224.8, 100], [244, 107.5]],
      [[140, 31], [138, 38], [136.8, 48], [148, 56], [156.8, 60], [166.6, 64], [188.3, 72], [213, 80], [238.6, 88], [246, 90.4]],
      [[143, 31], [147.9, 40], [151.6, 48], [168, 56], [179.5, 60], [192.4, 64], [205.9, 68], [220.4, 72], [235.3, 76], [246, 79]],
      [[146, 31], [160.1, 36], [167.7, 40], [174.8, 44], [182.9, 48], [195.9, 52], [211.5, 56], [229.8, 60], [246, 63.5]]
    ];
    const outer = spline([[133, 30], [105, 33.5], [80, 37.5], [60, 42.5], [45, 47], [33.5, 52], [17, 60], [3.8, 68], [-4, 72.5]]);
    const curbLine = [[149, 30], [167, 36.6], [196, 49.2], [230, 57.4], [246, 61]];
    const curb = spline(curbLine);
    // Where the outside edge of the track is at x (for the fence posts).
    const edgeAt = (x) => {
      for (let i = 1; i < outer.length; i++) {
        const [x0, y0] = outer[i - 1];
        const [x1, y1] = outer[i];
        if ((x - x0) * (x - x1) <= 0) return y0 + (y1 - y0) * ((x - x0) / ((x1 - x0) || 1));
      }
      return 72;
    };
    const number = (text, x, y, size, sx, sy, rot) => s('text', {
      class: 'fa-text', x: 0, y: 0, 'font-size': size, fill: '#86C9EC', stroke: '#5E9FC6', 'stroke-width': 0.4, 'text-anchor': 'middle', 'dominant-baseline': 'central',
      transform: `translate(${x} ${y}) rotate(${rot}) scale(${sx} ${sy})`
    }, text);
    const tri = (list) => P(list, '#F0C531');
    const fencePosts = [3, 10, 29, 42, 54, 64, 74, 83, 91, 99, 106, 113, 119, 125];
    const fenceTop = (x) => 33.5 - x * 0.031;

    return frame('track', 'Track',
      s('defs', null,
        s('linearGradient', { id: `${id}-red`, x1: 0, y1: 0, x2: 0, y2: 1 },
          s('stop', { offset: 0, 'stop-color': '#C9725A' }),
          s('stop', { offset: 0.35, 'stop-color': '#B85039' }),
          s('stop', { offset: 1, 'stop-color': '#A8412C' })),
        s('linearGradient', { id: `${id}-grass`, x1: 0, y1: 0, x2: 0, y2: 1 },
          s('stop', { offset: 0, 'stop-color': '#5E9E3A' }),
          s('stop', { offset: 1, 'stop-color': '#4E8F2E' }))),
      R(0, 0, 240, 32, '#A9D2EE'),
      Path('M150 6 Q 165 1, 182 4 Q 196 0, 214 5 L 214 9 L 150 9 Z', '#F4F8FB'),
      ...trees,
      // Fieldhouse, a lower wing with a scoreboard, goalposts.
      R(148, 5, 66, 25, '#8B4A39'), R(148, 5, 66, 2.2, '#9E5C49'),
      R(151, 9, 55, 11.5, '#B7BEBE'),
      ...[156, 161, 166, 171, 176, 181, 186, 191, 196, 201].map((x) => Ln(x, 9, x, 20.5, '#7E8686', 0.45)),
      Ln(151, 14.8, 206, 14.8, '#7E8686', 0.45),
      R(151, 22.5, 55, 2, '#6E3426'),
      R(170, 1.2, 2.4, 4, '#F2F2EE'), P([[169.6, 1.4], [171.2, -2], [172.8, 1.4]], '#4A5560'),
      R(214, 13.5, 16, 16.5, '#7E4334'), R(214.5, 18.5, 14, 5.5, '#1F2D4A'), R(216, 20, 11, 1, '#E3E7EC'),
      Stroke('M207 10 V 24 H 223 V 10 M 215 24 V 30', '#F4F4F4', 0.6),
      // Home stands in team colors, then parked cars and lamps.
      P([[85, 14], [128, 24], [128, 28.5], [85, 27.5]], '.fa-team'),
      ...[17, 20, 23].map((y) => Ln(85, y, 128, y + 4 + (y - 17) * -0.1, 'rgba(255, 255, 255, 0.35)', 0.4)),
      Ln(85, 14, 128, 24, '#C8D0D8', 0.6),
      R(0, 29, 240, 106, `url(#${id}-grass)`),
      R(36, 26.5, 15, 3.8, '#E8ECEF', { rx: 1.4 }), R(54, 27, 13, 3.4, '#8F979E', { rx: 1.3 }), R(70, 27.4, 11, 3, '#F2F2F2', { rx: 1.2 }),
      ...[38, 48, 56, 64, 72, 79].map((x) => s('circle', { cx: x, cy: 30.4, r: 0.8, fill: '#1C1E21' })),
      Ln(31, 19, 31, 31, '#2A2D30', 0.5), s('circle', { cx: 31, cy: 18.8, r: 0.8, fill: '#E8ECEF' }),
      Ln(83, 16, 83, 31, '#2A2D30', 0.5), s('circle', { cx: 83, cy: 15.8, r: 0.8, fill: '#E8ECEF' }),
      // Track surface, curb, painted lines and marks.
      P([...outer, [0, 140], [244, 140], ...curb.slice().reverse()], `url(#${id}-red)`),
      P(ribbon(curbLine, (y) => 0.6 + (y - 30) * 0.06), '#D9DCD6'),
      ...lines.map(lane),
      P(ribbon([[17, 73.5], [52, 72.2]], () => 0.7), '#F7F4EE'),
      P(ribbon([[47, 58], [99, 57]], () => 0.5), '#F7F4EE'),
      number('8', 32, 79.6, 11, 2.3, 0.62, -2),
      number('4', 70.5, 63, 8, 1.9, 0.5, -3),
      number('6', 94.5, 54.2, 5.5, 1.8, 0.48, -3),
      number('2', 113.5, 46.2, 4, 1.7, 0.45, -3),
      number('3', 128.5, 40.2, 2.8, 1.6, 0.42, -3),
      tri([[134, 116], [151, 104], [190, 110]]),
      tri([[133, 77.4], [147, 74], [165, 76.2]]),
      tri([[148, 61.5], [154, 59.4], [162, 60.8]]),
      tri([[155, 49.5], [158, 48.4], [163, 49]]),
      tri([[121, 40.3], [124, 39.5], [128, 40]]),
      // Fence along the outside of the track.
      P([[0, 33.5], [130, 29.5], ...outer.filter(([x]) => x <= 130)], 'rgba(18, 24, 20, 0.5)'),
      Ln(0, 33.5, 130, 29.5, '#121416', 0.9),
      ...fencePosts.map((x) => Ln(x, U.round(fenceTop(x), 2), x, U.round(edgeAt(x) - 0.4, 2), '#121416', U.round(1.4 - x * 0.007, 2))),
      Stroke(outer.map(([x, y], i) => `${i ? 'L' : 'M'}${U.round(x, 2)} ${U.round(y - 0.4, 2)}`).join(' '), '#121416', 0.8));
  }

  /* ---------- Spectator areas ---------- */

  // Rows of aluminum bleachers climbing away from the viewer, an aisle of
  // steps with curved handrails, a railing along the top with the school's
  // banner, and a gray sky.
  function spectators(school) {
    const id = `fa-${++artCount}`;
    const name = nameOf(school);
    const VP = [900, 68];
    // y on the row line that starts at (0, y0) and runs toward the vanishing point.
    const yAt = (y0, x) => y0 + (VP[1] - y0) * x / VP[0];
    const band = (yTop, yBottom, fill, x0 = 0, x1 = 240) => P([[x0, yAt(yTop, x0)], [x1, yAt(yTop, x1)], [x1, yAt(yBottom, x1)], [x0, yAt(yBottom, x0)]], fill);
    const ROWS = [27, 31.5, 36.5, 42, 48, 55, 63, 72.5, 83, 95, 108, 122, 137, 153, 171];
    // The aisle's left and right edge at height y.
    const aisle = (y) => {
      const t = (y - 27) / (137 - 27);
      return [40 + (92 - 40) * t, 62 + (152 - 62) * t];
    };
    const rows = [];
    for (let i = 0; i < ROWS.length - 1; i++) {
      const T = ROWS[i];
      const H = ROWS[i + 1] - T;
      rows.push(
        band(T, T + H, '#4E545B'),
        band(T + 0.58 * H, T + 0.82 * H, '#A7AEB5'),
        band(T + 0.82 * H, T + 0.9 * H, '#7E858D'),
        band(T, T + 0.26 * H, '#CDD2D7'),
        band(T + 0.26 * H, T + 0.38 * H, '#959CA4'));
      // Bench legs, spaced wider toward the viewer.
      for (let x = 10 + (i % 3) * 9; x < 240; x += 26 + H * 1.4) {
        const yt = yAt(T + 0.38 * H, x);
        rows.push(R(U.round(x, 2), U.round(yt, 2), U.round(Math.max(0.6, H * 0.12), 2), U.round(H * 0.22, 2), '#6E757D'));
      }
      // The aisle steps cut through the row.
      const [a0, a1] = aisle(T + H / 2);
      rows.push(
        band(T, T + H, '#8A9199', a0, a1),
        band(T, T + 0.42 * H, '#B9BFC5', a0, a1),
        band(T + 0.42 * H, T + 0.48 * H, '#C9A54A', a0, a1));
    }
    const bars = [];
    const rail = (x0, y0, x1, y1, b0, b1, step) => {
      for (let x = x0 + step / 2; x < x1; x += step) {
        const t = (x - x0) / (x1 - x0);
        bars.push(Ln(U.round(x, 2), U.round(y0 + (y1 - y0) * t, 2), U.round(x, 2), U.round(b0 + (b1 - b0) * t, 2), '#C9CED4', 0.45));
      }
      bars.push(Ln(x0, y0, x1, y1, '#D6DBE0', 1), Ln(x0, b0, x1, b1, '#B5BBC1', 0.6));
    };
    rail(0, 1, 155, 25, 25, 37, 3.2);
    rail(156, 25.5, 205, 36, 37, 50, 3);
    rail(208, 36.5, 240, 42, 50, 60, 2.8);
    const handrail = (d, w) => [Stroke(d, '#7F868E', w + 0.7), Stroke(d, '#E3E7EB', w), Stroke(d, '#FFFFFF', w * 0.3, { opacity: 0.6 })];
    const fs = Math.min(7, 40 / Math.max(1, name.length * 0.62));
    const plateFs = Math.min(4.6, 40 / Math.max(1, name.length * 0.6));

    return frame('spectators', 'Spectator areas',
      s('defs', null,
        s('linearGradient', { id: `${id}-sky`, x1: 0, y1: 0, x2: 0, y2: 1 },
          s('stop', { offset: 0, 'stop-color': '#5F6E86' }),
          s('stop', { offset: 1, 'stop-color': '#AEB7C4' }))),
      R(0, 0, 240, 70, `url(#${id}-sky)`),
      Path('M120 8 Q 135 0, 152 5 Q 168 -2, 186 6 Q 204 2, 214 10 Q 196 14, 170 12 Q 142 15, 120 8 Z', '#8794A8'),
      Path('M196 22 Q 210 16, 226 20 Q 240 18, 244 24 L 244 30 Q 222 30, 196 22 Z', '#C9CFD8'),
      Path('M60 4 Q 80 -1, 100 3 Q 90 8, 60 4 Z', '#7A879B'),
      // Pavilion behind the stands, and trees.
      P([[165, 22], [208, 22], [208, 50], [165, 50]], '#8D939A'), R(162, 20, 49, 3, '#A4AAB0'),
      Path('M214 60 Q 220 52, 228 56 Q 236 50, 244 56 L 244 66 L 214 66 Z', '#2E3A2C'),
      // Deck under the top rows.
      P([[0, 24], [155, 37], [240, 55], [240, 135], [0, 135]], '#5A6067'),
      ...rows,
      ...bars,
      Ln(155, 24.5, 155, 40, '#B9BFC5', 1.4), Ln(206, 35.5, 206, 52, '#B9BFC5', 1.4),
      // The school's banner on the railing and its plate on a riser.
      P([[16, 3.5], [62, 8.5], [61, 24.5], [15.5, 22.5]], '#FAFAF8'),
      P([[16, 3.5], [62, 8.5], [62, 10.5], [16, 5.5]], '.fa-team'),
      P([[15.5, 20.5], [61, 22.5], [61, 24.5], [15.5, 22.5]], '.fa-team'),
      s('text', { class: 'fa-text fa-team-text', x: 0, y: 0, 'font-size': U.round(fs, 2), 'text-anchor': 'middle', 'dominant-baseline': 'central', transform: 'translate(38.6 14.4) rotate(5.5)' }, name),
      P([[61, 74.5], [107, 73], [107, 79], [61, 80.5]], '.fa-team'),
      s('text', { class: 'fa-text', fill: '#FFFFFF', x: 0, y: 0, 'font-size': U.round(plateFs, 2), 'font-style': 'italic', 'text-anchor': 'middle', 'dominant-baseline': 'central', transform: 'translate(84 76.9) rotate(-1.8)' }, name),
      // Handrails along the aisle.
      ...handrail('M45 40 V 21 Q 46 16.5 52 17 Q 61.5 18 62 25 V 57', 0.9),
      ...handrail('M68.5 64 V 35 Q 68.5 30.5 73 31.5 L 107 57 Q 112 61 112 67 V 107', 1.2),
      ...handrail('M129 84 L 205 136', 1.3),
      ...handrail('M128 124 V 79 Q 128 69.5 137.5 70.5 L 214 111 Q 222 115 222 123 V 140', 1.7));
  }

  /* ---------- Championship grade ---------- */

  // A covered finish arch in team colors with the race clock hanging under
  // it, a bannered chute running back into the field, flags, a crowd at the
  // far end with bare trees behind, and officials in red coats.
  function person(x, foot, h, coat, pants, skin, hair) {
    const r = h * 0.1;
    const top = foot - h;
    const bw = h * 0.3;
    const arm = (side) => Ln(U.round(x + side * bw * 0.44, 2), U.round(top + r * 2.6, 2), U.round(x + side * bw * 0.56, 2), U.round(foot - h * 0.47, 2), coat, U.round(bw * 0.26, 2));
    return s('g', null,
      arm(-1), arm(1),
      s('circle', { cx: U.round(x - bw * 0.56, 2), cy: U.round(foot - h * 0.45, 2), r: U.round(bw * 0.12, 2), fill: skin }),
      s('circle', { cx: U.round(x + bw * 0.56, 2), cy: U.round(foot - h * 0.45, 2), r: U.round(bw * 0.12, 2), fill: skin }),
      R(U.round(x - bw * 0.36, 2), U.round(foot - h * 0.45, 2), U.round(bw * 0.3, 2), U.round(h * 0.45, 2), pants),
      R(U.round(x + bw * 0.06, 2), U.round(foot - h * 0.45, 2), U.round(bw * 0.3, 2), U.round(h * 0.45, 2), pants),
      R(U.round(x - bw / 2, 2), U.round(top + r * 2, 2), U.round(bw, 2), U.round(h * 0.4, 2), coat, { rx: U.round(bw * 0.25, 2) }),
      s('circle', { cx: x, cy: U.round(top + r, 2), r: U.round(r, 2), fill: skin }),
      Path(`M${U.round(x - r, 2)} ${U.round(top + r * 0.9, 2)} A ${U.round(r, 2)} ${U.round(r, 2)} 0 0 1 ${U.round(x + r, 2)} ${U.round(top + r * 0.9, 2)} Z`, hair));
  }

  function championship(school) {
    const id = `fa-${++artCount}`;
    const rnd = U.mulberry32(23);
    const name = nameOf(school);
    const trees = [R(0, 0, 240, 27, '#8F8478'), R(0, 0, 240, 6, '#B3ABA2')];
    for (let i = 0; i < 90; i++) {
      const x = U.round(rnd() * 240, 1);
      trees.push(Ln(x, U.round(rnd() * 8, 1), x + U.round((rnd() - 0.5) * 2, 1), 27, rnd() < 0.5 ? '#6B5F54' : '#A69C91', U.round(0.3 + rnd() * 0.5, 2)));
    }
    const crowd = [];
    const COATS = ['#C8302C', '#2B2D33', '#EDEDED', '#2B3F7A', '#C8302C', '#E3C431', '#7A7F86', '#B3262A'];
    const folks = [];
    for (let i = 0; i < 230; i++) {
      const x = 56 + rnd() * 184;
      const dense = x > 90 && x < 180;
      if (!dense && rnd() < 0.45) continue;
      folks.push([x, 29 + rnd() * 16 + (x > 150 ? rnd() * 4 : 0)]);
    }
    folks.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => {
      const k = 0.7 + (y - 29) / 40;
      crowd.push(R(U.round(x - 0.6 * k, 2), U.round(y - 2.4 * k, 2), U.round(1.2 * k, 2), U.round(2.6 * k, 2), COATS[Math.floor(rnd() * COATS.length)]),
        s('circle', { cx: U.round(x, 2), cy: U.round(y - 3 * k, 2), r: U.round(0.55 * k, 2), fill: '#E2B79A' }));
    });
    const flag = (poleX, top, bottom, shape, fill) => [Ln(poleX, top, poleX, bottom, '#C9CDD2', 0.5), P(shape, fill)];
    // Long names shrink to initials on the pillars ("CMS").
    const mark = name.length > 8 ? name.split(/[\s-]+/).map((w) => w[0]).join('') : name;
    const fs = Math.min(8, 19 / Math.max(1, mark.length * 0.6));
    const disc = (cx, cy) => [
      s('circle', { cx, cy, r: 11.5, class: 'fa-team-dark' }),
      s('circle', { cx: cx - 1.2, cy: cy - 1.4, r: 9.6, class: 'fa-team' }),
      s('text', { class: 'fa-text', fill: '#FFFFFF', x: cx, y: cy, 'font-size': U.round(fs, 2), 'text-anchor': 'middle', 'dominant-baseline': 'central' }, mark)
    ];
    // A stick runner, the kind on race banners.
    const runner = (x, y, k) => Stroke(`M${x} ${y} l ${2 * k} ${-4 * k} l ${2 * k} ${2 * k} m ${-2 * k} ${-2 * k} l ${-2.5 * k} ${-1 * k} M ${x + 2 * k} ${y - 4 * k} l ${0.6 * k} ${-4 * k} l ${2.6 * k} ${1.6 * k} m ${-2.6 * k} ${-1.6 * k} l ${-2.6 * k} ${1.2 * k}`, '#FFFFFF', 0.9 * k);

    return frame('championship', 'Championship grade',
      s('defs', null,
        s('pattern', { id: `${id}-mesh`, width: 2.4, height: 2.4, patternUnits: 'userSpaceOnUse' },
          Stroke('M0 0 L 2.4 2.4 M 2.4 0 L 0 2.4', 'rgba(70, 92, 78, 0.75)', 0.25)),
        s('linearGradient', { id: `${id}-field`, x1: 0, y1: 0, x2: 0, y2: 1 },
          s('stop', { offset: 0, 'stop-color': '#8E8E5C' }),
          s('stop', { offset: 0.25, 'stop-color': '#7E8B4C' }),
          s('stop', { offset: 1, 'stop-color': '#667A3A' })),
        s('clipPath', { id: `${id}-us` }, P([[177, 0], [185, 0], [185, 62], [181, 69], [176.5, 50]], '#000'))),
      ...trees,
      R(0, 22, 240, 113, `url(#${id}-field)`),
      R(209, 20.5, 27, 2.6, '.fa-team'),
      s('text', { class: 'fa-text', fill: '#FFFFFF', x: 222.5, y: 21.9, 'font-size': 2.2, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'letter-spacing': 0.8 }, 'START'),
      R(127, 19.5, 6, 9, 'none', { stroke: '#E0B12C', 'stroke-width': 0.6 }),
      ...flag(128, 18, 27, [[128, 18], [123.5, 20.5], [128, 22]], '#C8302C'),
      ...flag(141, 23, 30, [[141, 23], [137, 24.5], [141, 26]], '#FFFFFF'),
      ...flag(152, 23, 30, [[152, 23], [148, 25], [152, 26.5]], '#3D5FB0'),
      ...flag(187, 24, 31, [[187, 24], [183, 25.6], [187, 27.2]], '#FFFFFF'),
      ...flag(198, 23, 30, [[198, 23], [194.5, 24.5], [198, 26]], '#3D5FB0'),
      ...crowd,
      person(226, 70, 9, '#2B2D33', '#3A3530', '#E2B79A', '#3B2A1E'),
      person(206, 66, 9.5, '#C8302C', '#2F3A55', '#E9C3A6', '#5A3A22'),
      person(212, 65.5, 9.5, '#C8302C', '#2B2D33', '#E2B79A', '#A0703F'),
      person(220.5, 43, 6, '#2B2D33', '#2B2D33', '#E2B79A', '#3B2A1E'),
      // Chute: the bannered fence on the left and flags inside it.
      P([[36, 109], [147, 63.5], [147, 66], [36, 113]], 'rgba(60, 80, 64, 0.8)'),
      ...[44, 62, 80, 98, 116, 132].map((x) => Ln(x, 105 - (x - 36) * 0.41, x, 110.5 - (x - 36) * 0.42, '#3E6B45', 0.6)),
      ...flag(63, 61, 92, [[63, 61.5], [45, 63], [46, 70.5], [62, 69]], '#F4F4F4'),
      ...flag(78.5, 61, 80, [[78.5, 61.5], [66, 62.5], [67, 67.5], [78, 66.5]], '#3D5FB0'),
      ...flag(42, 64, 100, [[42, 64.5], [35, 66], [36, 77], [41.5, 75]], '#3D5FB0'),
      ...flag(8, 72, 100, [[8, 72.5], [0, 74], [0, 86], [7.5, 85]], '#F4F4F4'),
      person(68, 82, 9, '#1F2125', '#2B2D33', '#E2B79A', '#2B2420'),
      person(83, 79, 7, '#C8302C', '#2B2D33', '#E2B79A', '#5A3A22'),
      P([[36, 95], [147, 60.5], [147, 64], [36, 108]], '.fa-team'),
      P([[36, 95], [147, 60.5], [147, 61.3], [36, 97]], 'rgba(255, 255, 255, 0.55)'),
      s('text', { class: 'fa-text', fill: '#FFFFFF', x: 0, y: 0, 'font-size': 7, 'font-style': 'italic', transform: 'translate(42 103.6) rotate(-19.5) skewX(-6) scale(1 0.92)' }, 'Championship Course'),
      // Finish on the ground.
      P([[73, 113], [140, 112.5], [143, 120], [70, 120.5]], '.fa-team-soft'),
      R(59, 125.5, 82, 1.6, '#C8302C'), R(59, 127.1, 82, 0.6, '#2B3F7A'),
      // Fences at the front of the arch.
      R(0, 95, 36, 36, `url(#${id}-mesh)`), Ln(0, 95, 36, 95, '#3E6B45', 0.7),
      R(151, 92, 45, 33, `url(#${id}-mesh)`), Ln(151, 92, 196, 92, '#3E6B45', 0.7), Ln(152, 92, 152, 126, '#3E6B45', 0.9), Ln(195, 92, 195, 125, '#3E6B45', 0.9),
      // Arch: roof, banner, pillars, clock.
      P([[15, 42.5], [176, 42.5], [180, 48], [10, 48]], '#4B4D50'),
      Ln(13.2, 44.3, 177.5, 44.3, '#5E6064', 0.5), Ln(11.6, 46.2, 178.8, 46.2, '#5E6064', 0.5),
      Ln(36, 61.6, 158, 61.6, '#A3ABB2', 0.8),
      R(10, 48, 170, 13.5, '.fa-team'),
      R(10, 48, 170, 1.2, '.fa-team-light'), R(10, 60.3, 170, 1.2, '.fa-team-light'),
      s('text', { class: 'fa-text', fill: '#FFFFFF', x: 95, y: 55.2, 'font-size': 11, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'letter-spacing': 0.6 }, 'FINISH LINE'),
      s('circle', { cx: 16.5, cy: 54.7, r: 5, fill: '#FFFFFF' }),
      s('text', { class: 'fa-text fa-team-text', x: 16.5, y: 54.9, 'font-size': 6, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, name[0] || ''),
      runner(23, 59, 0.85),
      s('text', { class: 'fa-text', fill: '#FFFFFF', x: 32, y: 53.3, 'font-size': 2.6 }, 'CROSS COUNTRY'),
      s('text', { class: 'fa-text', fill: '#FFFFFF', x: 32, y: 56.6, 'font-size': 2.6 }, 'CHAMPIONSHIPS'),
      s('circle', { cx: 140, cy: 54.7, r: 5, fill: '#FFFFFF' }),
      s('text', { class: 'fa-text fa-team-text', x: 140, y: 54.9, 'font-size': 6, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, name[0] || ''),
      runner(146.5, 59, 0.85),
      s('text', { class: 'fa-text', fill: '#FFFFFF', x: 155, y: 53.3, 'font-size': 2.6 }, 'CROSS COUNTRY'),
      s('text', { class: 'fa-text', fill: '#FFFFFF', x: 155, y: 56.6, 'font-size': 2.6 }, 'CHAMPIONSHIPS'),
      R(7, 61.5, 24.5, 69.5, '.fa-team-light'), R(31.5, 61.5, 4.5, 69.5, '#E9EEF2'),
      R(7, 96, 24.5, 35, '.fa-team'), R(7, 96, 29, 35, `url(#${id}-mesh)`),
      runner(13, 112, 2), runner(22, 120, 1.6),
      R(158, 61.5, 25, 64, '.fa-team-light'),
      R(158, 96, 25, 29, '.fa-team'), R(158, 96, 25, 29, `url(#${id}-mesh)`),
      runner(165, 113, 1.8),
      ...disc(19.5, 76.5),
      ...disc(170.5, 75.5),
      R(80.5, 61.5, 33, 10.5, '#121315', { rx: 0.6 }), R(81.6, 62.6, 30.8, 8.3, '#1E1F22'),
      s('text', { class: 'fa-clock', x: 97, y: 67, 'font-size': 7.2, fill: '#3A1212', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, '88:88.8'),
      s('text', { class: 'fa-clock', x: 97, y: 67, 'font-size': 7.2, fill: '#FF3A30', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, '24:20.4'),
      // Flags at the arch: a state flag and the US flag on poles.
      Ln(7.5, 3, 7.5, 62, '#C9CDD2', 0.8), s('circle', { cx: 7.5, cy: 2.6, r: 0.9, fill: '#D9B54A' }),
      P([[4, 10], [9.5, 8.5], [10, 55], [4.5, 57]], '#253A73', { soft: 0.6 }),
      ...[[6.5, 20], [7.5, 26], [6, 31], [7.8, 36], [6.6, 42]].map(([x, y]) => s('circle', { cx: x, cy: y, r: 0.5, fill: '#E1BE4A' })),
      Ln(185.5, 0, 185.5, 64, '#C9CDD2', 0.8),
      s('g', { 'clip-path': `url(#${id}-us)` },
        R(170, 0, 20, 70, '#F4F4F4'),
        ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => Ln(170, 8 + k * 6.5, 190, -2 + k * 6.5 + 8, '#C8302C', 2.4)),
        P([[176, 0], [186, 0], [186, 22], [179, 25]], '#2B3F7A'),
        ...[[181, 5], [183, 9], [181, 13], [183.5, 17], [181.5, 20]].map(([x, y]) => s('circle', { cx: x, cy: y, r: 0.45, fill: '#FFFFFF' }))),
      // Right side: blue wraps and big flags.
      P([[190, 98], [214, 104], [214, 135], [188, 135]], '#2E4F86'),
      ...flag(203.5, 73, 112, [[203.5, 73.5], [196, 92], [194, 105], [203, 91]], '#F4F4F4'),
      ...flag(211.5, 80, 112, [[211.5, 80.5], [206, 96], [206.5, 106], [211, 97]], '#3D5FB0'),
      ...flag(222.5, 88, 135, [[222.5, 88.5], [205, 108], [196, 125], [222, 106]], '#F4F4F4'),
      P([[240, 103], [226, 118], [213, 135], [240, 135]], '#3D5FB0'),
      Ln(219, 119, 219, 135, '#C9CDD2', 0.5),
      // Cone and officials in red coats.
      P([[36.5, 135], [38.5, 123], [40.5, 135]], '#2E7FD0'),
      person(131.5, 136, 33, '#D2342E', '#B9A889', '#E9C3A6', '#8A6A4A'),
      person(149.5, 137, 32, '#1F2125', '#2B2D33', '#E2B79A', '#F2F2F2'),
      person(166.5, 133, 32, '#D2342E', '#3A3D44', '#E2B79A', '#3B2A1E'),
      person(158, 135, 33, '#C42C28', '#2F343C', '#E9C3A6', '#4A3020'));
  }

  XC.facilityArt = { trainingRoom, track, spectators, championship };
})(window.XC = window.XC || {});
