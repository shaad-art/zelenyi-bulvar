/**
 * Зелений бульвар: спільні дані карти.
 * Таблиця зберігає позначки проблем, святкові будинки й правки від сусідів.
 * Термінові позначки йдуть у Телеграм.
 *
 * Налаштування (один раз):
 * 1. Налаштування проєкту → Властивості скрипта → додати TG_TOKEN (токен бота від @BotFather).
 * 2. Написати боту /start у Телеграмі.
 * 3. Запустити функцію setup. Вона запам'ятає чат і надішле пробне повідомлення.
 * 4. Розгорнути → Нове розгортання → Вебзастосунок, доступ: «Усі».
 */
const SITE = 'https://shaad-art.github.io/zelenyi-bulvar/';
const TZ = 'Europe/Kiev';
const NAMES = {fire: 'Пожежа', gas: 'Запах газу', item: 'Підозрілий предмет', help: 'Потрібна допомога', flood: 'Затоплення', water: 'Немає води', power: 'Немає світла', wires: 'Обірваний дріт', sewer: 'Каналізація', net: 'Немає інтернету', lamp: 'Не світить ліхтар', road: 'Яма на дорозі', ice: 'Ожеледь, сніг', tree: 'Повалене дерево', gate: 'Ворота, шлагбаум', car: 'Заважає авто', trash: 'Сміття', work: 'Ремонтні роботи', dog: 'Собака без нагляду', lost: 'Загубилась тварина', found: 'Знахідка', other: 'Інше'};
// види позначок; позначка висить, доки хтось не натисне «Вже вирішено»
const KINDS = {fire: 1, gas: 1, item: 1, help: 1, flood: 1, water: 1, power: 1, wires: 1, sewer: 1, net: 1, lamp: 1, road: 1, ice: 1, tree: 1, gate: 1, car: 1, trash: 1, work: 1, dog: 1, lost: 1, found: 1, other: 1};
// про що пишемо в Телеграм і що радимо
const URGENT = {fire: 'Телефонуйте 101 або 112.', gas: 'Вийдіть надвір, не вмикайте світло, телефонуйте 104 або 112.', wires: 'Не підходьте ближче ніж на 8 метрів, телефонуйте 112.', item: 'Не торкайтеся, відійдіть, телефонуйте 101, 102 або 112.', help: 'Якщо є загроза життю, телефонуйте 103 або 112.'};
const EVENTS = ['helovin', 'mykolai', 'rizdvo'];
const STREETS = ['вул. Зелений бульвар', 'вул. Приозерна', 'пров. Приозерний', 'вул. Подільська', 'інша вулиця'];
const PROJS = ['Ф’южн','Люкс','Прага','Варшава','Мюнхен','Барселона','Женева','Кембридж','Мілан','Монако','Амстердам','Лісабон','Престиж','Тріумф','Елегант','Релакс','Брайт','Оскар','Індивідуальний проєкт','Мала Прага','Марсель','Сонячний','Форвард','Ніцца','Лакі','Грецький','Спарк','Котедж 90','Котедж 116','Котедж 120','Котедж 160','Котедж 200','Арго'];
const KEY = /^[abc]\d{1,3}$/;
const TOKEN = /^[a-z0-9]{8,24}$/;
const HEAD = {
  'Позначки': ['Коли', 'Що', 'u', 'v', 'Стан', 'Де', 'Назва', 'Коментар', 'Ключ'],
  'Свята': ['Коли', 'Свято', 'Ділянка'],
  'Будинки': ['Коли', 'Ділянка', 'Де', 'Вулиця', 'Номер', 'Проєкт', 'st', 'pr']
};

function sheet_(name) {
  const ss = SpreadsheetApp.getActive();
  let s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.appendRow(HEAD[name]); s.setFrozenRows(1); }
  // таблиця зі старішої версії: дописуємо нові заголовки
  for (let i = s.getLastColumn(); i < HEAD[name].length; i++) s.getRange(1, i + 1).setValue(HEAD[name][i]);
  return s;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function num_(x, a, b) { return typeof x == 'number' && isFinite(x) && x >= a && x <= b; }
