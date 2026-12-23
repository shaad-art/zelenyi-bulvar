// обмін із сервером і збережені дані
// ---------- дані від сусідів
// Гості за посиланням не можуть писати в спільну карту, тому все їде в самому посиланні з чату:
// d- будинок, g- свято, p- проблема, v- вирішено. Кілька записів розділяє «--». Приймаємо лише відомі коди й числа.
// головна адреса карти — сайт на GitHub; копії деінде теж дають посилання на нього
const LINK = location.hostname.endsWith('github.io')
  ? location.origin + location.pathname.replace(/index\.html$/, '') + '#'
  : 'https://shaad-art.github.io/zelenyi-bulvar/#';
// ---------- спільний сервер: таблиця в Google з невеликим скриптом. Порожня адреса = лише посилання через чат
const API = 'https://script.google.com/macros/s/AKfycbxtyin9xEHYWcJdvdjAHjeBf-sub_f9qlgggzqRjM8Hi-R2HqmhlV-cuR5gl6rQJX4/exec';
const post = async o => {
  if (!API) return null;
  try {
    const r = await fetch(API, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(o)});
    return await r.json();
  } catch (e) {
    return null;
  }
};
// ключ позначки знає лише той, хто її поставив: з ним можна дописати коментар
let SV = 1,
  keys = {};
try {
  keys = JSON.parse(localStorage.getItem('zb-keys') || '{}') || {};
} catch (e) {}
const kId = m => `${m.k}:${Math.round(m.u)}:${Math.round(m.v)}`,
  newKey = m => {
    const t = [...crypto.getRandomValues(new Uint8Array(12))].map(x => (x % 36).toString(36)).join('');
    keys = Object.fromEntries([...Object.entries(keys), [kId(m), t]].slice(-40));
    try {
      localStorage.setItem('zb-keys', JSON.stringify(keys));
    } catch (e) {}
    return t;
  };
// дані про будинки й святкові позначки, які сервер ще не прийняв: надсилаємо, щойно він відповість
let out = {};
try {
  out = JSON.parse(localStorage.getItem('zb-out') || '{}') || {};
} catch (e) {}
const keepOut = () => {
  try {
    localStorage.setItem('zb-out', JSON.stringify(out));
  } catch (e) {}
};
let flushing = false;
async function flush() {
  // дві досилки разом надіслали б те саме двічі
  if (flushing) return;
  flushing = true;
  try {
    await resend();
  } finally {
    flushing = false;
  }
}
async function resend() {
  for (const k of Object.keys(out).slice(0, 10)) {
    const o = out[k],
      r = await post(o);
    if (!r) return; // немає зв’язку
    if (!r.ok) continue; // цей запис сервер не прийняв, але решта не винна
    if (out[k] == o) delete out[k];
    keepOut();
    if (sel >= 0 && keyOf(lots[sel]) == k && !$('af').hidden) sentOk();
  }
  for (const m of DB.p.filter(m => m.q && !m.srv)) {
    if (!(await send(m))) return;
  }
}
const pend = {},
  gone = [],
  same = (a, b) => a.k == b.k && Math.hypot(a.u - b.u, a.v - b.v) < 1.5;
