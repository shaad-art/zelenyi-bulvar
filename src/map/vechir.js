// вечірні кольори й ліхтарі
// ---------- вечір: усі кольори карти темнішають і синіють, вікна світяться
const GLW = new Set('628b9b 4d7384 5f8696 6f98a8 6b97a8 557f90 86a9b6 93b4c0 7899a6 a9c2cc 88a3ae'.split(' ').map(x => '#' + x)),
  NM = {};
const night = c =>
  (NM[c] ??= (() => {
    let h = c.slice(1);
    if (h.length == 3) h = h.replace(/./g, '$&$&');
    const v = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
    return (
      '#' +
      [v[0] * 0.4 + 8, v[1] * 0.45 + 13, v[2] * 0.62 + 34].map(x => Math.round(Math.min(255, x)).toString(16).padStart(2, '0')).join('')
    );
  })());
const glows = () => {
  const L = LAMPS.map(([u, v, a, b]) => [u + a * 1.9, v + b * 1.9]),
    G = [...L, ...yards.map(y => [y.a - 0.2, 378.4])],
    f = n => n.toFixed(1);
  return (
    '<g pointer-events="none">' +
    G.map(c => {
      const p = J(c);
      return `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="13" ry="8" fill="url(#glow)"/>`;
    }).join('') +
    // сама лампа та сяйво навколо неї
    (iso
      ? L.map(c => {
          const p = J(c, 5.1);
          return `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="3.4" fill="url(#glow)"/><ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx=".8" ry=".42" fill="#fff6dc"/>`;
        }).join('')
      : '') +
    '</g>'
  );
};
const eve = h => {
  if (!EVE) return h;
  const i = h.indexOf('<g class="tag'),
    a = i < 0 ? h : h.slice(0, i);
  let n = 0;
  return (
    a.replace(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/g, c =>
      GLW.has(c) ? ((n++ * 7) % 10 < 6 ? (n % 3 ? '#ffd27a' : '#ffbe5c') : '#2c3a57') : night(c)
    ) +
    glows() +
    (i < 0 ? '' : h.slice(i))
  );
};
// остаточні кольори рисунка: пора року, потім вечір
const tint = h => eve(sea(h));