// коментар: до 140 знаків, без посилань і службових символів
function note_(x) {
  if (typeof x != 'string') return '';
  const c = x.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
  return /https?:|www\.|t\.me|:\/\//i.test(c) ? '' : c;
}
// апостроф не дає таблиці прийняти текст за формулу
function cell_(c) { return c ? "'" + c : ''; }
function plot_(key, near) { return (near ? 'біля ділянки № ' : 'ділянка № ') + key.slice(1) + {a: '', b: ', 5-та черга', c: ', 6-та черга'}[key[0]]; }
// не більше max дій за sec секунд на всіх разом: захист від спаму
function limit_(name, max, sec) {
  // лічильник обнуляється кожні sec секунд, навіть коли пишуть безперервно
  const c = CacheService.getScriptCache(), key = name + ':' + Math.floor(Date.now() / 1000 / sec), n = Number(c.get(key) || 0);
  if (n >= max) return false;
  c.put(key, String(n + 1), sec);
  return true;
}

function list_() {
  const c = CacheService.getScriptCache(), hit = c.get('list');
  if (hit) return JSON.parse(hit);
  const p = [], h = {};
  const M = sheet_('Позначки').getDataRange().getValues();
  for (let i = 1; i < M.length; i++) {
    const k = M[i][1], t = new Date(M[i][0]).getTime();
    if (M[i][4] || !KINDS[k] || !(t > 0)) continue;
    const o = {k: k, u: Number(M[i][2]), v: Number(M[i][3]), at: t}, c = note_(String(M[i][7] == null ? '' : M[i][7]));
    if (c) o.c = c;
    p.push(o);
  }
  const P = sheet_('Свята').getDataRange().getValues();
  for (let i = 1; i < P.length; i++) {
    const ev = P[i][1], key = String(P[i][2]);
    if (EVENTS.indexOf(ev) >= 0 && KEY.test(key)) (h[ev] = h[ev] || []).push(key);
  }
  const o = {ok: 1, ver: 3, p: p.slice(-300), h: h};
  // понад 100 КБ кеш не бере: тоді просто віддаємо без нього
  try { c.put('list', JSON.stringify(o), 20); } catch (x) {}
  return o;
}

function doGet() { return out_(list_()); }

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (x) { return out_({ok: 0}); }
  if (!d || typeof d != 'object' || !limit_(d.a == 'home' ? 'home' : 'writes', 300, 600)) return out_({ok: 0});
  const lock = LockService.getScriptLock();
  try { lock.waitLock(8000); } catch (x) { return out_({ok: 0}); }
  try {
    const cache = CacheService.getScriptCache();
    if (d.a == 'mark' && KINDS[d.k] && num_(d.u, -100, 1300) && num_(d.v, -100, 600)) {
      const u = Math.round(d.u), v = Math.round(d.v), key = KEY.test(d.key) ? d.key : '';
      const place = key ? plot_(key, !d.in) : 'за межами ділянок';
      sheet_('Позначки').appendRow([new Date(), d.k, u, v, '', place, NAMES[d.k], cell_(note_(d.c)), TOKEN.test(d.t) ? d.t : '']);
      cache.remove('list');
      const tg = URGENT[d.k] ? alert_(d.k, u, v, place, note_(d.c)) : false;
      return out_({ok: 1, tg: tg});
    }
    // коментар дописує лише той, хто поставив позначку: у нього є ключ
    if (d.a == 'note' && KINDS[d.k] && TOKEN.test(d.t)) {
      const s = sheet_('Позначки'), M = s.getDataRange().getValues(), c = note_(d.c);
      if (!c) return out_({ok: 0});
      for (let i = M.length - 1; i >= 1; i--) if (M[i][8] === d.t && M[i][1] == d.k && !M[i][4]) {
        s.getRange(i + 1, 8).setValue(cell_(c));
        cache.remove('list');
        const tg = URGENT[d.k] ? alert_(d.k, Number(M[i][2]), Number(M[i][3]), M[i][5], c) : false;
        return out_({ok: 1, tg: tg});
      }
      return out_({ok: 0});
    }
    if (d.a == 'solve' && KINDS[d.k] && num_(d.u, -100, 1300) && num_(d.v, -100, 600)) {
      const s = sheet_('Позначки'), M = s.getDataRange().getValues();
      let n = 0;
      for (let i = 1; i < M.length; i++) {
        if (!M[i][4] && M[i][1] == d.k && Math.hypot(M[i][2] - d.u, M[i][3] - d.v) < 4) { s.getRange(i + 1, 5).setValue('вирішено'); n++; }
      }
      cache.remove('list');
      return out_({ok: 1, n: n});
    }
    if (d.a == 'party' && EVENTS.indexOf(d.ev) >= 0 && KEY.test(d.key)) {
      const s = sheet_('Свята'), P = s.getDataRange().getValues();
      for (let i = P.length - 1; i >= 1; i--) if (P[i][1] == d.ev && P[i][2] == d.key) s.deleteRow(i + 1);
      if (d.on) s.appendRow([new Date(), d.ev, d.key]);
      cache.remove('list');
      return out_({ok: 1});
    }
    if (d.a == 'home' && KEY.test(d.key)) {
      const st = [0, 1, 2, 3, 4].indexOf(d.st) >= 0 ? d.st : 0;
      const no = typeof d.no == 'string' && /^\d{1,3}[АБВГДЕ]?$/.test(d.no) ? d.no : '';
      // проєкт, якого тут ще немає, теж приймаємо: карту оновлюють раніше за цей скрипт
      const pr = num_(d.pr, 0, 99) && d.pr % 1 == 0 ? d.pr : '';
      if (!no && pr === '') return out_({ok: 0});
      // повторне натискання тієї самої кнопки другого рядка не додає
      const B = sheet_('Будинки').getDataRange().getValues();
      for (let i = B.length - 1; i > 0; i--) if (B[i][1] == d.key) {
        if (String(B[i][4]) == no && String(B[i][7]) == String(pr) && (!no || Number(B[i][6]) == st)) return out_({ok: 1});
        break;
      }
      sheet_('Будинки').appendRow([new Date(), d.key, plot_(d.key), no ? STREETS[st] : '', no, pr === '' ? '' : PROJS[pr] || 'проєкт № ' + pr, no ? st : '', pr]);
      return out_({ok: 1});
    }
  } finally { lock.releaseLock(); }
  return out_({ok: 0});
}

