import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {CATALOG} from '../content.mjs';
import {escapeHTML, normalizeSearch, relatedSources} from '../core.mjs';

const source = readFileSync(new URL('../app.mjs', import.meta.url), 'utf8');
const handler = source.slice(source.indexOf('async function askTutor('), source.indexOf("$('view').addEventListener('submit'"));
async function search(query, lang) {
  const target = {};
  const ask = runInNewContext(handler + ';askTutor', {
    CATALOG, relatedSources, normalizeSearch, esc: escapeHTML, $: () => target,
    text: field => field[lang], t: (ar, en) => lang === 'ar' ? ar : en, lang,
    sourceLinks: ids => ids.join(','), createVisualCompanion: () => null
  });
  await ask({elements: {question: {value: query}, image: {files: []}}}, {value: 'reference'});
  return target.innerHTML;
}
for (const lang of ['ar','en']) {
  test(lang + ': reference search quotes the matching catalog passage', async () => {
    const lesson = CATALOG.lessons.find(l => l.id === 'medical-words');
    const html = await search('bradycardia', lang);
    assert.ok(html.includes(escapeHTML(lesson.sections[1].text[lang])));
    assert.ok(html.includes('#lesson/medical-words'));
    assert.ok(html.includes('medterms'));
  });
  test(lang + ': catalog field names alone do not count as evidence', async () => {
    assert.doesNotMatch(await search('heading', lang), /#lesson\//);
  });
}
