'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../complexes.js');
const P = require('../progress.js');

/* log sessions in order: [day, sets] */
function run(list){
  const history = [];
  list.forEach(([day, sets], i) => history.push(C.logRow(history, day, sets, new Date(Date.UTC(2027, 0, 4 + i*2, 12)))));
  return history;
}

test('day A starts at the empty bar for 10 reps, day B at bodyweight for 3, day A first', () => {
  assert.deepEqual(C.target([], 'a'), {weight: 20, reps: 10});
  assert.deepEqual(C.target([], 'b'), {weight: 0, reps: 3});
  assert.equal(C.nextDay([]), 'a');
});

test('3 sets or fewer repeats the target, more than 3 adds a rep', () => {
  const t = {weight: 20, reps: 10};
  for(const n of [1, 2, 3]) assert.deepEqual(C.advance('a', t, n), t);
  for(const n of [4, 5, 9]) assert.deepEqual(C.advance('a', t, n), {weight: 20, reps: 11});
});

test('at 12 reps more than 3 sets adds 2.5 kg and goes back to 10 reps', () => {
  assert.deepEqual(C.advance('a', {weight: 20, reps: 12}, 3), {weight: 20, reps: 12});
  assert.deepEqual(C.advance('a', {weight: 20, reps: 12}, 4), {weight: 22.5, reps: 10});
  assert.deepEqual(C.target(run([['a', 4], ['a', 4], ['a', 5]]), 'a'), {weight: 22.5, reps: 10});
});

test('day B works the 3-5 range and then adds belt weight', () => {
  const h = run([['b', 4], ['b', 3], ['b', 5]]);
  assert.deepEqual(C.target(h, 'b'), {weight: 0, reps: 5});
  const up = run([['b', 4], ['b', 4], ['b', 4], ['b', 3]]);
  assert.deepEqual(up.map(r => r.result), ['4 × 3 @ +0 kg', '4 × 4 @ +0 kg', '4 × 5 @ +0 kg', '3 × 3 @ +2.5 kg']);
  assert.deepEqual(C.target(up, 'b'), {weight: 2.5, reps: 3});
  assert.equal(C.loadText('b', 0), 'Bodyweight');
  assert.equal(C.loadText('b', 2.5), '+2.5 kg');
});

test('days alternate and progress separately', () => {
  const h = run([['a', 4], ['b', 3]]);
  assert.equal(C.nextDay(h.slice(0, 1)), 'b');
  assert.equal(C.nextDay(h), 'a');
  assert.deepEqual(C.target(h, 'a'), {weight: 20, reps: 11});
  assert.deepEqual(C.target(h, 'b'), {weight: 0, reps: 3});
});

test('removing the newest row undoes it; other rows and unreadable ones are ignored', () => {
  const h = run([['a', 4], ['a', 4]]);
  assert.deepEqual(C.target(h.slice(0, 1), 'a'), {weight: 20, reps: 11});
  const mixed = [...h, {date: '2027-01-09T00:00:00Z', exercise: 'OHP', result: '3 × 6 @ 50 kg'},
    {date: '2027-01-09T00:00:00Z', exercise: 'Complex A', result: 'felt bad'}];
  assert.deepEqual(C.target(mixed, 'a'), {weight: 20, reps: 12});
  assert.equal(C.sessions(mixed).length, 2);
});

test('the week runs Monday to Sunday in local time', () => {
  const at = (...d) => ({date: new Date(...d).toISOString(), exercise: 'Complex A', result: '4 × 10 @ 20 kg'});
  const h = [at(2027, 0, 3, 23, 0), at(2027, 0, 4, 0, 30), at(2027, 0, 6, 9, 0)];
  assert.equal(C.thisWeek(h, new Date(2027, 0, 10, 20)), 2);
  assert.equal(C.thisWeek(h, new Date(2027, 0, 11, 1)), 0);
});

test('logged rows survive progress.md, with everything else in the file untouched', () => {
  const data = P.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'progress.md'), 'utf8'));
  const row = C.logRow(data.history, 'a', 4);
  const after = {...data, history: [...data.history, row]};
  P.validate(after);
  const back = P.parse(P.serialize(after));
  assert.deepEqual(back, after);
  assert.deepEqual(C.target(back.history, 'a'), {weight: 20, reps: 11});
});

test('text', () => {
  assert.equal(C.plates('a', 20), 'empty bar');
  assert.equal(C.plates('a', 22.5), '1.25 kg per side');
  assert.match(C.nextText('a', {weight: 20, reps: 12}, 4), /22\.5 kg × 10/);
  assert.match(C.nextText('a', {weight: 20, reps: 10}, 3), /^Same again/);
});

/* phones have H2-2026.html saved: it must keep leading to the current program */
test('the old H2 address and the front page lead to Q1, and the H2 archive is read-only', () => {
  const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  assert.match(read('H2-2026.html'), /location\.replace\('index\.html'\)/);
  assert.match(read('index.html'), /location\.replace\('Q1-2027\.html'\)/);
  const h2 = read('archive/H2-2026.html');
  assert.match(h2, /let READONLY = true;/);
  for(const [, src] of h2.matchAll(/<script src="([^"]+)"/g))
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'archive', src)), src);
});
