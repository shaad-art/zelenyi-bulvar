// стан карти й перетворення координат
const $ = i => document.getElementById(i),
  svg = $('map'),
  B = [34, -62, 1192, 428];
// rot — поворот карти в радіанах; base — звичне положення (шлагбаум зліва, на телефоні зверху)
let spinning = false,
  pivot = null,
  rot = 0,
  base = 0,
  lean = 0,
  vert,
  P,
  M,
  J,
  tall,
  iso = true,
  box,
  sel = -1,
  view;
const why = {plan: 'Номер із генплану забудовника.', x: 'Ділянку видно на супутнику, але на генпланах вона без номера.'};
const mid = p => {
  let a = 0,
    x = 0,
    y = 0;
  p.forEach((c, i) => {
    const n = p[(i + 1) % p.length],
      k = c[0] * n[1] - n[0] * c[1];
    a += k;
    x += (c[0] + n[0]) * k;
    y += (c[1] + n[1]) * k;
  });
  return [x / 3 / a, y / 3 / a];
};
const pts = p =>
  p
    .map(c =>
      P(c)
        .map(n => n.toFixed(1))
        .join()
    )
    .join(' ');
function line(l, b) {
  return `<polyline class="road${b ? ' curb' : ''}" points="${pts(l[1])}" stroke-width="${(l == roads[0] ? 6.6 : l[0]) + (b ? 1.5 : 0)}"/>`;
}
function along(s) {
  const a = P(s[1]),
    b = P(s[2]);
  let r = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const e = (((r + (lean * 180) / Math.PI) % 360) + 360) % 360;
  if (e > 95 && e <= 275) r += 180;
  return `<text class="st" font-size="4.6" transform="translate(${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2}) rotate(${r})">${s[0]}</text>`;
}
