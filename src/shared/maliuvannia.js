// збирання всього плану в один рисунок
function draw() {
  const co = Math.cos(rot),
    si = Math.sin(rot),
    home = Math.abs(rot - base) < 0.02;
  vert = Math.abs(si) > 0.7;
  P = ([u, v]) => [u * co - v * si, u * si + v * co];
  // нахил камери: чиста ізометрія без перекосу, тому обертання виглядає природно
  lean = iso ? (tall ? 0.33 : 0.44) : 0;
  const sq = tall ? 0.76 : 0.7;
  M = !iso ? [1, 0, 0, 1] : [Math.cos(lean), sq * Math.sin(lean), -Math.sin(lean), sq * Math.cos(lean)];
  J = GEO
    ? GEO.j
    : (c, z = 0) => {
        const [x, y] = P(c);
        return [M[0] * x + M[2] * y, M[1] * x + M[3] * y - (iso ? z : 0)];
      };
  const cs = (
      iso || !home
        ? [
            ...lots.flatMap(l => l.p),
            tall ? [40, 386] : [14, 372],
            ...(iso || tall ? [] : [[-6, 340]]),
            [300, 446],
            [1080, 440],
            [60, 290],
            [215, 95],
            [1192, 311]
          ]
        : [
            [B[0], B[1]],
            [B[2], B[1]],
            [B[2] + (tall ? 75 : 0), B[3]],
            [B[0], B[3]]
          ]
    ).map(c => J(c)),
    X = cs.map(c => c[0]),
    Y = cs.map(c => c[1]);
  box = [Math.min(...X) - 6, Math.min(...Y) - (iso ? 16 : 0)];
  box.push(Math.max(...X) + 6 - box[0], Math.max(...Y) + (iso ? (tall ? 70 : 8) : home ? 0 : 10) - box[1]);
  const soft = p => {
    const m = (a, b) => P([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]).map(n => n.toFixed(1));
    return (
      'M' + m(p[p.length - 1], p[0]) + p.map((c, i) => `Q${P(c).map(n => n.toFixed(1))} ${m(c, p[(i + 1) % p.length])}`).join('') + 'Z'
    );
  };
  const parkArt = `<polygon points="${pts(park.base)}" fill="#a3c078"/><path d="${soft(park.path)}" fill="#eadfc4"/>${park.lawns.map(p => `<path d="${soft(p)}" fill="#a3c078"/>`).join('')}${park.beds.map(([u, v, d]) => `<circle cx="${P([u, v])[0]}" cy="${P([u, v])[1]}" r="${d}" fill="#a9c9b4" stroke="#7fa88c" stroke-width=".4"/>`).join('')}<polygon points="${pts(
    [
      [1073, 2],
      [1075, 2],
      [1075, 137],
      [1073, 137]
    ]
  )}" fill="#eadfc4"/>`;
  const lay = '';
  let h =
    greens.map(g => `<polygon points="${pts(g)}" fill="#a3c078"/>`).join('') +
    parkArt +
    lay +
    roads.map(l => line(l, 1)).join('') +
    roads.map(l => line(l)).join('') +
    `<polygon points="${pts([
      [1080, 139.4],
      [1090, 139.6],
      [1098, 141],
      [1104, 144],
      [1104, 147.4],
      [1096, 146.6],
      [1088, 145.9],
      [1080, 145.8]
    ])}" fill="#c9bd9c"/>` +
    (true
      ? ''
      : [
          [-4, 139],
          [146.2, 150.6]
        ]
          .map(
            ([a, b]) =>
              `<polyline points="${pts([
                [1080.9, a],
                [1080.9, b]
              ])}" stroke="#4c565c" stroke-width=".8" fill="none"/>`
          )
          .join('') +
        `<polyline points="${pts([
          [1080.9, 139],
          [1080.9, 146.2]
        ])}" stroke="#fff" stroke-width="2.2" fill="none"/><polyline points="${pts([
          [1080.9, 139],
          [1080.9, 146.2]
        ])}" stroke="#2f383e" stroke-width="1.3" fill="none"/>`) +
    LINE() +
    `<polyline points="${pts([
      [1062, 305.8],
      [1066, 305.6],
      [1069.4, 304.6],
      [1072, 302],
      [1073.2, 298.4],
      [1073.4, 294]
    ])}" fill="none" stroke="#d2ccbf" stroke-width="1.8" stroke-linejoin="round"/>` +
    PROM() +
    `${[
      [256, 477, 1],
      [486, 702],
      [710.5, 742.5],
      [758, 799.5],
      [808.5, 896],
      [905, 981],
      [990, 1072]
    ]
      .map(([a, b, t]) => {
        const f = o => lawnLine(a, b, 0).map(([u, v]) => [u, v + o + (t ? Math.max(0, 1 - (u - a) / 14) * 1.7 : 0)]);
        return `<polygon points="${pts([...f(5.3), ...f(7.2).reverse()])}" fill="#d2ccbf" stroke="#a39d91" stroke-width=".25"/>`;
      })
      .join('')}${iso ? '' : `<polyline points="${pts(lawnLine(494, 682, 4.5))}" fill="none" stroke="#6fa04c" stroke-width="1.1"/>`}` +
    [
      [
        [743, 320],
        [757.6, 320],
        [757.6, 329.6],
        [744.4, 329.6]
      ],
      [
        [703, 320.5],
        [709.8, 320.5],
        [709.8, 336],
        [703, 336.2]
      ]
    ]
      .map(q => `<polygon points="${pts(q)}" fill="#cdc8bd" stroke="#a39d91" stroke-width=".3"/>`)
      .join('') +
    [746, 748.7, 751.4, 754.1, 756.8]
      .map(
        u =>
          `<polyline points="${pts([
            [u, 324.8],
            [u, 329.4]
          ])}" stroke="#fff" stroke-width=".22" fill="none"/>`
      )
      .join('') +
    [323.6, 326.2, 328.8, 331.4, 334]
      .map(
        v =>
          `<polyline points="${pts([
            [705.2, v],
            [709.6, v]
          ])}" stroke="#fff" stroke-width=".22" fill="none"/>`
      )
      .join('') +
    [
      [808, 893],
      [904, 980],
      [990, 1064]
    ]
      .map(
        ([a, b]) =>
          `<polygon points="${pts([...lawnLine(a, b, 3.4), ...lawnLine(a, b, 5).reverse()])}" fill="#d2ccbf" stroke="#a39d91" stroke-width=".25"/>`
      )
      .join('') +
    drives
      .map(
        d =>
          mouth(d[0] - 2.3, d[0] + 2.3) +
          `<polygon fill="#d5c8b0" points="${pts([
            [d[0] - 2.3, 362],
            [d[0] + 2.3, 362],
            [d[0] + 2.3, d[1]],
            [d[0] - 2.3, d[1]]
          ])}"/>`
      )
      .join('');
  h += lots
    .map(
      (l, i) =>
        `<polygon class="lot ${l.k} p${l.ph} g${(i * 5) % 4}" data-i="${i}" points="${pts(l.p)}"${l.c ? ` style="fill:${l.f || l.c}"` : ''}/>`
    )
    .join('');
  const gr = lots
    .filter(l => !l.t)
    .map(l => `M${l.p.map(c => P(c).map(n => n.toFixed(1))).join('L')}Z`)
    .join('');
  h =
    `<rect class="gr" x="-900" y="-900" width="3000" height="3000" fill="url(#tuft)"/>` +
    h +
    `<path class="gr" d="${gr}" fill="url(#tuft)" pointer-events="none"/>`;
  const yardArt = yards
    .map(
      y =>
        (y.e ? `<polygon fill="#e0d5bf" points="${pts(y.e)}"/>` : '') +
        mouth(y.a, y.b) +
        `<polygon class="pv" points="${pts([
          [y.a, 361],
          [y.b, 361],
          [y.b, 379],
          [y.a, 379]
        ])}"/><polygon class="pv" points="${pts(y.p)}"/>` +
        [
          [y.a, 368, y.a, y.p[y.p.length - 1][1] - 0.4],
          [y.b, 368, y.b, y.p[2][1] - 0.4],
          [y.p[0][0] + 0.3, 390.6, y.a, 390.6],
          [y.b, 390.6, y.p[1][0] - 0.3, 390.6]
        ]
          .map(
            ([a, b, c, d]) =>
              `<polyline fill="none" stroke="#8f8a81" stroke-width=".35" points="${pts([
                [a, b],
                [c, d]
              ])}"/>`
          )
          .join('')
    )
    .join('');
  const poolArt = `<g pointer-events="none">${yardArt}<polygon points="${oval(311.6, 390.6, 2.6, 2.6)}" fill="#d8d0bf" stroke="#a39d91" stroke-width=".3"/>${lots
    .filter(l => l.m2)
    .map(l => {
      const [a, , c] = l.h[1];
      return `<polygon points="${pts([
        [1080.2, a[1] + 0.4],
        [a[0], a[1] + 0.4],
        [a[0], c[1] - 0.4],
        [1080.2, c[1] - 0.4]
      ])}" fill="#d8d3c6"/>`;
    })
    .join(
      ''
    )}${pools.map(p => `<polygon points="${pts(p.o)}" fill="#fff" stroke="#8fb3bd" stroke-width=".3"/><polygon points="${pts(p.i)}" fill="#35b4dc"/>`).join('')}</g>`;

  svg.innerHTML = tint(isoView(h + poolArt)) + '<g id="mk"></g>';
  mark();
  putMarks();
}
