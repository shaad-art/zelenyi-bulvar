// пори року, свята й мальовані дерева
// дерева малюються мазками на полотні один раз, далі карта їх лише розставляє
// сезон: v весна, s літо, o осінь, z зима. Свято саме тягне свою пору року
const today = new Date(),
  SEASON = ['z', 'z', 'v', 'v', 'v', 's', 's', 's', 'o', 'o', 'o', 'z'][today.getMonth()];
const EV = {
  helovin: {
    t: 'Гелловін',
    se: 'o',
    on: 'Поставити гарбуз',
    off: 'Прибрати гарбуз',
    say: 'на Гелловін чекаємо дітей у гості',
    how: 'Де гарбуз, там чекають на дітей і мають для них цукерки.'
  },
  mykolai: {
    t: 'Святий Миколай',
    se: 'z',
    on: 'Поставити мішечок',
    off: 'Прибрати мішечок',
    say: 'на Миколая чекаємо дітей у гості',
    how: 'Де мішечок, там чекають на дітей на Миколая.'
  },
  rizdvo: {
    t: 'Різдво й Новий рік',
    se: 'z',
    on: 'Повісити віночок',
    off: 'Зняти віночок',
    say: 'чекаємо на колядників',
    how: 'Де віночок, там чекають на колядників, щедрувальників і посівальників.'
  }
};
const autoEv = (() => {
  const k = (today.getMonth() + 1) * 100 + today.getDate();
  return k >= 1018 && k <= 1101 ? 'helovin' : k >= 1128 && k <= 1206 ? 'mykolai' : k >= 1207 || k <= 114 ? 'rizdvo' : '';
})();
// EVE зараз вечір чи день; tsSet: 'auto' за сонцем або вибір людини
let EVE = 0,
  tsSet = 'auto',
  eveOn = 0,
  evSet = 'auto',
  seSet = 'auto',
  EVT = autoEv,
  SE = EVT ? EV[EVT].se : SEASON;
