const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(
  path.join(__dirname, '..', 'supabase/functions/nabd-hope-register/index.ts'),
  'utf8'
);

test('NABD Hope request limit is enforced using UTF-8 bytes, not JavaScript characters', () => {
  const arabicPayload = 'ا'.repeat(6001);
  assert.ok(arabicPayload.length < 12000);
  assert.ok(Buffer.byteLength(arabicPayload, 'utf8') > 12000);
  assert.match(source, /new TextEncoder\(\)\.encode\(raw\)\.byteLength>12000/);
});

test('NABD Hope rejects an oversized declared body before reading it', () => {
  assert.match(source, /Number\(req\.headers\.get\("Content-Length"\)\|\|0\)/);
  assert.match(source, /Number\.isFinite\(declared\)&&declared>12000/);
});
