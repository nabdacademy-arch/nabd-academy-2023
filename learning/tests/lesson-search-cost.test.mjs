import test from 'node:test';
import assert from 'node:assert/strict';
import {searchLessons} from '../core.mjs';

test('multiword searches read each lesson title once and preserve catalog order', () => {
  let reads = 0;
  const lessons = ['Alpha', 'Beta', 'Gamma'].map((label, i) => ({
    id: i,
    get title() { reads++; return {en: label, ar: 'الطِّب'}; },
    topic: i === 1 ? 'archive' : 'library'
  }));
  assert.deepEqual(searchLessons({lessons}, 'الطب LIBRARY').map(lesson => lesson.id), [0, 2]);
  assert.equal(reads, lessons.length);
});

test('a blank search returns every lesson without reading its text', () => {
  const lessons = [{get title() { throw Error('unexpected read'); }}];
  assert.deepEqual(searchLessons({lessons}, '   '), lessons);
});
