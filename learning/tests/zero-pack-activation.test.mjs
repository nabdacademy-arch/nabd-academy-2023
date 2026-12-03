import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {PACKS, readiness} from '../zero-core.mjs';

const source = readFileSync(new URL('../zero.mjs', import.meta.url), 'utf8');
const auditSource = source.slice(source.indexOf('async function auditPack('), source.indexOf('async function auditAll('));
for (const [name, lang] of [['learning', 'ar'], ['atlas', 'en']]) {
  test(name + ': cached files require an active registration for this pack', async () => {
    const scope = 'https://example.test/academy/' + name + '/';
    const target = {};
    let registration, missing = false;
    const caches = {
      keys: async () => [PACKS[name].cache],
      open: async () => ({match: async url => !(missing && url.endsWith('/index.html'))})
    };
    const navigator = {serviceWorker: {getRegistration: async url => {
      assert.equal(String(url), scope);
      return registration;
    }}};
    const audit = runInNewContext(auditSource + ';auditPack', {
      PACKS, readiness, URL, window: {caches}, caches, navigator, $: () => target,
      baseFor: () => new URL(scope), tr: (ar, en) => lang === 'ar' ? ar : en
    });
    for (registration of [undefined, {scope, active: null}, {scope, active: {state: 'activating'}}, {scope: 'https://example.test/', active: {state: 'activated'}}]) {
      assert.equal(await audit(name), false);
      assert.match(target.textContent, lang === 'ar' ? /تفعيل/ : /active/i);
    }
    registration = {scope, active: {state: 'activated'}};
    assert.equal(await audit(name), true);
    missing = true;
    assert.equal(await audit(name), false);
  });
}
