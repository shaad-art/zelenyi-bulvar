// камера, мінікарта, панель шарів
function mark() {
  svg.querySelectorAll('.on').forEach(e => e.classList.remove('on'));
  if (sel >= 0) svg.querySelectorAll(`[data-i="${sel}"]`).forEach(e => e.classList.add('on'));
}
const size = () => [svg.clientWidth || 1, svg.clientHeight || 1];
let raf;
function put() {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(place);
}
function place() {
  const [w, h] = size();
  svg.style.setProperty('--ts', Math.min(0.92, Math.max(0.2, (tall ? 2.75 : 2.45) / view.k)).toFixed(3));
  svg.style.setProperty('--to', Math.max(0, Math.min(1, 2 - view.k / 3.4)).toFixed(3));
  svg.classList.toggle('far', view.k < 2.6);
  svg.classList.toggle('mid', view.k < 4.2 || spinning);
  frame();
  svg.setAttribute('viewBox', [view.x - w / view.k / 2, view.y - h / view.k / 2, w / view.k, h / view.k].join(' '));
}
const fitK = () => {
  const [w, h] = size();
  return Math.min(w / box[2], h / box[3]) * 0.98;
};
function fit() {
  view = {x: box[0] + box[2] / 2, y: box[1] + box[3] / 2, k: fitK()};
  put();
}
function clamp() {
  view.k = Math.max(fitK(), Math.min(16, view.k));
  view.x = Math.max(box[0], Math.min(box[0] + box[2], view.x));
  view.y = Math.max(box[1], Math.min(box[1] + box[3], view.y));
}
function zoom(f, px, py) {
  const [w, h] = size(),
    dx = (px ?? w / 2) - w / 2,
    dy = (py ?? h / 2) - h / 2,
    o = view.k;
  view.k = Math.max(fitK(), Math.min(16, o * f));
  view.x += dx / o - dx / view.k;
  view.y += dy / o - dy / view.k;
  clamp();
  put();
}
// мінікарта: рамка показує, що зараз на екрані
const back = (x, y) => {
  const D = M[0] * M[3] - M[1] * M[2],
    a = (M[3] * x - M[2] * y) / D,
    b = (M[0] * y - M[1] * x) / D;
  return [a * Math.cos(rot) + b * Math.sin(rot), b * Math.cos(rot) - a * Math.sin(rot)];
};
const mini = $('mini');
mini.innerHTML =
  roads.map(([w, l]) => `<polyline points="${l.map(c => c.join()).join(' ')}" fill="none" stroke="#d9d3c2" stroke-width="9"/>`).join('') +
  lots
    .filter(l => !l.t)
    .map(
      l =>
        `<polygon points="${l.p.map(c => c.join()).join(' ')}" fill="${l.ph == '5' ? '#5f9f86' : l.ph == '6' ? '#cda654' : '#86a65c'}" stroke="#fffdf6" stroke-width="2"/>`
    )
    .join('') +
  '<polygon id="fr" fill="#d6127e22" stroke="#d6127e" stroke-width="6" stroke-linejoin="round"/>';
function frame() {
  const [w, h] = size(),
    a = w / view.k / 2,
    b = h / view.k / 2;
  document.getElementById('fr').setAttribute(
    'points',
    [
      [-a, -b],
      [a, -b],
      [a, b],
      [-a, b]
    ]
      .map(([x, y]) =>
        back(view.x + x, view.y + y)
          .map(n => n.toFixed())
          .join()
      )
      .join(' ')
  );
}
const jump = e => {
  const m = mini.getScreenCTM().inverse(),
    q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m),
    c = J([q.x, q.y]);
  view.x = c[0];
  view.y = c[1];
  if (view.k < fitK() * 1.3) view.k = 2.6;
  clamp();
  put();
};
mini.onpointerdown = e => {
  mini.setPointerCapture(e.pointerId);
  jump(e);
};
mini.onpointermove = e => {
  if (e.buttons) jump(e);
};
document.querySelectorAll('#nav [data-z]').forEach(
  b =>
    (b.onclick = () => {
      const c = lots
          .filter(l => l.ph == b.dataset.z && !l.t)
          .flatMap(l => l.p)
          .map(p => J(p)),
        X = c.map(p => p[0]),
        Y = c.map(p => p[1]),
        x = Math.min(...X),
        y = Math.min(...Y),
        W = Math.max(...X) - x,
        H = Math.max(...Y) - y,
        [w, h] = size();
      view = {x: x + W / 2, y: y + H / 2, k: Math.min(w / (W + 20), (h - 70) / (H + 20))};
      clamp();
      put();
    })
);
function panel(on) {
  if (on) $('pick').hidden = true;
  $('key').hidden = !on;
  $('lay').setAttribute('aria-expanded', on);
}
$('lay').onclick = () => {
  const on = $('key').hidden;
  if (on && !$('card').hidden) hide();
  panel(on);
};
document.querySelectorAll('#key input').forEach(i => (i.onchange = () => svg.classList.toggle('no-' + i.dataset.l, !i.checked)));
function start() {
  const c = J(tall ? [150, 328] : [172, 342]);
  view = {x: c[0], y: c[1], k: Math.max(fitK(), svg.clientWidth / (tall ? 190 : 330))};
  clamp();
  put();
}
function layout(first) {
  const [w, h] = size(),
    t = h > w * 0.95;
  if (t !== tall) {
    tall = t;
    rot = base = t ? Math.PI / 2 : 0;
    draw();
    needle();
    sel >= 0 ? go(sel) : start();
  } else {
    clamp();
    put();
  }
}
