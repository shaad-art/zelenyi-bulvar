import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Осі: x — уздовж бульвару (u), z — упоперек (v), y — висота. Метри.
const $ = i => document.getElementById(i),
  calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fail = t => {
  $('lt').textContent = t;
  throw Error(t);
};

const inMap = window.parent !== window;
// ---------- дані
async function load() {
  const r = await fetch('model.json');
  if (!r.ok) fail('Не вдалося завантажити містечко. Оновіть сторінку.');
  const rd = r.body.getReader(),
    parts = [];
  let n = 0;
  for (;;) {
    const {done, value} = await rd.read();
    if (done) break;
    parts.push(value);
    n += value.length;
    $('lt').textContent = `Завантажую містечко… ${(n / 1048576).toFixed(1)} МБ`;
  }
  return JSON.parse(await new Blob(parts).text());
}
const M = await load().catch(() => fail('Не вдалося завантажити містечко. Оновіть сторінку.'));
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const unpack = s => {
  const q = new Uint16Array(bytes(s).buffer),
    a = new Float32Array(q.length);
  for (let i = 0; i < q.length; i += 3) {
    a[i] = q[i] * 0.02 - 60;
    a[i + 1] = q[i + 2] * 0.002 - 2;
    a[i + 2] = q[i + 1] * 0.02 - 70;
  }
  return a;
};
const lin = Array.from({length: 256}, (_, i) => {
  const c = i / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
// кольори землі ті самі, що на плані
const TO = {
  '9fcb68': 'afc67c',
  '8fcb5c': 'a6c477',
  '86c255': 'a0bf74',
  '7fbd50': '9dbb72',
  b0cc7e: 'bcc592',
  '9ac884': 'a3c493',
  d9c98a: 'd4ca8f',
  bcdc8e: '95ad68',
  e9deb0: 'bdb173',
  '93b56c': '9cba74',
  '767d88': '878c92',
  cfc7b6: 'e6dabd',
  d6c9b2: 'd3c6ad',
  a39d91: 'a89f8f',
  a9c9b4: '9dbb8f'
};
const HUE = {
  s: {},
  v: {afc67c: 'aed270', a6c477: 'a4cf6e', a0bf74: '9fcb6a', '9dbb72': '9ac867', bcc592: 'bccf90', a3c493: '9fcd90', '9cba74': '98c46a'},
  o: {
    afc67c: 'b7bf80',
    a6c477: 'b2b873',
    a0bf74: 'adb36f',
    '9dbb72': 'aaad68',
    bcc592: 'c0c18f',
    a3c493: 'aebd88',
    '9cba74': 'aca25e',
    d4ca8f: 'd8c281',
    '95ad68': 'a39858'
  },
  z: {
    afc67c: 'eef3f6',
    a6c477: 'eaf0f3',
    a0bf74: 'e8eef2',
    '9dbb72': 'e6edf1',
    bcc592: 'e2e8e9',
    a3c493: 'e1ece9',
    '9cba74': 'e8eef2',
    d4ca8f: 'efeadc',
    '95ad68': 'c5d2d9',
    bdb173: 'd8d2bd',
    '8b8c89': '8d959d',
    '878c92': '8b949c',
    e6dabd: 'd8e0e6',
    d3c6ad: 'dae2e7',
    a89f8f: 'c2ccd3',
    '9dbb8f': 'dfe8ec',
    '35b4dc': 'bdd2dc',
    d9cfba: 'dfe6ea',
    f1ead8: 'eef2f4',
    dccfb8: 'e2e8ec',
    c9bd9c: 'dde3e6'
  }
};
const recol = b => {
  const m = {},
    H = HUE[SE];
  for (const k in TO) m[parseInt(k, 16)] = parseInt(H[TO[k]] || TO[k], 16);
  for (const k in H) {
    const v = parseInt(k, 16);
    if (m[v] == null) m[v] = parseInt(H[k], 16);
  }
  for (let i = 0; i < b.length; i += 3) {
    const v = m[(b[i] << 16) | (b[i + 1] << 8) | b[i + 2]];
    if (v != null) {
      b[i] = v >> 16;
      b[i + 1] = (v >> 8) & 255;
      b[i + 2] = v & 255;
    }
  }
  return b;
};
const paint = (s, f) => {
  const b = f ? f(bytes(s)) : bytes(s),
    a = new Float32Array(b.length * 3);
  for (let i = 0; i < b.length; i += 3) for (let k = 0; k < 9; k++) a[i * 3 + k] = lin[b[i + (k % 3)]];
  return a;
};
const geo = (pos, col) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};
// сезон приходить від загальної карти: v весна, s літо, o осінь, z зима
const mon = new Date().getMonth();
let SE = ['z', 'z', 'v', 'v', 'v', 's', 's', 's', 'o', 'o', 'o', 'z'][mon];
const snowU = {value: 0},
  snowy = (m, lo = 0.35, hi = 0.75, amt = 0.92, both = 0) => {
    const old = m.onBeforeCompile;
    m.onBeforeCompile = (s, q) => {
      old?.call(m, s, q);
      s.uniforms.snow = snowU;
      s.vertexShader =
        'varying float vUp;\n' +
        s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvUp=objectNormal.y;');
      s.fragmentShader =
        'varying float vUp;uniform float snow;\n' +
        s.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `float sn=snow*smoothstep(${lo.toFixed(2)},${hi.toFixed(2)},${both ? 'abs(vUp)' : 'vUp'})*${amt.toFixed(2)}${both ? '*mix(.6,1.,smoothstep(.024,.034,dot(diffuseColor.rgb,vec3(.33))))' : ''};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.91,.96),sn);\n#include <emissivemap_fragment>`
        );
    };
    return m;
  };
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- сцена
const canvas = $('c');
let ren;
try {
  ren = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
} catch (e) {
  fail('Цей браузер не показує 3D. Спробуйте відкрити сторінку в Chrome або Safari.');
}
ren.shadowMap.enabled = true;
ren.shadowMap.type = THREE.PCFSoftShadowMap;
ren.shadowMap.autoUpdate = false;
ren.toneMapping = THREE.NoToneMapping;
let dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.75 : 2);
ren.setPixelRatio(dpr);
const scene = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(36, 1, 3, 6000);
scene.background = new THREE.Color();
scene.fog = new THREE.Fog(0, 1600, 5200);
const hemi = new THREE.HemisphereLight(),
  sun = new THREE.DirectionalLight();
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.35;
sun.shadow.bias = -0.0004;
scene.add(hemi, sun, sun.target);
const add = (g, m, cast, recv) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = !!cast;
  o.receiveShadow = !!recv;
  scene.add(o);
  return o;
};
const lam = o => new THREE.MeshLambertMaterial(o);
// живописна поверхня: м'які плями й дрібні мазки за світовими координатами
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const grainy = m => {
  m.onBeforeCompile = s => {
    s.vertexShader =
      'varying vec2 vW;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader =
      'varying vec2 vW;\n' +
      NOISE +
      '\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 {float px=fwidth(vW.x)+fwidth(vW.y);float a=vn(vW*.05)*.6+vn(vW*.17+9.)*.4;float b=vn(vW*vec2(1.9,1.1))*(1.-smoothstep(.4,1.6,px));float gr=smoothstep(.0,.09,diffuseColor.g-max(diffuseColor.r*.92,diffuseColor.b));
 diffuseColor.rgb*=1.+(a-.5)*mix(.08,.22,gr)+(b-.4)*mix(.05,.17,gr);diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.94,1.,.92),vec3(1.03,1.01,.95),a),gr);
 float wd=diffuseColor.r-diffuseColor.b,wm=smoothstep(.07,.11,wd)*(1.-smoothstep(.3,.34,wd))*step(diffuseColor.g,diffuseColor.r)*(1.-gr);
 vec2 q=vW/.62;q.x+=mod(floor(q.y),2.)*.5;float f=fwidth(q.x)+fwidth(q.y),nr=1.-smoothstep(.3,.8,f);vec2 d=abs(fract(q-.5)-.5);
 diffuseColor.rgb*=1.-wm*nr*((1.-smoothstep(.04,.04+f,min(d.x,d.y)))*.22-(h21(floor(q))-.5)*.12);}`
      );
  };
  return m;
};

// ---------- діорама: товста плита землі
{
  const s = new THREE.Shape(),
    x0 = -48,
    x1 = 1212,
    z0 = -62,
    z1 = 462,
    r = 46;
  s.moveTo(x0 + r, z0);
  s.lineTo(x1 - r, z0);
  s.quadraticCurveTo(x1, z0, x1, z0 + r);
  s.lineTo(x1, z1 - r);
  s.quadraticCurveTo(x1, z1, x1 - r, z1);
  s.lineTo(x0 + r, z1);
  s.quadraticCurveTo(x0, z1, x0, z1 - r);
  s.lineTo(x0, z0 + r);
  s.quadraticCurveTo(x0, z0, x0 + r, z0);
  const slab = (d, y, c, t) => {
    const g = new THREE.ExtrudeGeometry(s, {depth: d, bevelEnabled: false, curveSegments: 10});
    g.rotateX(Math.PI / 2);
    g.translate(0, y, 0);
    return add(g, t ? grainy(lam({color: c})) : lam({color: c}), 0, 1);
  };
  window.lawn = slab(3, -0.02, '#c0cc95', 1);
  slab(16, -3, '#a8764c');
  slab(8, -19, '#7f5638');
  // поле за містечком
  const p = [],
    c = [];
  const col = [new THREE.Color('#d9cb88'), new THREE.Color('#cfbf79')];
  for (let i = 0; i < 34; i++) {
    const x = 520 + i * 10.6,
      a = [x, -46],
      b = [x + 10.6, -46],
      q = [x + 10.6, Math.min(150, 60 + i * 3.2 + 3.2)],
      d = [x, Math.min(150, 60 + i * 3.2)];
    for (const t of [a, d, q, a, q, b]) {
      p.push(t[0], 0.01, t[1]);
      const k = col[i % 2];
      c.push(k.r, k.g, k.b);
    }
  }
  window.field = add(geo(new Float32Array(p), new Float32Array(c)), lam({vertexColors: true}), 0, 1);
}
// земля: дороги, ділянки, доріжки; шари малюються по черзі
const ground = add(
  geo(
    unpack(M.ground[0]).map((v, i) => (i % 3 == 1 ? 0.03 : v)),
    paint(M.ground[1], recol)
  ),
  grainy(lam({vertexColors: true, depthWrite: false, side: THREE.DoubleSide})),
  0,
  1
);
ground.geometry.setAttribute(
  'normal',
  new THREE.BufferAttribute(
    new Float32Array(ground.geometry.attributes.position.count * 3).map((_, i) => (i % 3 == 1 ? 1 : 0)),
    3
  )
);
ground.material.side = THREE.DoubleSide;
ground.renderOrder = 1;
{
  const ix = ground.geometry.attributes.position.array;
  for (let i = 0; i < ix.length; i += 9) {
    const ax = ix[i + 3] - ix[i],
      az = ix[i + 5] - ix[i + 2],
      bx = ix[i + 6] - ix[i],
      bz = ix[i + 8] - ix[i + 2];
    if (az * bx - ax * bz < 0)
      for (let k = 0; k < 3; k++) {
        const t = ix[i + 3 + k];
        ix[i + 3 + k] = ix[i + 6 + k];
        ix[i + 6 + k] = t;
      }
  }
}

// ---------- будинки й усе, що збудоване
const buildM = lam({vertexColors: true, side: THREE.DoubleSide}),
  buildG = geo(unpack(M.build[0]), paint(M.build[1]));
{
  // для кожного трикутника даху рахуємо координати вздовж схилу й гребеня, щоб лягла черепиця
  const RF = new Set(
      '5d7079 465863 6b7d84 526269 536068 3e4a52 7a868a 5f6b70 c9705a a9543f 66737c 4a555d 5d6972 434e56 6d7a84 5b6771 4d5861 5f6c75 535f67 56616a 465058 4b555d'.split(
        ' '
      )
    ),
    SM = new Set('5b656d 444d54 5e6870 454e55 59636b 434c53'.split(' ')),
    b = bytes(M.build[1]),
    P = buildG.attributes.position.array,
    N = buildG.attributes.normal.array,
    R = new Float32Array(P.length);
  for (let i = 0; i < b.length; i += 3) {
    const h = ((b[i] << 16) | (b[i + 1] << 8) | b[i + 2]).toString(16).padStart(6, '0'),
      k = RF.has(h) ? 1 : SM.has(h) ? 2 : 0,
      o = i * 3,
      nx = N[o],
      ny = Math.abs(N[o + 1]),
      nz = N[o + 2],
      l = Math.hypot(nx, nz);
    if (!k || l < 0.12 || ny < 0.2) continue;
    for (let v = 0; v < 3; v++) {
      const q = o + v * 3;
      R[q] = k;
      R[q + 1] = P[q + 1] / l;
      R[q + 2] = (P[q] * -nz + P[q + 2] * nx) / l;
    }
  }
  buildG.setAttribute('roof', new THREE.BufferAttribute(R, 3));
  buildM.onBeforeCompile = s => {
    s.vertexShader =
      'attribute vec3 roof;varying vec3 vR;varying float vY;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=roof;vY=position.y;');
    s.fragmentShader =
      'varying vec3 vR;varying float vY;\n' +
      NOISE +
      `
 float ln(float x,float w){float f=fwidth(x),d=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+f*1.2,d))*(1.-smoothstep(.25,.7,f));}\n` +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
 if(vR.x>.5){float tile=vR.x<1.5?1.:0.;float c=vR.y/.44,row=floor(c),t=vR.z/.52+mod(row,2.)*.5;float near=1.-smoothstep(.3,.9,fwidth(c));
  float n=h21(vec2(row,floor(t)))-.5;float big=vn(vec2(vR.z*.35,vR.y*.5))-.5;
  float tl=1.+n*.2*near-ln(c,.07)*.42-ln(t,.035)*.2+(fract(c)-.5)*.16*near+big*.16;float sm=1.-ln(vR.z/.62,.06)*.45+ln(vR.z/.62-.13,.03)*.18+big*.14;
  diffuseColor.rgb*=mix(sm,tl,tile);diffuseColor.rgb*=vec3(.96,1.,1.05);}
 else diffuseColor.rgb*=mix(vec3(.80,.80,.84),vec3(1.),smoothstep(-.1,1.7,vY));`
      );
  };
}
snowy(buildM, 0.3, 0.55, 0.94, 1);
const build = add(buildG, buildM, 1, 1);
build.renderOrder = 2;
const winP = unpack(M.win[0]),
  winOn = new Float32Array(winP.length / 3);
{
  const lit = {};
  let prev = -9,
    v = 0;
  M.win[1].forEach((l, i) => {
    if (i % 2 == 0) v = (lit[l] ??= 0.35 + rnd() * 0.5) > rnd() ? 0.75 + rnd() * 0.25 : 0.06;
    winOn[i * 3] = winOn[i * 3 + 1] = winOn[i * 3 + 2] = v;
  });
}
const win = geo(winP);
win.setAttribute('on', new THREE.BufferAttribute(winOn, 1));
const winU = {dusk: {value: 0}},
  winM = lam({color: '#6fa3b8', side: THREE.DoubleSide});