// найближча ділянка з номером: сервер сам складе з неї текст для сповіщення
const spotKey = (u, v) => {
  const l = lots.find(l => l.n && !l.t && inside([u, v], l.p));
  if (l) return [keyOf(l), 1];
  let b = 60,
    n;
  for (const q of lots)
    if (q.n && !q.t) {
      const d = Math.min(...q.p.map((a, i) => dist([u, v], a, q.p[(i + 1) % q.p.length])));
      if (d < b) {
        b = d;
        n = q;
      }
    }
  return [n ? keyOf(n) : '', 0];
};
const send = m => {
  const pos = [Math.round(m.u), Math.round(m.v)];
  const [key, ins] = spotKey(m.u, m.v);
  const t = newKey(m);
  return (m.wait = post({a: 'mark', k: m.k, u: pos[0], v: pos[1], key, in: ins, t, c: m.c}).then(r => {
    if (!r || !r.ok) {
      m.q = 1;
      keep();
    } else {
      m.srv = 1;
      m.pos = pos;
      delete m.q;
      keep();
      if (DB.p[mk] == m && !$('shr').hidden)
        $('shm').textContent =
          'Позначку вже бачать усі, хто відкриє карту.' +
          (r.tg
            ? ' Сповіщення надіслано в Телеграм.'
            : GROUPS[0][1].includes(m.k)
              ? ' Сповіщення в Телеграм не пішло, тож зателефонуйте самі.'
              : '') +
          ' За бажання надішліть посилання ще й у чат.';
    }
    return r;
  }));
};
// Перенесення: спершу знімаємо стару позначку, лише потім ставимо нову. Якщо слати обидва запити разом,
// вони можуть прийти навпаки, і сервер зніме й нову (він знімає все того ж виду в межах 4 м).
let moving = 0;
const shift = (m, u0, v0) => {
  moving++;
  return (m.line = Promise.resolve(m.line)
    .then(() => m.wait)
    .then(async () => {
      if (m.srv) {
        const [u, v] = m.pos || [Math.round(u0), Math.round(v0)];
        if (u == Math.round(m.u) && v == Math.round(m.v)) {
          // посунули менш ніж на метр: на сервері все й так правильно
          if (DB.p[mk] == m && !$('shr').hidden) $('shm').textContent = 'Позначку вже бачать усі, хто відкриє карту.';
          return;
        }
        const r = await post({a: 'solve', k: m.k, u, v});
        if (!r || !r.ok) {
          m.u = u;
          m.v = v;
          keep();
          look3();
          if (DB.p[mk] == m) {
            openMark(mk);
            $('d').textContent = 'Не вдалося перенести: сервер не відповідає. Позначка лишилась на старому місці, спробуйте за хвилину.';
          } else putMarks();
          return;
        }
        m.srv = 0;
        m.q = 1; // якщо вкладку закриють посеред перенесення, позначка надішлеться наступного разу
        keep();
      }
      await send(m);
    })
    .finally(() => moving--));
};
// веночки, повішені до появи сервера, один раз переносимо на спільну карту
async function move1() {
  let old;
  try {
    if (localStorage.getItem('zb-moved')) return;
    old = EVT ? (DB.h[EVT] || []).slice(0, 10) : [];
  } catch (e) {
    return;
  }
  let ok = 1;
  for (const k of old) {
    pend[EVT + ':' + k] = {on: true, t: Date.now()};
    const r = await post({a: 'party', ev: EVT, key: k, on: true});
    if (!r || !r.ok) ok = 0;
  }
  if (ok)
    try {
      localStorage.setItem('zb-moved', '1');
    } catch (e) {}
}
async function pull() {
  if (!API || document.hidden || mv || moving) return;
  await move1();
  let d;
  try {
    d = await (await fetch(API)).json();
  } catch (e) {
    return;
  }
  if (!d || !d.ok || mv || moving) return;
  SV = +d.ver || 1;
  const open = mk != null ? DB.p[mk] : null,
    srv = (Array.isArray(d.p) ? d.p : [])
      .filter(
        m =>
          PT[m.k] &&
          Number.isFinite(+m.u) &&
          Number.isFinite(+m.v) &&
          Number.isFinite(+m.at) &&
          !gone.some(g => Date.now() - g.t < 60000 && same(g, m))
      )
      .slice(-300)
      .map(m => ({k: m.k, u: +m.u, v: +m.v, at: +m.at, srv: 1, ...(typeof m.c == 'string' && m.c ? {c: m.c.slice(0, 140)} : {})}));
  DB.p = [...DB.p.filter(m => !m.srv && alive(m) && !srv.some(o => o.k == m.k && Math.hypot(o.u - m.u, o.v - m.v) < 1.5)), ...srv];
  if (open) {
    const i = DB.p.findIndex(m => m.k == open.k && Math.hypot(m.u - open.u, m.v - open.v) < 1.5);
    mk = i < 0 ? null : i;
    const m = DB.p[i];
    if (m && m.c && sel < 0 && !$('card').hidden && $('nf').hidden) {
      $('own').hidden = false;
      $('own').textContent = `Коментар: «${m.c}»`;
    }
  }
  const now = Date.now();
  for (const e in EV) {
    const got = (d.h && Array.isArray(d.h[e]) ? d.h[e] : []).filter(k => byKey(k) >= 0),
      mineOn = Object.keys(pend).filter(x => x.startsWith(e + ':') && now - pend[x].t < 90000);
    let a = new Set(got);
    for (const x of mineOn) {
      const k = x.slice(e.length + 1);
      pend[x].on ? a.add(k) : a.delete(k);
    }
    for (const o of Object.values(out)) if (o.a == 'party' && o.ev == e) o.on ? a.add(o.key) : a.delete(o.key);
    DB.h[e] = [...a].slice(0, 300);
  }
  keep();
  putMarks();
  look3();
  if (sel >= 0 && !$('card').hidden && $('af').hidden && $('shr').hidden) offer(lots[sel]);
  flush();
}
if (API) {
  setTimeout(pull, 1500);
  setInterval(pull, 60000);
  document.addEventListener('visibilitychange', pull);
}
const LET = {А: 'a', Б: 'b', В: 'v', Г: 'h', Д: 'd', Е: 'e'},
  UN = Object.fromEntries(Object.entries(LET).map(e => e.reverse()));
const byKey = k => {
  const m = /^([abc])(\d{1,3})$/.exec(k);
  if (!m) return -1;
  const ph = {a: 'a', b: '5', c: '6'}[m[1]];
  return lots.findIndex(l => l.ph == ph && l.n && l.n.split('·').includes(m[2]));
};
const name = l =>
  l.t ||
  (l.n ? `Ділянка № ${l.n.replaceAll('·', ', ')}` : 'Ділянка без номера') +
    (l.ph == '5' ? ', 5-та черга' : l.ph == '6' ? ', 6-та черга' : '');
let mine = {},
  DB = {h: {}, p: []};
try {
  mine = JSON.parse(localStorage.getItem('zb-own') || '{}') || {};
} catch (e) {}
const keep = () => {
  try {
    localStorage.setItem('zb-own', JSON.stringify(mine));
    localStorage.setItem(
      'zb-marks',
      JSON.stringify(DB, (k, v) => (k == 'wait' || k == 'line' ? undefined : v))
    );
  } catch (e) {}
};
// давні записи мали лише адресу рядком
const ownOf = l => {
  const o = l && l.n && mine[l.ph + l.n];
  return o ? (typeof o == 'string' ? {ad: o} : o) : null;
};
const own = l => {
  const o = ownOf(l);
  $('own').hidden = !o;
  $('own').textContent = o
    ? `Від сусідів: ${[o.ad, o.pr != null && `${prName(o.pr)}`].filter(Boolean).join(', ')}. Видно лише на цьому пристрої, поки не перевірено.`
    : '';
};
