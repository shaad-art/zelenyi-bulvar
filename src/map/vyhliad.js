// перемикачі сезону, свята й вечора
// ---------- сезон і свято
const segs = (id, L, get, set) => {
  $(id).replaceChildren(
    ...L.map(([k, t]) => {
      const b = document.createElement('button');
      b.textContent = t;
      b.setAttribute('aria-pressed', get() == k);
      b.onclick = () => {
        set(k);
        setLook();
      };
      return b;
    })
  );
};
function setLook(first) {
  EVT = evSet == 'auto' ? (seSet == 'auto' ? autoEv : '') : evSet;
  const s = EVT ? EV[EVT].se : seSet == 'auto' ? SEASON : seSet;
  segs(
    'ss',
    [
      ['auto', 'За календарем'],
      ['v', 'Весна'],
      ['s', 'Літо'],
      ['o', 'Осінь'],
      ['z', 'Зима']
    ],
    () => (evSet != 'auto' && evSet ? s : seSet),
    k => {
      seSet = k;
      evSet = 'auto';
    }
  );
  segs(
    'es',
    [['auto', 'За календарем'], ['', 'Без свята'], ...Object.entries(EV).map(([k, e]) => [k, e.t])],
    () => (seSet != 'auto' && evSet == 'auto' ? '' : evSet),
    k => {
      evSet = k;
      seSet = 'auto';
    }
  );
  EVE = tsSet == 'auto' ? temno() : tsSet;
  segs(
    'ts',
    [
      ['auto', 'За сонцем'],
      [0, 'День'],
      [1, 'Вечір']
    ],
    () => tsSet,
    k => {
      tsSet = k;
    }
  );
  if (s != SE || EVE != eveOn) {
    SE = s;
    eveOn = EVE;
    document.documentElement.dataset.s = s;
    document.documentElement.dataset.e = EVE;
    sprites();
    draw();
  } else if (!first) putMarks();
  if (!first && !$('card').hidden && sel >= 0) offer(lots[sel]);
  look3();
}
const art64 = s =>
  'data:image/svg+xml,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-11.5 -12 23 24" width="138" height="144">${s}</svg>`);
function look3() {
  if (typeof ready3 == 'undefined' || !ready3) return;
  tell({
    zb: 'look',
    s: SE,
    e: EVE,
    marks: [
      ...(EVT
        ? homes().map(i => {
            const [c, z] = spot(lots[i]);
            return {u: c[0], v: c[1], y: z ? 13 : 6, a: art64('<circle r="11" fill="#fffdf6"/>' + EVART[EVT])};
          })
        : []),
      ...DB.p.filter(alive).map(m => ({u: m.u, v: m.v, y: 0, pin: 1, a: art64(pinArt(m.k))}))
    ]
  });
}
// стемніло або розвиднілося, поки карта відкрита
const smerk = () => {
  if (tsSet == 'auto' && !document.hidden && !spinning && temno() != EVE) setLook();
};
setInterval(smerk, 60000);
document.addEventListener('visibilitychange', smerk);