winM.onBeforeCompile = s => {
  s.uniforms.dusk = winU.dusk;
  s.vertexShader =
    'attribute float on;varying float vOn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn=on;');
  s.fragmentShader =
    'uniform float dusk;varying float vOn;\n' +
    s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.62,.2)*vOn*dusk*1.15;'
    );
};
add(win, winM, 0, 1).renderOrder = 2;

// ---------- паркани
const tex = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const street = tex(128, 64, (g, w, h) => {
  g.fillStyle = '#39434b';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? '#5a6771' : '#4f5c66';
    g.fillRect(i * 16 + 2, 0, 12, h);
  }
  g.fillStyle = '#2f383f';
  g.fillRect(0, 14, w, 3);
  g.fillRect(0, 46, w, 3);
});
const wood = tex(64, 64, (g, w, h) => {
  for (let i = 0; i < 6; i++) {
    g.fillStyle = ['#a99a84', '#9d8e78', '#b3a58f'][i % 3];
    g.fillRect(0, i * 11, w, 10);
    g.fillStyle = '#786b59';
    g.fillRect(0, i * 11 + 9, w, 2);
  }
  g.fillStyle = '#8a7c68';
  g.fillRect(0, 0, 5, h);
});
const gate = tex(128, 64, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = '#333d44';
  for (let i = 0; i < 8; i++) g.fillRect(i * 16 + 4, 4, 6, 56);
  g.fillRect(0, 4, w, 6);
  g.fillRect(0, 52, w, 6);
});
for (const t of [street, wood, gate]) t.wrapS = THREE.RepeatWrapping;
function walls(list, h, y, rep, mat, cap) {
  const p = [],
    uv = [],
    top = [];
  const T = 0.07;
  for (const [a, b] of list) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      L = Math.hypot(dx, dz);
    if (L < 0.05) continue;
    const nx = (-dz / L) * T,
      nz = (dx / L) * T,
      k = L / rep;
    for (const s of [1, -1]) {
      const A = [a[0] + nx * s, a[1] + nz * s],
        B = [b[0] + nx * s, b[1] + nz * s],
        q = [
          [A, y, 0, 0],
          [B, y, k, 0],
          [B, y + h, k, 1],
          [A, y, 0, 0],
          [B, y + h, k, 1],
          [A, y + h, 0, 1]
        ];
      if (s > 0) q.reverse();
      for (const [c, z, u, v] of q) {
        p.push(c[0], z, c[1]);
        uv.push(u, v);
      }
    }
    if (cap) {
      const Y = y + h,
        c = [
          [a[0] + nx, a[1] + nz],
          [b[0] + nx, b[1] + nz],
          [b[0] - nx, b[1] - nz],
          [a[0] - nx, a[1] - nz]
        ];
      for (const i of [0, 1, 2, 0, 2, 3]) top.push(c[i][0], Y, c[i][1]);
    }
  }
  const g = geo(new Float32Array(p));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
  add(g, mat, 1, 1).renderOrder = 2;
  if (cap) add(geo(new Float32Array(top)), lam({color: cap, side: THREE.DoubleSide}), 0, 1).renderOrder = 2;
}
walls(
  M.fence.filter(f => f[2]),
  1.7,
  0.03,
  2.4,
  lam({map: street}),
  '#66737d'
);
walls(
  M.fence.filter(f => !f[2]),
  1.6,
  0.03,
  2.2,
  lam({map: wood}),
  '#bbae98'
);
walls(
  M.gates.map(g => g[0]),
  1.55,
  0.08,
  2.4,
  lam({map: gate, alphaTest: 0.5, side: THREE.DoubleSide})
);
const inst = (g, m, list, cast = 1) => {
  const o = new THREE.InstancedMesh(g, m, list.length);
  const d = new THREE.Object3D();
  list.forEach((e, i) => {
    d.position.set(e.x, e.y || 0, e.z);
    d.rotation.set(0, e.r || 0, 0);
    d.scale.set(e.sx || 1, e.sy || e.sx || 1, e.sz || e.sx || 1);
    d.updateMatrix();
    o.setMatrixAt(i, d.matrix);
    if (e.c) o.setColorAt(i, e.c);
  });
  o.castShadow = !!cast;
  o.receiveShadow = true;
  o.renderOrder = 2;
  scene.add(o);
  return o;
};
{
  const g = new THREE.BoxGeometry(0.5, 2.1, 0.5);
  g.translate(0, 1.05, 0);
  const c = new THREE.ConeGeometry(0.42, 0.3, 4);
  c.rotateY(Math.PI / 4);
  c.translate(0, 2.25, 0);
  inst(
    mergeGeometries([g.toNonIndexed(), c.toNonIndexed()]),
    lam({color: '#b9b0a0', flatShading: true}),
    M.gates.flatMap(([[a, b]]) => [a, b].map(p => ({x: p[0], z: p[1], r: Math.atan2(a[1] - b[1], b[0] - a[0])})))
  );
}