// Кожен вид має власний ліміт, 6 на годину: потік хибних «пожеж» не заглушить «запах газу».
// Коли ліміт вичерпано, раз на годину просимо подивитися на карту.
function alert_(k, u, v, place, note) {
  if (limit_('tg-' + k, 6, 3600)) return tell_(k, u, v, place, note);
  if (limit_('tg-over-' + k, 1, 3600)) say_('⚠️ ' + NAMES[k] + ': забагато позначок за годину, решту сюди не надсилаю. Серед них можуть бути справжні, подивіться на карту: ' + SITE);
  return false;
}
function tell_(k, u, v, place, note) {
  const link = SITE + '#p-' + k + '-' + (u + 100) + '-' + (v + 100) + '-' + Utilities.formatDate(new Date(), TZ, 'MMddHHmm');
  return say_('🚨 ' + NAMES[k] + ': ' + place + (note ? '\n«' + note + '»' : '') + '\n' + URGENT[k] + '\nПозначку поставили на карті, її ніхто не перевіряв.\n' + link);
}
function say_(text) {
  const P = PropertiesService.getScriptProperties(), token = P.getProperty('TG_TOKEN'), chat = P.getProperty('TG_CHAT');
  if (!token || !chat) return false;
  try {
    const r = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {method: 'post', payload: {chat_id: chat, text: text}, muteHttpExceptions: true});
    return r.getResponseCode() == 200;
  } catch (x) { return false; }
}

/** Запустіть один раз після того, як написали боту /start. Щоб перемкнути на груповий чат: додайте туди бота, напишіть у чаті будь-що й запустіть setup знову. */
function setup() {
  const P = PropertiesService.getScriptProperties(), token = P.getProperty('TG_TOKEN');
  if (!token) throw new Error('Спершу додайте TG_TOKEN у властивості скрипта.');
  for (const n in HEAD) sheet_(n);
  const r = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getUpdates', {muteHttpExceptions: true}).getContentText());
  const m = (r.result || []).map(function (x) { return x.message || x.channel_post || x.my_chat_member; }).filter(Boolean).pop();
  if (!m) throw new Error('Напишіть боту /start у Телеграмі й запустіть setup ще раз.');
  P.setProperty('TG_CHAT', String(m.chat.id));
  UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {method: 'post', payload: {chat_id: String(m.chat.id), text: 'Карта «Зелений бульвар» підключена. Сюди приходитимуть термінові позначки: пожежа, газ, обірваний дріт, підозрілий предмет, потрібна допомога.'}, muteHttpExceptions: true});
  Logger.log('Готово. Чат: ' + (m.chat.title || m.chat.first_name || m.chat.id));
}
