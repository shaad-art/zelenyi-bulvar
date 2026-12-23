// пошук і кнопки масштабу
function hide() {
  sel = -1;
  mk = null;
  mark();
  putMarks();
  $('card').hidden = true;
}
function go(i) {
  const c = J(mid(lots[i].p));
  view = {x: c[0], y: c[1] + (tall ? 14 : 6), k: Math.max(view?.k || 0, 3.2)};
  clamp();
  put();
  show(i);
}
$('f').onsubmit = e => {
  e.preventDefault();
  const q = findLots($('q').value, lots, addr, streetOf);
  if (!q) return;
  $('q').blur();
  if (q.hits.length) {
    go(q.hits[(q.hits.indexOf(sel) + 1) % q.hits.length]);
    if (q.hits.length > 1) $('d').textContent += q.more;
  } else {
    sel = -1;
    mark();
    offer(null);
    [$('t').textContent, $('d').textContent] = q.none;
    $('card').hidden = false;
    panel(false);
  }
};
$('x').onclick = hide;
$('in').onclick = () => zoom(1.5);
$('out').onclick = () => zoom(1 / 1.5);
$('all').onclick = fit;
$('mode').onclick = () => {
  // лишаємо в центрі те саме місце
  const D = M[0] * M[3] - M[1] * M[2],
    x = (M[3] * view.x - M[2] * view.y) / D,
    y = (M[0] * view.y - M[1] * view.x) / D,
    k = view.k,
    c = [x * Math.cos(rot) + y * Math.sin(rot), y * Math.cos(rot) - x * Math.sin(rot)],
    whole = k < fitK() * 1.05;
  iso = !iso;
  draw();
  needle();
  $('mode').textContent = iso ? 'План' : 'Об’єм';
  if (whole) fit();
  else {
    const n = J(c);
    view = {x: n[0], y: n[1], k};
    clamp();
    put();
  }
};