// ---------- дерева й кущі
const tint = (g, c) => {
  const k = new THREE.Color(c),
    n = g.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    a[i * 3] = k.r;
    a[i * 3 + 1] = k.g;
    a[i * 3 + 2] = k.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
};
const blob = (r, x, y, z, c, sy = 1, d = 1) => {
  let g = new THREE.IcosahedronGeometry(r, d);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const X = p.getX(i),
      Y = p.getY(i),
      Z = p.getZ(i),
      k = 1 + 0.09 * Math.sin(X * 2.3 + Y * 3.1 + Z * 1.7 + x * 5);
    p.setXYZ(i, X * k, Y * k * sy, Z * k);
  }
  g.translate(x, y, z);
  g.computeVertexNormals();
  return tint(g, c);
};
const trunk = (h, r) => {
  const g = new THREE.CylinderGeometry(r * 0.7, r, h, 6).toNonIndexed();
  g.translate(0, h / 2, 0);
  g.computeVertexNormals();
  return tint(g, '#7d5a3d');
};
const cone = (r, h, y, c) => {
  const g = new THREE.ConeGeometry(r, h, 8).toNonIndexed();
  g.translate(0, y, 0);
  g.computeVertexNormals();
  return tint(g, c);
};
const leafM = snowy(lam({vertexColors: true}), 0.3, 0.75, 0.9);
// листя: картки з мазками, повернуті назовні; нормалі як у кулі, тому крона світиться м'яко
const leafT = (() => {
  const mk = (w, h, f) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  return mk(384, 128, g => {
    for (let i = 0; i < 9; i++) {
      const x0 = 320 + (rnd() - 0.5) * 14;
      let x = x0,
        y = 122,
        a = -1.57 + (i - 4) * 0.2;
      g.lineCap = 'round';
      for (let k = 0; k < 4; k++) {
        const X = x + Math.cos(a) * 27,
          Y = y + Math.sin(a) * 27;
        g.strokeStyle = '#8d7461';
        g.lineWidth = 5 - k;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(X, Y);
        g.stroke();
        g.strokeStyle = '#ffffff';
        g.lineWidth = 2 - k * 0.3;
        g.beginPath();
        g.moveTo(x - 1, y - 2);
        g.lineTo(X - 1, Y - 2);
        g.stroke();
        x = X;
        y = Y;
        a += (rnd() - 0.5) * 0.8;
      }
    }
    for (let i = 0; i < 74; i++) {
      const a = rnd() * 6.28,
        m = Math.sqrt(rnd()) * 50,
        x = 64 + Math.cos(a) * m,
        y = 64 + Math.sin(a) * m,
        v = Math.round(178 + rnd() * 77);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.beginPath();
      g.ellipse(x, y, 7 + rnd() * 5, 4 + rnd() * 3, rnd() * 6.3, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 70; i++) {
      const t = i / 70,
        x = 192 + (rnd() - 0.5) * 96 * (1 - t * 0.55),
        y = 16 + t * 92 + rnd() * 8,
        v = Math.round(165 + rnd() * 90);
      g.strokeStyle = `rgb(${v},${v},${v})`;
      g.lineWidth = 4.5;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (x - 192) * 0.16, y + 13);
      g.stroke();
    }
  });
})();
const cardM = snowy(lam({map: leafT, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide}), 0.35, 0.8, 0.62);
{
  const f = cardM.onBeforeCompile;
  cardM.onBeforeCompile = s => {
    f(s);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'
    );
  };
}
const ramp = (p, k) => {
  k = Math.max(0, Math.min(0.999, k)) * (p.length - 1);
  const i = Math.floor(k);
  return new THREE.Color(p[i]).lerp(new THREE.Color(p[i + 1]), k - i);
};
const cards = (L, p, mid, fir) => {
  const P = [],
    N = [],
    U = [],
    C = [],
    v = new THREE.Vector3(),
    n = new THREE.Vector3(),
    a = new THREE.Vector3(),
    b = new THREE.Vector3();
  for (const [x, y, z, s, nx, ny, nz, k] of L) {
    n.set(nx + (rnd() - 0.5) * 0.7, ny + (rnd() - 0.5) * 0.7, nz + (rnd() - 0.5) * 0.7).normalize();
    if (fir == 2) {
      b.set(nx * 0.7, ny + 0.55, nz * 0.7).normalize();
      a.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5)
        .cross(b)
        .normalize();
    } else if (fir) {
      b.set(-nx * 0.75, 0.66, -nz * 0.75).normalize();
      a.crossVectors(b, n.set(nx, 0.6, nz)).normalize();
    } else {
      a.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5)
        .cross(n)
        .normalize();
      b.crossVectors(n, a);
    }
    const c = ramp(p, k),
      q = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1]
      ];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [g, h] = q[i];
      v.set(x + (a.x * g + b.x * h) * s, y + (a.y * g + b.y * h) * s, z + (a.z * g + b.z * h) * s);
      P.push(v.x, v.y, v.z);
      n.set(v.x - mid[0], (v.y - mid[1]) * 1.1 + 1.2, v.z - mid[2]).normalize();
      N.push(n.x, n.y, n.z);
      U.push((g + 1) / 6 + (fir == 2 ? 2 / 3 : fir ? 1 / 3 : 0), (h + 1) / 2);
      C.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  for (const [k, d, w] of [
    ['position', P, 3],
    ['normal', N, 3],
    ['uv', U, 2],
    ['color', C, 3]
  ])
    g.setAttribute(k, new THREE.Float32BufferAttribute(d, w));
  return g;
};
const few = innerWidth < 700 ? 0.75 : 1;
const FR = ['#3f632f', '#638f3c', '#8fb94c', '#b9d76c', '#e0f0a4'],
  WB = ['#a9b08e', '#dcdcc8', '#f6f2e8', '#ffffff', '#ffffff'],
  PB = ['#8c5f70', '#c98d9d', '#e8b5c1', '#f6d3da', '#fff2f4'];
