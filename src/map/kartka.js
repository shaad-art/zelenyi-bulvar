// картка ділянки, форма будинку, позначки
// ---------- показ на карті
var mk = null,
  aim = null,
  mhit;
// спільна позначка висить, доки її не знімуть; строк має лише копія на цьому пристрої (з посилання, без зв'язку)
const alive = m => !!m.srv || Date.now() - m.at < PT[m.k][4] * 864e5;
const homes = () => (DB.h[EVT] || []).map(byKey).filter(i => i >= 0);
const spot = l => (l.h && !l.b && !l.s1 ? [mid(l.h[0]), l.ph == '6' && !(l.m2 >= 120) ? 8.5 : 11.5] : [mid(l.p), 0]);
function putMarks() {
  const g = svg.querySelector('#mk');
  if (!g) return;
  let s = '';
  if (EVT)
    for (const i of homes()) {
      const [c, z] = spot(lots[i]),
        p = J(c, z);
      s += `<g data-i="${i}" transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})"><g style="transform:scale(var(--ts))"><g transform="translate(0 -12.5) scale(.86)"><circle r="10.5" fill="#fffdf6" stroke="#1b322a" stroke-opacity=".25" stroke-width=".6"/>${EVART[EVT]}</g></g></g>`;
    }
  DB.p.forEach((m, i) => {
    if (!alive(m)) return;
    const p = J([m.u, m.v]);
    s += `<g data-m="${i}" transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})"><g style="transform:scale(var(--ts))"><g transform="scale(${mk == i ? 1.65 : 1.35}) translate(0 -11)">${pinArt(m.k)}</g></g></g>`;
  });
  g.innerHTML = s;
  const n = homes().length;
  $('evt').hidden = !EVT;
  if (EVT)
    $('evt').innerHTML =
      pic(EVART[EVT], 28) +
      `<span>${EV[EVT].t}${n ? `: ${n} ${n % 10 == 1 && n % 100 != 11 ? 'будинок' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'будинки' : 'будинків'}` : ''}</span>`;
}
// ---------- картка
const btn = (t, f, c = '') => {
  const b = document.createElement('button');
  b.textContent = t;
  b.className = c;
  b.onclick = f;
  $('acts').append(b);
  return b;
};
let shareText = '';
const share = (m, t, o) => {
  shareText = t;
  shared = o || null;
  $('shm').textContent = m;
  $('shr').hidden = false;
  $('shc').textContent = 'Скопіювати для чату';
  $('shr').scrollIntoView({block: 'nearest'});
};
const clip = async t => {
  try {
    await navigator.clipboard.writeText(t);
    return true;
  } catch (e) {
    return false;
  }
};
let shared = null;
$('shc').onclick = async () => {
  if (shared) {
    shared.sent = [Math.round(shared.u) + 100, Math.round(shared.v) + 100];
    keep();
  }
  if (await clip(shareText)) $('shc').textContent = 'Скопійовано, вставте в чат';
  else $('shm').textContent = 'Скопіюйте вручну: ' + shareText;
};
function offer(l) {
  own(l);
  $('nf').hidden = $('af').hidden = $('shr').hidden = true;
  $('acts').replaceChildren();
  if (!l) return;
  if (l.n && !l.t) {
    btn(ownOf(l) || addr(l).length ? 'Виправити дані про будинок' : 'Додати номер і проєкт', form, 'go');
    if (EVT) {
      const k = keyOf(l),
        on = (DB.h[EVT] || []).includes(k);
      btn(on ? EV[EVT].off : EV[EVT].on, () => {
        const a = (DB.h[EVT] || []).filter(x => x != k);
        if (!on) a.push(k);
        DB.h[EVT] = a;
        keep();
        putMarks();
        look3();
        offer(l);
        const ev = EVT,
          id = ev + ':' + k,
          q = {a: 'party', ev, key: k, on: !on},
          p = {on: !on, t: Date.now()};
        // швидкі повторні натискання йдуть на сервер по черзі
        p.wait = Promise.resolve(pend[id]?.wait).then(() => post(q));
        pend[id] = p;
        delete out[id];
        keepOut();
        if (!on) shareEv(l);
        p.wait.then(r => {
          if (pend[id] != p) return;
          const ok = r && r.ok;
          if (!ok) {
            out[id] = q;
            keepOut();
          }
          if (lots[sel] != l || $('card').hidden) return;
          if (!ok) {
            $('own').hidden = false;
            $('own').textContent = 'Сервер зараз не відповідає. Карта сама надішле це, коли зв’язок з’явиться.';
          } else if (!on && !$('shr').hidden)
            $('shm').textContent = 'Ваш будинок уже видно всім на карті. За бажання надішліть посилання ще й у чат.';
        });
      });
    }
  }
  btn('Є проблема', choose);
}
const evCode = () => ['g', EVT, ...(DB.h[EVT] || []).slice(0, 60)].join('-');
const shareEv = l =>
  share(
    'Поки це бачите лише ви. Надішліть посилання в чат: хто його відкриє, побачить ваш будинок і всі, що вже є на вашій карті.',
    `${name(l)}: ${EV[EVT].say}! Карта будинків: ${LINK}${evCode()}`
  );
