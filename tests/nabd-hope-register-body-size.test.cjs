const test = require('node:test');
const assert = require('node:assert/strict');

const helperPromise = import('../supabase/functions/_shared/read-limited-body.mjs');
const encoder = new TextEncoder();

function streamFrom(chunks, onCancel = () => {}) {
  let index = 0;
  return new ReadableStream({
    pull(controller) {
      if (index < chunks.length) controller.enqueue(chunks[index++]);
      else controller.close();
    },
    cancel(reason) { onCancel(reason); }
  });
}

test('bounded reader accepts multilingual UTF-8 payloads within the byte limit', async () => {
  const { readLimitedText } = await helperPromise;
  const payload = 'ا'.repeat(4000);
  const bytes = encoder.encode(payload);
  assert.equal(bytes.byteLength, 8000);
  assert.equal(await readLimitedText(streamFrom([bytes]), String(bytes.byteLength), 12000), payload);
});

test('declared oversized bodies are rejected before acquiring the stream reader', async () => {
  const { readLimitedText } = await helperPromise;
  let touched = false;
  const body = { getReader() { touched = true; throw new Error('must not read'); } };
  await assert.rejects(readLimitedText(body, '12001', 12000), RangeError);
  assert.equal(touched, false);
});

test('malformed Content-Length is rejected before reading the stream', async () => {
  const { readLimitedText } = await helperPromise;
  let touched = false;
  const body = { getReader() { touched = true; throw new Error('must not read'); } };
  await assert.rejects(readLimitedText(body, '12bytes', 12000), TypeError);
  assert.equal(touched, false);
});

test('an absent request body becomes an empty string for the caller to validate', async () => {
  const { readLimitedText } = await helperPromise;
  assert.equal(await readLimitedText(null, null, 12000), '');
});

test('streamed bodies without Content-Length are capped and cancelled on overflow', async () => {
  const { readLimitedText } = await helperPromise;
  let cancelled = false;
  const body = streamFrom([new Uint8Array(8000), new Uint8Array(8000)], () => { cancelled = true; });
  await assert.rejects(readLimitedText(body, null, 12000), RangeError);
  assert.equal(cancelled, true);
});

test('a dishonest smaller Content-Length cannot bypass the streamed byte limit', async () => {
  const { readLimitedText } = await helperPromise;
  const body = streamFrom([new Uint8Array(7000), new Uint8Array(6000)]);
  await assert.rejects(readLimitedText(body, '100', 12000), RangeError);
});

test('invalid UTF-8 is rejected rather than silently replaced', async () => {
  const { readLimitedText } = await helperPromise;
  await assert.rejects(readLimitedText(streamFrom([new Uint8Array([0xff])]), null, 12000), TypeError);
});

test('registration endpoint uses the bounded byte reader before JSON parsing', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const handler = fs.readFileSync(
    path.join(__dirname, '..', 'supabase/functions/nabd-hope-register/index.ts'),
    'utf8'
  );

  assert.match(handler, /import\s*\{\s*readLimitedText\s*\}\s*from\s*["']\.\.\/\_shared\/read-limited-body\.mjs["']/);
  assert.match(handler, /readLimitedText\(req\.body,\s*req\.headers\.get\(["']Content-Length["']\),\s*12000\)/);
  assert.doesNotMatch(handler, /req\.text\s*\(/);
  assert.doesNotMatch(handler, /raw\.length\s*>\s*12000/);

  const readerCall = handler.indexOf('readLimitedText(req.body');
  const jsonParse = handler.indexOf('JSON.parse(');
  assert.ok(readerCall >= 0, 'bounded reader call must exist');
  assert.ok(jsonParse > readerCall, 'JSON parsing must occur only after bounded body reading');
});