// голе дерево: стовбур, гілки й картки тонких гілочок
const bare = H => {
  const parts = [trunk(H * 0.55, 0.5)],
    L = [];
  for (let i = 0; i < 9; i++) {
    const t = i * 2.4 + rnd(),
      y = H * (0.34 + i * 0.026),
      up = 0.55 + i * 0.06,
      l = H * (0.42 - i * 0.014),
      d = new THREE.Vector3(Math.cos(t) * (1 - up * 0.55), up, Math.sin(t) * (1 - up * 0.55)).normalize(),
      g = new THREE.CylinderGeometry(0.07, 0.22, l, 4).toNonIndexed();
    g.translate(0, l / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
    g.translate(0, y, 0);
    g.computeVertexNormals();
    parts.push(tint(g, '#6b5747'));
    for (const k of [0.55, 0.85, 1.05])
      for (let q = 0; q < 2; q++)
        L.push([
          d.x * l * k + (rnd() - 0.5) * 1.2,
          y + d.y * l * k + (rnd() - 0.5) * 0.8,
          d.z * l * k + (rnd() - 0.5) * 1.2,
          1.25 + rnd() * 0.5,
          d.x,
          d.y,
          d.z,
          0.9
        ]);
  }
  return {core: mergeGeometries(parts), leaf: cards(L, ['#ffffff', '#ffffff'], [0, H * 0.4, 0], 2)};
};
const round = (B, p) => {
  const L = [],
    top = Math.max(...B.map(b => b[1] + b[3])),
    bot = Math.min(...B.map(b => b[1] - b[3]));
  for (const [x, y, z, q] of B) {
    const n = Math.round(q * q * 1.75 * few);
    for (let i = 0; i < n; i++) {
      const h = 1 - (2 * (i + 0.5)) / n,
        t = i * 2.4 + rnd(),
        m = Math.sqrt(1 - h * h),
        d = [Math.cos(t) * m, h, Math.sin(t) * m],
        Y = y + d[1] * q * 0.88;
      L.push([
        x + d[0] * q * 0.9,
        Y,
        z + d[2] * q * 0.9,
        1.05 + rnd() * 0.5 + (few < 1 ? 0.15 : 0),
        ...d,
        0.18 + (0.52 * (Y - bot)) / (top - bot) + h * 0.16 + (rnd() - 0.5) * 0.3
      ]);
    }
  }
  return {
    core: mergeGeometries([trunk(5.5, 0.55), ...B.map(([x, y, z, q]) => blob(q * 0.84, x, y, z, ramp(p, 0.16).getStyle(), 0.95, 0))]),
    leaf: cards(L, p, [0, (top + bot) / 2 - 1, 0])
  };
};
const PAL = {
  t1: ['#24462f', '#3b6640', '#5d8a4b', '#86ab58', '#b3c972'],
  t2: ['#435c2a', '#647f36', '#8ba34a', '#b0be60', '#d6d988'],
  fir: ['#163a35', '#245248', '#38705e', '#578c74', '#86ac8c'],
  mo: ['#84401a', '#b2601f', '#d8842f', '#eca94c', '#f9cf80'],
  my: ['#8a6518', '#b88c22', '#d9b03a', '#eccd5c', '#f9e798'],
  mr: ['#622620', '#8f382d', '#b5503e', '#d07458', '#e9a480']
};
const SH = {
  a: [
    [0, 7.4, 0, 3.1],
    [2.5, 7.2, 0.9, 2.3],
    [-2.4, 7.4, 1.1, 2.4],
    [0.3, 7.6, -2.5, 2.4],
    [1.3, 10, -0.6, 2.6],
    [-1.4, 10.1, 0.7, 2.5],
    [0.1, 12, 0.2, 2]
  ],
  b: [
    [0, 7, 0, 2.6],
    [1.6, 7.8, 1, 2.1],
    [-1.6, 8, -0.8, 2.2],
    [0.6, 10.4, -0.8, 2.4],
    [-0.7, 10.9, 0.8, 2.3],
    [0.1, 13.1, 0, 1.8]
  ]
};
const firT = p => {
  const L = [];
  for (let y = 2.2; y < 14.4; y += 1.02) {
    const w = 4 * (1 - (y - 1.6) / 13.6) + 0.25,
      n = Math.max(4, Math.round(w * 4.2 * few));
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 6.283 + y * 1.7 + rnd() * 0.3,
        d = [Math.cos(t), 0, Math.sin(t)];
      L.push([d[0] * w * 0.72, y + rnd() * 0.3, d[2] * w * 0.72, 0.95 + w * 0.17, ...d, 0.34 + y * 0.026 + (rnd() - 0.5) * 0.34]);
    }
  }
  const dark = ramp(p, 0.12).getStyle();
  return {
    core: mergeGeometries([trunk(3, 0.5), cone(3.3, 6.6, 5.2, dark), cone(2.5, 5.4, 8.8, dark), cone(1.5, 4.4, 12.2, dark)]),
    leaf: cards(L, p, [0, 3, 0], 1)
  };
};
const kinds = {};
let grove = [];
// літо без рудих дерев, навесні цвіт, восени жовтіє частина, взимку голі гілки
function plant() {
  seed = 4242;
  for (const o of grove) {
    scene.remove(o);
    o.geometry.dispose();
    o.dispose();
  }
  grove = [];
  const a = SH.a,
    b = SH.b,
    T = {
      s: {t1: [a, PAL.t1], t2: [b, PAL.t2], mo: [a, PAL.t1], mr: [b, PAL.t2], my: [a, PAL.t2]},
      v: {t1: [a, FR], t1x: [a, WB], t2: [b, FR], mo: [a, PB], mr: [b, PB], my: [a, WB]},
      o: {t1: [a, PAL.t2], t1x: [a, PAL.mo], t2: [b, PAL.my], t2x: [b, PAL.t2], mo: [a, PAL.mo], mr: [b, PAL.mr], my: [a, PAL.my]}
    }[SE];
  const made =
    SE == 'z'
      ? {t1: bare(12), t2: bare(13.5), mo: bare(11), mr: bare(12), my: bare(11.5)}
      : Object.fromEntries(Object.entries(T).map(([k, [s, p]]) => [k, round(s, p)]));
  made.fir = firT(PAL.fir);
  for (const k in kinds) delete kinds[k];
  Object.assign(kinds, made);
  for (const k in made) {
    const L = M.trees
      .filter(t => {
        const odd = Math.round(t[0] * 7) % 2,
          x = t[3] + 'x';
        return (odd && made[x] ? x : t[3]) == k;
      })
      .map(t => {
        const s = t[2] * (0.92 + rnd() * 0.16),
          q = 0.88 + rnd() * 0.24;
        return {
          x: t[0],
          z: t[1],
          r: rnd() * 6.3,
          sx: s,
          sy: s * (0.92 + rnd() * 0.2),
          c: new THREE.Color(q * (0.96 + rnd() * 0.1), q, q * 0.98)
        };
      });
    if (!L.length) continue;
    grove.push(inst(made[k].core, leafM, L), inst(made[k].leaf, cardM, L));
  }
}
plant();
{
  const by = {};
  for (const [u, v, t, z = 1] of M.shrubs) (by[t] ??= []).push({x: u, z: v, r: rnd() * 6, sx: z});
  const S = {
    b: mergeGeometries([blob(0.8, 0, 1, 0, '#7d3a2f'), blob(0.55, 0.3, 1.5, 0.1, '#a05a43')]),
    j: mergeGeometries([blob(1.3, 0, 0.4, 0, '#2f7a55', 0.5), blob(0.8, 0.7, 0.6, 0.4, '#4c9666', 0.5)]),
    c: cone(0.8, 3.2, 1.6, '#4e8f73'),
    s: mergeGeometries([blob(1.1, 0, 0.8, 0, '#4f7a3e', 1, 2), blob(0.7, -0.4, 1.3, 0.2, '#7ea052', 1, 2)]),
    g: mergeGeometries([blob(0.9, 0, 0.6, 0, '#7f9f55'), blob(0.7, 0.1, 1.2, 0, '#d0b4a4')]),
    p: mergeGeometries([blob(0.9, 0, 0.6, 0, '#6a9a52'), blob(0.75, 0, 1.15, 0, '#b456b4')]),
    y: blob(1, 0, 0.8, 0, '#ecc23a'),
    v: mergeGeometries([blob(1, 0, 0.8, 0, '#7d9b4e', 1, 2), blob(0.8, 0.6, 1, 0.4, '#b0c578', 1, 2)])
  };
  for (const k in by) inst(S[k] || S.v, leafM, by[k]);
  // листя на кущах
  const BP = {
    v: ['#4d6b34', '#7d9b4a', '#a9c06a', '#dfe6b0'],
    b: ['#4b211d', '#73352c', '#9b5341', '#c07d60'],
    j: ['#1d4836', '#2f6b4c', '#4a8a62', '#76ab80'],
    c: ['#27514a', '#3f7565', '#669a83', '#93bda2'],
    s: ['#33542a', '#4f7a3a', '#77a04f', '#a5c472'],
    g: ['#6e7a4f', '#9b9a72', '#c0ac92', '#dccbb9'],
    p: ['#5a2a63', '#8a3d92', '#b264b6', '#d99ad6'],
    y: ['#94700f', '#c79b1f', '#e6c33d', '#f7e07f']
  };
  for (const k in by) {
    const tall = k == 'c',
      L = [];
    for (let i = 0; i < 9; i++) {
      const h = 1 - (2 * (i + 0.5)) / 9,
        t = i * 2.4,
        m = Math.sqrt(1 - h * h),
        d = [Math.cos(t) * m, Math.max(h, -0.2), Math.sin(t) * m];
      L.push([
        d[0] * (tall ? 0.55 : 0.85),
        (tall ? 1.7 : 0.95) + d[1] * (tall ? 1.3 : 0.6),
        d[2] * (tall ? 0.55 : 0.85),
        0.5 + rnd() * 0.2,
        ...d,
        0.35 + h * 0.3 + (rnd() - 0.5) * 0.3
      ]);
    }
    inst(cards(L, BP[k] || BP.v, [0, 0.6, 0], tall ? 1 : 0), cardM, by[k]);
  }
}
// живоплоти: листя поверх зелених брусків
{
  const HP = ['#27502f', '#3b7038', '#5a9244', '#84b356', '#b6d47a'],
    L = [];
  for (let i = 0; i < 14; i++) {
    const top = i % 3 == 0,
      s = i % 2 ? 1 : -1,
      y = top ? 2.3 : 0.35 + rnd() * 1.75;
    L.push([
      top ? (rnd() - 0.5) * 0.7 : s * 0.47,
      y,
      (rnd() - 0.5) * 1.05,
      0.5 + rnd() * 0.2,
      top ? 0 : s,
      top ? 1 : 0.25,
      0,
      0.28 + y * 0.22 + (rnd() - 0.5) * 0.25
    ]);
  }
  const g = cards(L, HP, [0, 1, 0]),
    R = M.roads[0][1],
    ax = u => {
      const i = R.findIndex(c => c[0] > u),
        a = R[i - 1],
        b = R[i];
      return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]);
    },
    H = [];
  for (const [u, v, w, d] of [
    [200.8, 369.5, 0.9, 40.5],
    [237.2, 394, 0.9, 16],
    [184, 402, 0.8, 8.5],
    [219.9, 404, 0.8, 6.5],
    ...[181.8, 186.2, 216.9, 221.6, 252.6, 257.3].map((a, i) => [i % 2 ? a + 0.2 : a - 1.1, 369, 0.9, 8])
  ]) {
    const n = Math.ceil(Math.max(w, d));
    for (let i = 0; i < n; i++)
      H.push(w > d ? {x: u + (w * (i + 0.5)) / n, z: v + d / 2, r: Math.PI / 2} : {x: u + w / 2, z: v + (d * (i + 0.5)) / n, r: 0});
  }
  for (let u = 494.5; u < 682; u++) H.push({x: u, z: ax(u) + 4.5, r: Math.PI / 2, sy: 0.45});
  inst(g, cardM, H);
}

