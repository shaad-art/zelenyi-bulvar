// запускає Code.gs поза Google: таблиця в пам'яті. Модуль для test-server.cjs; з номером порту працює як сервер для test.py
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
      put: (k, v, s) => {
        if (Buffer.byteLength(v) > 100 * 1024) throw Error('Argument too large: value'); // як у справжньому кеші
        cache[k] = {v, e: Date.now() + s * 1000};
      },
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
module.exports = {call, sheets, sent, props, cache, ctx};
if (require.main === module)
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
