import test from 'node:test';
import assert from 'node:assert/strict';
import {relatedSources} from '../core.mjs';

test('collects citations once per lesson and returns matching sources in catalog order', () => {
  const sources = ['one', 'two', 'three', 'four'].map(id => ({id}));
  let reads = 0;
  const lessons = [['three', 'one'], ['three', 'missing']].map(ids => ({
    get source_ids() { reads++; return ids; }
  }));
  assert.deepEqual(relatedSources({sources}, lessons), [sources[0], sources[2]]);
  assert.equal(reads, lessons.length);
  assert.deepEqual(relatedSources({sources}, []), []);
});