// ---------- в'їзна арка, тент, ліхтарі
{
  const A = [50.2, 364.4],
    B = [56.6, 370.6],
    m = [53.4, 367.5],
    L = Math.hypot(B[0] - A[0], B[1] - A[1]),
    r = Math.atan2(A[1] - B[1], B[0] - A[0]),
    g = new THREE.Group(),
    dark = lam({color: '#2b3236'}),
    box = (w, h, d, x, y) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), dark);
      o.position.set(x, y, 0);
      o.castShadow = true;
      g.add(o);
    };
  box(L * 1.2 + 0.3, 2, 1, 0, 5.95);
  box(1.1, 5.2, 1, -L / 2 - 0.35, 2.6);
  box(1.1, 5.2, 1, L / 2 + 0.35, 2.6);
  const t = tex(1024, 192, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#fff';
    c.font = '800 100px "Golos Text",Arial,sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('ЗЕЛЕНИЙ БУЛЬВАР', w / 2, h / 2, w * 0.94);
  });
  for (const s of [1, -1]) {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.12, 1.9), new THREE.MeshBasicMaterial({map: t, transparent: true}));
    o.position.set(0, 5.95, s * 0.53);
    if (s < 0) o.rotation.y = Math.PI;
    o.renderOrder = 3;
    g.add(o);
  }
  g.position.set(m[0], 0, m[1]);
  g.rotation.y = r;
  scene.add(g);
  const s = [
    [724, 325],
    [735, 324.4],
    [735.5, 335.6],
    [724.5, 335.8]
  ];
  add(
    geo(new Float32Array([0, 1, 2, 0, 2, 3].flatMap(i => [s[i][0], 5.1 - (i % 2) * 0.7, s[i][1]]))),
    lam({color: '#ecd3a4', side: THREE.DoubleSide}),
    1,
    1
  );
}
const glowT = tex(128, 128, (g, w) => {
  const q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, 'rgba(255,205,120,.95)');
  q.addColorStop(0.35, 'rgba(255,180,85,.35)');
  q.addColorStop(1, 'rgba(255,160,60,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, w, w);
});
const glow = new THREE.MeshBasicMaterial({map: glowT, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false});
{
  const g = new THREE.PlaneGeometry(1, 1);
  g.rotateX(-Math.PI / 2);
  const L = M.lamps.map(([u, v, d]) => ({x: u, z: v + d * 2, y: 0.12, sx: 17}));
  const R = M.roads[0][1];
  // уздовж бульвару далі теж є світло від ліхтарів, місця умовні
  for (let u = 290; u < 1060; u += 38) {
    const i = R.findIndex(c => c[0] > u),
      a = R[i - 1],
      b = R[i],
      v = a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]);
    L.push({x: u, z: v + 5.4, y: 0.12, sx: 20});
  }
  const o = inst(g, glow, L, 0);
  o.receiveShadow = false;
  o.renderOrder = 4;
  const bulb = new THREE.SphereGeometry(0.28, 8, 6);
  window.bulbs = new THREE.MeshBasicMaterial({color: '#fff3d0'});
  inst(
    bulb,
    window.bulbs,
    M.lamps.map(([u, v, d]) => ({x: u, z: v + d * 2, y: 5.15})),
    0
  );
}

// ---------- назви вулиць на асфальті та черги на землі
const flatText = (s, x, z, len, r, c, op, h = 1) => {
  const f = '800 96px "Golos Text",Arial,sans-serif',
    m = document.createElement('canvas').getContext('2d');
  m.font = f;
  const w = Math.ceil(m.measureText(s).width) + 20,
    t = tex(w, 120, g => {
      g.font = f;
      g.fillStyle = c;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(s, w / 2, 64);
    }),
    p = new THREE.PlaneGeometry(len, (len * 120) / w);
  p.rotateX(-Math.PI / 2);
  p.rotateY(r);
  p.translate(x, 0.09, z);
  const o = new THREE.Mesh(p, new THREE.MeshBasicMaterial({map: t, transparent: true, opacity: op, depthWrite: false}));
  o.renderOrder = 3;
  scene.add(o);
  return o;
};
const words = [];
await Promise.race([document.fonts.load('800 96px "Golos Text"', 'Зелений'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
for (const [s, a, b] of M.streets) {
  let r = -Math.atan2(b[1] - a[1], b[0] - a[0]);
  words.push(flatText(s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, s.length * 2.35, r, '#ffffff', 0.92));
}
words.push(
  flatText('1–4 черги', 700, 170, 92, 0, '#4c6a38', 0.75),
  flatText('5 черга', 885, 60, 70, 0, '#4c6a38', 0.75),
  flatText('6 черга', 1140, 120, 62, 0, '#4c6a38', 0.75)
);

// ---------- номери
const lots = M.lots,
  lab = [],
  cellW = 128,
  cellH = 64;
lots.forEach((l, i) => {
  if (l.n || l.s) lab.push({i, s: l.n || l.s, c: l.c, y: l.n ? (l.z ? l.z + 2.6 : 3) : 8, b: l.k});
});
const cols = 16,
  rows = Math.ceil(lab.length / cols),
  scale = innerWidth < 700 ? 1 : 1;
const atlas = tex(cols * cellW, rows * cellH, g => {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  lab.forEach((q, k) => {
    const x = (k % cols) * cellW,
      y = Math.floor(k / cols) * cellH;
    let f = 38;
    g.font = `800 ${f}px "Golos Text",Arial,sans-serif`;
    let w = g.measureText(q.s).width;
    if (w > 104) {
      f = Math.floor((f * 104) / w);
      g.font = `800 ${f}px "Golos Text",Arial,sans-serif`;
      w = g.measureText(q.s).width;
    }
    q.w = w + 22;
    const pl = lots[q.i].s && !lots[q.i].n;
    g.fillStyle = '#8c9a80';
    g.beginPath();
    g.roundRect(x + 64 - q.w / 2, y + 8, q.w, 48, 17);
    g.fill();
    g.fillStyle = pl ? {О: '#1f4d3b', П: '#a8322c', Ц: '#2d6480'}[q.s[0]] || '#a4502a' : '#fffdf6';
    g.beginPath();
    g.roundRect(x + 66 - q.w / 2, y + 10, q.w - 4, 44, 15);
    g.fill();
    g.fillStyle = pl ? '#fff' : '#1b322a';
    g.fillText(q.s, x + 64, y + 34);
  });
});
{
  const c = [],
    o = [],
    uv = [],
    id = [],
    ix = [];
  lab.forEach((q, k) => {
    const u = (k % cols) / cols,
      v = 1 - Math.floor(k / cols) / rows;
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ]) {
      c.push(q.c[0], q.y, q.c[1]);
      o.push(a, b);
      uv.push(u + (a + 1) / 2 / cols, v - (1 - b) / 2 / rows);
      id.push(q.i);
    }
    const n = k * 4;
    ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute('off', new THREE.Float32BufferAttribute(o, 2));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('id', new THREE.Float32BufferAttribute(id, 1));
  g.setIndex(ix);
  window.labM = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {map: {value: atlas}, px: {value: 1}, asp: {value: 1}, sel: {value: -1}, dim: {value: 1}},
    vertexShader: `attribute vec2 off;attribute float id;uniform float px,asp,sel;varying vec2 vUv;varying float vA,vS;
 void main(){vUv=uv;vS=abs(id-sel)<.5?1.:0.;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);float h=clamp(5.2*px/p.w,0.,vS>.5?26.:19.);if(vS>.5)h=max(h,17.);vA=smoothstep(3.4,5.5,h);p.xy+=off*vec2(h*2.*asp,h)/px*p.w*1.05;p.z-=.0006*p.w;gl_Position=p;}`,
    fragmentShader: `uniform sampler2D map;uniform float dim;varying vec2 vUv;varying float vA,vS;void main(){vec4 c=texture2D(map,vUv);if(c.a*vA<.05)discard;vec3 k=c.rgb;if(vS>.5)k=mix(vec3(.88,.2,.45),vec3(1.),1.-smoothstep(.3,.7,c.r));gl_FragColor=vec4(k*mix(1.,dim,1.-vS),c.a*vA);}`
  });
  const o3 = new THREE.Mesh(g, window.labM);
  o3.frustumCulled = false;
  o3.renderOrder = 9;
  scene.add(o3);
}
const labM = window.labM;
atlas.colorSpace = THREE.NoColorSpace;
atlas.needsUpdate = true;

// ---------- машинки на бульварі
const cars = [];
{
  const P = M.roads[0][1].map(p => new THREE.Vector2(...p)),
    seg = [0];
  P.forEach((p, i) => i && seg.push(seg[i - 1] + p.distanceTo(P[i - 1])));
  const len = seg.at(-1);
  const at = (s, side) => {
    s = ((s % len) + len) % len;
    let i = seg.findIndex(x => x > s);
    if (i < 1) i = seg.length - 1;
    const k = (s - seg[i - 1]) / (seg[i] - seg[i - 1]),
      a = P[i - 1],
      b = P[i],
      d = b.clone().sub(a).normalize();
    return [a.x + (b.x - a.x) * k - d.y * side, a.y + (b.y - a.y) * k + d.x * side, Math.atan2(-d.y, d.x)];
  };
  ['#e8574a', '#f4c542', '#4f9fd0', '#f7f3ea'].forEach((c, i) => {
    const b = (w, h, d, y, x, m) => tint(new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y, 0), m);
    const g = mergeGeometries([
      b(4.2, 0.9, 1.9, 0.85, 0, c),
      b(2.3, 0.8, 1.7, 1.65, -0.2, '#33434d'),
      b(2.1, 0.12, 1.6, 2.1, -0.2, c),
      ...[
        [1.3, 0.85],
        [1.3, -0.85],
        [-1.3, 0.85],
        [-1.3, -0.85]
      ].map(([x, z]) =>
        tint(
          new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10)
            .rotateX(Math.PI / 2)
            .toNonIndexed()
            .translate(x, 0.42, z),
          '#22282c'
        )
      ),
      b(0.1, 0.25, 0.4, 0.95, 2.12, '#fff2c0').translate(0, 0, 0.6),
      b(0.1, 0.25, 0.4, 0.95, 2.12, '#fff2c0').translate(0, 0, -0.6)
    ]);
    const o = add(g, leafM, 1, 1);
    o.renderOrder = 2;
    const h = new THREE.Mesh(new THREE.PlaneGeometry(12, 7).rotateX(-Math.PI / 2), glow);
    h.position.set(6.5, 0.14, 0);
    h.renderOrder = 4;
    o.add(h);
    cars.push({o, s: i * 290 + 60, v: i % 2 ? -6.4 : 6.8, side: i % 2 ? -1.6 : 1.6});
  });
  window.moveCars = dt => {
    for (const c of cars) {
      c.s += c.v * dt;
      const [x, z, r] = at(c.s, c.side);
      c.o.position.set(x, 0.05, z);
      c.o.rotation.y = r + (c.v < 0 ? Math.PI : 0);
    }
  };
  moveCars(0);
}