$('evt').onclick = () => {
  sel = -1;
  mk = null;
  mark();
  offer(null);
  $('t').textContent = EV[EVT].t;
  $('d').textContent = EV[EVT].how + ' Щоб долучитися, натисніть на свій будинок на карті.';
  $('card').hidden = false;
  panel(false);
  if (homes().length)
    share(
      'Скільки будинків зібралося на вашій карті, стільки побачать інші.',
      `${EV[EVT].t}: будинки, де чекають на дітей. ${LINK}${evCode()}`
    );
};
// номер і проєкт будинку
{
  const op = i => `<option value="${i}">${PROJS[i]}</option>`,
    gr = (t, L) => `<optgroup label="${t}">${L.map(op).join('')}</optgroup>`;
  $('pr').innerHTML =
    '<option value="">Проєкт будинку: не знаю</option>' +
    gr('Будують зараз', [19, 2, 10, 7, 6, 3, 5, 9]) +
    gr('6-та черга', [27, 28, 29, 30, 31]) +
    gr('Раніші проєкти', [16, 25, 14, 24, 11, 1, 20, 8, 4, 23, 32, 17, 12, 15, 21, 26, 13, 22, 0]) +
    op(18);
}
function form() {
  const l = lots[sel],
    o = ownOf(l) || {};
  $('af').hidden = false;
  $('acts').replaceChildren();
  $('shr').hidden = true;
  $('no').value = o.no || '';
  $('st').selectedIndex = o.st || 0;
  $('pr').value = o.pr ?? '';
  $('msg').textContent =
    'Додайте свій проєкт, і ми поправимо вигляд будинку на карті. Можна заповнити щось одне.' +
    (API ? '' : ' Скопіюйте повідомлення й надішліть у чат сусідів.');
  $('copy').disabled = false;
  $('copy').textContent = API ? 'Надіслати' : 'Скопіювати для чату';
  $('no').focus();
}
const sentOk = () => {
  $('copy').disabled = true;
  $('copy').textContent = 'Надіслано ✓';
  $('msg').textContent = 'Дякуємо! Дані з’являться на карті після перевірки, зазвичай протягом дня.';
};
$('af').onsubmit = async e => {
  e.preventDefault();
  const l = lots[sel];
  if (!l) return;
  const no = $('no')
      .value.trim()
      .toUpperCase()
      .replace(/A/g, 'А')
      .replace(/B/g, 'В')
      .replace(/E/g, 'Е')
      .replace(/\s/g, '')
      .replace(/^(\d+)[-–—.\/]+(?=[АБВГДЕ]$)/, '$1'),
    pr = $('pr').value === '' ? null : +$('pr').value,
    st = $('st').selectedIndex;
  if ((no && !/^\d{1,3}[АБВГДЕ]?$/.test(no)) || (!no && pr == null)) {
    $('msg').textContent = 'Впишіть номер, наприклад 12, 12А чи 73В, або оберіть проєкт.';
    $('no').focus();
    return;
  }
  const o = {};
  if (no) {
    o.no = no;
    o.st = st;
    o.ad = `${$('st').value}, ${no}`;
  }
  if (pr != null) o.pr = pr;
  mine[l.ph + l.n] = o;
  keep();
  own(l);
  const s = `Карта, ${name(l).toLowerCase()}: ${[o.ad, pr != null && prName(pr)].filter(Boolean).join(', ')}. ${LINK}${homeCode(l, o)}`;
  const k = keyOf(l),
    q = {a: 'home', key: k, st, no: /^\d{1,3}[АБВГДЕ]?$/.test(no) ? no : '', pr};
  if (API) {
    $('copy').disabled = true;
    $('copy').textContent = 'Надсилаємо…';
    out[k] = q;
    keepOut();
    const r = await post(q);
    if (r && r.ok) {
      delete out[k];
      keepOut();
      if (sel >= 0 && lots[sel] == l) sentOk();
      return;
    }
    if (lots[sel] != l) return;
    $('copy').disabled = false;
    $('copy').textContent = 'Надіслати ще раз';
    $('msg').textContent =
      'Дані збережено, але сервер зараз не відповідає. Карта сама надішле їх, коли зв’язок з’явиться, у чат писати не треба.';
    return;
  }
  $('msg').textContent = (await clip(s)) ? `Скопійовано: «${s}». Вставте в чат сусідів.` : `Скопіюйте вручну й надішліть у чат: ${s}`;
};
const homeCode = (l, o) => {
  const m = /^(\d{1,3})([АБВГДЕ]?)$/.exec(o.no || '');
  return ['d', keyOf(l), m ? `s${o.st || 0}-${m[1]}${LET[m[2]] || ''}` : '', o.pr != null ? 'p' + o.pr : ''].filter(Boolean).join('-');
};
// проблеми
const two = n => String(n).padStart(2, '0'),
  when = a => {
    const d = new Date(a);
    return `${two(d.getDate())}.${two(d.getMonth() + 1)}, ${two(d.getHours())}:${two(d.getMinutes())}`;
  };
