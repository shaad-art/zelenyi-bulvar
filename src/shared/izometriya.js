// будинки, паркани й дерева в об’ємі
// Один малюнок для карти й для 3D. У src/map3d.html GEO замінює екранні координати справжніми
// й прибирає суто мальоване (риски черепиці, листя, паркани): їх 3D-сцена робить сама. На карті GEO = null.
function isoView(flat) {
  // під час повороту малюємо лише те, що в кадрі
  const [vw, vh] = size(),
    pv = pivot && J(pivot),
    far = c => {
      if (!spinning || !pv) return false;
      const p = J(c);
      return Math.abs(p[0] - pv[0]) > vw / view.k / 2 + 16 || p[1] - pv[1] > vh / view.k / 2 + 16 || pv[1] - p[1] > vh / view.k / 2 + 16;
    },
    tiny = () => spinning && view.k < 1.3;
  // земля: той самий план, покладений у площину
  const Q = GEO ? GEO.q : (x, y, z) => `${(M[0] * x + M[2] * y).toFixed(1)},${(M[1] * x + M[3] * y - (iso ? z : 0)).toFixed(1)}`,
    SY = iso ? -0.8 : 0.8,
    flatP = p => {
      let a = 0;
      p.forEach((c, i) => {
        const n = p[(i + 1) % p.length];
        a += c[0] * n[1] - n[0] * c[1];
      });
      return Math.abs(a) < 0.1;
    },
    tone = (h, k) =>
      '#' +
      [1, 3, 5]
        .map(i =>
          Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k)))
            .toString(16)
            .padStart(2, '0')
        )
        .join(''),
    rows = (A, B, C, D, n) => {
      if (GEO || spinning) return '';
      const m = (a, b, k) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k);
      let d = '';
      for (let i = 1; i < n; i++) d += `M${Q(...m(A, D, i / n))}L${Q(...m(B, C, i / n))}`;
      return `<path class="rt" d="${d}"/>`;
    },
    poly = (f, ...p) => (!iso && flatP(p) ? '' : `<polygon fill="${f}" points="${p.map(c => Q(...c)).join(' ')}"/>`);
  const deep = ([x, y]) => M[1] * x + M[3] * y,
    ob = [];
  let sh = '';
  // двосхилий дах над довільно повернутим прямокутником
  const house = (q, l, small) => {
    let c = q.map(P);
    const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (len(c[0], c[1]) < len(c[1], c[2])) c = [c[1], c[2], c[3], c[0]];
    const g = [(c[0][0] + c[2][0]) / 2, (c[0][1] + c[2][1]) / 2],
      h = small ? 2.3 : 3.4,
      H = h + (small ? 1.2 : Math.min(3.8, len(c[1], c[2]) * 0.3)),
      mixP = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k],
      [r1, r2] = l.k == 'x' && [683, 699, 737].includes(q[0][0]) ? brick : l.r,
      [w1, w2] = small ? ['#e3e3d8', '#c4c6bb'] : l.w;
    sh += `<path d="M${c.map(p => p.join()).join('L')}Z${c
      .map((p, i) => {
        const n = c[(i + 1) % 4];
        return `M${p}L${n}L${n[0] + 4.2},${n[1] + 4.2 * SY}L${p[0] + 4.2},${p[1] + 4.2 * SY}Z`;
      })
      .join('')}"/>`;
    const o = c.map(p => [g[0] + (p[0] - g[0]) * 1.07, g[1] + (p[1] - g[1]) * 1.09]),
      R = [mixP(o[0], o[3], 0.5), mixP(o[1], o[2], 0.5)];
    const front = (a, b) => deep(mixP(a, b, 0.5)) > deep(g) + 0.01,
      z = (p, k) => [p[0], p[1], k];
    let s = '',
      tri = '';
    for (let i = 0; i < 4; i++) {
      const a = c[i],
        b = c[(i + 1) % 4];
      if (!front(a, b)) continue;
      const m = mixP(a, b, 0.5),
        right = M[0] * m[0] + M[2] * m[1] - (M[0] * g[0] + M[2] * g[1]) > 0 && Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]),
        f = right ? w2 : w1;
      s += poly(f, z(a, 0), z(b, 0), z(b, h), z(a, h));
      if (i % 2) tri += poly(f, z(a, h), z(b, h), z(m, H - 0.35));
      if (!small) {
        const n = i % 2 ? [0.36, 0.64] : [0.14, 0.34, 0.62, 0.84];
        for (let k = 0; k < n.length; k += 2)
          s += poly(
            right ? '#5f8696' : '#6f98a8',
            z(mixP(a, b, n[k]), 1),
            z(mixP(a, b, n[k + 1]), 1),
            z(mixP(a, b, n[k + 1]), 2.6),
            z(mixP(a, b, n[k]), 2.6)
          );
      }
    }
    const slope = (a, b, f) =>
        poly(f, z(a, h - 0.2), z(b, h - 0.2), z(R[1], H), z(R[0], H)) + rows(z(a, h - 0.2), z(b, h - 0.2), z(R[1], H), z(R[0], H), 7),
      A = deep(mixP(o[0], o[1], 0.5)) < deep(mixP(o[2], o[3], 0.5));
    s += A ? slope(o[0], o[1], r2) + tri + slope(o[3], o[2], r1) : slope(o[3], o[2], r2) + tri + slope(o[0], o[1], r1);
    return [deep(g), s];
  };
  const ln = (A, B, c, w) => `<path d="M${Q(...A)}L${Q(...B)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  const rc = q => [
    Math.min(...q.map(c => c[0])),
    Math.min(...q.map(c => c[1])),
    Math.max(...q.map(c => c[0])),
    Math.max(...q.map(c => c[1]))
  ];
  // деталі стін для моделей каталогу (proekty.js): at(m,z) точка стіни, top(m) край даху, mid гребінь, c освітлення
  const KF = {
    g: ['#628b9b', '#4d7384'],
    P: ['#628b9b', '#4d7384'],
    w: ['#d0a672', '#b1875a'],
    s: ['#8f8b85', '#76726d'],
    d: ['#434d55', '#333c43'],
    r: ['#434d55', '#333c43'],
    G: ['#59626a', '#4a535a'],
    n: ['#d6d3cc', '#bcb9b1'],
    D: ['#7b7d7c', '#686a69'],
    t: ['#5d4037', '#4c342d'],
    R: ['#ffffff', '#e4e2db']
  };
  const facade = (list, at, top, mid, c) =>
    list
      .map(([a, b, z0, z1, t]) => {
        const F = KF[t][c],
          bar = (m, n, y0, y1) => poly(F, at(m, y0), at(n, y0), at(n, y1), at(m, y1));
        if (t == 'P') return poly(F, at(a, z0), at(b, z0), at(b, z1 - 0.7), at((a + b) / 2, z1), at(a, z1 - 0.7));
        if (t == 'r' || t == 'R') {
          const n = Math.max(2, Math.round((b - a) / (t == 'r' ? 0.45 : 1.4)));
          let q = '';
          for (let i = 0; i <= n; i++) q += bar(a + ((b - a - 0.07) * i) / n, a + ((b - a - 0.07) * i) / n + 0.07, z0, z1);
          for (const k of t == 'r' ? [1] : [0.3, 0.62, 1]) q += bar(a, b, z0 + (z1 - z0) * k - 0.12, z0 + (z1 - z0) * k);
          return q;
        }
        return z1
          ? bar(a, b, z0, z1)
          : poly(
              F,
              at(a, z0),
              at(b, z0),
              at(b, top(b) - 0.05),
              ...(a < mid && b > mid ? [at(mid, top(mid) - 0.05)] : []),
              at(a, top(a) - 0.05)
            );
      })
      .join('');
  // проста коробка: плита, стінка, стовп
  const slab = (r, T, [z0, z1], c) => {
    const q = T.q(r).map(P),
      m = [0, 1].map(i => (q[0][i] + q[2][i]) / 2),
      sc = p => M[0] * p[0] + M[2] * p[1];
    let s = '';
    q.forEach((a, i) => {
      const b = q[(i + 1) % 4],
        n = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (deep(n) > deep(m) + 0.01) s += poly(c[sc(n) > sc(m) + 0.01 ? 1 : 0], [...a, z0], [...b, z0], [...b, z1], [...a, z1]);
    });
    return [deep(m) + (z0 > 2 ? 0.3 : 0), s + poly(c[2], ...q.map(p => [...p, z1]))];
  };
  // двосхилий будинок: r — прямокутник у метрах, o — опис
  const gable = (r, o) => {
    const qd = r[0].length
        ? r
        : [
            [r[0], r[1]],
            [r[2], r[1]],
            [r[2], r[3]],
            [r[0], r[3]]
          ],
      hy = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]),
      lu = hy(qd[0], qd[1]),
      lv = hy(qd[0], qd[3]),
      V = o.ax == 'v',
      L = V ? lv : lu,
      D = V ? lu : lv,
      h = o.h ?? 5.1,
      H = o.H ?? h + Math.min(3.6, D * 0.33),
      e = o.e ?? 0.6,
      W = o.w || CR,
      ro = o.r || ['#66737c', '#4a555d'],
      Wd = ['#d3a063', '#b27f49'],
      gl = ['#628b9b', '#4d7384'];
    const uv = (s, x) => {
        const a = (V ? x : s) / lu,
          b = (V ? s : x) / lv;
        return [0, 1].map(i => qd[0][i] + (qd[1][i] - qd[0][i]) * a + (qd[3][i] - qd[0][i]) * b);
      },
      X = (s, x, z) => [...P(uv(s, x)), z],
      dp = (s, x) => deep(P(uv(s, x))),
      sx = (s, x) => {
        const p = P(uv(s, x));
        return M[0] * p[0] + M[2] * p[1];
      },
      c0 = dp(L / 2, D / 2),
      vis = (s, x) => dp(s, x) > c0 + 0.01,
      lit = (s, x) => (sx(s, x) > sx(L / 2, D / 2) + 0.01 ? 1 : 0),
      rise = (H - h) / (D / 2);
    if (!o.noSh) {
      const c = qd.map(P),
        k = H * 0.74;
      sh += `<path d="M${c.map(p => p.join()).join('L')}Z${c
        .map((p, i) => {
          const n = c[(i + 1) % 4];
          return `M${p}L${n}L${n[0] + k},${n[1] + k * SY}L${p[0] + k},${p[1] + k * SY}Z`;
        })
        .join('')}"/>`;
    }
    let s = '';
    if (o.fr != null) {
      const F = o.fr * D,
        Bk = D - F,
        wal = (x, c, a = 0, b = L, z = h) => poly(c, X(a, x, 0), X(b, x, 0), X(b, x, z), X(a, x, z)),
        box = (a, x, b, y, z0, z1, c) => {
          let q = '';
          for (const [A, B] of [
            [
              [a, x],
              [b, x]
            ],
            [
              [b, x],
              [b, y]
            ],
            [
              [b, y],
              [a, y]
            ],
            [
              [a, y],
              [a, x]
            ]
          ]) {
            const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
            if (dp(...m) > dp((a + b) / 2, (x + y) / 2) + 0.01)
              q += poly(c[sx(...m) > sx((a + b) / 2, (x + y) / 2) ? 1 : 0], X(...A, z0), X(...B, z0), X(...B, z1), X(...A, z1));
          }
          return q + poly(c[2], X(a, x, z1), X(b, x, z1), X(b, y, z1), X(a, y, z1));
        };
      s += poly('#aaa59b', X(0, 0, 0.05), X(L, 0, 0.05), X(L, D, 0.05), X(0, D, 0.05));
      if (vis(L / 2, Bk)) s += wal(Bk, W[lit(L / 2, Bk)]);
      else if (o.gar) s += wal(F, W[lit(L / 2, F)]) + wal(F, '#4b545b', 0.35, L - 0.35, 2.2);
      else {
        const x = F ? D - 4.7 : 0.7;
        s +=
          wal(Bk, '#c9c3b2') +
          box(L / 2 - 0.85, x, L / 2 + 0.85, x + 4, 0.3, 1.05, ['#5a6a78', '#465461', '#6d7d8a']) +
          box(L / 2 - 0.75, x + 0.9, L / 2 + 0.75, x + 3, 1.05, 1.6, ['#a9c2cc', '#88a3ae', '#5f6f7c']);
        for (const a of [0.15, L - 0.15]) s += ln(X(a, F, 0), X(a, F, h), '#f6f4ea', 0.8);
      }
    } else if (o.open) {
      s += poly('#a7a79f', X(0, 0, 0.05), X(L, 0, 0.05), X(L, D, 0.05), X(0, D, 0.05));
      if (!o.np)
        for (const x of [0.4, D - 0.4])
          for (const k of [0.3, L - 0.3]) s += ln(X(k, x, 0), X(k, x, h), o.pc || '#efeee6', o.pc ? 0.45 : 0.7);
    } else
      for (const k of [0, 1]) {
        const x = k * D;
        if (vis(L / 2, x)) {
          const c = lit(L / 2, x),
            f = (a, b, z0, z1, q) => poly(q[c], X(a * L, x, z0), X(b * L, x, z0), X(b * L, x, z1), X(a * L, x, z1));
          s +=
            f(0, 1, 0, h, W) +
            f(0, 1, 0, 0.45, ['#6b6c6b', '#58595a']) +
            (o.mod ? f(0, 0.14, 0, h, ['#434d55', '#333c43']) + f(0.86, 1, 0, h, ['#434d55', '#333c43']) : '');
          for (const z of h > 4.6 ? [1, 3.6] : [1]) if (!o.noWin) s += f(0.17, 0.29, z, z + 1.4, gl) + f(0.71, 0.83, z, z + 1.4, gl);
          if (o.fc && o.q) {
            const q0 = V ? o.q[1] : o.q[0];
            s += facade(
              o.fc[V ? 'lr'[k] : 'bf'[k]] || [],
              (m, z) => X(m - q0, x, z),
              () => h,
              1e9,
              c
            );
          }
          if (o.gd === k) s += f(0.14, 0.86, 0.05, 2.2, ['#59626a', '#4a535a']);
        }
        const g = k * L;
        if (vis(g, D / 2)) {
          const c = lit(g, D / 2),
            top = q => h + (H - h) * (1 - Math.abs(2 * q - 1)) - 0.05,
            f = (a, b, z0, z1, q) => poly(q[c], X(g, a * D, z0), X(g, b * D, z0), X(g, b * D, z1), X(g, a * D, z1));
          s +=
            poly(W[c], X(g, 0, 0), X(g, D, 0), X(g, D, h), ...(o.hp ? [] : [X(g, D / 2, H)]), X(g, 0, h)) +
            f(0, 1, 0, 0.45, ['#6b6c6b', '#58595a']);
          if (o.wd && (o.wk ?? k) == k)
            s += poly(Wd[c], X(g, 0.2 * D, 0.45), X(g, 0.38 * D, 0.45), X(g, 0.38 * D, top(0.38)), X(g, 0.2 * D, top(0.2)));
          if (o.fc && o.q) {
            const q0 = V ? o.q[0] : o.q[1];
            s += facade(
              o.fc[V ? 'bf'[k] : 'lr'[k]] || [],
              (m, z) => X(g, m - q0, z),
              m => (o.hp ? h : top((m - q0) / D) + 0.05),
              q0 + D / 2,
              c
            );
            if (o.mod) s += f(0, 0.05, 0, h, KF.d) + f(0.95, 1, 0, h, KF.d);
          } else if (o.argo) {
            const dk = '#3b434a',
              G = (a, b, z, y) => f(a, b, z, y, gl),
              tp = q => top(q) - 0.45;
            if (k)
              s +=
                poly(Wd[c], X(g, 0.72 * D, 0.45), X(g, 0.91 * D, 0.45), X(g, 0.91 * D, top(0.91)), X(g, 0.72 * D, top(0.72))) +
                G(0.745, 0.885, 1.2, 2.8) +
                G(0.735, 0.895, 4.2, 5.4) +
                G(0.17, 0.36, 4.2, 5.4) +
                f(0.02, 0.52, 0.1, 2.8, Wd) +
                f(0.3, 0.45, 0.35, 2.45, [dk, dk]);
            else
              for (const [a, b] of [
                [0.17, 0.44],
                [0.56, 0.83]
              ])
                s +=
                  f(a, b, 0.45, 4.2, Wd) +
                  G(a, b, 0.6, 2.8) +
                  poly(gl[c], X(g, a * D, 3.7), X(g, b * D, 3.7), X(g, b * D, tp(b)), X(g, a * D, tp(a))) +
                  ln(X(g, ((a + b) / 2) * D, 0.5), X(g, ((a + b) / 2) * D, 2.5), '#eef0ee', 0.18) +
                  ln(X(g, ((a + b) / 2) * D, 3.7), X(g, ((a + b) / 2) * D, tp((a + b) / 2)), '#eef0ee', 0.18);
          } else if (o.ends) {
            const dk = ['#434d55', '#333c43'],
              st = o.ends[k],
              wd = ['#d0a672', '#b1875a'],
              G = (a, b, z, y) => f(a, b, z, y, gl),
              up = z0 =>
                poly(
                  wd[c],
                  X(g, 0.05 * D, z0),
                  X(g, 0.95 * D, z0),
                  X(g, 0.95 * D, top(0.95)),
                  X(g, D / 2, H - 0.05),
                  X(g, 0.05 * D, top(0.05))
                ),
              peak = (a, b, z, y) => poly(gl[c], X(g, a * D, z), X(g, b * D, z), X(g, b * D, y), X(g, D / 2, y + 0.7), X(g, a * D, y));
            if (st == 'two')
              s += up(2.8) + G(0.16, 0.4, 3.6, 5.1) + G(0.6, 0.84, 3.6, 5.1) + G(0.14, 0.4, 0.3, 2.3) + G(0.58, 0.84, 0.3, 2.3);
            else if (st == 'big')
              s +=
                up(2.8) +
                peak(0.36, 0.64, 3.1, 5.3) +
                f(0.33, 0.67, 3.95, 4.08, dk) +
                [0.33, 0.41, 0.49, 0.57, 0.65].map(q => f(q, q + 0.02, 3, 3.95, dk)).join('') +
                G(0.14, 0.32, 0.9, 2.2) +
                f(0.42, 0.58, 0.2, 2.3, dk) +
                G(0.68, 0.86, 0.9, 2.2);
            else if (st == 'port') s += up(0.3) + peak(0.26, 0.74, 3.2, 4.7) + G(0.18, 0.44, 0.4, 2.3) + G(0.56, 0.82, 0.4, 2.3);
            else if (st == 'sl')
              s +=
                up(2.8) +
                poly(gl[c], X(g, 0.14 * D, 3.4), X(g, 0.42 * D, 3.4), X(g, 0.42 * D, 6), X(g, 0.14 * D, 4.6)) +
                poly(gl[c], X(g, 0.58 * D, 3.4), X(g, 0.86 * D, 3.4), X(g, 0.86 * D, 4.6), X(g, 0.58 * D, 6)) +
                G(0.14, 0.4, 0.3, 2.3) +
                G(0.58, 0.84, 0.3, 2.3);
            else if (st == 'tw' || st == 'bal')
              s +=
                up(0.3) +
                f(0.1, 0.9, 0.1, 2.3, ['#a97c4d', '#8d653c']) +
                G(0.2, 0.4, st == 'tw' ? 2.9 : 3, 4.9) +
                G(0.6, 0.8, st == 'tw' ? 2.9 : 3, 4.9) +
                (st == 'bal'
                  ? f(0.08, 0.92, 2.75, 2.95, dk) +
                    f(0.08, 0.92, 3.7, 3.82, dk) +
                    [0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.9].map(q => f(q, q + 0.02, 2.9, 3.7, dk)).join('')
                  : '');
            else if (st == 'wa')
              s +=
                up(0.05) +
                f(0.08, 0.92, 0.05, 2.5, ['#a97c4d', '#8d653c']) +
                G(0.16, 0.4, 1.4, 2.1) +
                f(0.56, 0.76, 0.05, 2.2, dk) +
                G(0.2, 0.42, 2.95, 5) +
                G(0.58, 0.8, 2.95, 5) +
                f(0.08, 0.92, 2.6, 2.85, dk) +
                f(0.12, 0.88, 3.75, 3.87, dk) +
                [0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.86].map(q => f(q, q + 0.02, 2.85, 3.75, dk)).join('');
            else if (st == 'pr') {
              const B = (a, b) => (o.fl ? [1 - b, 1 - a] : [a, b]),
                W2 = (a, b, z, p, q) => {
                  const [m, n] = B(a, b),
                    [P1, P2] = o.fl ? [q, p] : [p, q];
                  return poly(gl[c], X(g, m * D, z), X(g, n * D, z), X(g, n * D, P2), X(g, m * D, P1));
                };
              s +=
                up(0.05) +
                W2(0.12, 0.28, 0.2, 2.3, 2.8) +
                W2(0.38, 0.52, 0.2, 3, 3.4) +
                f(...B(0.7, 0.86), 0.05, 2.2, dk) +
                f(...B(0.76, 0.8), 0.4, 1.9, ['#d9c98f', '#c4b478']);
            } else if (st == 'ww') s += G(0.16, 0.4, 3.5, 4.9) + G(0.6, 0.84, 3.5, 4.9) + G(0.16, 0.4, 0.2, 2.4) + G(0.6, 0.84, 0.2, 2.4);
            else if (st == 'am')
              s += up(2.8) + G(0.18, 0.4, 3.5, 4.9) + G(0.6, 0.82, 3.5, 4.9) + G(0.16, 0.36, 0.9, 2.3) + f(0.62, 0.78, 0.05, 2.2, dk);
            else if (st == 'mi') {
              const B = (a, b) => (o.fl ? [1 - b, 1 - a] : [a, b]);
              s +=
                up(0.05) +
                f(0.08, 0.92, 0.05, 2.5, ['#a97c4d', '#8d653c']) +
                peak(0.27, 0.73, 2.95, 4.7) +
                f(0.2, 0.8, 3.75, 3.87, dk) +
                [0.2, 0.32, 0.44, 0.56, 0.68, 0.78].map(q => f(q, q + 0.02, 2.9, 3.75, dk)).join('') +
                G(...B(0.18, 0.42), 1.4, 2.1) +
                f(...B(0.56, 0.78), 0.05, 2.2, dk);
            } else if (st == 'mo')
              s +=
                up(0.05) +
                peak(0.14, 0.86, 2.95, 4.7) +
                f(0.08, 0.92, 3.75, 3.87, dk) +
                [0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.9].map(q => f(q, q + 0.02, 2.9, 3.75, dk)).join('') +
                G(0.18, 0.4, 0.7, 2.2) +
                G(0.6, 0.82, 0.7, 2.2);
            else if (st == 'wr')
              s += up(0.3) + G(0.16, 0.4, 3.5, 4.9) + G(0.6, 0.84, 3.5, 4.9) + G(0.14, 0.42, 0.3, 2.4) + G(0.58, 0.84, 0.3, 2.4);
            else if (st == 'mf')
              s +=
                up(2.8) +
                G(0.16, 0.4, 3.5, 4.9) +
                G(0.6, 0.84, 3.5, 4.9) +
                G(0.16, 0.34, 1, 2.2) +
                f(0.42, 0.58, 0.1, 2.2, dk) +
                G(0.68, 0.86, 1, 2.2);
            else if (st == 'wood')
              s +=
                up(0.3) + (h > 4 ? peak(0.3, 0.7, 3, 5) : '') + G(0.12, 0.3, 0.4, 2.4) + G(0.4, 0.58, 0.4, 2.4) + G(0.68, 0.86, 0.4, 2.4);
            else if (st == 'win') for (const z of h > 4 ? [0.9, 3.6] : [0.9]) s += G(0.16, 0.36, z, z + 1.4) + G(0.64, 0.84, z, z + 1.4);
            else if (st == 'one') s += G(0.4, 0.6, 1, 1.8);
            s += f(0, 0.05, 0, h, dk) + f(0.95, 1, 0, h, dk);
          } else if (o.mod) {
            const dk = ['#434d55', '#333c43'],
              m = k === o.mw;
            if (m)
              s += poly(
                ['#d0a672', '#b1875a'][c],
                X(g, 0.06 * D, h > 4 ? 2.7 : 0.45),
                X(g, 0.94 * D, h > 4 ? 2.7 : 0.45),
                X(g, 0.94 * D, top(0.94)),
                X(g, D / 2, H - 0.05),
                X(g, 0.06 * D, top(0.06))
              );
            s += f(0, 0.055, 0, h, dk) + f(0.945, 1, 0, h, dk);
            const z = h > 4 ? 3.1 : 1,
              w = h > 4 ? 2.2 : 1.7;
            s += m
              ? poly(gl[c], X(g, 0.36 * D, z), X(g, 0.64 * D, z), X(g, 0.64 * D, z + w), X(g, D / 2, z + w + 0.75), X(g, 0.36 * D, z + w))
              : o.cp && k
                ? f(...o.cp, 0, 2.35, ['#59626a', '#4a535a']) +
                  f(o.cp[0] > 0.5 ? 0.47 : 0.44, o.cp[0] > 0.5 ? 0.56 : 0.53, 0.2, 2.2, ['#3f484e', '#343c42'])
                : f(0.2, 0.34, z, z + 1.5, gl) + f(0.62, 0.76, z, z + 1.5, gl);
            if (h > 4) s += f(0.14, 0.4, 0.3, 2.4, gl) + f(0.6, 0.8, 0.9, 2.3, gl);
          } else if (o.wc)
            s +=
              f(0.32, 0.43, 3.8, 5.6, gl) +
              f(0.43, 0.57, 3.8, 5.6, Wd) +
              f(0.57, 0.68, 3.8, 5.6, gl) +
              (o.tf
                ? o.tf[0] != k
                  ? ''
                  : o.tf[1]
                    ? f(0.55, 0.99, 0.45, 2.7, Wd) + f(0.62, 0.82, 1.3, 2.4, gl)
                    : f(0.01, 0.45, 0.45, 2.7, Wd) + f(0.18, 0.38, 1.3, 2.4, gl)
                : f(k ? 0.18 : 0.55, k ? 0.45 : 0.82, 0.45, 2.5, gl) + f(k ? 0.52 : 0.1, k ? 0.9 : 0.48, 0.45, 2.5, Wd));
          else if (!o.noWin) for (const z of h > 3.9 ? [1, 3.7] : [1]) s += f(0.22, 0.36, z, z + 1.4, gl) + f(0.62, 0.76, z, z + 1.4, gl);
        }
      }
    if (o.nr) return [c0, s];
    const hr = Math.min(D / 2, L / 2 - 0.2),
      hipEnd = k => {
        const g = k ? L + e : -e,
          z = h - e * rise,
          E = [X(g, -e, z), X(g, D + e, z), X(k ? L - hr : hr, D / 2, H)];
        return (
          poly(ro[lit(k * L, D / 2)], ...E) +
          rows(E[0], E[1], E[2], E[2], Math.max(3, Math.round(D / 1.3))) +
          ln(E[0], E[1], '#f3f3ee', 0.35)
        );
      };
    const slope = k => {
      const y = x => (k ? D - x : x),
        c = iso ? lit(L / 2, k * D) : sx(L / 2, k * D) - sx(L / 2, D / 2) + dp(L / 2, k * D) - c0 > 0 ? 1 : 0,
        z = h - e * rise,
        E = [X(-e, y(-e), z), X(L + e, y(-e), z), X(L + (o.hp ? -hr : e), D / 2, H), X(o.hp ? hr : -e, D / 2, H)];
      let q =
        poly(ro[c], ...E) +
        (o.mod ? rows(E[0], E[3], E[2], E[1], Math.round(L / 0.8)) : rows(...E, Math.max(3, Math.round(D / 1.3)))) +
        ln(X(-e, y(-e), z), X(L + e, y(-e), z), o.mod ? '#3b444c' : '#f3f3ee', 0.35);
      if (o.sol === k || o.sol === 2) {
        const w = o.sw?.[k] || [0, 1],
          a = (i, t) => X(L * (w[0] + (w[1] - w[0]) * i), y((D / 2) * t), h + (H - h) * t + 0.06);
        q += poly('#202d3d', a(0.06, 0.3), a(0.94, 0.3), a(0.94, 0.88), a(0.06, 0.88));
        for (const i of [0.28, 0.5, 0.72]) q += ln(a(i, 0.3), a(i, 0.88), '#5b6c80', 0.18);
        q += ln(a(0.06, 0.59), a(0.94, 0.59), '#5b6c80', 0.18);
      }
      for (const [sd, at, w, p, bal, xs] of o.x || [])
        if (sd == k) {
          const m = at * L,
            e1 = xs?.e1 ?? o.e1 ?? h + 0.1,
            pk = xs?.pk ? Math.min(xs.pk, e1 + w * 0.95) : Math.min(H - 0.15, e1 + w * 0.8),
            inn = zz => Math.max(0, (zz - h) / rise),
            see = vis(L / 2, k * D),
            z0 = p ? 0 : h - 0.4,
            // двері й ворота на бічній стіні крила
            side = i => {
              const L2 = xs?.sd?.[i > 0 ? 1 : 0],
                q0 = o.q && (V ? o.q[0] : o.q[1]);
              return L2
                ? facade(
                    L2,
                    (n, zz) => X(m + i * w, n - q0, zz),
                    () => e1,
                    1e9,
                    sx(m + i * w, y(0)) > sx(m, y(0)) ? 1 : 0
                  )
                : '';
            };
          if (bal && !see) q = balcony(X, dp, m, w, y, bal, c) + q;
          if (!GEO && !see && p)
            for (const i of [-1, 1])
              if (dp(m + i * w, y(0)) > dp(m, y(0)) + 0.01)
                q +=
                  poly(
                    W[sx(m + i * w, y(0)) > sx(m, y(0)) ? 1 : 0],
                    X(m + i * w, y(-p), 0),
                    X(m + i * w, y(0), 0),
                    X(m + i * w, y(0), e1),
                    X(m + i * w, y(-p), e1)
                  ) + side(i);
          q += [-1, 1]
            .map(i => [
              dp(m + i * w, y(0)),
              poly(
                ro[sx(m + i * w, y(0)) > sx(m, y(0)) ? 1 : 0],
                X(m + i * (w + 0.35), y(-p - 0.4), e1 - 0.25),
                X(m, y(-p - 0.4), pk),
                X(m, y(inn(pk)), pk),
                X(m + i * (w + 0.35), y(inn(e1)), e1 - 0.25)
              ) +
                (xs?.fc
                  ? rows(
                      X(m + i * (w + 0.35), y(-p - 0.4), e1 - 0.25),
                      X(m, y(-p - 0.4), pk),
                      X(m, y(inn(pk)), pk),
                      X(m + i * (w + 0.35), y(inn(e1)), e1 - 0.25),
                      Math.max(2, Math.round((p + 1) / 0.8))
                    )
                  : '')
            ])
            .sort((a, b) => a[0] - b[0])
            .map(a => a[1])
            .join('');
          if (see) {
            if (p)
              for (const i of [-1, 1])
                if (dp(m + i * w, y(0)) > dp(m, y(0)) + 0.01)
                  q +=
                    poly(
                      W[sx(m + i * w, y(0)) > sx(m, y(0)) ? 1 : 0],
                      X(m + i * w, y(-p), 0),
                      X(m + i * w, y(0), 0),
                      X(m + i * w, y(0), e1),
                      X(m + i * w, y(-p), e1)
                    ) + side(i);
            const f = (a, b, za, zb, Z) =>
              poly(Z[c], X(m + a * w, y(-p), za), X(m + b * w, y(-p), za), X(m + b * w, y(-p), zb), X(m + a * w, y(-p), zb));
            q += poly(W[c], X(m - w, y(-p), z0), X(m + w, y(-p), z0), X(m + w, y(-p), e1), X(m, y(-p), pk), X(m - w, y(-p), e1));
            if (bal)
              q +=
                f(-0.95, 0.95, 0.3, 2.8, Wd) +
                f(-0.25, 0.2, 0.3, 2.5, ['#474f55', '#3b4247']) +
                f(-0.7, -0.15, 3.2, 5.2, gl) +
                f(0.15, 0.7, 3.2, 5.2, gl) +
                balcony(X, dp, m, w, y, bal, c);
            else if (xs?.yl) {
              const T = a => e1 + (pk - e1) * (1 - Math.abs(a)) - 0.05,
                S = (a, b, Z) =>
                  (q += poly(
                    Z[c],
                    X(m + a * w, y(-p), 0.1),
                    X(m + b * w, y(-p), 0.1),
                    X(m + b * w, y(-p), T(b)),
                    ...(a < 0 && b > 0 ? [X(m, y(-p), T(0))] : []),
                    X(m + a * w, y(-p), T(a))
                  ));
              S(0.36, 0.98, ['#e3d51f', '#bfb316']);
              S(-0.22, 0.36, ['#4c545b', '#3a4147']);
              q +=
                f(0.5, 0.82, 3, 4.4, gl) +
                f(0.16, 0.3, 3.7, 4.9, gl) +
                f(-0.16, 0.06, 3, 5, gl) +
                f(-0.6, -0.44, 3.2, 5.2, gl) +
                f(-0.04, 0.14, 6.2, 7.2, gl) +
                f(0.5, 0.82, 0.8, 2.2, gl) +
                f(-0.16, 0.1, 0.3, 2.4, gl) +
                f(-0.7, -0.4, 0.8, 2.2, gl);
            } else if (xs?.fc) {
              const q0 = V ? o.q[1] : o.q[0];
              if (p) q += f(-1, 1, 0, 0.45, ['#6b6c6b', '#58595a']);
              q += facade(
                xs.fc,
                (n, zz) => X(n - q0, y(-p), zz),
                n => e1 + (pk - e1) * (1 - Math.abs(n - q0 - m) / w),
                q0 + m,
                c
              );
              if (o.mod) q += f(-1, -0.94, 0, e1, KF.d) + f(0.94, 1, 0, e1, KF.d);
            } else if (xs) {
              if (xs.s)
                q += poly(Wd[c], X(m - w, y(-p), 2.8), X(m + w, y(-p), 2.8), X(m + w, y(-p), e1), X(m, y(-p), pk), X(m - w, y(-p), e1));
              const z2 = e1 > 3;
              if (w < 2.6) q += f(-0.3, 0.3, z2 ? 3.6 : 1, z2 ? 5 : 2.2, gl);
              else
                q +=
                  (z2 ? f(-0.5, -0.2, 3.6, 5, gl) + f(0.2, 0.5, 3.6, 5, gl) : '') +
                  f(-0.55, -0.2, 0.9, 2.2, gl) +
                  f(0.2, 0.55, 0.9, 2.2, gl);
              if (!o.wc && o.mod) q += f(-1, -0.93, 0, e1, ['#434d55', '#333c43']) + f(0.93, 1, 0, e1, ['#434d55', '#333c43']);
            } else if (p) q += f(-0.45, 0.15, 0.45, e1 + 0.2, Wd) + f(-0.4, 0.1, 3.4, 4.8, gl) + f(-0.4, 0.1, 0.9, 2.2, gl);
            else q += f(-0.4, 0.4, h + 0.1, e1 + 0.7, gl);
          }
        }
      return q;
    };
    const near = dp(L / 2, D) > dp(L / 2, 0) ? 1 : 0;
    const nearE = dp(L, D / 2) > dp(0, D / 2) ? 1 : 0;
    const back = slope(1 - near) + (o.hp ? hipEnd(1 - nearE) : '');
    // у каталозі стовпи навісу ховаються під дахом
    s = o.open && o.pc ? s + back : back + s;
    // торцеві стіни мають бути поверх дальнього схилу, ближній схил поверх усього
    s += (o.hp ? hipEnd(nearE) : '') + slope(near);
    if (!GEO) s += ln(X(o.hp ? hr : -e, D / 2, H), X(L + (o.hp ? -hr : e), D / 2, H), SE == 'z' ? '#ffffff' : tone(ro[0], 1.45), 0.2);
    for (const [a, b] of o.ch || []) {
      const m = a * L,
        x = b * D,
        z = h + (H - h) * (1 - Math.abs(2 * b - 1)) - 0.4,
        c = [
          [m - 0.45, x - 0.45],
          [m + 0.45, x - 0.45],
          [m + 0.45, x + 0.45],
          [m - 0.45, x + 0.45]
        ];
      c.forEach((A, i) => {
        const B = c[(i + 1) % 4];
        if (dp((A[0] + B[0]) / 2, (A[1] + B[1]) / 2) > dp(m, x) + 0.01)
          s += poly(
            sx((A[0] + B[0]) / 2, (A[1] + B[1]) / 2) > sx(m, x) ? '#d3d2ca' : '#f7f5ee',
            X(...A, z),
            X(...B, z),
            X(...B, H + 0.9),
            X(...A, H + 0.9)
          );
      });
      s += poly('#3d464c', ...c.map(A => X(...A, H + 0.95)));
    }
    return [c0, s];
  };
  // балкон на стовпах над входом
  const balcony = (X, dp, m, w, y, bal, c) => {
    const d = 2,
      b = w + 0.2,
      col = bal == 2 ? ['#f4f3ee', '#d9d8d1'] : ['#a5562c', '#874321'],
      R = [
        [m - b, 0],
        [m - b, -d],
        [m + b, -d],
        [m + b, 0]
      ].map(p => [p[0], y(p[1])]);
    let s = poly('#8e8781', X(...R[0], 0.3), X(...R[1], 0.3), X(...R[2], 0.3), X(...R[3], 0.3));
    for (const i of [1, 2]) s += ln(X(...R[i], 0), X(...R[i], 3), col[1], 0.8);
    s += poly('#c9c4ba', ...R.map(p => X(...p, 3)));
    for (const i of [0, 1, 2]) {
      const A = R[i],
        B = R[i + 1];
      s += poly(c ? '#dcdad1' : '#f3f1e9', X(...A, 2.65), X(...B, 2.65), X(...B, 3), X(...A, 3));
      for (const z of [3.3, 3.7, 4.1]) s += ln(X(...A, z), X(...B, z), col[c], 0.32);
    }
    return s;
  };
  // тераса під односхилим дахом: k=0 біля меншого v, 1 — біля більшого
  const terrace = ([u0, v0, u1, v1], k, fr) => {
    const a = k ? v0 : v1,
      b = k ? v1 : v0,
      X = (u, v, z) => [...P([u, v]), z],
      wd = ['#b8642f', '#96501f'];
    let s =
      poly('#a39a93', X(u0, a, 0.45), X(u1, a, 0.45), X(u1, b, 0.45), X(u0, b, 0.45)) +
      poly('#847c77', X(u0, b, 0), X(u1, b, 0), X(u1, b, 0.45), X(u0, b, 0.45));
    if (fr != null) {
      // еркер вітальні з дверима на терасу та сходи, з дальнього від входу боку
      const w = (u1 - u0) * 0.44,
        x0 = fr ? u0 + 0.1 : u1 - 0.1 - w,
        x1 = x0 + w,
        y = a + (b - a) * 0.46,
        D = (p, q) => deep(P([p, q])),
        sd = (p, q, c) => poly(c, X(p, a, 0.45), X(p, y, 0.45), X(p, y, 3), X(p, a, 3)),
        L = (P([0, b])[0] - P([0, a])[0]) * M[0] + (P([0, b])[1] - P([0, a])[1]) * M[2] > 0 ? 1 : 0;
      for (const q of [0, 1, 2])
        s =
          poly(
            ['#8b857f', '#968f88', '#a39a93'][q],
            X(x0, b, 0),
            X(x1, b, 0),
            X(x1, b + (b > a ? 1 : -1) * (0.95 - q * 0.32), 0.05 + q * 0.15),
            X(x0, b + (b > a ? 1 : -1) * (0.95 - q * 0.32), 0.05 + q * 0.15)
          ) + s;
      s += sd(...(D(x1, y) > D(x0, y) ? [x1, y] : [x0, y]), CR[1 - L]);
      if (D(x0, y) > D(x0, a)) {
        const F = (p, q, z0, z1, c) => poly(c, X(p, y, z0), X(q, y, z0), X(q, y, z1), X(p, y, z1));
        s +=
          F(x0, x1, 0.45, 3, CR[L]) +
          F(x0 + w * 0.14, x1 - w * 0.14, 0.5, 2.6, '#f4f3ee') +
          F(x0 + w * 0.19, x0 + w * 0.48, 0.6, 2.5, ['#628b9b', '#4d7384'][L]) +
          F(x0 + w * 0.52, x1 - w * 0.19, 0.6, 2.5, ['#628b9b', '#4d7384'][L]);
      }
    }
    for (const u of [u0 + 0.3, (u0 + u1) / 2, u1 - 0.3]) s += ln(X(u, b, 0.45), X(u, b, 2.6), wd[1], 0.6);
    for (const z of [0.9, 1.25, 1.6])
      s += fr === 0 ? ln(X(u0 + 0.3, b, z), X((u0 + u1) / 2, b, z), wd[0], 0.3) : ln(X((u0 + u1) / 2, b, z), X(u1 - 0.3, b, z), wd[0], 0.3);
    const e = k ? 0.4 : -0.4;
    s +=
      poly(k ? '#5f6c75' : '#535f67', X(u0 - 0.2, a, 3.25), X(u1 + 0.2, a, 3.25), X(u1 + 0.2, b + e, 2.6), X(u0 - 0.2, b + e, 2.6)) +
      ln(X(u0 - 0.2, b + e, 2.55), X(u1 + 0.2, b + e, 2.55), '#f4f3ee', 0.5);
    return [deep(P([(u0 + u1) / 2, (v0 + v1) / 2])), s];
  };
  const m1 = r => Math.min(r[2] - r[0], r[3] - r[1]);
  const hipGarage = (r, hs, wh, o2 = {}) => {
    const [u0, v0, u1, v1] = r,
      X = (u, v, z) => [...P([u, v]), z],
      g = deep(P([(u0 + u1) / 2, (v0 + v1) / 2])),
      cu = (u0 + u1) / 2,
      m = (u1 - u0) / 2,
      c = [
        [u0, v0],
        [u1, v0],
        [u1, v1],
        [u0, v1]
      ],
      lg = hs && v1 - v0 < u1 - u0,
      R = lg
        ? [
            [u0 + (v1 - v0) / 2, (v0 + v1) / 2],
            [u1 - (v1 - v0) / 2, (v0 + v1) / 2]
          ]
        : [
            [cu, v0 + m],
            [cu, v1 - m]
          ],
      h = o2.h || (hs ? 3 : 2.6),
      up = hs ? 2.4 : 1.5;
    let s = '';
    const sc = (a, b) => {
        const p = P([a, b]);
        return M[0] * p[0] + M[2] * p[1];
      },
      gc = sc(cu, (v0 + v1) / 2),
      E = c.map((A, i) => {
        const B = c[(i + 1) % 4],
          n = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
        return {A, B, d: deep(P(n)) - g, l: sc(...n) > gc ? 1 : 0, i};
      });
    for (const w of E)
      if (w.d > 0.01)
        s +=
          poly((wh ? WH : CR)[w.l], X(...w.A, 0), X(...w.B, 0), X(...w.B, h), X(...w.A, h)) +
          (hs
            ? [0.16, 0.6]
                .map(f => {
                  const L = (f, z) => X(w.A[0] + (w.B[0] - w.A[0]) * f, w.A[1] + (w.B[1] - w.A[1]) * f, z);
                  return (o2.h ? [0.9, 3.5] : [0.9])
                    .map(z => poly(w.l ? '#4d7384' : '#628b9b', L(f, z), L(f + 0.17, z), L(f + 0.17, z + 1.3), L(f, z + 1.3)))
                    .join('');
                })
                .join('')
            : w.i == 2
              ? poly('#3b4247', X(u0 + 0.5, v1, 0), X(u1 - 0.5, v1, 0), X(u1 - 0.5, v1, 2.2), X(u0 + 0.5, v1, 2.2))
              : '');
    const o = c.map(([u, v]) => [u + (u < cu ? -0.4 : 0.4), v + (v < (v0 + v1) / 2 ? -0.4 : 0.4)]),
      F = lg
        ? [
            [o[0], o[1], R[1], R[0]],
            [o[1], o[2], R[1]],
            [o[2], o[3], R[0], R[1]],
            [o[3], o[0], R[0]]
          ]
        : [
            [o[0], o[1], R[0]],
            [o[1], o[2], R[1], R[0]],
            [o[2], o[3], R[1]],
            [o[3], o[0], R[0], R[1]]
          ];
    E.sort((a, b) => a.d - b.d).forEach(w => {
      const f = F[w.i].map((p, k) => X(...p, k < 2 ? h - 0.1 : h + up)),
        m = [w.A[0] + w.B[0] - u0 - u1, w.A[1] + w.B[1] - v0 - v1],
        a = P(m),
        b = P([0, 0]),
        x = M[0] * (a[0] - b[0]) + M[2] * (a[1] - b[1]),
        g2 = deep(a) - deep(b),
        k = (x * 0.8 + (iso ? -0.25 : 0.6) * g2) / (Math.hypot(x, g2) || 1);
      s +=
        poly(GEO ? (w.l ? '#4a555d' : '#66737c') : tone(SE == 'z' ? '#dbe4eb' : '#5b6871', 1 - (SE == 'z' ? 0.1 : 0.26) * k), ...f) +
        rows(f[0], f[1], f[2], f[3] || f[2], Math.max(4, Math.round(m1(r) / 1.3)));
    });
    if (o2.ch) {
      const q = [u0 + (u1 - u0) * 0.42, v1 - 0.2],
        p = [
          [q[0] - 1, q[1] - 0.9],
          [q[0] + 1, q[1] - 0.9],
          [q[0] + 1, q[1] + 0.4],
          [q[0] - 1, q[1] + 0.4]
        ],
        front = deep(P([cu, v1])) > g;
      p.map((A, i) => [A, p[(i + 1) % 4]])
        .filter(([A, B]) => deep(P([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2])) > deep(P([q[0], q[1] - 0.25])) + 0.01)
        .forEach(([A, B]) => {
          s += poly(
            CR[sc((A[0] + B[0]) / 2, (A[1] + B[1]) / 2) > sc(q[0], q[1] - 0.25) ? 1 : 0],
            X(...A, front ? 0 : h + 0.9),
            X(...B, front ? 0 : h + 0.9),
            X(...B, h + 3.1),
            X(...A, h + 3.1)
          );
        });
      s += poly('#3d464c', ...p.map(A => X(...A, h + 3.15)));
    }
    return [g, s];
  };
  const lean = ([u0, v0, u1, v1], side, wt, T = c => c, [hi, lo] = [3.2, 2.55]) => {
    const X = (u, v, z) => [...P(T([u, v])), z],
      W = wt ? '#f1f0ea' : '#a87a4c',
      R = side < 2 ? [side ? u0 : u1, side ? u1 : u0] : [side > 2 ? v0 : v1, side > 2 ? v1 : v0],
      pt = (i, f) => (side < 2 ? [R[i], v0 + (v1 - v0) * f] : [u0 + (u1 - u0) * f, R[i]]),
      e = wt ? ['#59636b', '#4b555d'] : ['#56616a', '#465058'];
    let s = poly('#b3aea5', X(u0, v0, 0.15), X(u1, v0, 0.15), X(u1, v1, 0.15), X(u0, v1, 0.15));
    for (const f of [0.04, 0.5, 0.96]) s += ln(X(...pt(1, f), 0.15), X(...pt(1, f), lo - 0.05), W, 0.45);
    s +=
      poly(e[side % 2], X(...pt(0, 0), hi), X(...pt(0, 1), hi), X(...pt(1, 1), lo), X(...pt(1, 0), lo)) +
      ln(X(...pt(1, 0), lo - 0.05), X(...pt(1, 1), lo - 0.05), wt ? '#f3f3ee' : '#3b444c', 0.35);
    return [deep(P(T([(u0 + u1) / 2, (v0 + v1) / 2]))), s];
  };
  // «Арго»: прибудова, що ширшає до заднього фасаду, зі скляними дверима й панелями на даху
  const wedge = ([a, b, c, d], hi, lo) => {
    const X = (p, z) => [...P(p), z],
      cx = [0, 1].map(i => (a[i] + b[i] + c[i] + d[i]) / 4),
      sc = p => {
        const q = P(p);
        return M[0] * q[0] + M[2] * q[1];
      },
      at = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t],
      gl = ['#628b9b', '#4d7384'],
      wd = ['#d3a063', '#b27f49'];
    let s = '';
    for (const [p, q, z0, z1, kd] of [
      [a, b, hi, lo, 0],
      [b, c, lo, lo, 1],
      [c, d, lo, hi, 2]
    ]) {
      const m = at(p, q, 0.5);
      if (deep(P(m)) <= deep(P(cx)) + 0.01) continue;
      const i = sc(m) > sc(cx) + 0.01 ? 1 : 0,
        F = (t, w, y0, y1, col) => poly(col[i], X(at(p, q, t), y0), X(at(p, q, w), y0), X(at(p, q, w), y1), X(at(p, q, t), y1));
      s +=
        poly(CR[i], X(p, 0), X(q, 0), X(q, z1), X(p, z0)) +
        F(0, 1, 0, 0.45, ['#6b6c6b', '#58595a']) +
        (kd == 1
          ? F(0.1, 0.34, 0.9, 2.3, gl) +
            F(0.55, 0.63, 0.1, 2.75, wd) +
            F(0.89, 0.97, 0.1, 2.75, wd) +
            F(0.63, 0.89, 2.6, 2.75, wd) +
            F(0.63, 0.89, 0.1, 2.6, gl)
          : kd == 2
            ? F(0.12, 0.88, 0.1, 2.8, wd) + F(0.24, 0.76, 0.1, 2.7, gl)
            : F(0.1, 0.9, 0.1, 2.6, wd));
    }
    const e = 0.35,
      B = [b[0] + e, b[1] + e * 0.5],
      C = [c[0] + e, c[1] - e],
      D2 = [d[0], d[1] - e],
      A = [a[0], a[1] + e * 0.5],
      z = lo - 0.12,
      R = (t, w) => {
        const p = at(A, D2, t),
          q = at(B, C, t);
        return X(at(p, q, w), hi + (z - hi) * w + 0.16);
      };
    s +=
      poly('#465058', X(A, hi), X(B, z), X(C, z), X(D2, hi)) +
      ln(X(B, z), X(C, z), '#f3f3ee', 0.35) +
      poly('#202d3d', R(0.12, 0.15), R(0.9, 0.15), R(0.9, 0.85), R(0.12, 0.85));
    for (const t of [0.31, 0.51, 0.7]) s += ln(R(t, 0.15), R(t, 0.85), '#5b6c80', 0.18);
    return [deep(P(cx)), s];
  };
  const droneHouse = d => {
    const V = d.a == 'v',
      q = d.q,
      s0 = V ? q[1] : q[0],
      sL = (V ? q[3] : q[2]) - s0,
      rf = d.rf || ['#5e6870', '#454e55'],
      o = {
        ax: V ? 'v' : 'u',
        h: d.h,
        H: d.H,
        e: 0.25,
        w: WH,
        r: rf,
        ch: d.c || [],
        sol: d.s,
        x: (d.x || []).map(([k, m, w, p, st]) => [k, (m - s0) / sL, w, p, 0, {pk: d.H - 0.12, ...st}]),
        ...(d.cl ? {e: 0.5, wd: d.wd, ...(d.wd ? {w: CR} : {})} : {mod: 1, ends: d.E})
      };
    const out = [gable(q, o)];
    if (d.p)
      out.push(
        gable(d.p, {
          ax: o.ax,
          h: d.h > 4 ? 4.6 : 2.5,
          H: d.ps == 'wa' ? 7 : d.ps == 'pr' ? 4.9 : d.h > 4 ? 6.6 : 4.4,
          e: 0.15,
          w: WH,
          mod: 1,
          r: rf,
          noWin: 1,
          ends: d.pe ? [0, d.ps || (d.h > 4 ? 'port' : 'wood')] : [d.ps || (d.h > 4 ? 'port' : 'wood'), 0],
          fl: d.fl,
          noSh: 1
        })
      );
    for (const l of d.l || []) out.push(lean(...l));
    for (const [b, a] of d.b || [])
      out.push(gable(b, {ax: a, h: 2.5, H: 3.5, e: 0.15, w: WH, r: rf, mod: 1, ends: ['one', 'one'], noWin: 1}));
    return out;
  };
  // усе, що домальовано за фото: повертає окремі деталі для сортування
  const byPhoto = l => {
    const K = kPos(l);
    if (K)
      return kParts(l).map(o =>
        o.box
          ? slab(o.box, K, o.z, o.c)
          : o.lean
            ? lean(o.lean[0], o.lean[1], o.lean[2], K, o.lean[3])
            : gable(K.q(o.q), {
                ...o,
                x: o.x?.map(([k, m, ...r]) => [k, (m - o.q[o.ax == 'v' ? 1 : 0]) / (o.ax == 'v' ? o.q[3] - o.q[1] : o.q[2] - o.q[0]), ...r])
              })
      );
    if (isLux(l)) {
      const [fr, te, bw, gar] = LUX[l.n],
        [a, b, c] = l.h.map(rc);
      return [
        gable(a, {
          ax: 'v',
          h: 4.1,
          H: 8,
          e: 0.55,
          e1: 5.2,
          w: CR,
          wc: 1,
          tf: [te, fr],
          x: [
            [fr, 0.5, 2.3, 0, bw ? 2 : 1],
            [1 - fr, 0.5, 1.9, 0]
          ]
        }),
        gable(b, {ax: 'v', h: 2.6, H: 4.2, e: 0.05, fr, gar}),
        terrace(fr ? [c[0] + 1.3, c[1], c[2] + 0.3, c[3]] : [c[0] - 0.3, c[1], c[2] - 1.3, c[3]], te, fr)
      ];
    }
    const dr = l.ph == 'a' ? DR[l.n] : l.ph == '5' && DR5[l.n];
    if (dr) return droneHouse(dr);
    const S = l.ph == 'a' && STREET[l.n],
      T = skew(l);
    if (S)
      return S.map((o, k) =>
        o.wedge
          ? wedge(...o.wedge)
          : o.lean
            ? lean(o.lean[0], o.lean[1], o.lean[2], T)
            : o.ter != null
              ? terrace(o.q, o.ter)
              : o.hip
                ? hipGarage(rc(l.h[k]), o.hip > 1, o.hip == 3, o)
                : o.flat
                  ? gable(o.q, {ax: 'v', h: 2.8, H: 2.95, e: 0.12, w: CR, noWin: 1, r: ['#b9b6ac', '#a5a298']})
                  : gable(T ? T.q(o.q) : o.q || rc(l.h[k]), o)
      );
    if (!l.h || l.b || l.s1 || l.m2 || tiny()) return;
    // решта: місце, розмір і гребінь зі знімка, вигляд типовий для своєї частини містечка
    const num = parseInt(l.n) || Math.round(l.h[0][0][0]),
      row = l.ph == 'a' && (l.n == '88' || (num >= 146 && num <= 158 && !!l.n)),
      mod = row || l.ph != 'a' || (num >= 160 && !!l.n);
    if (row) {
      const q = rc(l.h[0]),
        R = ['#5b656d', '#444d54'],
        w = l.h[1] && rc(l.h[1]),
        s = w ? (w[0] > q[0] ? 1 : -1) : +l.n % 2 ? -1 : 1,
        W = q[2] - q[0],
        a = s > 0 ? q[0] - 0.05 : q[0] + W * 0.22,
        b = s > 0 ? q[2] - W * 0.22 : q[2] + 0.05,
        y = q[3] - 1.3,
        T = {h: 2.8, e: 0.25, w: WH, mod: 1, r: R};
      return [
        gable([q[0], q[1], q[2], y], {...T, ax: 'v', H: 5.4, ends: ['win', 'win'], ch: [[0.62, s > 0 ? 0.72 : 0.28]]}),
        gable([a, y, b, q[3]], {ax: 'v', h: 2.6, H: 4.9, e: 0.15, w: WH, mod: 1, r: R, noWin: 1, noSh: 1, ends: [0, 'pr'], fl: s < 0}),
        ...(w ? [gable(w, {...T, ax: 'u', h: 2.5, H: 3.9, noWin: 1, gd: 1, ends: ['one', 'one']})] : [])
      ];
    }
    return l.h.map((q, k) => {
      const hy = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]),
        area = hy(q[0], q[1]) * hy(q[1], q[2]),
        red = l.k == 'x' && [683, 699, 737].includes(q[0][0]),
        ax = k ? (hy(q[0], q[1]) >= hy(q[1], q[2]) ? 'u' : 'v') : l.rx || (hy(q[0], q[1]) >= hy(q[1], q[2]) ? 'u' : 'v');
      if (k && !(l.k == 'x' && area > 90)) return gable(q, {ax, h: 2.5, H: 3.6, e: mod ? 0.1 : 0.35, w: mod ? WH : CR, noWin: 1});
      const low = area > (mod ? 245 : 205) || (l.ph == '5' && l.n == '29'),
        ends = ax == 'v' ? [mid2(q[0], q[1]), mid2(q[3], q[2])] : [mid2(q[0], q[3]), mid2(q[1], q[2])],
        rd = c => Math.min(...roads.map(([w, p]) => Math.min(...p.map((a, i) => (i ? dist(c, p[i - 1], a) : 1e9))))),
        mw = l.ph == 'a' && ['169', '183', '184', '189', '203', '204', '209', '223'].includes(l.n) ? 0 : rd(ends[0]) < rd(ends[1]) ? 0 : 1;
      return gable(
        q,
        mod
          ? {ax, h: low ? 2.9 : 5, e: 0.1, w: WH, mod: 1, mw, r: ['#59636b', '#434c53'], ch: [[0.58, 0.36]]}
          : {
              ax,
              x: l.ph == 'a' && !k && ax == 'v' && NOTCH[l.n] ? [[1, (NOTCH[l.n] - rc(q)[1]) / (rc(q)[3] - rc(q)[1]), 2, 0.7]] : [],
              h: low ? 2.9 : 4.9,
              w: num % 3 ? CR : WH,
              wd: 1,
              r: red ? ['#c9705a', '#a9543f'] : num % 2 ? ['#66737c', '#4a555d'] : ['#5d6972', '#434e56'],
              ch: num % 2 ? [[0.55, 0.38]] : []
            }
      );
    });
  };
  // нові проєкти 6-ї черги: 90 і 116 м² одноповерхові, 120 і 160 м² двоповерхові; шатровий дах, камінь, навіс для авто
  const newHouse = l => {
    const two = l.m2 >= 120,
      h = two ? 5.6 : 3,
      rise = two ? 1.7 : 2.3,
      [mq, cq] = l.h,
      [u0, v0] = mq[0],
      [u1, v1] = mq[2],
      [cu0, cv0] = cq[0],
      [cu1, cv1] = cq[2],
      W = ['#fffdf8', '#dcddd6'],
      S = ['#8f8b85', '#76726d'],
      Wd = ['#c98f5a', '#ab7643'],
      G = ['#6b97a8', '#557f90'],
      R = ['#6d7a84', '#5b6771', '#4d5861'];
    const parts = [],
      at3 = (u, v, k) => [...P([u, v]), k],
      dp = (u, v) => deep(P([u, v]));
    // видимі грані коробки; paint(side,wall) додає деталі. side: 0 вулиця, 1 північ, 2 двір, 3 південь
    const boxUV = (a, b, c, d, z0, z1, col, paint, top) => {
      const E = [
          [[a, d], [a, b], 0],
          [[a, b], [c, b], 1],
          [[c, b], [c, d], 2],
          [[c, d], [a, d], 3]
        ],
        g = [(a + c) / 2, (b + d) / 2];
      let s = '';
      for (const [p, q, k] of E) {
        const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        if (dp(...m) <= dp(...g) + 0.01) continue;
        const pm = P(m),
          pg = P(g),
          L = M[0] * (pm[0] - pg[0]) + M[2] * (pm[1] - pg[1]) > 0 ? 1 : 0;
        const w = (x, y, l0, l1, f) => {
          const A = [p[0] + (q[0] - p[0]) * x, p[1] + (q[1] - p[1]) * x],
            B = [p[0] + (q[0] - p[0]) * y, p[1] + (q[1] - p[1]) * y];
          return poly(f[L] ?? f, at3(...A, l0), at3(...B, l0), at3(...B, l1), at3(...A, l1));
        };
        s += w(0, 1, z0, z1, col);
        if (paint) s += paint(k, w);
      }
      if (top) s += poly(top, at3(a, b, z1), at3(c, b, z1), at3(c, d, z1), at3(a, d, z1));
      return s;
    };
    const roof = (a, b, c, d) => {
      a -= 0.9;
      b -= 0.9;
      c += 0.9;
      d += 0.9;
      const lu = c - a,
        lv = d - b,
        m = Math.min(lu, lv) / 2,
        r0 = lu > lv ? [a + m, (b + d) / 2] : [(a + c) / 2, b + m],
        r1 = lu > lv ? [c - m, (b + d) / 2] : [(a + c) / 2, d - m],
        z = h - 0.1,
        Z = h + rise,
        A = at3(a, b, z),
        B = at3(c, b, z),
        C = at3(c, d, z),
        D = at3(a, d, z),
        p = at3(...r0, Z),
        q = at3(...r1, Z);
      const F =
          lu > lv
            ? [
                [A, B, q, p],
                [B, C, q],
                [C, D, p, q],
                [D, A, p]
              ]
            : [
                [A, B, p],
                [B, C, q, p],
                [C, D, q],
                [D, A, p, q]
              ],
        cx = P([(a + c) / 2, (b + d) / 2]);
      return F.map(f => {
        const m = [(f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2],
          e = deep(m) - deep(cx),
          sx = M[0] * (m[0] - cx[0]) + M[2] * (m[1] - cx[1]);
        return [
          e,
          poly(e > 0.5 && Math.abs(sx) < Math.abs(e) * 2 ? R[0] : sx > 0 ? R[1] : R[2], ...f) + rows(f[0], f[1], f[2], f[3] || f[2], 7)
        ];
      })
        .sort((x, y) => x[0] - y[0])
        .map(x => x[1])
        .join('');
    };
    const all = two ? [u0, v0, u1, v1] : [Math.min(u0, cu0), v0, Math.max(u1, cu1), cv1];
    sh += (q =>
      `<path d="M${q.map(p => p.join()).join('L')}Z${q
        .map((p, i) => {
          const n = q[(i + 1) % 4],
            k = two ? 6 : 3.8;
          return `M${p}L${n}L${n[0] + k},${n[1] + k * SY}L${p[0] + k},${p[1] + k * SY}Z`;
        })
        .join('')}"/>`)(
      [
        [all[0], all[1]],
        [all[2], all[1]],
        [all[2], all[3]],
        [all[0], all[3]]
      ].map(P)
    );
    const paint = (k, w) => {
      let s = '';
      const fl = two
        ? [
            [0.7, 2.4],
            [3.5, 5]
          ]
        : [[0.7, 2.3]];
      if (k == 0) {
        s += w(0.55, 1, 0, h, S) + w(0.12, 0.5, 0, h, Wd);
        s += w(0.3, 0.42, 0, 2.2, ['#3f4a50', '#343d43']);
        for (const [a, b] of fl) s += w(0.66, 0.9, a, b, G);
        if (two) s += w(0.18, 0.3, 3.5, 5, G) + w(0.36, 0.46, 3.5, 5, G);
      } else if (k == 1) {
        s += w(0, 0.3, 0, h, S);
        for (const [a, b] of fl) s += w(0.42, 0.56, a, b, G) + w(0.72, 0.86, a, b, G);
      } else for (const [a, b] of fl) s += w(0.14, 0.36, a, b, G) + w(0.6, 0.86, a, b, G);
      return s;
    };
    parts.push([dp((u0 + u1) / 2, (v0 + v1) / 2), boxUV(u0, v0, u1, v1, 0, h, W, paint)]);
    const posts = c =>
      c
        .map(([u, v]) => {
          const a = J([u, v]),
            b = J([u, v], 2.8);
          return `<path d="M${a}L${b}" stroke="#7d7974" stroke-width=".9"/>`;
        })
        .join('');
    const car = (() => {
      const cu = (cu0 + cu1) / 2,
        cv = (cv0 + cv1) / 2;
      return (
        boxUV(cu - 2.1, cv - 0.9, cu + 2.1, cv + 0.9, 0.3, 1, ['#53616b', '#414d55'], 0, '#66747e') +
        boxUV(cu - 1.1, cv - 0.8, cu + 1.3, cv + 0.8, 1, 1.55, ['#93b4c0', '#7899a6'], 0, '#5d6a73')
      );
    })();
    if (two) {
      parts.push([
        dp((cu0 + cu1) / 2, (cv0 + cv1) / 2),
        posts(
          [
            [cu1 - 0.3, cv1 - 0.3],
            [cu0 + 0.3, cv1 - 0.3]
          ].sort((a, b) => dp(...a) - dp(...b))
        ) +
          car +
          boxUV(cu0, cv0, cu1, cv1, 2.7, 3.3, W, 0, '#f4f2ea')
      ]);
      parts.push([dp(u0 - 0.5, (v0 + v1) / 2 + 1.5) + 0.01, boxUV(cu0, (v0 + v1) / 2, u0, cv0, 2.7, 3.3, W, 0, '#f4f2ea')]);
      parts.sort((a, b) => a[0] - b[0]);
    } else {
      parts.push([
        dp((cu0 + cu1) / 2, (cv0 + cv1) / 2),
        posts(
          [
            [cu1 - 0.3, cv1 - 0.3],
            [cu0 + 0.3, cv1 - 0.3]
          ].sort((a, b) => dp(...a) - dp(...b))
        ) + car
      ]);
      parts.sort((a, b) => a[0] - b[0]);
    }
    let s = parts.map(p => p[1]).join('');
    const top =
      roof(...all) +
      boxUV(
        u0 + (u1 - u0) * 0.55,
        v0 + (v1 - v0) * 0.62,
        u0 + (u1 - u0) * 0.55 + 1.2,
        v0 + (v1 - v0) * 0.62 + 1.2,
        h + rise * 0.55,
        h + rise + 0.9,
        ['#e8e5dd', '#c9c6be'],
        0,
        '#8b8780'
      );
    if (two && dp((cu0 + cu1) / 2, (cv0 + cv1) / 2) > dp((u0 + u1) / 2, (v0 + v1) / 2)) {
      const k = parts.findIndex(p => p[0] == dp((u0 + u1) / 2, (v0 + v1) / 2));
      s =
        parts
          .slice(0, k + 1)
          .map(p => p[1])
          .join('') +
        top +
        parts
          .slice(k + 1)
          .map(p => p[1])
          .join('');
    } else s += top;
    return [dp((u0 + u1) / 2, (v0 + cv1) / 2), s];
  };
  // довга смуга частинами, щоб правильно перекривалась з будинками
  const strip = (u, v, w, d, h, c) => {
    const n = Math.ceil(Math.max(w, d) / 2);
    for (let i = 0; i < n; i++) w > d ? at(u + (w * i) / n, v, w / n, d, h, c) : at(u, v + (d * i) / n, w, d / n, h, c);
  };
  const TC = l => ({О: '#1f4d3b', П: '#a8322c', Ц: '#2d6480', Б: '#a4502a'})[l.t[0]] || '#a4502a';
  let tags = '';
  const tag = (c, z, s, i, x = '', o = [0, 0]) => {
    const p = J(c, z),
      d = rot - base,
      ox = o[0] * Math.cos(d) - o[1] * Math.sin(d),
      oy = (o[0] * Math.sin(d) + o[1] * Math.cos(d)) * (Math.abs(d) < 0.02 ? 1 : 0.6),
      w = s.length * 3.45 + 3.6;
    tags += `<g class="tag ${i != null && lots[i].n ? 'n' : 'pl'}" ${i != null ? `data-i="${i}"` : ''} transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})">${o[0] || o[1] ? `<g style="transform:translate(calc(var(--to,1)*${ox.toFixed(1)}px),calc(var(--to,1)*${oy.toFixed(1)}px))">` : ''}<rect x="${-w / 2}" y="-4" width="${w}" height="8" rx="2.6" ${x}/><text y=".3">${s}</text>${o[0] || o[1] ? '</g>' : ''}</g>`;
  };
  lots.forEach((l, i) => {
    if (far(mid(l.p))) return;
    let ph;
    if (l.m2) {
      const [d, s] = newHouse(l);
      ob.push([d, `<g data-i="${i}">${s}</g>`]);
    } else if ((ph = byPhoto(l))) ph.forEach(([d, s]) => ob.push([d, `<g data-i="${i}">${s}</g>`]));
    else if (l.h && !l.b)
      l.h.forEach((q, k) => {
        const [d, s] = house(q, l, k > 0 || l.s1);
        ob.push([d, `<g data-i="${i}">${s}</g>`]);
      });
    if (l.n)
      tag(
        l.n == '3' && l.ph == 'a' ? [245, 408] : l.h && !l.b && !l.s1 ? mid(l.h[0]) : mid(l.p),
        l.h && !l.b && !l.s1 ? (l.ph == '6' && !(l.m2 >= 120) ? 8.5 : 11.5) : 0,
        l.n,
        i
      );
  });
  for (const q of trees) {
    if (far(q.p)) continue;
    const p = J(q.p);
    ob.push([
      deep(P(q.p)) + (iso ? 0 : 1e4),
      `<use class="tr" href="#${iso ? '' : 'T'}${q.f}${Math.round(q.p[0] * 7) % 2}" transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${q.s.toFixed(2)})"/>`
    ]);
  }
  // центр продажу, майданчики, ворота
  const at = (u, v, w, d, h, c) => {
    const q = [
        [u, v],
        [u + w, v],
        [u + w, v + d],
        [u, v + d]
      ].map(P),
      g = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2];
    let s = '';
    q.forEach((a, i) => {
      const b = q[(i + 1) % 4],
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (deep(m) > deep(g) + 0.01)
        s += poly(M[0] * (m[0] - g[0]) + M[2] * (m[1] - g[1]) > 0 ? c[1] : c[0], [...a, 0], [...b, 0], [...b, h], [...a, h]);
    });
    ob.push([deep(g), s + poly(c[2], ...q.map(p => [...p, h]))]);
  };
  const pole = (c, z, col = '#4b5a5f', w = 0.6) => {
    const a = J(c),
      b = J(c, z);
    return `<path d="M${a}L${b}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
  };
  const wire = (a, za, b, zb, col, w) => `<path d="M${J(a, za)}L${J(b, zb)}" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`;
  {
    const O = [711, 324.3, 7.4, 5.4];
    at(...O, 3.6, ['#434c54', '#333b42', '#e8e8e2']);
    ob[ob.length - 1][1] += [
      [
        [711, 329.7],
        [718.4, 329.7]
      ],
      [
        [711, 324.3],
        [718.4, 324.3]
      ],
      [
        [711, 324.3],
        [711, 329.7]
      ],
      [
        [718.4, 324.3],
        [718.4, 329.7]
      ]
    ]
      .map(([a, b]) => {
        const m = mid2(a, b);
        if (deep(P(m)) <= deep(P([714.7, 327])) + 0.01) return '';
        const q = (x, y, z, Z, c) =>
          `<polygon fill="${c}" points="${[
            [x, z],
            [y, z],
            [y, Z],
            [x, Z]
          ]
            .map(([k, h]) => J([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], h))
            .join(' ')}"/>`;
        return (
          q(0.08, 0.2, 0.2, 2.7, '#8f5636') +
          q(0.24, 0.56, 0.2, 2.7, '#86a9b6') +
          q(0.62, 0.74, 0.2, 2.7, '#8f5636') +
          q(0.78, 0.94, 0.2, 2.7, '#86a9b6')
        );
      })
      .join('');
  }
  const k = (c, s) => ob.push([deep(P(c)), s]);
  // гірка й гойдалка
  const sq = (u, v, a, b, z) =>
      [
        [u - a, v - b],
        [u + a, v - b],
        [u + a, v + b],
        [u - a, v + b]
      ]
        .map(c => J(c, z))
        .join(' '),
    hut = (u, v, z, c, roof) =>
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1]
      ]
        .map(([a, b]) => pole([u + a, v + b], z, c, 0.45))
        .join('') + `<polygon fill="${roof}" points="${sq(u, v, 1.35, 1.35, z)}"/>`;
  k([737, 327], hut(737, 327, 4.6, '#c9a36c', '#2b55a8') + wire([736, 327], 2.2, [732.6, 327], 0.2, '#2f7f55', 1.3));
  k(
    [738.3, 332.5],
    [330.8, 334.2]
      .map(v => wire([737.4, v], 0, [738.3, v], 3.2, '#2b55a8', 0.45) + wire([739.2, v], 0, [738.3, v], 3.2, '#2b55a8', 0.45))
      .join('') +
      wire([738.3, 330.8], 3.2, [738.3, 334.2], 3.2, '#2b55a8', 0.5) +
      [331.9, 333.1]
        .map(v => wire([738.3, v], 3.2, [738.3, v], 0.8, '#33474d', 0.2) + wire([737.8, v], 0.8, [738.8, v], 0.8, '#cf3a35', 0.6))
        .join('')
  );
  k(
    [731.2, 333],
    `<polygon fill="#cf3a35" points="${sq(731.2, 333, 1.7, 1.4, 0.4)}"/><polygon fill="#e9d3a0" points="${sq(731.2, 333, 1.35, 1.05, 0.45)}"/>`
  );
  k([727, 333.6], hut(727, 333.6, 2.8, '#4a4542', '#3a3c3f'));
  k(
    [725.6, 328],
    wire([724.4, 328], 0.9, [726.8, 328], 0.9, '#2b55a8', 0.5) +
      pole([725.6, 328], 0.9, '#2b55a8', 0.5) +
      [724.4, 726.8].map(u => pole([u, 328], 1.6, '#efc136', 0.7)).join('')
  );
  k(
    [734, 336.2],
    [
      [724, 325],
      [735, 324.4],
      [735.5, 335.6],
      [724.5, 335.8]
    ]
      .map(c => pole(c, 5.2, '#474f55', 0.35))
      .join('') +
      `<path fill="#e3cda6" opacity=".72" d="M${J([724, 325], 5.2)}Q${J([729.5, 326], 4.4)} ${J([735, 324.4], 5.2)}Q${J([734, 330], 4.4)} ${J([735.5, 335.6], 5.2)}Q${J([730, 334.4], 4.4)} ${J([724.5, 335.8], 5.2)}Q${J([725.4, 330], 4.4)} ${J([724, 325], 5.2)}Z"/>`
  );
  k(
    [685.4, 331.2],
    pole([685.4, 331.2], 5.4, '#33474d', 0.7) +
      `<polygon fill="#fff" stroke="#d6503a" stroke-width=".4" points="${[
        [686.2, 329.7, 4],
        [686.2, 332.7, 4],
        [686.2, 332.7, 6.4],
        [686.2, 329.7, 6.4]
      ]
        .map(c => J([c[0], c[1]], c[2]))
        .join(' ')}"/>` +
      wire([686.3, 331.2], 4.2, [687.5, 331.2], 4.2, '#f06a2a', 0.8)
  );
  // сітчастий паркан майданчика
  if (!tiny())
    for (const [a, b, n] of [
      [[684.5, 326.2], [702, 325.7], 5],
      [[702, 325.7], [702, 336.3], 3],
      [[702, 336.3], [684.5, 336.8], 5],
      [[684.5, 336.8], [684.5, 326.2], 3]
    ])
      for (let i = 0; i < n; i++) {
        const L = (x, y, f) => [x[0] + (y[0] - x[0]) * f, x[1] + (y[1] - x[1]) * f],
          p = L(a, b, i / n),
          q = L(a, b, (i + 1) / n);
        k(
          L(p, q, 0.5),
          `<path d="M${J(p, 0.1)}L${J(q, 0.1)}L${J(q, 4)}L${J(p, 4)}Z" fill="#3a474c" opacity=".13"/><path d="${[1, 2, 3, 4].map(z => `M${J(p, z)}L${J(q, z)}`).join('')}${[0.25, 0.5, 0.75].map(f => `M${J(L(p, q, f), 0.1)}L${J(L(p, q, f), 4)}`).join('')}" stroke="#3a474c" stroke-width=".09" opacity=".6"/>` +
            pole(p, 4, '#2f3b40', 0.3)
        );
      }
  // біла альтанка, велостійка й багаторічники біля дитячого майданчика
  {
    const X = [742.6, 331],
      w = 5.6,
      d = 3.8,
      c = [X, [X[0] + w, X[1]], [X[0] + w, X[1] + d], [X[0], X[1] + d]],
      mx = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f],
      W = c.map((a, i) => [a, c[(i + 1) % 4], i]).sort((x, y) => deep(P(x[0])) + deep(P(x[1])) - deep(P(y[0])) - deep(P(y[1])));
    k(
      [745.4, 332.9],
      W.map(([a, b, i]) =>
        (i
          ? [[0, 1]]
          : [
              [0, 0.28],
              [0.72, 1]
            ]
        )
          .map(([f, g]) => {
            const p = mx(a, b, f),
              q = mx(a, b, g);
            return (
              `<path d="M${J(p, 0.1)}L${J(q, 0.1)}L${J(q, 2.5)}L${J(p, 2.5)}Z" fill="#f4f3ee"/>` +
              [0.5, 0.95, 1.4, 1.85, 2.3].map(z => wire(p, z, q, z, '#9aa1a2', 0.14)).join('')
            );
          })
          .join('')
      ).join('') +
        c.map(p => pole(p, 2.6, '#3b3231', 0.35)).join('') +
        `<polygon points="${[
          [X[0] - 0.4, X[1] - 0.4],
          [X[0] + w + 0.4, X[1] - 0.4],
          [X[0] + w + 0.4, X[1] + d + 0.4],
          [X[0] - 0.4, X[1] + d + 0.4]
        ]
          .map(p => J(p, 2.75))
          .join(' ')}" fill="#4a4341"/>`
    );
  }
  if (!tiny())
    k(
      [744.6, 325],
      [0, 1, 2, 3]
        .map(
          i =>
            wire([744.4, 322.6 + i * 1], 0.05, [744.4, 322.6 + i * 1], 0.8, '#e9ebeb', 0.2) +
            wire([744.4, 322.6 + i], 0.8, [744.9, 322.6 + i], 0.8, '#e9ebeb', 0.2)
        )
        .join('')
    );
  // двори: темні відкатні ворота, туї, дерев'яний паркан, опора
  for (const y of yards) {
    const g = 367.8;
    if (!iso)
      k(
        [y.a, g],
        `<path d="M${J([y.a, g])}L${J([y.b, g])}" stroke="#fffdf4" stroke-width="2.4" stroke-linecap="round"/><path d="M${J([y.a, g])}L${J([y.b, g])}" stroke="#2b353b" stroke-width="1.4" stroke-linecap="round"/>`
      );
    else
      k(
        [(y.a + y.b) / 2, g],
        [y.a - 0.3, y.b + 0.3].map(u => pole([u, g], 2.6, '#b7b3a8', 1)).join('') +
          `<polygon fill="#3b444b" points="${[
            [y.a, 0.2],
            [y.b, 0.2],
            [y.b, 2.2],
            [y.a, 2.2]
          ]
            .map(c => J([c[0], g], c[1]))
            .join(' ')}"/>` +
          Array.from({length: 9}, (_, i) => y.a + ((i + 0.5) * (y.b - y.a)) / 9)
            .map(u => wire([u, g], 0.3, [u, g], 2.1, '#5c6870', 0.16))
            .join('')
      );
    k(
      [y.a - 0.2, 378.4],
      pole([y.a - 0.2, 378.4], 8.6, '#c4c1b8', 0.55) + wire([y.a - 0.2, 378.4], 8.2, [y.a + 1.2, 378.4], 8.6, '#8f979b', 0.3)
    );
    for (const f of y.f) strip(...f, 1.7, ['#a9a69d', '#8b8880', '#bdbab1']);
    const v = y.p[2][1] - 1;
    for (let u = y.a + 0.6; u < y.b + 1.4; u += 1.5) {
      const p = J([u, v]);
      k(
        [u, v],
        `<ellipse cx="${p[0]}" cy="${p[1] - 0.6}" rx="1" ry=".85" fill="#7ea64f"/><circle cx="${p[0] - 0.3}" cy="${p[1] - 1}" r=".4" fill="${u % 2 > 1 ? '#e6d06a' : '#d98a9c'}"/>`
      );
    }
  }
  const bush = (c, z) => {
    const p = J(c);
    k(
      c,
      `<use href="#${iso ? 'HG' : 'Ss'}" transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) scale(${iso ? z : (z * 0.13).toFixed(2)})"/>`
    );
  };
  for (const h of hedges)
    if (GEO || tiny() || spinning) strip(...h, 2.3, ['#4b8547', '#3c6f3e', '#68a457']);
    else {
      const [u, v, w, d] = h,
        n = Math.ceil(Math.max(w, d) / 0.8);
      for (let i = 0; i < n; i++) {
        const c = w > d ? [u + (w * (i + 0.5)) / n, v + d / 2] : [u + w / 2, v + (d * (i + 0.5)) / n];
        if (!far(c)) bush(c, 1);
      }
    }
  const lerp = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k],
    wall = (a, b, h, c, c2, gap) => {
      if (!iso) return `<path d="M${J(a)}L${J(b)}" stroke="${c[0]}" stroke-width=".42" stroke-linecap="round"/>`;
      const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap)),
        A = P(a),
        B = P(b),
        side = Math.abs(M[0] * (B[0] - A[0]) + M[2] * (B[1] - A[1])) < Math.abs(M[1] * (B[0] - A[0]) + M[3] * (B[1] - A[1])) ? 1 : 0;
      let s = `<path fill="${c[side]}" d="M${J(a)}L${J(b)}L${J(b, h)}L${J(a, h)}Z"/>`;
      if (spinning) return s;
      return (
        s +
        `<path stroke="${c2}" stroke-width=".16" d="${
          gap > 0.5
            ? Array.from({length: 4}, (_, i) => `M${J(a, (h * (i + 1)) / 4)}L${J(b, (h * (i + 1)) / 4)}`).join('')
            : Array.from({length: n - 1}, (_, i) => {
                const p = lerp(a, b, (i + 1) / n);
                return `M${J(p, 0.1)}L${J(p, h)}`;
              }).join('')
        }"/>`
      );
    };
  const kf = (f, s) => {
    let key = deep(P(f.m0));
    const D = deep(P([f.m0[0] + f.n0[0], f.m0[1] + f.n0[1]])) - key;
    if (Math.abs(D) > 0.03) {
      let lo = -1e9,
        hi = 1e9;
      for (const [c, g] of f.r) {
        const h = deep(P(c));
        if (g * D > 0) hi = Math.min(hi, h - 0.02);
        else lo = Math.max(lo, h + 0.02);
      }
      key = lo <= hi ? Math.max(lo, Math.min(hi, key)) : (lo + hi) / 2;
    }
    ob.push([key - (iso ? 0 : 1e4), s]);
  };
  const bars = (a, b) => {
    if (!iso)
      return `<path d="M${J(a)}L${J(b)}" stroke="#fffdf4" stroke-width="1"/><path d="M${J(a)}L${J(b)}" stroke="#2b353b" stroke-width=".5"/>`;
    const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.55)),
      X = (k, z) => Q(...P([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]), z);
    let s = '';
    for (let i = 0; i <= n; i++) s += `M${X(i / n, 0.25)}L${X(i / n, 1.5)}`;
    return `<path d="M${X(0, 0.25)}L${X(1, 0.25)}M${X(0, 1.5)}L${X(1, 1.5)}${s}" stroke="#3a444b" stroke-width=".17" fill="none"/>`;
  };
  if (!GEO && !tiny())
    for (const f of FENCE)
      if (!far(f.a))
        kf(
          f,
          f.st ? wall(f.a, f.b, 1.7, ['#434d54', '#363f45'], '#66727a', 0.45) : wall(f.a, f.b, 1.6, ['#aaa79e', '#8e8b83'], '#77746c', 2)
        );
  if (!GEO && !tiny())
    for (const f of GATES) {
      const {g, s} = f;
      if (!far(g[0]))
        kf(
          f,
          bars(g[0], g[1]) + (s ? g : SATW(g) ? g : [g[0], lerp(g[0], g[1], 0.74), g[1]]).map(p => pole(p, 2, '#a5a096', 0.75)).join('')
        );
    }
  for (const L of lots)
    if (L.t == 'Охорона' && !far(L.p[0])) {
      const [d, s] = house(L.p, {r: roofs[0], w: walls[0]}, true);
      ob.push([d, s]);
    }
  at(58.2, 350, 2.2, 1.8, 2.4, ['#e2574a', '#b83c33', '#f3efe6']);
  // портал в'їзду, лавки, ліхтарі, кущі (за фото)
  if (!iso) {
    const a = J([50.2, 364.4]),
      b = J([56.6, 370.6]);
    ob.push([
      2e4,
      `<path d="M${a}L${b}" stroke="#fff" stroke-width="1.7"/><path d="M${a}L${b}" stroke="#d3262e" stroke-width="1.7" stroke-dasharray="1.7 1.7"/>`
    ]);
  } else {
    const A = [50.2, 364.4],
      B = [56.6, 370.6],
      m = (i, z) => J([A[0] + (B[0] - A[0]) * i, A[1] + (B[1] - A[1]) * i], z);
    const face = (i0, i1, z0, z1) =>
      `<polygon fill="#23282b" points="${[m(i0, z0), m(i1, z0), m(i1, z1), m(i0, z1)].join(' ')}"/>` +
      Array.from({length: Math.round((z1 - z0) / 0.42) - 1}, (_, q) => {
        const z = z0 + (q + 1) * 0.42;
        return `<path d="M${m(i0, z)}L${m(i1, z)}" stroke="#4c5458" stroke-width=".14"/>`;
      }).join('');
    const a = m(0, 5.55),
      b = m(1, 5.55),
      fl = b[0] < a[0],
      s = fl ? b : a,
      e = fl ? a : b,
      wd = Math.hypot(e[0] - s[0], e[1] - s[1]);
    k(
      [53.4, 367.5],
      face(-0.1, 0.02, 0, 6.9) +
        face(0.98, 1.1, 0, 6.9) +
        face(-0.1, 1.1, 5, 6.9) +
        `<path fill="none" stroke="#fbfaf5" stroke-width=".55" d="M${m(-0.1, 0)}L${m(-0.1, 6.9)}L${m(1.1, 6.9)}L${m(1.1, 0)}M${m(0.02, 0)}L${m(0.02, 5)}L${m(0.98, 5)}L${m(0.98, 0)}"/>` +
        (wd > 5
          ? `<text transform="matrix(${(e[0] - s[0]) / wd} ${(e[1] - s[1]) / wd} 0 1 ${(s[0] + e[0]) / 2} ${(s[1] + e[1]) / 2})" text-anchor="middle" font-weight="800" font-size="1.35" textLength="${wd * 0.86}" lengthAdjust="spacingAndGlyphs" fill="#fff">ЗЕЛЕНИЙ БУЛЬВАР</text>`
          : '') +
        [
          [0.07, 1],
          [0.93, -1]
        ]
          .map(([i, s]) => {
            return `<path d="M${m(i, 0.1)}L${m(i, 1.2)}" stroke="#a8252d" stroke-width="1"/><path d="M${m(i, 1.2)}L${m(i, 4.7)}" stroke="#fff" stroke-width=".34"/><path d="M${m(i, 1.2)}L${m(i, 4.7)}" stroke="#d3262e" stroke-width=".34" stroke-dasharray=".8 .8"/>`;
          })
          .join('')
    );
  }
  if (!tiny())
    for (const b of benches) {
      const z = (q, h) => q.map(c => J(c, h)).join(' '),
        st = seat(b, -1.05, 1.05, -0.25, 0.38),
        bk = seat(b, -1.05, 1.05, -0.42, -0.42),
        L = seat(b, -0.75, 0.75, -0.38, 0.3);
      const s1 =
        L.map(c => pole(c, 0.5, '#7d868b', 0.16)).join('') +
        `<polygon fill="#8a5c3e" points="${z(st, 0.52)}"/>` +
        [-0.04, 0.17]
          .map(f => {
            const e = seat(b, -1.05, 1.05, f, f);
            return wire(e[0], 0.52, e[1], 0.52, '#5f3d28', 0.07);
          })
          .join('');
      const s2 =
        [0.72, 1.05].map(h => wire(bk[0], h, bk[1], h, '#6b432c', 0.26)).join('') +
        wire(seat(b, -0.75, 0, -0.4, 0)[0], 0.4, seat(b, -0.75, 0, -0.44, 0)[0], 1.15, '#7d868b', 0.13) +
        wire(seat(b, 0.75, 0, -0.4, 0)[0], 0.4, seat(b, 0.75, 0, -0.44, 0)[0], 1.15, '#7d868b', 0.13);
      k([b[0], b[1]], deep(P(bk[0])) + deep(P(bk[1])) < deep(P(st[2])) + deep(P(st[3])) ? s2 + s1 : s1 + s2);
    }
  if (!tiny()) k([203.7, 358.9], pole([203.7, 358.9], 0.95, '#2456a6', 0.7));
  for (const [u, v, a, b] of LAMPS) {
    if (far([u, v])) continue;
    const q = m => [u + a * m, v + b * m];
    k(
      [u, v],
      pole([u, v], 5, '#b3babd', 0.34) + wire([u, v], 4.8, q(1.7), 5.2, '#b3babd', 0.2) + wire(q(1.3), 5.12, q(2.4), 5.32, '#3b444a', 0.42)
    );
  }
  if (!tiny())
    for (const [u, v, t, z] of shrubs) {
      const [x, y] = J([u, v]);
      if (!iso) {
        k([u, v], `<use class="tr" href="#S${t}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(z * 0.24).toFixed(2)})"/>`);
        continue;
      }
      const e = (a, b, r, q, c) =>
        `<ellipse cx="${(x + a * z).toFixed(2)}" cy="${(y + b * z).toFixed(2)}" rx="${(r * z).toFixed(2)}" ry="${(q * z).toFixed(2)}" fill="${c}"/>`;
      k(
        [u, v],
        t == 'b'
          ? `<path d="M${x} ${y}v-.6" stroke="#5d4433" stroke-width=".3"/>` +
              e(0, -1.15, 0.85, 0.75, '#87463a') +
              e(-0.2, -1.35, 0.55, 0.45, '#ad6249')
          : t == 'j'
            ? e(0.3, -0.4, 1.6, 0.7, '#2f6c4b') + e(-0.5, -0.65, 1.05, 0.55, '#4a8c5f') + e(0.7, -0.75, 0.7, 0.4, '#5f9f6d')
            : t == 'c'
              ? `<path d="M${x - 0.75 * z} ${y - 0.2}Q${x - 0.6 * z} ${y - 2 * z} ${x} ${y - 3.1 * z}Q${x + 0.6 * z} ${y - 2 * z} ${x + 0.75 * z} ${y - 0.2}Z" fill="#4b8069"/><path d="M${x - 0.6 * z} ${y - 0.3}Q${x - 0.5 * z} ${y - 1.8 * z} ${x - 0.05} ${y - 2.8 * z}Q${x + 0.05} ${y - 1.5 * z} ${x - 0.05} ${y - 0.2}Z" fill="#74a78b"/>`
              : t == 'p'
                ? e(0.1, -0.6, 1.05, 0.75, '#6c9250') + e(-0.1, -1.05, 0.95, 0.65, '#9a3f9c') + e(0.2, -1.25, 0.5, 0.35, '#c067c0')
                : t == 'y'
                  ? e(0, -0.8, 1.1, 0.95, '#d6a922') + e(-0.2, -1.1, 0.75, 0.6, '#efcb45')
                  : t == 'g'
                    ? e(0, -0.6, 1, 0.75, '#7f9a55') + e(-0.2, -1.15, 0.85, 0.75, '#b7a08e') + e(0.35, -1.3, 0.5, 0.5, '#cdb6a8')
                    : t == 's'
                      ? e(0.1, -0.75, 1.3, 1, '#5b8c40') + e(-0.3, -1.05, 0.85, 0.65, '#80b058')
                      : e(0.45, -0.7, 1.05, 0.85, '#7da252') +
                        e(-0.45, -0.75, 1.05, 0.9, '#8bb05b') +
                        e(0, -1.15, 0.95, 0.7, '#a9c871') +
                        [
                          [-0.7, -0.9],
                          [-0.25, -1.45],
                          [0.3, -1.2],
                          [0.75, -0.95],
                          [0, -0.8],
                          [-0.35, -0.45],
                          [0.5, -0.5]
                        ]
                          .map(([a, b]) => e(a, b, 0.17, 0.13, '#eef1c6'))
                          .join('')
      );
    }
  // альтанка, огорожа парковки, банери, опора, авто
  {
    const rail = (a, b) => {
      for (let i = 0; i < 3; i++) {
        const p = [a[0] + ((b[0] - a[0]) * i) / 3, a[1] + ((b[1] - a[1]) * i) / 3],
          q = [a[0] + ((b[0] - a[0]) * (i + 1)) / 3, a[1] + ((b[1] - a[1]) * (i + 1)) / 3];
        k(
          p,
          pole(p, 1.1, '#3f484d', 0.2) +
            wire(p, 1, q, 1, '#3f484d', 0.2) +
            wire(p, 0.5, q, 0.5, '#3f484d', 0.14) +
            pole(q, 1.1, '#3f484d', 0.2)
        );
      }
    };
    rail([56.8, 352.2], [61.8, 354.3]);
    k([61.6, 371.2], pole([61.6, 371.2], 8.4, '#a9a69d', 0.45) + wire([60.8, 371.2], 8, [62.4, 371.2], 8, '#6f6d66', 0.25));
    k(
      [63.2, 350.6],
      pole([63, 350.6], 8.4, '#a9a69d', 0.4) +
        pole([63.7, 350.9], 8.4, '#a9a69d', 0.4) +
        wire([62.3, 350.7], 8, [64.4, 350.7], 8, '#6f6d66', 0.25)
    );
  }
  if (!GEO && !tiny() && !spinning) {
    for (let u = 494.4; u < 682; u += 0.85) {
      const c = [u, axis(u) + 4.5];
      if (!far(c)) bush(c, 0.5);
    }
  } else
    for (let u = 494; u < 682; u += 6)
      if (!far([u, axis(u)])) {
        const b = Math.min(682, u + 6),
          n = [
            [u, axis(u) + 4],
            [b, axis(b) + 4]
          ],
          w = [
            [u, axis(u) + 5],
            [b, axis(b) + 5]
          ],
          m = [u + 3, axis(u + 3) + 4.5],
          f = deep(P(w[0])) + deep(P(w[1])) > deep(P(n[0])) + deep(P(n[1])) ? w : n;
        k(
          m,
          (u < 495 || b > 681
            ? [
                [n[0], w[0]],
                [n[1], w[1]]
              ]
                .filter(([a]) => deep(P(a)) > deep(P(m)))
                .map(([a, c]) => `<path d="M${J(a)}L${J(c)}L${J(c, 1)}L${J(a, 1)}Z" fill="#4f8a45"/>`)
                .join('')
            : '') +
            `<path d="M${J(f[0])}L${J(f[1])}L${J(f[1], 1)}L${J(f[0], 1)}Z" fill="#45803d"/><path d="M${J(n[0], 1)}L${J(n[1], 1)}L${J(w[1], 1)}L${J(w[0], 1)}Z" fill="#6fae5c"/>`
        );
      }
  if (!tiny())
    for (let u = 503; u < 680; u += 22) if (!far([u, axis(u)])) k([u, axis(u) + 7.8], pole([u, axis(u) + 7.8], 0.95, '#3f474c', 0.4));
  if (!tiny())
    k(
      [1071.6, 305.6],
      pole([1071.6, 305.6], 2.9, '#a9b0b3', 0.2) +
        (c =>
          `<path d="M${c[0] - 0.8} ${c[1] + 0.7}L${c[0] + 0.8} ${c[1] + 0.7}L${c[0]} ${c[1] - 0.75}Z" fill="#fff" stroke="#cf3a35" stroke-width=".3" stroke-linejoin="round"/>`)(
          J([1071.6, 305.6], 3.2)
        )
    );
  for (const [u, v] of [
    [334.6, 336.2],
    [833.2, 307.4]
  ]) {
    at(u, v, 3.6, 2.4, 2.3, ['#efede4', '#cfcdc3', '#dcdad0']);
  }
  if (!tiny())
    for (const [u, v] of [
      [831.2, 311.6],
      [833, 311.8],
      [834.8, 311.7],
      [836.6, 311.6],
      [838.4, 311.5]
    ]) {
      const [x, y] = J([u, v]);
      k(
        [u, v],
        `<ellipse cx="${x}" cy="${y - 1.1}" rx=".75" ry="1.25" fill="#6d8a3f"/><ellipse cx="${x - 0.2}" cy="${y - 1.4}" rx=".4" ry=".7" fill="#94ad58"/>`
      );
    }
  // малі майданчики: гірка та гойдалка
  for (const l of lots)
    if (l.m) {
      const [u, v] = l.m,
        q = (a, b) => [u + a, v + b];
      if (u > 150) {
        const S = [
            [-1.3, -1.1],
            [1.3, -1.1],
            [1.3, 1.1],
            [-1.3, 1.1]
          ].map(([a, b]) => q(a - 2, b)),
          up = z => S.map(c => J(c, z)).join(' ');
        k(
          q(-2, 0),
          S.map(c => pole(c, 4.2, '#2f8f8c', 0.55)).join('') +
            `<polygon fill="#5cada8" points="${up(1.9)}"/>` +
            [0, 1, 2, 3].map(i => [2.5, 3.1].map(z => wire(S[i], z, S[(i + 1) % 4], z, '#3d9d99', 0.3)).join('')).join('') +
            `<polygon fill="#7b4c3c" points="${up(4.3)}"/>` +
            wire(q(-0.7, 0.5), 1.9, q(1.6, 0.5), 0.1, '#8a6448', 1.1)
        );
        continue;
      }
      if (u < 150) {
        const tower = (du, z, c, w) => {
            const S = [
                [-1, -1],
                [1, -1],
                [1, 1],
                [-1, 1]
              ].map(([a, b]) => q(du + a, b)),
              W = S.map((a, i) => [a, S[(i + 1) % 4], i]).sort((x, y) => deep(P(x[0])) + deep(P(x[1])) - deep(P(y[0])) - deep(P(y[1]))),
              f = (a, b, z0, z1, c) => `<path d="M${J(a, z0)}L${J(b, z0)}L${J(b, z1)}L${J(a, z1)}Z" fill="${c}"/>`,
              r = [q(du, -1.25), q(du, 1.25)],
              e = [
                [q(du - 1.25, -1.25), q(du - 1.25, 1.25)],
                [q(du + 1.25, -1.25), q(du + 1.25, 1.25)]
              ].sort((x, y) => deep(P(x[0])) - deep(P(y[0])));
            return (
              W.map(([a, b, i]) =>
                i % 2
                  ? f(a, b, 0, z - 0.2, w[1]) +
                    [0.2, 0.4, 0.6, 0.8].map(t => wire(lerp(a, b, t), 0.1, lerp(a, b, t), z - 0.3, w[2], 0.12)).join('')
                  : f(a, b, 1.45, 1.75, c) +
                    f(a, b, 1.75, 2.6, w[0]) +
                    pole(a, z, c, 0.3) +
                    pole(b, z, c, 0.3) +
                    `<path d="M${J(a, z)}L${J(b, z)}L${J(lerp(a, b, 0.5), z + 1)}Z" fill="${w[1]}"/>`
              ).join('') +
              e
                .map(
                  ([a, b], i) =>
                    `<path d="M${J(a, z - 0.1)}L${J(b, z - 0.1)}L${J(r[1], z + 1.05)}L${J(r[0], z + 1.05)}Z" fill="${i ? '#a97242' : '#8a5a33'}"/>`
                )
                .join('')
            );
          },
          B = ['#c08a55', '#9d6a3d', '#7d5230'];
        k(q(-4.4, 0), wire(q(-5.4, 0), 1.7, q(-7, 0.6), 0.15, '#d6402f', 1) + tower(-4.4, 2.9, '#8a5a33', B));
        k(q(-1.4, 0), tower(-1.4, 3.6, '#7fae3e', B));
        k(
          q(1.4, 0),
          `<path d="M${J(q(-0.4, 0.9), 1.6)}L${J(q(3.4, 0.9), 1.6)}L${J(q(3.4, 0.9), 2.5)}L${J(q(-0.4, 0.9), 2.5)}Z" fill="#b57d48"/>` +
            [0, 1, 2, 3, 4].map(i => wire(q(-0.2 + i * 0.85, 0.9), 1.6, q(-0.2 + i * 0.85, 1.5), 0.1, '#e0bd3c', 0.13)).join('') +
            [0.45, 0.85, 1.25].map(z => wire(q(-0.2, 1.5 - z * 0.37), z, q(3.2, 1.5 - z * 0.37), z, '#e0bd3c', 0.11)).join('')
        );
        k(q(4.4, 0), tower(4.4, 3.6, '#d9a032', B));
        continue;
      }
      k(
        q(-3, 0),
        [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1]
        ]
          .map(([a, b]) => pole(q(-4 + a, b), 3.4, '#1f7f8a', 0.7))
          .join('') +
          `<polygon fill="#e4572e" points="${[
            [-1.2, -1.2],
            [1.2, -1.2],
            [1.2, 1.2],
            [-1.2, 1.2]
          ]
            .map(([a, b]) => J(q(-4 + a, b), 3.4))
            .join(' ')}"/>` +
          wire(q(-2.8, 0), 2.4, q(0.2, 0), 0.2, '#2fa8c4', 1.3)
      );
      k(
        q(4, 0),
        wire(q(3.6, -1.8), 0, q(4, -1.5), 3.2, '#d6503a', 0.6) +
          wire(q(3.6, 1.8), 0, q(4, 1.5), 3.2, '#d6503a', 0.6) +
          wire(q(4, -1.5), 3.2, q(4, 1.5), 3.2, '#d6503a', 0.7) +
          wire(q(4, 0), 3.2, q(4, 0), 0.9, '#33474d', 0.35) +
          wire(q(3.4, 0), 0.9, q(4.6, 0), 0.9, '#1f7f8a', 0.8)
      );
    }
  tag([57, 367], 2.8, 'Шлагбаум', null, 'style="fill:#a8322c"', tall ? [-27, -25] : [-26, 7]);
  tag([1062, 58], 13, 'Сквер', null, 'style="fill:#3c7550"');
  lots.forEach((l, i) => {
    if (l.g) {
      tag(mid(l.p), l.z || 8.5, l.g, i, `style="fill:${TC(l)}"`, (tall ? l.oy : l.ox) || [0, 0]);
    } else if (l.t) {
      const c = mid(l.p);
      tag(
        l.t[0] == 'Б' ? [c[0] - 4, c[1]] : c,
        l.t[0] == 'Ц' && !tall ? 22 : 11,
        l.t[0] == 'Ц' ? 'Продаж' : l.t[0] == 'Д' ? 'Дитячий' : 'Баскетбол',
        i,
        `style="fill:${TC(l)}"`
      );
    }
  });
  GEO?.grab(ob);
  ob.sort((a, b) => a[0] - b[0]);
  const tiles = (() => {
    let s = '';
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 9; j++) {
        const u = 721 + (i * 20.5) / 14,
          v = 323.5 + (j * 13) / 9;
        s += `<polygon fill="${['#a96b69', '#7d9583', '#c2a878'][(i + j * 2) % 3]}" points="${pts([
          [u, v],
          [u + 1.47, v],
          [u + 1.47, v + 1.45],
          [u, v + 1.45]
        ])}"/>`;
      }
    return s;
  })();
  // розмітка баскетбольного майданчика
  const C = c => P(c).join(),
    arcs = (rr, s) =>
      pts(
        Array.from({length: 17}, (_, i) => {
          const q = ((-90 + i * 11.25) * Math.PI) / 180;
          return [s + rr * Math.cos(q), 331.25 + rr * Math.sin(q)];
        })
      ),
    court = `<polygon points="${pts([
      [685.2, 326.9],
      [701.3, 326.4],
      [701.3, 335.6],
      [685.2, 336.1]
    ])}" fill="#3f7f63"/><polygon points="${pts([
      [685.2, 329],
      [690.4, 329],
      [690.4, 333.5],
      [685.2, 333.5]
    ])}" fill="#f07a35"/><g fill="none" stroke="#fff" stroke-width=".26"><polyline points="${pts([
      [685.2, 329],
      [690.4, 329],
      [690.4, 333.5],
      [685.2, 333.5]
    ])}"/><polyline points="${arcs(1.8, 690.4)}"/><polyline points="${arcs(4.1, 689.2)}"/></g>`;
  const n = [1165, 30],
    N = [-Math.sin((57.5 * Math.PI) / 180), -Math.cos((57.5 * Math.PI) / 180)],
    e = [n[0] + N[0] * 22, n[1] + N[1] * 22],
    s1 = [n[0] - N[1] * 5, n[1] + N[0] * 5],
    s2 = [n[0] + N[1] * 5, n[1] - N[0] * 5];
  const nt = J([e[0] + N[0] * 8, e[1] + N[1] * 8]);
  return `<g transform="matrix(${M.join(' ')} 0 0)">${flat}${tiles}${court}<g class="pv">${GATES.map(({g, n, st}) => `<polygon points="${pts([g[0], g[1], [g[1][0] + n[0] * (st + 0.8), g[1][1] + n[1] * (st + 0.8)], [g[0][0] + n[0] * (st + 0.8), g[0][1] + n[1] * (st + 0.8)]])}"/>`).join('')}${GATES.map(G => (G.pv ? `<polygon points="${pts(G.pv)}"/>` : '')).join('')}</g><g fill="#1c3226" opacity=".27">${sh}</g>${streets.map(along).join('')}<path d="M${C(e)}L${C(s1)}L${C(s2)}Z" fill="#17302a"/></g>
  <g pointer-events="visiblePainted">${ob.map(o => o[1]).join('')}</g>
  ${zones
    .map(z => {
      const c = J([z[1], z[2]]);
      return `<text class="big" font-size="13" x="${c[0]}" y="${c[1]}">${z[0]}</text>`;
    })
    .join('')}<text class="big" font-size="8" style="fill:#17302a" x="${nt[0]}" y="${nt[1]}">Пн</text>${tags}`;
}