// ---------- камера
const ctl = new OrbitControls(cam, canvas);
Object.assign(ctl, {
  enableDamping: true,
  dampingFactor: 0.09,
  maxPolarAngle: 1.42,
  minPolarAngle: 0.12,
  minDistance: 16,
  maxDistance: 2700,
  screenSpacePanning: false,
  zoomToCursor: true,
  rotateSpeed: 0.7
});
ctl.touches = {ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN};
const place = (t, dist, az, pol) => ({
  t: new THREE.Vector3(...t),
  p: new THREE.Vector3(t[0] + dist * Math.sin(pol) * Math.sin(az), t[1] + dist * Math.cos(pol), t[2] + dist * Math.sin(pol) * Math.cos(az))
});
let trip = null;
const go = (q, ms = 1400) => {
  if (calm || !ms) {
    cam.position.copy(q.p);
    ctl.target.copy(q.t);
    trip = null;
    return;
  }
  trip = {a: {t: ctl.target.clone(), p: cam.position.clone()}, b: q, s: performance.now(), ms};
};
const tall = () => innerHeight > innerWidth * 1.05;
const whole = () => {
  const t = new THREE.Vector3(582, 0, 202),
    a = tall() ? -Math.PI / 2 : 0,
    pol = tall() ? 0.6 : 0.78,
    P = [
      [-48, 0, -62],
      [1212, 0, -62],
      [1212, 0, 462],
      [-48, 0, 462]
    ].map(p => new THREE.Vector3(...p)),
    c = cam.clone();
  let d = 500;
  for (; d < 2600; d += 20) {
    const q = place(t.toArray(), d, a, pol);
    c.position.copy(q.p);
    c.lookAt(q.t);
    c.updateMatrixWorld();
    if (
      P.every(p => {
        const v = p.clone().project(c);
        return Math.abs(v.x) < 0.97 && v.y > -0.9 && v.y < 0.84;
      })
    )
      return q;
  }
  return place(t.toArray(), d, a, pol);
};
const home = () => (tall() ? place([140, 0, 345], 185, -1.75, 0.98) : place([170, 0, 340], 210, -0.75, 1));
const az = () => Math.atan2(cam.position.x - ctl.target.x, cam.position.z - ctl.target.z);

// ---------- день і вечір
const sky = {
  day: {bg: '#ece8cf', hs: '#f1f1ff', hg: '#ecdcae', hi: 1.78, sc: '#ffe2ad', si: 2.45, dir: [-0.8, 0.66, 0.52]},
  eve: {bg: '#46507f', hs: '#8b93d6', hg: '#4c4a5c', hi: 1.05, sc: '#ff9d62', si: 1.05, dir: [-0.95, 0.42, 0.35]}
};
let mood = 0,
  want = 0;
const cA = new THREE.Color(),
  mix = (o, a, b, k) => o.set(a).lerp(cA.set(b), k),
  dir = new THREE.Vector3();
const AIR = {
  s: {},
  v: {bg: '#dfeedd', hs: '#eef4ff', hg: '#dfe6bb'},
  o: {bg: '#ece2c8', hs: '#f4efe6', hg: '#e2cfa0', sc: '#ffe2ac'},
  z: {bg: '#dde7ee', hs: '#eaf1ff', hg: '#d6e0ea', hi: 1.75, sc: '#fff3e4', si: 1.75, dir: [-0.7, 0.72, 0.55]}
};
function light() {
  const a = {...sky.day, ...AIR[SE]},
    b = sky.eve,
    k = mood;
  mix(scene.background, a.bg, b.bg, k);
  scene.fog.color.copy(scene.background);
  mix(hemi.color, a.hs, b.hs, k);
  mix(hemi.groundColor, a.hg, b.hg, k);
  hemi.intensity = a.hi + (b.hi - a.hi) * k;
  mix(sun.color, a.sc, b.sc, k);
  sun.intensity = a.si + (b.si - a.si) * k;
  dir.set(...a.dir.map((v, i) => v + (b.dir[i] - v) * k)).normalize();
  winU.dusk.value = k;
  glow.opacity = k * 0.85;
  labM.uniforms.dim.value = 1 - k * 0.12;
  for (const w of words) w.material.color.setScalar(1 - k * 0.35);
  shad = null;
}
let shad = null;
function shadows() {
  const d = cam.position.distanceTo(ctl.target),
    r = Math.max(45, Math.min(680, d * 0.62)),
    t = ctl.target;
  if (shad && Math.abs(shad.r / r - 1) < 0.22 && Math.hypot(shad.x - t.x, shad.z - t.z) < r * 0.16) return;
  shad = {r, x: t.x, z: t.z};
  const f = 1.35,
    c = sun.shadow.camera;
  c.left = c.bottom = -r * f;
  c.right = c.top = r * f;
  c.near = 1;
  c.far = r * 5 + 300;
  c.updateProjectionMatrix();
  sun.target.position.set(t.x, 0, t.z);
  sun.position.copy(sun.target.position).addScaledVector(dir, r * 2.4 + 120);
  sun.shadow.normalBias = 0.16 + r * 0.0022;
  sun.shadow.bias = -0.0012;
  ren.shadowMap.needsUpdate = true;
}

