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
  const G = [...lamps.map(([u, v, d]) => [u, v + d * 2]), ...yards.map(y => [y.a - 0.2, 378.4])];
  for (let u = 290; u < 1060; u += 38) G.push([u, axis(u) + 5.4]);
  return (
    '<g pointer-events="none">' +
    G.map(c => {
      const p = J(c);
      return `<ellipse cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" rx="13" ry="8" fill="url(#glow)"/>`;
    }).join('') +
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
