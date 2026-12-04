import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {CATALOG} from '../learning/content.mjs';
import {normalizeSearch,escapeHTML,safeURL} from '../learning/core.mjs';

const app=readFileSync(new URL('../learning/app.mjs',import.meta.url),'utf8');
const cards=app.slice(app.indexOf('function libraryCards('),app.indexOf('function graph('));
function results(query,topic='all',bookmarks=[]) {
  const html=runInNewContext(cards+';libraryCards(topic)',{
    CATALOG,normalizeSearch,query,topic,bookmarks,esc:escapeHTML,safeURL,
    text:note=>note.ar,t:ar=>ar,tag:()=>'',icon:()=>''
  });
  return Array.from(html.matchAll(/data-bookmark="([^"]+)"/g), match=>match[1]);
}

test('Arabic spelling, vowel marks and word order match catalog descriptions',()=>{
  assert.deepEqual(results('  اَبْحَاث   فهرس  '),['pubmed']);
});
test('English terms match across title and description and respect filters',()=>{
  assert.deepEqual(results(' textbook   OPENSTAX ','anatomy'),['openstax']);
  assert.deepEqual(results('textbook openstax','general'),[]);
  assert.deepEqual(results('textbook openstax','saved'),[]);
  assert.deepEqual(results('textbook openstax','saved',['openstax']),['openstax']);
});
test('empty search retains catalog order and missing terms exclude a resource',()=>{
  assert.deepEqual(results('   '),CATALOG.sources.map(source=>source.id));
  assert.deepEqual(results('pubmed nonexistentword'),[]);
});

test('Arabic and English search terms can be combined in either order',()=>{
  assert.deepEqual(results('PubMed فهرس'), ['pubmed']);
  assert.deepEqual(results('فهرس PUBMED'), ['pubmed']);
});

test('failed bookmark changes keep the saved list intact and can be retried', () => {
  const start = app.indexOf("$('view').addEventListener('click'");
  const listener = app.slice(start, app.indexOf('\n});', start) + 4);
  for (const lang of ['ar', 'en']) {
    let click, writable = false, stored = [], message = '';
    const view = {addEventListener(event, handler) { click = handler; }};
    const list = {innerHTML: ''};
    const context = {
      bookmarks: [], $: id => id === 'view' ? view : id === 'library-results' ? list : {value: 'saved'},
      t: (ar, en) => lang === 'ar' ? ar : en, notice: text => { message = text; },
      libraryCards: () => context.bookmarks.join(','),
      write(key, next) {
        assert.equal(key, 'nabd-learning-bookmarks');
        if (!writable) return false;
        stored = [...next];
        return true;
      }
    };
    runInNewContext(listener, context);
    const toggle = () => click({target: {closest: () => ({dataset: {bookmark: 'pubmed'}})}});
    for (const before of [[], ['pubmed']]) {
      writable = false;
      message = '';
      toggle();
      assert.deepEqual([...context.bookmarks], before);
      assert.deepEqual(stored, before);
      assert.equal(list.innerHTML, before.join(','));
      assert.match(message, lang === 'ar' ? /تعذر/ : /could not/i);
      writable = true;
      toggle();
      const after = before.length ? [] : ['pubmed'];
      assert.deepEqual(stored, after);
      assert.equal(list.innerHTML, after.join(','));
    }
  }
});

test('copied Arabic and English search terms tolerate typographic punctuation and elongation',()=>{
  assert.deepEqual(results('«فـهرس، أبحاث»'), ['pubmed']);
  assert.deepEqual(results('“OpenStax: textbook”','anatomy'), ['openstax']);
  assert.deepEqual(results('full–text PubMed'), ['pubmed','pmc']);
  assert.deepEqual(results('؟؟؟'), []);
});