// ---------- снігопад навколо камери
const flakes = (() => {
  const n = innerWidth < 700 ? 500 : 900,
    p = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) p[i] = rnd();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {t: {value: 0}, c: {value: new THREE.Vector3()}, r: {value: 60}, px: {value: 1}},
    vertexShader: `uniform float t,r,px;uniform vec3 c;varying float a;void main(){vec3 q=position;q.y-=t*(.05+.03*fract(position.x*17.));q.x+=sin(t*.5+position.z*20.)*.012;q=(fract(q-c/r)-.5)*r+c;vec4 v=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(px*(.10+.10*position.z)*r/45./-v.z,1.5,9.);a=.85*smoothstep(0.,r*.12,-v.z);}`,
    fragmentShader: `varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(1.,1.,1.,a*(1.-smoothstep(.2,.5,d)));}`
  });
  const o = new THREE.Points(g, m);
  o.frustumCulled = false;
  o.renderOrder = 8;
  o.visible = false;
  scene.add(o);
  return o;
})();
// ---------- мітки сусідів із загальної карти
const pins = new THREE.Group();
scene.add(pins);
const pinT = new Map();
function setPins(L) {
  pins.clear();
  for (const m of L) {
    if (!pinT.has(m.a)) {
      const t = new THREE.Texture(),
        im = new Image();
      t.colorSpace = THREE.SRGBColorSpace;
      im.onload = () => {
        t.image = im;
        t.needsUpdate = true;
      };
      im.src = m.a;
      pinT.set(m.a, t);
    }
    const o = new THREE.Sprite(new THREE.SpriteMaterial({map: pinT.get(m.a), sizeAttenuation: false, depthTest: false, transparent: true}));
    const k = innerWidth < 700 ? 0.036 : 0.045;
    o.scale.set(k * 0.96, k, 1);
    o.center.set(0.5, m.pin ? 0 : -0.35);
    o.position.set(m.u, m.y || 0, m.v);
    o.renderOrder = 10;
    pins.add(o);
  }
}
function setSeason(s) {
  if (s == SE && setSeason.done) return;
  const same = s == SE;
  SE = s;
  setSeason.done = 1;
  snowU.value = s == 'z' ? 1 : 0;
  const g = ground.geometry;
  g.attributes.color.array.set(paint(M.ground[1], recol));
  {
    const p0 = g.attributes.position.array,
      c = g.attributes.color.array;
  }
  g.attributes.color.needsUpdate = true;
  window.lawn.material.color.set({s: '#c0cc95', v: '#bdd58c', o: '#c6cc97', z: '#e3eaee'}[s]);
  window.field.material.color.set({s: '#ffffff', v: '#c4dc9c', o: '#e6d2a8', z: '#ffffff'}[s]);
  window.field.visible = s != 'z';
  if (!same) plant();
  flakes.visible = s == 'z' && !calm;
  light();
}
// ---------- вибір ділянки
const pick = new THREE.Group();
scene.add(pick);
const pinkM = new THREE.MeshBasicMaterial({color: '#e0457b', depthWrite: false, transparent: true}),
  pinkF = new THREE.MeshBasicMaterial({color: '#e0457b', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide});
const inside = (x, z, q) => {
  let r = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++)
    if (q[i][1] > z != q[j][1] > z && x < ((q[j][0] - q[i][0]) * (z - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) r = !r;
  return r;
};
let sel = -1,
  own = {};
try {
  own = JSON.parse(localStorage.getItem('zb-own') || '{}');
} catch (e) {}
function mark(i) {
  sel = i;
  labM.uniforms.sel.value = i;
  pick.clear();
  if (i < 0) return;
  const p = lots[i].p,
    s = new THREE.Shape(p.map(c => new THREE.Vector2(c[0], -c[1]))),
    g = new THREE.ShapeGeometry(s);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0.16, 0);
  const f = new THREE.Mesh(g, pinkF);
  f.renderOrder = 5;
  pick.add(f);
  p.forEach((a, k) => {
    const b = p[(k + 1) % p.length],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      m = new THREE.Mesh(new THREE.BoxGeometry(L + 0.6, 0.3, 0.6), pinkM);
    m.position.set((a[0] + b[0]) / 2, 2, (a[1] + b[1]) / 2);
    m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    m.renderOrder = 5;
    pick.add(m);
  });
}
const key = l => l.ph + l.n;
fetch('houses.json', {cache: 'no-cache'})
  .then(r => (r.ok ? r.json() : {}))
  .then(d => {
    if (!d || typeof d != 'object') return;
    const PJ = [
        'Ф’южн',
        'Люкс',
        'Прага',
        'Варшава',
        'Мюнхен',
        'Барселона',
        'Женева',
        'Кембридж',
        'Мілан',
        'Монако',
        'Амстердам',
        'Лісабон',
        'Престиж',
        'Тріумф',
        'Елегант',
        'Релакс',
        'Брайт',
        'Оскар',
        'Індивідуальний проєкт',
        'Мала Прага',
        'Марсель',
        'Сонячний',
        'Форвард',
        'Ніцца',
        'Лакі',
        'Грецький',
        'Спарк',
        'Котедж 90',
        'Котедж 116',
        'Котедж 120',
        'Котедж 160',
        'Котедж 200',
        'Арго'
      ],
      ST = ['вул. Зелений бульвар', 'вул. Приозерна', 'пров. Приозерний', 'вул. Подільська', ''];
    for (const l of lots) {
      const h = l.n && !l.s && d[{a: 'a', 5: 'b', 6: 'c'}[l.ph] + l.n.split('·')[0]];
      if (!h) continue;
      const no = h.no ? String(h.no) : '',
        pr = PJ[h.pr];
      if (no) l.a = [no];
      l.d =
        (no ? 'Адреса: ' + (ST[h.st] ? ST[h.st] + ', ' : '') + no + '. ' : '') +
        (pr ? l.d.replace(/(Одноповерховий, с|С)хожий на проєкт «[^»]+»\. /, '') : l.d).replace(no ? /^Адреса: [^.]*\. / : /^$/, '') +
        (pr ? ' Проєкт «' + pr + '», за даними власника.' : '');
    }
    if (typeof sel != 'undefined' && sel >= 0 && !$('card').hidden) card(sel);
  })
  .catch(() => {});
function card(i, extra = '') {
  const l = lots[i];
  $('t').textContent = l.t;
  $('d').textContent = l.d + extra;
  const o = l.n && own[key(l)];
  $('own').hidden = !o || typeof o != 'string';
  if (typeof o == 'string') $('own').textContent = `Ваша підказка: ${o}. Поки її видно лише на цьому пристрої.`;
  $('add').hidden = !l.n;
  $('add').textContent = inMap ? 'Дані, свято чи проблема' : l.a.length ? 'Виправити номер будинку' : 'Додати номер будинку';
  $('form').hidden = true;
  $('card').hidden = false;
  $('hint').style.opacity = 0;
}
function show(i, move, extra) {
  mark(i);
  card(i, extra);
  if (move) {
    const l = lots[i],
      r = Math.max(...l.p.map(c => Math.hypot(c[0] - l.c[0], c[1] - l.c[1])));
    const d = (tall() ? 120 : 80) + r * 1.2,
      a = az(),
      k = tall() ? -d * 0.2 : 0;
    go(place([l.c[0] - Math.sin(a) * k, 2, l.c[1] - Math.cos(a) * k], d, a, 0.86));
  }
}
const close = () => {
  mark(-1);
  $('card').hidden = true;
};
$('x').onclick = close;
{
  let d = null;
  const ray = new THREE.Raycaster(),
    pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
    v = new THREE.Vector3();
  canvas.addEventListener('pointerdown', e => {
    stop();
    trip = null;
    d = d ? {no: 1} : {x: e.clientX, y: e.clientY, t: e.timeStamp};
  });
  addEventListener('pointercancel', () => (d = null));
  canvas.addEventListener('pointerup', e => {
    const q = d;
    d = null;
    if (!q || q.no || Math.hypot(e.clientX - q.x, e.clientY - q.y) > 8 || e.timeStamp - q.t > 500) return;
    ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), cam);
    const h = ray.intersectObject(build)[0],
      p = h ? h.point : ray.ray.intersectPlane(pl, v);
    if (!p) return;
    let i = lots.findIndex(l => l.n && inside(p.x, p.z, l.p));
    if (i < 0) i = lots.findIndex(l => inside(p.x, p.z, l.p));
    i < 0 ? close() : show(i);
  });
}
$('f').onsubmit = e => {
  e.preventDefault();
  const raw = $('q').value.trim().toUpperCase().replace(/A/g, 'А'),
    q = (raw.match(/\d+/) || [''])[0];
  if (!q) return;
  stop();
  const LT = (raw
      .replace(/B/g, 'В')
      .replace(/E/g, 'Е')
      .match(/\d\s*[-–]?\s*([АБВГДЕ])/) || [])[1],
    byA = !!LT,
    k = byA ? q + LT : q,
    idx = f => lots.map((l, i) => (f(l) ? i : -1)).filter(i => i >= 0),
    A = idx(l => l.a.includes(k)),
    m = [...new Set([...A.filter(i => lots[i].a.length == 1), ...(byA ? [] : idx(l => l.n.split('·').includes(q))), ...A])];
  $('q').blur();
  if (m.length)
    show(
      m[(m.indexOf(sel) + 1) % m.length],
      1,
      m.length > 1
        ? byA
          ? ' На цих воротах кілька будинків: натисніть «Знайти» ще раз.'
          : ` Є ще збіги за номером ${q}: натисніть «Знайти» ще раз.`
        : ''
    );
  else {
    mark(-1);
    $('t').textContent = (byA ? 'Адресу ' : '№ ') + k + ' не знайдено';
    $('d').textContent = byA ? 'На карті поки є лише адреси, прочитані з табличок.' : 'На генпланах такого номера немає.';
    $('own').hidden = $('add').hidden = $('form').hidden = true;
    $('card').hidden = false;
  }
};