const SNOW = {
  '#ebf1f5': '8b969c 66737c 5d7079 6b7d84 7a868a 5d6972 5b656d 5e6870 59636b 6d7a84 5f6c75 c9705a b9b6ac',
  '#bccbd7':
    '6f7a81 465863 526269 536068 3e4a52 5f6b70 4a555d 434e56 444d54 454e55 434c53 5b6771 4d5861 535f67 56616a 465058 4b555d a9543f a5a298',
  '#f3f7f9': 'a3c078 a9c57c 9cba74 9dbb72 6fae5c 68a457 5cb0b0',
  '#eef2f4': 'eadfc4 b0a184',
  '#dfe5e8': 'd5c8b0 e0d5bf d8d3c6 cdc8bd d8ccb4 cfc2a8 dfd4be',
  '#cfd8de': 'bfb199',
  '#e9f0f3': 'ad6249 5f9f6d 74a78b c067c0 efcb45 b7a08e cdb6a8 80b058 a9c871 4a8c5f 7ea64f 94ad58',
  '#b9cdd6': '35b4dc',
  '#8f979e': '8d8e8a'
};
const HUE = {
  z: SNOW,
  v: {'#a5cf74': 'a3c078 a9c57c 9cba74', '#9bc969': '9dbb72'},
  o: {'#bfb56d': 'a3c078 a9c57c 9cba74', '#b9a85f': '9dbb72', '#8f9a4e': '68a457', '#a08a3e': 'a9c871', '#b88a35': '80b058'},
  s: {}
};
let HM;
const sea = h => {
  if (SE == 's') return h;
  if (HM?.s != SE) {
    HM = {s: SE, m: {}};
    for (const c in HUE[SE]) for (const k of HUE[SE][c].split(' ')) HM.m['#' + k] = c;
  }
  return h.replace(/#[0-9a-f]{6}\b/g, c => HM.m[c] || c);
};
function sprites() {
  let s = 977;
  const R = () => (s = (s * 48271) % 2147483647) / 2147483647,
    mix = (p, k) => {
      k = Math.max(0, Math.min(0.999, k)) * (p.length - 1);
      const i = Math.floor(k),
        f = k - i,
        h = n => [1, 3, 5].map(j => parseInt(p[n].slice(j, j + 2), 16)),
        a = h(i),
        b = h(i + 1);
      return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * f))})`;
    };
  const PAL = {
    t1: ['#1f3d2c', '#33593a', '#4f7a45', '#769b50', '#a3bb63'],
    t2: ['#374f24', '#557030', '#7b9340', '#a3b355', '#ccd07c'],
    fir: ['#12302c', '#1f4a40', '#326453', '#4f8068', '#7ba084'],
    mo: ['#7a3a17', '#a9561f', '#cf7a2b', '#e69f45', '#f5c777'],
    my: ['#7d5a14', '#ab811f', '#cfa632', '#e6c653', '#f6e291'],
    mr: ['#58211c', '#823029', '#a8463a', '#c66a52', '#e29b78']
  };
  const FR = ['#3a5c2c', '#5f8a3a', '#8ab54a', '#b3d468', '#dff0a0'],
    F2 = ['#4b6b2a', '#76983a', '#a3c24f', '#c9dc78', '#ecf5b4'],
    WB = ['#7f8a62', '#bcbfa2', '#e6e0d2', '#faf5ee', '#ffffff'],
    PB = ['#85596a', '#c48798', '#e6b0bd', '#f6d2d9', '#fff1f3'];
  // літо без рудих дерев; навесні цвіт; восени частина зелених жовтіє
  const LOOK =
      {
        s: {mo0: PAL.t1, mo1: PAL.t2, my0: PAL.t2, my1: PAL.t1, mr0: PAL.t1, mr1: PAL.t1},
        v: {t10: FR, t11: WB, t20: F2, t21: FR, mo0: PB, mo1: PB, my0: WB, my1: F2, mr0: FR, mr1: PB},
        o: {t10: PAL.t2, t11: PAL.mo, t20: PAL.my, t21: PAL.t2}
      }[SE] || {},
    WHITE = ['#9fb4c1', '#c6d5de', '#e6eef3', '#ffffff', '#ffffff'],
    cold = SE == 'z';
  // голі гілки зі снігом
  const branch = (g, x, y, a, l, w, d, top) => {
    const X = x + Math.cos(a) * l,
      Y = y + Math.sin(a) * l;
    g.lineCap = 'round';
    g.strokeStyle = '#66523f';
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X, Y);
    g.stroke();
    if (d < 3 || top) {
      g.strokeStyle = '#ffffffd9';
      g.lineWidth = w * 0.42;
      g.beginPath();
      g.moveTo(x - w * 0.12, y - w * 0.3);
      g.lineTo(X - w * 0.12, Y - w * 0.3);
      g.stroke();
    }
    if (d)
      for (const q of d > 2 ? [-0.62, -0.1, 0.55] : [-0.5, 0.42])
        branch(
          g,
          x + (X - x) * (0.62 + R() * 0.38),
          y + (Y - y) * (0.62 + R() * 0.38),
          a + q + (R() - 0.5) * 0.4,
          l * (0.62 + R() * 0.18),
          w * 0.58,
          d - 1,
          top
        );
  };
  const BUSH = {
    v: ['#4d6b34', '#7d9b4a', '#a9c06a', '#e9ecc0'],
    b: ['#4b211d', '#73352c', '#9b5341', '#c07d60'],
    j: ['#1d4836', '#2f6b4c', '#4a8a62', '#76ab80'],
    c: ['#27514a', '#3f7565', '#669a83', '#93bda2'],
    s: ['#33542a', '#4f7a3a', '#77a04f', '#a5c472'],
    g: ['#6e7a4f', '#9b9a72', '#c0ac92', '#dccbb9'],
    p: ['#5a2a63', '#8a3d92', '#b264b6', '#d99ad6'],
    y: ['#94700f', '#c79b1f', '#e6c33d', '#f7e07f']
  };
  const mk = (id, w, h, ox, oy, k, f) => {
    const c = document.createElement('canvas');
    c.width = w * k;
    c.height = h * k;
    const g = c.getContext('2d');
    g.scale(k, k);
    g.translate(ox, oy);
    f(g);
    if (EVE) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = '#161f4a94';
      g.fillRect(0, 0, c.width, c.height);
    }
    return `<image id="${id}" x="${-ox}" y="${-oy}" width="${w}" height="${h}" href="${c.toDataURL()}"/>`;
  };
  const dab = (g, x, y, z, c) => {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, z, z * 0.72, R() * 3, 0, 7);
    g.fill();
  };
  // крона з кількох куп: кожна темна знизу справа, світла зверху зліва
  const crown = (g, p, L) => {
    for (const [x, y, a, b] of L) {
      g.fillStyle = p[0];
      g.beginPath();
      g.ellipse(x, y, a, b, 0, 0, 7);
      g.fill();
    }
    for (const [x, y, a, b, lift] of L) {
      const q = [];
      for (let i = 0; i < a * b * 13; i++) {
        const t = R() * 6.283,
          m = Math.sqrt(R()) * 1.04;
        q.push([Math.cos(t) * m, Math.sin(t) * m]);
      }
      q.sort((u, v) => v[0] * 0.55 + v[1] * 0.85 - (u[0] * 0.55 + u[1] * 0.85));
      for (const [u, v] of q)
        dab(g, x + u * a, y + v * b, 0.2 + R() * 0.27, mix(p, 0.42 + lift - (u * 0.55 + v * 0.85) * 0.42 + (R() - 0.5) * 0.3));
    }
  };
  const shade = (g, x, y, a, b) => {
    const q = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    q.addColorStop(0, '#1c322680');
    q.addColorStop(0.75, '#1c322659');
    q.addColorStop(1, '#1c322600');
    g.save();
    g.translate(x, y);
    g.scale(a, b);
    g.fillStyle = q;
    g.beginPath();
    g.arc(0, 0, 1, 0, 7);
    g.fill();
    g.restore();
  };
  let out = '';
  for (const f in PAL)
    for (const n of [0, 1]) {
      const p = LOOK[f + n] || PAL[f],
        slim = f == 't2' || f[0] == 'm',
        bare = cold && f != 'fir';
      out += mk(f + n, 17, 20, 7, 17.4, 13, g => {
        shade(g, 3.3, 0.15, 6.6, 2);
        if (bare) {
          branch(g, 0, 0, -1.57, 4.6, 1, 4);
          return;
        }
        if (f == 'fir') {
          g.fillStyle = '#5b4230';
          g.fillRect(-0.45, -3, 0.9, 3.2);
          const H = 14.6 + n * 1.2;
          for (let y = 1.4; y < H; y += 0.36) {
            const w = (1 - (y - 1.4) / (H - 1.2)) * 4.1 * (0.82 + 0.3 * ((y * 1.05) % 1 < 0.5 ? 1 - ((y * 1.05) % 1) : 0.45)) + 0.12;
            for (let i = 0; i < w * 5 + 2; i++) {
              const x = (R() * 2 - 1) * w;
              dab(
                g,
                x,
                -y + Math.abs(x) * 0.22 + R() * 0.3,
                0.16 + R() * 0.24,
                cold && R() < 0.5 - (x / w) * 0.18
                  ? mix(WHITE, 0.75 - (x / w) * 0.3 + (R() - 0.5) * 0.4)
                  : mix(p, 0.42 - (x / w) * 0.34 + (R() - 0.5) * 0.34 + y * 0.012)
              );
            }
          }
          return;
        }
        g.strokeStyle = '#5e4632';
        g.lineWidth = 0.95;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0.1, -6);
        g.moveTo(0, -3.4);
        g.lineTo(-1.8, -6);
        g.moveTo(0.1, -3.8);
        g.lineTo(1.7, -6.2);
        g.stroke();
        crown(
          g,
          p,
          slim
            ? [
                [1.6, -6.9, 2.6, 2.3, -0.12],
                [-1.7, -6.7, 2.5, 2.2, -0.04],
                [0.5, -9.2, 3.3, 2.9, -0.02],
                [-1, -11.4 + n * 0.5, 2.6, 2.6, 0.08],
                [1.3, -11.8, 2.1, 2.2, 0.04],
                [0.1, -13.4 + n, 1.8, 1.7, 0.14]
              ]
            : [
                [2.7, -7, 2.7, 2.2, -0.14],
                [-2.8, -6.9, 2.7, 2.2, -0.04],
                [0, -6.5, 2.8, 2.1, -0.1],
                [1.9, -9.7, 2.8, 2.5, -0.04],
                [-1.9 + n * 0.5, -9.8, 3, 2.6, 0.06],
                [0.2, -11.9 + n * 0.4, 2.6, 2.2, 0.13]
              ]
        );
      });
      out += mk('T' + f + n, 15, 15, 6, 6, 13, g => {
        const a = f == 'fir' ? 3.3 : slim ? 3.9 : 4.6;
        if (bare) {
          g.globalAlpha = 0.5;
          shade(g, 1.4, 1.4, a, a);
          g.globalAlpha = 1;
          for (let i = 0; i < 6; i++) branch(g, 0, 0, i * 1.05 + n * 0.4 + R() * 0.3, a * 0.42, 0.5, 2, 1);
          return;
        }
        shade(g, 1.7, 1.7, a * 1.18, a * 1.12);
        if (f == 'fir') {
          for (let q = a; q > 0.1; q -= 0.24)
            for (let i = 0; i < q * 8 + 3; i++) {
              const t = R() * 6.283,
                m = q * (0.9 + 0.2 * Math.cos(t * (9 + n * 2)));
              dab(
                g,
                Math.cos(t) * m,
                Math.sin(t) * m,
                0.17 + R() * 0.2,
                cold && R() < 0.5
                  ? mix(WHITE, 0.7 - (Math.cos(t) * 0.6 + Math.sin(t) * 0.8) * 0.25 + (R() - 0.5) * 0.3)
                  : mix(p, 0.36 + (1 - q / a) * 0.3 - (Math.cos(t) * 0.6 + Math.sin(t) * 0.8) * 0.24 + (R() - 0.5) * 0.3)
              );
            }
          return;
        }
        const L = [];
        for (let i = 0; i < 7; i++) {
          const t = i * 0.9 + n * 0.5;
          L.push([Math.cos(t) * a * 0.52, Math.sin(t) * a * 0.52, a * 0.5, a * 0.46, -(Math.cos(t) * 0.5 + Math.sin(t) * 0.7) * 0.17]);
        }
        L.push([-0.3, -0.4, a * 0.55, a * 0.5, 0.12]);
        crown(g, p, L);
      });
    }
  out += mk('HG', 4, 4.6, 2, 3.9, 24, g => {
    shade(g, 0.75, 0.05, 1.6, 0.6);
    g.scale(0.4, 0.4);
    crown(
      g,
      ['#27502f', '#3b7038', '#5a9244', '#84b356', '#b6d47a'],
      [
        [0, -1.9, 2.1, 2, -0.1],
        [0, -3.7, 1.9, 1.9, 0.05]
      ]
    );
    if (cold) crown(g, WHITE, [[-0.2, -4.6, 1.5, 1, 0.2]]);
  });
  for (const f in BUSH)
    out += mk('S' + f, 13, 13, 5.6, 5.6, 9, g => {
      shade(g, 0.9, 0.9, 5, 4.8);
      crown(g, BUSH[f], [
        [0, 0, 4.3, 4.1, 0],
        [-0.8, -0.9, 2.6, 2.4, 0.16]
      ]);
      if (cold) crown(g, WHITE, [[-0.5, -0.6, 3, 2.8, 0.2]]);
    });
  let tu = '';
  for (let i = 0; i < 26; i++) {
    const x = R() * 30,
      y = R() * 30,
      z = 0.3 + R() * 0.5;
    tu += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l${(z * 0.5).toFixed(2)} ${(-z).toFixed(2)}m.1 ${z.toFixed(2)}l${(z * 0.6).toFixed(2)} ${(-z * 0.6).toFixed(2)}" stroke="${{s: ['#6d8a45', '#eef0c4'], v: ['#7fa84a', '#ffffff'], o: ['#b5702a', '#d9a53a'], z: ['#c3d2da', '#ffffff']}[SE][R() < 0.5 ? 0 : 1]}"${SE == 'o' ? ' stroke-width=".34"' : ''}/>`;
  }
  document.getElementById('spr')?.remove();
  const d = document.createElement('div');
  d.innerHTML = `<svg id="spr" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${out}<radialGradient id="glow"><stop offset="0" stop-color="#ffd38a" stop-opacity=".8"/><stop offset=".4" stop-color="#ffbf66" stop-opacity=".32"/><stop offset="1" stop-color="#ffb14d" stop-opacity="0"/></radialGradient><pattern id="tuft" patternUnits="userSpaceOnUse" width="30" height="30"><g stroke-width=".16" stroke-linecap="round" opacity=".55">${tu}</g></pattern></defs></svg>`;
  document.body.prepend(d.firstChild);
}
document.documentElement.dataset.s = SE;
sprites();
