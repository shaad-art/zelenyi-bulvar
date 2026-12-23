// посилання з чату
// ---------- посилання з чату
function readLink(h) {
  const P = h.replace(/^#/, '').split('--').slice(0, 40);
  let hit = null,
    hv = null,
    ev;
  for (const c of P) {
    const a = c.split('-');
    if (a[0] == 'd' && byKey(a[1]) >= 0) {
      const l = lots[byKey(a[1])],
        s = c.match(/-s([0-4])-(\d{1,3})([abvhde]?)/),
        p = c.match(/-p(\d{1,2})$/),
        o = {};
      if (s) {
        o.st = +s[1];
        o.no = s[2] + (UN[s[3]] || '');
        o.ad = `${$('st').options[o.st].text}, ${o.no}`;
      }
      if (p && PROJS[+p[1]]) o.pr = +p[1];
      if (o.no || o.pr != null) {
        mine[l.ph + l.n] = o;
        hit ??= () => go(lots.indexOf(l));
      }
    } else if (a[0] == 'l' && byKey(a[1]) >= 0) {
      // посилання на саму ділянку, без даних
      hit ??= () => go(byKey(a[1]));
    } else if (a[0] == 'g' && EV[a[1]]) {
      ev = a[1];
      const k = a.slice(2).filter(k => byKey(k) >= 0);
      DB.h[ev] = [...new Set([...(DB.h[ev] || []), ...k])].slice(0, 250);
      hit ??= () => {
        fit();
        $('evt').click();
      };
    } else if ((a[0] == 'p' || a[0] == 'v') && PT[a[1]] && /^\d{1,4}$/.test(a[2]) && /^\d{1,4}$/.test(a[3])) {
      const u = a[2] - 100,
        v = a[3] - 100;
      if (u > 1300 || v > 600) continue;
      if (a[0] == 'v') {
        const n = DB.p.length;
        DB.p = DB.p.filter(o => !(o.k == a[1] && Math.hypot(o.u - u, o.v - v) < 4));
        hv ??= () => {
          offer(null);
          $('t').textContent = `Вирішено: ${PT[a[1]][0].toLowerCase()}`;
          $('d').textContent = n > DB.p.length ? 'Позначку прибрано з вашої карти.' : 'Такої позначки на вашій карті немає.';
          $('card').hidden = false;
        };
      } else if (/^\d{8}$/.test(a[4])) {
        const n = new Date(),
          d = new Date(n.getFullYear(), a[4].slice(0, 2) - 1, +a[4].slice(2, 4), +a[4].slice(4, 6), +a[4].slice(6));
        if (d - n > 864e5) d.setFullYear(d.getFullYear() - 1);
        const m = {k: a[1], u, v, at: +d};
        if (alive(m)) {
          addMark(m);
          hit ??= () => {
            const c = J([u, v]);
            view = {x: c[0], y: c[1] + (tall ? 14 : 6), k: 3.2};
            clamp();
            put();
            openMark(DB.p.indexOf(m));
          };
        } else
          hit ??= () => {
            const c = J([u, v]);
            view = {x: c[0], y: c[1] + (tall ? 14 : 6), k: 3.2};
            clamp();
            put();
            offer(null);
            $('t').textContent = PT[m.k][0];
            $('d').textContent = `Позначка від ${when(m.at)}. Якщо її ще не зняли, вона є на карті.`;
            $('card').hidden = false;
          };
      }
    }
  }
  hit ??= hv;
  if (!hit) return false;
  keep();
  if (ev && ev != EVT) {
    evSet = ev;
    setLook();
  }
  mode('iso', null, false);
  hit();
  putMarks();
  look3();
  return true;
}
$('dump').onclick = async () => {
  const A = [];
  for (const l of lots) {
    const o = ownOf(l);
    if (o && l.n) A.push(`${name(l)}: ${[o.ad, o.pr != null && `${prName(o.pr)}`].filter(Boolean).join(', ')}`);
  }
  for (const e in DB.h)
    if (DB.h[e].length) A.push(`${EV[e].t}: ділянки ${DB.h[e].map(k => name(lots[byKey(k)]).replace('Ділянка № ', '')).join('; ')}`);
  for (const m of DB.p.filter(alive)) A.push(`${PT[m.k][0]}: ${where(m.u, m.v)}, ${when(m.at)}${m.c ? ` («${m.c}»)` : ''}`);
  $('dumpm').textContent = !A.length
    ? 'Поки порожньо: відкривайте посилання від сусідів, і дані збиратимуться тут.'
    : (await clip(A.join('\n')))
      ? `Скопійовано записів: ${A.length}.`
      : A.join('; ');
};