// ---------- номер будинку від сусідів
$('add').onclick = () => {
  if (inMap) {
    stop();
    parent.postMessage({zb: 'mode', m: 'iso', sel}, '*');
    return;
  }
  $('form').hidden = false;
  $('add').hidden = true;
  $('msg').textContent = 'Скопіюйте повідомлення й надішліть у чат сусідів. Після перевірки номер з’явиться на карті у всіх.';
  $('no').value = '';
  $('no').focus();
};
$('form').onsubmit = async e => {
  e.preventDefault();
  const n = $('no').value.trim().toUpperCase().replace(/A/g, 'А');
  if (!/\d/.test(n)) {
    $('msg').textContent = 'Впишіть номер, наприклад 12 або 12А.';
    $('no').focus();
    return;
  }
  const l = lots[sel],
    ad = `${$('st').value}, ${n}`,
    line = `Карта, ${l.t.toLowerCase()}: ${ad}`;
  own[key(l)] = ad;
  try {
    localStorage.setItem('zb-own', JSON.stringify(own));
  } catch (e) {}
  let ok = true;
  try {
    await navigator.clipboard.writeText(line);
  } catch (e) {
    ok = false;
  }
  $('msg').textContent = ok ? `Скопійовано: «${line}». Вставте в чат сусідів.` : `Скопіюйте вручну й надішліть у чат: ${line}`;
  $('own').hidden = false;
  $('own').textContent = `Ваша підказка: ${ad}. Поки її видно лише на цьому пристрої.`;
};

// ---------- кнопки, політ
const zoom = k => {
  stop();
  const v = cam.position.clone().sub(ctl.target);
  v.setLength(Math.max(ctl.minDistance, Math.min(ctl.maxDistance, v.length() * k)));
  go({t: ctl.target.clone(), p: ctl.target.clone().add(v)}, 350);
};
if (inMap) {
  $('prob').hidden = false;
  $('prob').onclick = () => {
    stop();
    parent.postMessage({zb: 'mode', m: 'iso', sel: -1}, '*');
  };
}
$('in').onclick = () => zoom(0.62);
$('out').onclick = () => zoom(1.6);
$('all').onclick = () => {
  stop();
  close();
  go(whole(), 1600);
};
$('night').onclick = () => {
  want = want ? 0 : 1;
  $('night').textContent = want ? 'День' : 'Вечір';
  $('night').setAttribute('aria-pressed', !!want);
  if (calm) {
    mood = want;
    light();
  }
};
let fly = null;
const route = new THREE.CatmullRomCurve3(
  [
    [14, 17, 410],
    ...M.roads[0][1].filter(p => p[0] > 44 && p[0] < 930).map(([u, v], i) => [u, i < 4 ? 4.2 : 10 + 3 * Math.sin(u / 90), v]),
    [985, 24, 306],
    [1045, 38, 270],
    [1062, 44, 200],
    [1050, 42, 95],
    [985, 60, 40],
    [860, 80, 120],
    [640, 85, 220],
    [420, 75, 215],
    [240, 60, 240],
    [120, 40, 320]
  ].map(p => new THREE.Vector3(...p))
);
function stop() {
  if (!fly) return;
  fly = null;
  ctl.enabled = true;
  $('fly').textContent = 'Політ';
  $('fly').setAttribute('aria-pressed', false);
}
$('fly').onclick = () => {
  if (fly) {
    stop();
    return;
  }
  close();
  $('hint').style.opacity = 0;
  trip = null;
  fly = {s: performance.now(), from: cam.position.clone(), t0: ctl.target.clone()};
  ctl.enabled = false;
  $('fly').textContent = 'Стоп';
  $('fly').setAttribute('aria-pressed', true);
};

// ---------- цикл
function size() {
  const w = innerWidth,
    h = innerHeight;
  ren.setSize(w, h, false);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  labM.uniforms.px.value = (h / 2) * cam.projectionMatrix.elements[5];
  labM.uniforms.asp.value = 1;
  labM.uniforms.px.value = h * 0.5;
  labM.uniforms.asp.value = h / w;
}
addEventListener('resize', size);
const ease = k => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
  tmp = new THREE.Vector3();
let last = 0,
  slow = 0,
  frames = 0,
  off = false;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || off) return;
  const dt = Math.min(0.1, (now - last) / 1000);
  if (now - last < 15) return;
  last = now;
  if (!calm) moveCars(dt);
  if (mood != want) {
    mood = Math.max(0, Math.min(1, mood + (Math.sign(want - mood) * dt) / 1.3));
    light();
  }
  if (fly) {
    const T = Math.max(0, now - fly.s) / 70000,
      k = Math.min(1, Math.max(0, now - fly.s) / 2500);
    if (T >= 1) stop();
    else {
      route.getPointAt(T, tmp);
      cam.position.lerpVectors(fly.from, tmp, ease(k));
      route.getPointAt(Math.min(1, T + 0.05), tmp);
      tmp.y = Math.max(1, tmp.y * 0.4);
      ctl.target.lerpVectors(fly.t0, tmp, ease(k));
      cam.lookAt(ctl.target);
    }
  } else {
    if (trip) {
      const k = Math.max(0, Math.min(1, (now - trip.s) / trip.ms)),
        q = ease(k);
      ctl.target.lerpVectors(trip.a.t, trip.b.t, q);
      cam.position.lerpVectors(trip.a.p, trip.b.p, q);
      if (k == 1) trip = null;
    }
    const t = ctl.target;
    t.x = Math.max(-20, Math.min(1190, t.x));
    t.z = Math.max(-40, Math.min(440, t.z));
    t.y = Math.max(0, Math.min(20, t.y));
    ctl.update();
  }
  if (flakes.visible) {
    const u = flakes.material.uniforms;
    u.t.value = now / 1000;
    u.c.value.copy(cam.position);
    u.r.value = Math.max(50, Math.min(420, cam.position.distanceTo(ctl.target) * 1.3));
    u.px.value = ren.domElement.height * 1.5;
  }
  shadows();
  ren.render(scene, cam);
  // якщо телефон не встигає, зменшуємо чіткість
  if (++frames > 20) {
    slow = slow * 0.95 + dt * 0.05;
    if (slow > 0.042 && dpr > 1 && frames % 50 == 0) {
      dpr = Math.max(1, dpr - 0.25);
      ren.setPixelRatio(dpr);
      size();
    }
  }
}
// у складі загальної карти: перемикач виглядів і спільна вибрана ділянка
if (inMap) {
  $('modes').hidden = false;
  for (const b of document.querySelectorAll('#modes [data-m]'))
    b.onclick = () => {
      stop();
      parent.postMessage({zb: 'mode', m: b.dataset.m, sel}, '*');
    };
  addEventListener('message', e => {
    if (e.source !== parent || !e.data) return;
    if (e.data.zb == 'off') off = true;
    if (e.data.zb == 'look' && HUE[e.data.s]) {
      if (e.data.e != null && !!e.data.e != !!want) $('night').click();
      setSeason(e.data.s);
      if (Array.isArray(e.data.marks))
        setPins(e.data.marks.filter(m => Number.isFinite(m.u) && Number.isFinite(m.v) && String(m.a).startsWith('data:image/svg+xml,')));
    }
    if (e.data.zb == 'on') {
      off = false;
      last = performance.now();
      size();
      const s = e.data.sel;
      if (s >= 0 && s != sel && lots[s]) setTimeout(() => show(s, 1), 60);
      else if (s < 0 && sel >= 0) close();
    }
  });
}
size();
setSeason(SE);
{
  const w = whole(),
    h = home();
  if (calm) {
    go(h, 0);
  } else {
    cam.position.copy(w.p);
    ctl.target.copy(w.t);
    setTimeout(() => {
      if (sel < 0 && !fly) go(h, 2600);
    }, 500);
  }
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({
  sel,
  want,
  p: cam.position.toArray(),
  t: ctl.target.toArray(),
  q: $('q').value,
  st: $('st').selectedIndex,
  no: $('no').value,
  f: !$('form').hidden
}));
hot?.ready?.(d => {
  if (!d?.p) return;
  setTimeout(() => {
    trip = null;
    cam.position.fromArray(d.p);
    ctl.target.fromArray(d.t);
    if (d.want) $('night').click();
    $('q').value = d.q || '';
    if (d.sel >= 0) {
      show(d.sel);
      if (d.f) {
        $('add').click();
        $('st').selectedIndex = d.st;
        $('no').value = d.no;
      }
    }
  }, 600);
});
requestAnimationFrame(t => {
  last = t;
  frame(t + 20);
  $('load').style.opacity = 0;
  setTimeout(() => $('load').remove(), 700);
  if (inMap) parent.postMessage({zb: 'ready'}, '*');
  setTimeout(() => ($('hint').style.opacity = 0), 9000);
});
window.T3 = {
  setSeason,
  setPins,
  THREE,
  M,
  kinds,
  mergeGeometries,
  unpack,
  paint,
  cam,
  ctl,
  go,
  place,
  whole,
  home,
  light,
  ren,
  scene,
  set: m => {
    mood = want = m;
    light();
  },
  stopTrip: () => (trip = null),
  info: () => ren.info.render
};
