// види позначок і малюнки
// ---------- що може статися: назва, колір, малюнок, підказка, скільки днів тримати
const RED = '#c22f27',
  BLUE = '#2a6fa3',
  AMB = '#b86a14',
  GRN = '#3c7550',
  VIO = '#6d4a8c';
var PT = {
  fire: [
    'Пожежа',
    RED,
    'M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-6 1-10z',
    'Спершу телефонуйте 101 або 112, а вже потім пишіть у чат.',
    1
  ],
  gas: [
    'Запах газу',
    RED,
    'M4 9h10a3 3 0 1 0-3-3M4 13h14a3 3 0 1 1-3 3M4 17h6',
    'Вийдіть надвір, не вмикайте світло й телефонуйте 104 або 112.',
    1
  ],
  item: [
    'Підозрілий предмет',
    RED,
    'M12 4l9 16H3zM12 10v4.5M12 17v.2',
    'Не торкайтеся, відійдіть якомога далі й телефонуйте 101, 102 або 112.',
    2
  ],
  help: [
    'Потрібна допомога',
    RED,
    'M12 20S4 15 4 9.5a4 4 0 0 1 8-1.5a4 4 0 0 1 8 1.5C20 15 12 20 12 20z',
    'Якщо є загроза життю, спершу телефонуйте 103 або 112.',
    1
  ],
  flood: [
    'Затоплення',
    BLUE,
    'M3 8c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M3 18c3-3 6 3 9 0s6 3 9 0',
    'Якщо вода біля електрики, вимкніть світло на щитку.',
    5
  ],
  water: ['Немає води', BLUE, 'M12 4c4 5 5 7 5 10a5 5 0 0 1-10 0c0-3 1-5 5-10zM4 4l16 16', '', 3],
  power: ['Немає світла', AMB, 'M13 3L6 13h5l-1 8 8-11h-6z', '', 3],
  wires: [
    'Обірваний дріт',
    RED,
    'M3 7c6 0 6 5 9 5M21 17c-6 0-6-5-9-5M12 5v3M12 16v3M7 15l-2 2M17 9l2-2',
    'Не підходьте ближче ніж на 8 метрів і телефонуйте 112.',
    3
  ],
  sewer: ['Каналізація', BLUE, 'M4 8h16M6 8v11h12V8M10 12v4M14 12v4', '', 7],
  net: ['Немає інтернету', VIO, 'M4 10a12 12 0 0 1 16 0M7 14a7 7 0 0 1 10 0M12 18v.2', '', 3],
  lamp: ['Не світить ліхтар', AMB, 'M8 20h8M12 20V10M6 10a6 5 0 0 1 12 0z', '', 21],
  road: ['Яма на дорозі', AMB, 'M3 9h5l2 6h4l2-6h5', '', 30],
  ice: ['Ожеледь, сніг', BLUE, 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9', '', 4],
  tree: ['Повалене дерево', GRN, 'M12 21v-5M12 3l6 7h-3l4 6H5l4-6H6z', '', 7],
  gate: ['Ворота, шлагбаум', AMB, 'M5 21V7M5 11h16M10 11v3M15 11v3', '', 7],
  car: ['Заважає авто', VIO, 'M4 16v-4l2-5h12l2 5v4zM7 19v-3M17 19v-3M4 12h16', '', 1],
  trash: ['Сміття', GRN, 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', '', 7],
  work: ['Ремонтні роботи', AMB, 'M4 20l8-8M13 4a5 5 0 0 0 7 7l-4 4-7-7z', '', 14],
  dog: ['Собака без нагляду', AMB, 'M12 12c3 0 5 3 5 5s-2 2-5 2-5 0-5-2 2-5 5-5zM6 10v.2M10 6v.2M14 6v.2M18 10v.2', '', 2],
  lost: ['Загубилась тварина', VIO, 'M10 4a6 6 0 1 1 0 12a6 6 0 0 1 0-12M15 15l5 5', '', 14],
  found: ['Знахідка', GRN, 'M5 9h14v11H5zM5 13h14M9 9V6a3 3 0 0 1 6 0v3', '', 14],
  other: ['Інше', VIO, 'M12 5v8M12 18v.2', '', 7]
};
try {
  const d = JSON.parse(localStorage.getItem('zb-marks') || '{}');
  if (d.h) DB.h = d.h;
  if (Array.isArray(d.p)) DB.p = d.p.filter(m => PT[m.k]);
} catch (e) {}
const GROUPS = [
  ['Негайно', ['fire', 'gas', 'wires', 'item', 'help']],
  ['Мережі', ['power', 'water', 'flood', 'sewer', 'net', 'lamp']],
  ['Дорога й двір', ['car', 'gate', 'ice', 'road', 'tree', 'trash', 'work']],
  ['Сусідські справи', ['dog', 'lost', 'found', 'other']]
];
// малюнки: центр 0,0
const pinArt = k =>
  `<path d="M0 11C-3 6-8.5 3-8.5-2.5a8.5 8.5 0 0 1 17 0C8.5 3 3 6 0 11z" fill="${PT[k][1]}" stroke="#fff" stroke-width="1.3"/><path d="${PT[k][2]}" transform="translate(-6 -8.7) scale(.5)" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`;
const EVART = {
  helovin:
    '<path d="M-.5-6c0-2 .5-3.2 2.2-3.6l.7 1.4C1.3-7.7 1.2-7 1.3-6z" fill="#5d7a35"/><ellipse cx="-4.2" cy=".6" rx="4.3" ry="6" fill="#d9691d"/><ellipse cx="4.2" cy=".6" rx="4.3" ry="6" fill="#cf5f17"/><ellipse cy=".6" rx="4.4" ry="6.5" fill="#ef8427"/><path d="M-5-.4l1.7-2.8L-1.4-.4zM5-.4L3.3-3.2 1.4-.4zM-5.4 2.2l1.7.9 1.2-1 1.3 1.2L0 2.2l1.2 1.1 1.3-1.2 1.2 1 1.7-.9C4.6 5 2.6 6 0 6s-4.6-1-5.4-3.8z" fill="#4a1f08"/>',
  mykolai:
    '<path d="M-6.5 7.5C-8.5 3-6-1.5-3-3.5h6C6-1.5 8.5 3 6.5 7.5 3 8.8-3 8.8-6.5 7.5z" fill="#b8322c"/><path d="M-5 6.3C-6.3 3-4.5-.5-2.3-2.5" fill="none" stroke="#e0685c" stroke-width="1.3" stroke-linecap="round"/><path d="M-3.6-3.5C-5-6-4-7.5-2.6-7c.8.3 1.3 0 2.6-.8C1.3-7 1.8-6.7 2.6-7 4-7.5 5-6 3.6-3.5z" fill="#d1453c"/><path d="M-4-3.4h8" stroke="#f0c04a" stroke-width="1.9" stroke-linecap="round"/><path d="M0 0l1 2.1 2.3.3-1.7 1.6.4 2.3L0 5.2l-2 1.1.4-2.3L-3.3 2.4l2.3-.3z" fill="#f0c04a"/>',
  rizdvo:
    '<circle r="6" fill="none" stroke="#235a3d" stroke-width="4.6"/><circle r="6" fill="none" stroke="#3f8558" stroke-width="3.6" stroke-dasharray="1.7 1.2"/><circle r="6.9" fill="none" stroke="#6bab74" stroke-width="1" stroke-dasharray="1 2.6"/>' +
    [
      [-5.6, -2.5],
      [-1.8, -6],
      [3.4, -5.1],
      [6, -0.4],
      [-5.4, 3.3]
    ]
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.15" fill="#d5322b"/>`)
      .join('') +
    '<path d="M0 6L-4.6 3.6V8.6zM0 6L4.6 3.6V8.6z" fill="#c9302a"/><path d="M-.5 6.5L-2.2 10.2M.5 6.5L2.2 10.2" stroke="#c9302a" stroke-width="1.6" stroke-linecap="round"/><circle cy="6" r="1.5" fill="#e85a4d"/>'
};
const pic = (s, z = 24) => `<svg viewBox="-11.5 -12 23 24" width="${z}" height="${z}" aria-hidden="true">${s}</svg>`;
