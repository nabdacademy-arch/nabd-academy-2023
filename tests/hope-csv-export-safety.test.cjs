const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../assets/js/nabd-hope-admin.js'), 'utf8');
const match = source.match(/const safe=x=>\{([\s\S]*?)\};\s*\n\s*const line=/);

test('private scholarship CSV export neutralizes spreadsheet formulas after leading whitespace', () => {
  assert.ok(match, 'CSV export must retain its explicit cell-sanitization function');
  const safe = vm.runInNewContext('x => { ' + match[1] + ' }');
  for (const prefix of ['=', '+', '-', '@']) {
    assert.equal(safe(prefix + '1+1'), '"' + "'" + prefix + '1+1' + '"');
    assert.equal(safe('  \t' + prefix + '1+1'), '"' + "'  \t" + prefix + '1+1' + '"');
  }
});

test('private scholarship CSV export neutralizes formulas after Unicode whitespace and BOM', () => {
  assert.ok(match, 'CSV export must retain its explicit cell-sanitization function');
  const safe = vm.runInNewContext('x => { ' + match[1] + ' }');
  for (const prefix of ['=', '+', '-', '@']) {
    for (const whitespace of ['\uFEFF', '\u00A0', '\u2003']) {
      assert.equal(safe(whitespace + prefix + '2+2'), '"' + "'" + whitespace + prefix + '2+2' + '"');
    }
  }
});

test('private scholarship CSV export quotes fields and doubles embedded quotes', () => {
  assert.ok(match, 'CSV export must retain its explicit cell-sanitization function');
  const safe = vm.runInNewContext('x => { ' + match[1] + ' }');
  assert.equal(safe('Applicant "A"'), '"Applicant ""A"""');
  assert.equal(safe('ordinary value'), '"ordinary value"');
  assert.equal(safe(null), '""');
});