const where = (u, v) => {
  const l = lots.find(l => inside([u, v], l.p));
  if (l) return name(l).replace(/^Д/, 'д');
  let b = 1e9,
    n;
  for (const q of lots)
    if (q.n) {
      const d = Math.min(...q.p.map((a, i) => dist([u, v], a, q.p[(i + 1) % q.p.length])));
      if (d < b) {
        b = d;
        n = q;
      }
    }
  return b < 60 ? 'біля: ' + name(n).replace(/^Д/, 'д') : 'за межами ділянок';
};
const mCode = m => {
  const d = new Date(m.at);
  return `${m.was ? `v-${m.k}-${m.was[0]}-${m.was[1]}--` : ''}p-${m.k}-${Math.round(m.u) + 100}-${Math.round(m.v) + 100}-${two(d.getMonth() + 1)}${two(d.getDate())}${two(d.getHours())}${two(d.getMinutes())}`;
};
// екран → місце на карті; тримаємось у межах карти
const edge = (u, v) => [Math.max(-90, Math.min(1290, u)), Math.max(-90, Math.min(590, v))];
const at2 = (x, y) => {
  const [w, h] = size();
  return edge(...back(view.x + (x - w / 2) / view.k, view.y + (y - h / 2) / view.k));
};
const arm = k => {
  aim = k;
  $('aimt').textContent = `${PT[k][0]}: торкніться будь-якого місця`;
  $('aim').hidden = false;
  $('card').hidden = $('pick').hidden = true;
  panel(false);
  [...$('strip').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.k == k));
};
const disarm = () => {
  aim = null;
  $('aim').hidden = true;
  [...$('strip').children].forEach(b => b.removeAttribute('aria-pressed'));
};
// стрічка: торкнутися значка й місця на карті або перетягнути значок угору на карту
$('strip').innerHTML =
  '<button data-all>' +
  pic(
    '<g fill="none" stroke="#1b322a" stroke-width="2.2" stroke-linejoin="round"><rect x="-8" y="-8" width="6.5" height="6.5" rx="1.5"/><rect x="1.5" y="-8" width="6.5" height="6.5" rx="1.5"/><rect x="-8" y="1.5" width="6.5" height="6.5" rx="1.5"/><rect x="1.5" y="1.5" width="6.5" height="6.5" rx="1.5"/></g>',
    28
  ) +
  '<span>Усі</span></button>' +
  GROUPS.flatMap(g => g[1])
    .map(k => `<button data-k="${k}">${pic(pinArt(k), 30)}<span>${PT[k][0]}</span></button>`)
    .join('');
{
  let d = null,
    ghost = null,
    ate = false;
  const S = $('strip');
  S.onpointerdown = e => {
    ate = false;
    const b = e.target.closest('[data-k]');
    if (b) d = {k: b.dataset.k, x: e.clientX, y: e.clientY, id: e.pointerId, b};
  };
  S.onpointermove = e => {
    if (!d || e.pointerId != d.id) return;
    if (!ghost) {
      if (e.pointerType == 'mouse' && !e.buttons) {
        d = null;
        return;
      }
      if (d.y - e.clientY < 14 || (e.pointerType != 'mouse' && d.y - e.clientY < Math.abs(e.clientX - d.x) * 0.7)) return;
      disarm();
      ghost = document.createElement('div');
      ghost.id = 'ghost';
      ghost.innerHTML = pic(pinArt(d.k), 64);
      document.body.append(ghost);
      d.b.setPointerCapture(e.pointerId);
    }
    ghost.style.translate = `${e.clientX - 32}px ${e.clientY - 96}px`;
  };
  const end = e => {
    if (ghost) {
      ghost.remove();
      ghost = null;
      ate = true;
      const R = svg.getBoundingClientRect(),
        x = e.clientX - R.left,
        y = e.clientY - 35 - R.top;
      if (e.type == 'pointerup' && y > 0 && e.clientY < S.getBoundingClientRect().top + 10) place2(d.k, at2(x, y));
    }
    d = null;
  };
  S.onpointerup = S.onpointercancel = end;
  S.onclick = e => {
    if (ate) {
      ate = false;
      return;
    }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.all != null) choose();
    else if (aim == b.dataset.k) disarm();
    else arm(b.dataset.k);
  };
}
function choose() {
  $('card').hidden = true;
  panel(false);
  const p = $('pick');
  p.innerHTML =
    '<h2>Що сталося?</h2><p>Пожежа чи загроза життю: спершу 101, 103 або 112.</p><button class="no" aria-label="Закрити">×</button>' +
    GROUPS.map(
      ([t, a]) =>
        `<h3>${t}</h3><div class="gr2">${a.map(k => `<button data-k="${k}">${pic(pinArt(k), 26)}<span>${PT[k][0]}</span></button>`).join('')}</div>`
    ).join('');
  p.hidden = false;
  p.scrollTop = 0;
  p.querySelector('.no').onclick = () => {
    p.hidden = true;
    if (sel >= 0) $('card').hidden = false;
  };
  p.querySelectorAll('[data-k]').forEach(b => (b.onclick = () => arm(b.dataset.k)));
}
$('pin').onclick = () => {
  const s = $('strip'),
    on = s.hidden;
  s.hidden = !on;
  $('pin').setAttribute('aria-expanded', on);
  if (!on) disarm();
  else if (!$('card').hidden) hide();
};
$('aimx').onclick = disarm;
// перенесення відкритої позначки
let mv = null;
const grab = (x, y) => {
    const m = DB.p[mk],
      c = J([m.u, m.v]),
      [w, h] = size();
    mv = {m, u0: m.u, v0: m.v, dx: (c[0] - view.x) * view.k + w / 2 - x, dy: (c[1] - view.y) * view.k + h / 2 - y, go: 0};
  },
  haul = (x, y) => {
    const m = mv.m;
    mv.go += 1;
    [m.u, m.v] = at2(x + mv.dx, y + mv.dy);
    putMarks();
  },
  settle = () => {
    const m = mv.m,
      g = mv.go,
      u0 = mv.u0,
      v0 = mv.v0;
    mv = null;
    if (!g) return;
    if (m.sent) m.was = m.sent;
    newKey(m);
    keep();
    look3();
    shift(m, u0, v0);
    openMark(DB.p.indexOf(m), 1);
  };
