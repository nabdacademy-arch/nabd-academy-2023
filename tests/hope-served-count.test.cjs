const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'nabd-hope.html'), 'utf8');
const script = html.match(/src="([^"?]*nabd-hope-public-metrics\.js)(?:\?[^"]*)?"/)[1];
const source = fs.readFileSync(path.join(root, script), 'utf8');

function page(lang) {
  const nodes = new Map();
  function element(id) {
    if (!nodes.has(id)) nodes.set(id, {textContent: '', addEventListener() {}});
    return nodes.get(id);
  }
  const count = element('hope-served-count');
  count.textContent = html.match(/id="hope-served-count">([^<]*)</)[1];
  let refresh;
  const window = {addEventListener(type, handler) { if (type === 'focus') refresh = handler; }};
  vm.runInNewContext(source, {window, setInterval() {}, document: {
    documentElement: {lang}, getElementById: element, querySelectorAll: () => []
  }});
  const api = {from() { return this; }, select() { return this; }, eq() { return this; }};
  window.supabase = {createClient: () => api};
  return {count, element, status: element('hope-metrics-updated'), async receive(value, overrides = {}) {
    api.single = async () => { if (value instanceof Error) throw value; return {data: {beneficiaries_served: value, beneficiary_target: 100,
      planned_acceptances: null, planned_waitlist: null, published_accepted: null, published_waitlisted: null,
      updated_at: '2026-01-01T00:00:00Z', ...overrides}}; };
    await refresh();
  }};
}

for (const [lang, error] of [['ar', /تعذر/], ['en', /Unable/]]) {
  test(lang + ': unknown before confirmation, confirmed zero, and last count on failure', async () => {
    const view = page(lang);
    assert.equal(view.count.textContent, '—');
    assert.match(view.status.textContent, error);
    await view.receive(null);
    assert.equal(view.count.textContent, '—');
    for (const count of [0, 17]) {
      await view.receive(count);
      assert.equal(view.count.textContent, count.toLocaleString(lang));
      assert.doesNotMatch(view.status.textContent, error);
    }
    for (const invalid of [null, undefined, '', -1, 2.5, Number.MAX_SAFE_INTEGER + 1, new Error('offline')]) {
      await view.receive(invalid);
      assert.equal(view.count.textContent, (17).toLocaleString(lang));
      assert.match(view.status.textContent, error);
    }
  });
}

for (const [lang, error] of [['ar', /تعذر/], ['en', /Unable/]]) {
  test(lang + ': incomplete refresh retains the entire last confirmed snapshot', async () => {
    const view = page(lang);
    await view.receive(7, {published_accepted: 12});
    const confirmed = view.status.textContent;
    for (const overrides of [
      {beneficiary_target: null}, {planned_acceptances: -1}, {planned_waitlist: 1.5},
      {published_accepted: '0'}, {published_waitlisted: undefined}, {updated_at: 'invalid'}
    ]) {
      await view.receive(9, overrides);
      assert.equal(view.count.textContent, (7).toLocaleString(lang));
      assert.equal(view.element('hope-real-accepted').textContent, (12).toLocaleString(lang));
      assert.ok(view.status.textContent.startsWith(confirmed));
      assert.match(view.status.textContent, error);
    }
    await view.receive(9, {published_accepted: 0});
    assert.equal(view.count.textContent, (9).toLocaleString(lang));
    assert.equal(view.element('hope-real-accepted').textContent, (0).toLocaleString(lang));
    assert.equal(view.element('hope-real-wait-box').hidden, true);
    assert.doesNotMatch(view.status.textContent, error);
  });
}

for (const [lang, error] of [['ar', /تعذر/], ['en', /Unable/]]) {
  test(lang + ': an older metrics response cannot replace a newer publication', async () => {
    const view = page(lang);
    await view.receive(8, {published_accepted: 10, updated_at: '2026-01-02T10:00:00Z'});
    const confirmed = view.status.textContent;
    await view.receive(12, {published_accepted: 15, updated_at: '2026-01-02T11:00:00+02:00'});
    assert.equal(view.count.textContent, (8).toLocaleString(lang));
    assert.equal(view.element('hope-real-accepted').textContent, (10).toLocaleString(lang));
    assert.ok(view.status.textContent.startsWith(confirmed));
    assert.match(view.status.textContent, error);
    await view.receive(7, {published_accepted: 9, updated_at: '2026-01-02T11:00:00Z'});
    assert.equal(view.count.textContent, (7).toLocaleString(lang));
    assert.doesNotMatch(view.status.textContent, error);
  });
}
