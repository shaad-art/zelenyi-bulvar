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
let turn = 0;
$('f').onsubmit = e => {
  e.preventDefault();
  const raw = $('q').value.trim().toUpperCase().replace(/A/g, 'А'),
    q = (raw.match(/\d+/) || [''])[0];
  if (!q) return;
  const LT = (raw
      .replace(/B/g, 'В')
      .replace(/E/g, 'Е')
      .match(/\d\s*[-–]?\s*([АБВГДЕ])/) || [])[1],
    byA = !!LT,
    k = byA ? q + LT : q;
  // спершу будинки саме з такою адресою, потім (без літери) ділянки з таким номером, далі спільні ворота
  const idx = f => lots.map((l, i) => (f(l) ? i : -1)).filter(i => i >= 0),
    A = idx(l => addr(l).includes(k)),
    m = [...new Set([...A.filter(i => addr(lots[i]).length == 1), ...(byA ? [] : idx(l => l.n.split('·').includes(q))), ...A])];
  $('q').blur();
  if (m.length) {
    const at = m.indexOf(sel);
    go(m[(at + 1) % m.length]);
    if (m.length > 1)
      $('d').textContent += byA
        ? ' На цих воротах кілька будинків: натисніть «Знайти» ще раз.'
        : ' Є ще збіги за номером ' + q + ': натисніть «Знайти» ще раз.';
  } else {
    sel = -1;
    mark();
    offer(null);
    $('t').textContent = (byA ? 'Адресу ' : '№ ') + k + ' не знайдено';
    $('d').textContent = byA ? 'На карті поки є лише адреси, прочитані з табличок.' : 'На генпланах такого номера немає.';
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
