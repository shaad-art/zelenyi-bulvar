// підказки для нових відвідувачів
// ---------- перше знайомство з картою: показуємо один раз, далі з панелі шарів
{
  const T = $('tour'),
    fine = matchMedia('(pointer:fine)').matches,
    S = [
      [
        null,
        'Рухайте карту',
        fine
          ? 'Тягніть мишкою, наближайте коліщатком. Щоб покрутити карту, тягніть правою кнопкою.'
          : 'Одним пальцем рухайте, двома наближайте й крутіть.'
      ],
      ['modes', 'Три вигляди', 'План зверху, об’ємний вигляд і справжнє 3D із польотом над містечком.'],
      [
        'f',
        'Пошук і будинки',
        'Шукайте за номером ділянки або будинку. Натисніть на будинок, щоб додати номер, проєкт чи святкову позначку.'
      ],
      [
        'strip',
        'Якщо щось сталося',
        'Торкніться значка, а потім місця на карті, або перетягніть значок. ' +
          (API ? 'Позначку одразу побачать усі сусіди.' : 'Надішліть посилання в чат, і сусіди побачать позначку.')
      ],
      ['lay', 'Шари', 'Пора року, вечір, свята для дітей і те, що показувати на карті. Тут же можна відкрити цю підказку знову.']
    ];
  let n = 0;
  const stepShow = () => {
    const [id, t, x] = S[n],
      e = id && $(id),
      r = e && !e.hidden && e.getBoundingClientRect(),
      ok = r && r.width > 0;
    $('tt').textContent = t;
    $('tx').textContent = x;
    $('tn').textContent = `${n + 1} з ${S.length}`;
    $('tnext').textContent = n == S.length - 1 ? 'Зрозуміло' : 'Далі';
    T.classList.toggle('dim', !ok);
    const sp = $('tsp'),
      c = $('tcard');
    sp.hidden = !ok;
    const W = innerWidth,
      H = innerHeight,
      cw = c.offsetWidth,
      ch = c.offsetHeight;
    if (ok) {
      Object.assign(sp.style, {left: r.left - 5 + 'px', top: r.top - 5 + 'px', width: r.width + 10 + 'px', height: r.height + 10 + 'px'});
      c.style.left = Math.max(12, Math.min(W - cw - 12, r.left + r.width / 2 - cw / 2)) + 'px';
      c.style.top = (r.top + r.height / 2 < H / 2 ? Math.min(H - ch - 12, r.bottom + 16) : Math.max(12, r.top - ch - 16)) + 'px';
    } else {
      c.style.left = (W - cw) / 2 + 'px';
      c.style.top = (H - ch) / 2 + 'px';
    }
    $('tnext').focus();
  };
  const tourEnd = () => {
    T.hidden = true;
    try {
      localStorage.setItem('zb-tour', '1');
    } catch (e) {}
  };
  const tourStart = () => {
    n = 0;
    panel(false);
    hide();
    T.hidden = false;
    stepShow();
  };
  $('tnext').onclick = () => {
    ++n < S.length ? stepShow() : tourEnd();
  };
  $('tskip').onclick = tourEnd;
  $('help').onclick = tourStart;
  addEventListener('resize', () => T.hidden || stepShow());
  let seen = 1;
  try {
    seen = localStorage.getItem('zb-tour');
  } catch (e) {}
  if (!seen && !/^#([dgplv]-|3d)/.test(location.hash)) {
    const w = setInterval(() => {
      if (!document.getElementById('splash')) {
        clearInterval(w);
        if (three.hidden) setTimeout(tourStart, 300);
      }
    }, 200);
  }
}
