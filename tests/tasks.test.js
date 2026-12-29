const test = require('node:test');
const assert = require('node:assert');
const T = require('../tasks.js');

const list = T.add([], '  Write   report ', 'a');

test('add trims and collapses spaces', () => assert.equal(list[0].title, 'Write report'));

test('validation rejects empty, long and duplicate titles', () => {
  assert.ok(T.validate('   ', list));
  assert.ok(T.validate('x'.repeat(121), list));
  assert.ok(T.validate('WRITE REPORT', list));
  assert.equal(T.validate('x'.repeat(120), list), '');
  assert.equal(T.validate('Write report', list, 'a'), '');
});

test('edit, toggle and remove', () => {
  assert.equal(T.edit(list, 'a', 'New')[0].title, 'New');
  assert.equal(T.toggle(list, 'a')[0].completed, true);
  assert.deepEqual(T.remove(list, 'a'), []);
});

test('parse survives bad saved data', () => {
  for (const bad of [null, '{', '{}', '[null,{"id":1}]']) assert.deepEqual(T.parse(bad), []);
  assert.deepEqual(T.parse(JSON.stringify(list)), list);
});
