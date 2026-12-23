// Перевіряє server/Code.gs без Google: npm run test:server
const assert = require('node:assert/strict'),
  fs = require('fs'),
  path = require('path');
const {call, sheets, sent, props, cache, ctx} = require('./server-mock.cjs');
const post = o => JSON.parse(call('POST', JSON.stringify(o))),
  get = () => JSON.parse(call('GET')),
  rows = n => JSON.parse(JSON.stringify((sheets[n] || []).slice(1))), // копія: масиви з vm мають інший прототип
  clean = () => {
    for (const n in sheets) sheets[n].splice(1);
    for (const k in cache) delete cache[k];
    sent.length = 0;
  };
let bad = 0;
const test = (name, f) => {
  clean();
  try {
    f();
    console.log('  ok ', name);
  } catch (e) {
    bad++;
    console.log('FAIL ', name, '\n', e.message);
  }
};
get();
const T = 'abcd1234efgh',
  mark = (k, u, v, more = {}) => post({a: 'mark', k, u, v, key: '', in: 0, ...more});

test('список проєктів той самий, що на карті', () => {
  const list = f => /const PROJS = \[([^\]]*)\]/.exec(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'))[1].match(/'[^']*'/g);
  assert.deepEqual(list('server/Code.gs'), list('src/shared/dovidnyk.js'));
});
test('позначка зберігається, погані дані відкидаються', () => {
  assert.equal(mark('car', 200.4, 300).ok, 1);
  assert.equal(mark('bad', 1, 1).ok, 0);
  assert.equal(mark('fire', 99999, 1).ok, 0);
  assert.equal(JSON.parse(call('POST', 'не json')).ok, 0);
  assert.deepEqual(
    get().p.map(m => [m.k, m.u, m.v]),
    [['car', 200, 300]]
  );
});
test('термінова позначка йде в Телеграм, звичайна ні', () => {
  assert.equal(mark('gas', 72, 406, {key: 'a18'}).tg, true);
  assert.equal(mark('car', 72, 406).tg, false);
  assert.equal(sent.length, 1);
  assert.match(sent[0], /Запах газу: біля ділянки № 18/);
});
test('потік «пожеж» не заглушує «газ», про ліміт приходить одне попередження', () => {
  for (let i = 0; i < 10; i++) mark('fire', 10 + i * 10, 10);
  assert.equal(sent.filter(t => t.startsWith('🚨')).length, 6);
  assert.equal(sent.filter(t => t.startsWith('⚠️')).length, 1);
  assert.equal(mark('gas', 500, 10).tg, true);
});
test('«вирішено» знімає лише той самий вид поруч', () => {
  mark('car', 100, 100);
  mark('car', 200, 100);
  mark('dog', 100, 100);
  assert.equal(post({a: 'solve', k: 'car', u: 101, v: 100}).n, 1);
  assert.deepEqual(
    get().p.map(m => [m.k, m.u]),
    [
      ['car', 200],
      ['dog', 100]
    ]
  );
});
test('коментар дописує лише автор, без посилань і формул', () => {
  mark('other', 500, 300, {t: T});
  const note = (t, c) => post({a: 'note', k: 'other', t, c}).ok;
  assert.equal(note('zzzz1234efgh', 'чужий'), 0);
  assert.equal(note(T, 'https://spam.ua'), 0);
  assert.equal(note(T, '=IMPORTXML(1)  <b>біля  воріт'), 1);
  assert.equal(get().p[0].c, '=IMPORTXML(1) b біля воріт');
  assert.equal(rows('Позначки')[0][7][0], "'");
});
test('святкова позначка не подвоюється й знімається', () => {
  const party = (on, ev = 'rizdvo') => post({a: 'party', ev, key: 'a7', on}).ok;
  assert.deepEqual([party(true), party(true), party(true, 'x')], [1, 1, 0]);
  assert.deepEqual(get().h, {rizdvo: ['a7']});
  party(false);
  assert.deepEqual(get().h, {});
});
test('будинок: перевірка полів, повтор не додає рядка', () => {
  const home = o => post({a: 'home', key: 'a154', st: 0, no: '', pr: null, ...o}).ok;
  assert.deepEqual([home({no: '32А', pr: 2}), home({no: '32А', pr: 2})], [1, 1]);
  assert.deepEqual([home({no: '<b>'}), home({key: 'zz', no: '1'}), home({pr: -1}), home({pr: 1.5})], [0, 0, 0, 0]);
  assert.deepEqual(
    rows('Будинки').map(r => r.slice(1)),
    [['a154', 'ділянка № 154', 'вул. Зелений бульвар', '32А', 'Прага', 0, 2]]
  );
});
test('новий проєкт, якого скрипт ще не знає, не губиться', () => {
  assert.equal(post({a: 'home', key: 'a5', st: 0, no: '', pr: 90}).ok, 1);
  assert.deepEqual(rows('Будинки')[0].slice(5), ['проєкт № 90', '', 90]);
});
test('300 довгих коментарів не ламають читання', () => {
  for (let i = 0; i < 300; i++) sheets['Позначки'].push([new Date(), 'other', i, 1, '', '', '', 'щ'.repeat(140), '']);
  assert.equal(get().p.length, 300);
});
test('не більше 300 записів за 10 хвилин', () => {
  let ok = 0;
  for (let i = 0; i < 310; i++) ok += mark('car', i, 1).ok;
  assert.ok(ok >= 300 && ok < 310, String(ok));
});
test('setup запам’ятовує чат', () => {
  ctx.setup();
  assert.equal(props.TG_CHAT, '42');
  assert.match(sent.at(-1), /підключена/);
});
process.exit(bad ? 1 : 0);
