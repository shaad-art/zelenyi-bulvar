// обертання, жести, перемикання План / Об’єм / 3D
// обертання: кнопка, компас, два пальці, права кнопка миші або Shift
const NORTH = (57.5 * Math.PI) / 180,
  norm = a => Math.atan2(Math.sin(a), Math.cos(a));
function needle() {
  $('north').firstElementChild.style.transform = `rotate(${((rot + lean - NORTH) * 180) / Math.PI}deg)`;
}
let calm;
function turnTo(a, last) {
  spinning = !last;
  clearTimeout(calm);
  if (!last) calm = setTimeout(() => turnTo(rot, true), 160);
  const whole = view.k < fitK() * 1.05,
    D = M[0] * M[3] - M[1] * M[2],
    x = (M[3] * view.x - M[2] * view.y) / D,
    y = (M[0] * view.y - M[1] * view.x) / D,
    c = [x * Math.cos(rot) + y * Math.sin(rot), y * Math.cos(rot) - x * Math.sin(rot)];
  pivot = c;
  rot = norm(a);
  draw();
  const n = J(c);
  if (whole) {
    fit();
  } else {
    view.x = n[0];
    view.y = n[1];
    clamp();
  }
  cancelAnimationFrame(raf);
  place();
  needle();
}
let spin;
function glide(d) {
  cancelAnimationFrame(spin);
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return turnTo(rot + d);
  const a = rot,
    t0 = performance.now(),
    step = t => {
      const q = Math.min(1, Math.max(0, (t - t0) / 320));
      turnTo(a + d * q * (2 - q));
      if (q < 1) spin = requestAnimationFrame(step);
    };
  spin = requestAnimationFrame(step);
}
$('spin').onclick = () => glide(Math.PI / 4);
$('north').onclick = () => {
  const d = norm(NORTH - lean - rot);
  glide(Math.abs(d) > 0.03 ? d : norm(base - rot));
};
let goal, busy;
function twist(d) {
  goal = (busy ? goal : rot) + d;
  if (!busy) {
    busy = 1;
    requestAnimationFrame(() => {
      busy = 0;
      turnTo(goal);
    });
  }
}
svg.oncontextmenu = e => e.preventDefault();
const T = new Map();
let moved = 0,
  hit,
  tw = 0,
  drag2 = false;
svg.onpointerdown = e => {
  cancelAnimationFrame(spin);
  tw = 0;
  if (!T.size) {
    moved = 0;
    drag2 = e.button == 2 || e.shiftKey;
    hit = e.target.closest('[data-i]')?.dataset.i;
    mhit = e.target.closest('[data-m]')?.dataset.m;
    mv = null;
    if (mhit != null && +mhit === mk && !aim) grab(e.offsetX, e.offsetY);
  }
  T.set(e.pointerId, [e.offsetX, e.offsetY]);
  svg.setPointerCapture(e.pointerId);
};
svg.onpointermove = e => {
  const o = T.get(e.pointerId);
  if (!o) return;
  const n = [e.offsetX, e.offsetY];
  if (mv) {
    if (T.size > 1) mv = null;
    else {
      moved += Math.hypot(n[0] - o[0], n[1] - o[1]);
      T.set(e.pointerId, n);
      if (moved > 6) haul(...n);
      return;
    }
  }
  if (T.size == 1 && drag2) {
    moved = 99;
    twist((n[0] - o[0]) * 0.008);
  } else if (T.size == 1) {
    moved += Math.hypot(n[0] - o[0], n[1] - o[1]);
    if (moved > 6) {
      view.x -= (n[0] - o[0]) / view.k;
      view.y -= (n[1] - o[1]) / view.k;
      clamp();
      put();
    }
  } else {
    moved = 99;
    {
      const q = [...T].find(t => t[0] != e.pointerId)[1],
        w = norm(Math.atan2(n[1] - q[1], n[0] - q[0]) - Math.atan2(o[1] - q[1], o[0] - q[0]));
      if (Math.abs(tw) > 0.14) twist(w);
      else tw += w;
    }
    const r = [...T].find(t => t[0] != e.pointerId)[1],
      d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    view.x -= (n[0] - o[0]) / 2 / view.k;
    view.y -= (n[1] - o[1]) / 2 / view.k;
    zoom(d(n, r) / Math.max(1, d(o, r)), (n[0] + r[0]) / 2, (n[1] + r[1]) / 2);
  }
  T.set(e.pointerId, n);
};
svg.onpointerup = svg.onpointercancel = e => {
  T.delete(e.pointerId);
  if (mv && moved > 6) {
    settle();
    return;
  }
  mv = null;
  if (e.type == 'pointerup' && !T.size && moved <= 6)
    if (aim) {
      const [w, h] = size(),
        q = back(view.x + (e.offsetX - w / 2) / view.k, view.y + (e.offsetY - h / 2) / view.k);
      place2(aim, q);
    } else if (mhit != null) openMark(+mhit);
    else hit != null ? show(+hit) : (hide(), panel(false));
};
svg.addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * 0.0016), e.offsetX, e.offsetY);
  },
  {passive: false}
);
layout();
new ResizeObserver(() => layout()).observe(svg);
// три вигляди: план, об'єм, 3D (окрема сторінка 3d.html у рамці)
const three = $('three'),
  tabs = document.querySelectorAll('#modes button');
let view3 = false,
  ready3 = false;
const press = m => tabs.forEach(b => b.setAttribute('aria-pressed', b.dataset.m == m)),
  tell = o => three.contentWindow?.postMessage(o, '*');
function mode(m, s, q = true) {
  view3 = m == '3d';
  press(m);
  if (view3) {
    if (!three.src) three.src = '3d.html';
    three.hidden = false;
    document.body.classList.toggle('wait', !ready3);
    if (ready3) tell({zb: 'on', sel});
  } else {
    if (!three.hidden) tell({zb: 'off'});
    three.hidden = true;
    if ((m == 'iso') != iso) $('mode').onclick();
    if (s != null && s != sel) s >= 0 ? go(s) : hide();
  }
  if (q)
    try {
      history.replaceState(null, '', '#' + (m == '3d' ? '3d' : m == 'plan' ? 'plan' : 'obiem'));
    } catch (e) {}
}
tabs.forEach(b => (b.onclick = () => mode(b.dataset.m)));
addEventListener('message', e => {
  if (e.source != three.contentWindow || !e.data) return;
  if (e.data.zb == 'ready') {
    ready3 = true;
    document.body.classList.remove('wait');
    look3();
    tell({zb: view3 ? 'on' : 'off', sel});
  } else if (e.data.zb == 'mode') mode(e.data.m == 'plan' ? 'plan' : 'iso', e.data.sel);
});
const byHash = () => {
  const h = location.hash;
  if (readLink(h)) return;
  mode(h == '#3d' ? '3d' : h == '#plan' ? 'plan' : 'iso', null, false);
};
addEventListener('hashchange', byHash);
setLook();
byHash();
