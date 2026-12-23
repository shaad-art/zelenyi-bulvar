// запускає Code.gs поза Google: таблиця в пам'яті, щоб перевірити сервер і карту разом
const fs = require('fs'),
  http = require('http'),
  vm = require('vm');
const sheets = {},
  cache = {},
  props = {TG_TOKEN: 'TEST', TG_CHAT: '42'},
  sent = [];
const S = n => ({
  appendRow: r => sheets[n].push(r),
  setFrozenRows() {},
  getLastColumn: () => Math.max(...sheets[n].map(r => r.length)),
  getDataRange: () => ({getValues: () => sheets[n].map(r => r.map(v => (typeof v == 'string' && v[0] == "'" ? v.slice(1) : v)))}),
  getRange: (i, j) => ({setValue: v => (sheets[n][i - 1][j - 1] = v)}),
  deleteRow: i => sheets[n].splice(i - 1, 1)
});
const ctx = {
  console,
  Math,
  JSON,
  Date,
  Number,
  String,
  isFinite,
  Object,
  Array,
  SpreadsheetApp: {getActive: () => ({getSheetByName: n => (sheets[n] ? S(n) : null), insertSheet: n => ((sheets[n] = []), S(n))})},
  ContentService: {
    MimeType: {JSON: 'json'},
    createTextOutput: t => ({
      t,
      setMimeType() {
        return this;
      }
    })
  },
  CacheService: {
    getScriptCache: () => ({
      get: k => (cache[k] && cache[k].e > Date.now() ? cache[k].v : null),
      put: (k, v, s) => (cache[k] = {v, e: Date.now() + s * 1000}),
      remove: k => delete cache[k]
    })
  },
  LockService: {getScriptLock: () => ({waitLock() {}, releaseLock() {}})},
  PropertiesService: {getScriptProperties: () => ({getProperty: k => props[k] || null, setProperty: (k, v) => (props[k] = v)})},
  UrlFetchApp: {
    fetch: (u, o) => {
      sent.push(o && o.payload ? o.payload.text : u);
      return {
        getResponseCode: () => 200,
        getContentText: () => JSON.stringify({result: [{message: {chat: {id: 42, first_name: 'Тест'}}}]})
      };
    }
  },
  Utilities: {
    formatDate: (d, tz, f) => {
      const p = n => String(n).padStart(2, '0');
      return p(d.getMonth() + 1) + p(d.getDate()) + p(d.getHours()) + p(d.getMinutes());
    }
  },
  Logger: {log() {}}
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + '/../server/Code.gs', 'utf8'), ctx);
const call = (m, body) => vm.runInContext(m == 'GET' ? 'doGet()' : 'doPost(E)', Object.assign(ctx, {E: {postData: {contents: body}}})).t;
if (require.main === module) {
  if (process.argv[2] == 'unit') {
    const P = o => JSON.parse(call('POST', JSON.stringify(o)));
    console.log(
      P({a: 'mark', k: 'gas', u: 72.4, v: 406, key: 'a18', in: 0}),
      P({a: 'mark', k: 'car', u: 200, v: 300, key: 'a6', in: 1}),
      P({a: 'mark', k: 'bad', u: 1, v: 1}),
      P({a: 'mark', k: 'fire', u: 99999, v: 1})
    );
    console.log(call('GET'));
    console.log(sent);
    console.log(P({a: 'solve', k: 'gas', u: 72, v: 406}), JSON.parse(call('GET')).p.length);
    console.log(
      P({a: 'party', ev: 'rizdvo', key: 'a7', on: true}),
      P({a: 'party', ev: 'rizdvo', key: 'a7', on: true}),
      P({a: 'party', ev: 'x', key: 'a7', on: true}),
      call('GET')
    );
    console.log(
      P({a: 'home', key: 'a154', st: 0, no: '32А', pr: 2}),
      P({a: 'home', key: 'a154', st: 9, no: '<b>', pr: null}),
      P({a: 'home', key: 'zz', no: '1'}),
      sheets['Будинки']
    );
    for (let i = 0; i < 8; i++) P({a: 'mark', k: 'fire', u: 10 + i * 10, v: 10, key: '', in: 0});
    console.log('telegram sent', sent.length, 'of 9 urgent');
    const T = 'abcd1234efgh';
    P({a: 'mark', k: 'other', u: 500, v: 300, key: 'a86', in: 1, t: T});
    console.log(
      'NOTE',
      P({a: 'note', k: 'other', t: T, c: '=IMPORTXML(1)  <b>біля  воріт'}),
      P({a: 'note', k: 'other', t: 'zzzz1234efgh', c: 'чужий'}),
      P({a: 'note', k: 'other', t: T, c: 'https://spam.ua'}),
      JSON.parse(call('GET')).p.at(-1),
      sheets['Позначки'][0],
      sheets['Позначки'].at(-1)
    );
    vm.runInContext('setup()', ctx);
    console.log(sent.at(-1), props.TG_CHAT);
  } else
    http
      .createServer((q, s) => {
        let b = '';
        q.on('data', c => (b += c));
        q.on('end', () => {
          s.writeHead(200, {'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json'});
          s.end(q.method == 'OPTIONS' ? '' : call(q.method, b));
        });
      })
      .listen(+process.argv[2], '127.0.0.1');
}