function place2(k, [u, v]) {
  [u, v] = edge(u, v);
  disarm();
  const m = {k, u, v, at: Date.now()};
  addMark(m);
  send(m);
  openMark(DB.p.length - 1, 1);
}
function addMark(m) {
  DB.p = DB.p.filter(o => alive(o) && !(o.k == m.k && Math.hypot(o.u - m.u, o.v - m.v) < 4));
  DB.p.push(m);
  keep();
  look3();
}
// коментар до позначки: читають усі, пише автор
function note(m) {
  const say = () => {
    $('own').hidden = !m.c;
    $('own').textContent = m.c ? `Коментар: «${m.c}»` : '';
  };
  say();
  const can = API && SV > 1 && keys[kId(m)];
  $('nf').hidden = !can;
  if (!can) return;
  $('nt').value = m.c || '';
  $('nm').textContent = 'Його побачать усі, тож без телефонів і прізвищ.';
  $('nb').textContent = m.c ? 'Змінити' : 'Додати';
  $('nb').disabled = false;
  $('nf').onsubmit = async e => {
    e.preventDefault();
    const c = $('nt').value.replace(/[<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
    if (!c) {
      $('nt').focus();
      return;
    }
    if (/https?:|www\.|t\.me|:\/\//i.test(c)) {
      $('nm').textContent = 'Посилання додати не можна, опишіть словами.';
      return;
    }
    $('nb').disabled = true;
    $('nm').textContent = 'Зберігаємо…';
    await m.line;
    await m.wait;
    const r = await post({a: 'note', k: m.k, t: keys[kId(m)], c}),
      cur = DB.p.find(x => x == m || same(x, m)),
      here = cur && DB.p[mk] == cur;
    if (!r || !r.ok) {
      if (here) {
        $('nb').disabled = false;
        $('nm').textContent = 'Не вдалося зберегти. Спробуйте ще раз за хвилину.';
      }
      return;
    }
    m.c = c;
    if (cur) cur.c = c;
    keep();
    if (!here) return;
    document.activeElement?.blur();
    note(m);
    $('nm').textContent = 'Коментар додано, його вже бачать усі.';
    if (!$('shr').hidden && shareText) shareText = shareText.replace(/(?: «[^»]*»\.)? На карті:/, ` «${c}». На карті:`);
  };
}
function openMark(i, fresh) {
  const m = DB.p[i];
  if (!m) return;
  sel = -1;
  mk = i;
  mark();
  putMarks();
  $('own').hidden = $('af').hidden = $('shr').hidden = true;
  $('acts').replaceChildren();
  $('t').textContent = PT[m.k][0];
  note(m);
  $('d').textContent =
    `${where(m.u, m.v).replace(/^./, c => c.toUpperCase())}. Позначено ${when(m.at)}. ${PT[m.k][3]} Щоб уточнити місце, потягніть позначку пальцем.`;
  const tell2 = () =>
    share(
      'Поки позначку бачите лише ви. Хто відкриє посилання з чату, побачить її на своїй карті.',
      `${PT[m.k][0]}, ${where(m.u, m.v)}, ${when(m.at)}.${m.c ? ` «${m.c}».` : ''} На карті: ${LINK}${mCode(m)}`,
      m
    );
  if (!fresh) btn('Надіслати в чат', tell2, 'go');
  const b = btn('Вже вирішено', async () => {
    const c = [m.k, ...(m.sent || [Math.round(m.u) + 100, Math.round(m.v) + 100])].join('-'),
      t = `Вирішено: ${PT[m.k][0].toLowerCase()}, ${where(m.u, m.v)}. ${LINK}v-${c}`,
      here = () => DB.p[mk] && same(DB.p[mk], m) && !$('card').hidden;
    b.disabled = true;
    b.textContent = 'Знімаємо…';
    await m.line;
    await m.wait;
    const was = m.srv || DB.p.some(x => x.srv && same(x, m));
    if (was) {
      const r = await post({a: 'solve', k: m.k, u: Math.round(m.u), v: Math.round(m.v)});
      if (!r || !r.ok) {
        b.disabled = false;
        b.textContent = 'Вже вирішено';
        if (here()) $('d').textContent = 'Не вдалося зняти позначку: сервер не відповідає. Спробуйте ще раз за хвилину.';
        return;
      }
    }
    const open = here();
    drop();
    if (!open) return;
    $('shr').hidden = true;
    $('acts').replaceChildren();
    $('d').textContent = was ? 'Позначку прибрано з карти для всіх.' : 'Прибрано з вашої карти.';
    if (!was) share('Повідомте сусідів: посилання прибере позначку і в них.', t);
  });
  if (!m.srv)
    btn('Прибрати в мене', () => {
      drop();
      hide();
    });
  const drop = () => {
    const cur = DB.p[mk],
      gone1 = x => x == m || same(x, m);
    gone.push({k: m.k, u: m.u, v: m.v, t: Date.now()});
    DB.p = DB.p.filter(x => !gone1(x));
    if (cur && gone1(cur)) {
      $('nf').hidden = $('own').hidden = true;
      mk = null;
    } else mk = cur ? DB.p.indexOf(cur) : null;
    keep();
    putMarks();
    look3();
  };
  $('card').hidden = false;
  $('pick').hidden = true;
  panel(false);
  if (fresh) tell2();
  clear2(m);
}
// картка не повинна закривати позначку
function clear2(m) {
  const c = J([m.u, m.v]),
    [w, h] = size(),
    y = (c[1] - view.y) * view.k + h / 2,
    top = $('card').offsetTop,
    x = (c[0] - view.x) * view.k + w / 2;
  if (!tall && x > $('card').offsetWidth + 40) return;
  if (y > top - 24) {
    view.y += (y - top + 70) / view.k;
    clamp();
    put();
  }
}
