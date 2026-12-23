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

test('exactly 12,000 streamed bytes are accepted', async () => {
  const { readLimitedText } = await helperPromise;
  const bytes = new Uint8Array(12000).fill(0x61);
  assert.equal(await readLimitedText(streamFrom([bytes]), '12000', 12000), 'a'.repeat(12000));
});

test('12,001 streamed bytes are rejected even when the declared length is absent', async () => {
  const { readLimitedText } = await helperPromise;
  const bytes = new Uint8Array(12001).fill(0x61);
  await assert.rejects(readLimitedText(streamFrom([bytes]), null, 12000), RangeError);
});

test('reader lock is released when a stream yields a non-byte chunk', async () => {
  const { readLimitedText } = await helperPromise;
  let released = false;
  const body = {
    getReader() {
      return {
        async read() { return { done: false, value: 'not bytes' }; },
        async cancel() {},
        releaseLock() { released = true; }
      };
    }
  };
  await assert.rejects(readLimitedText(body, null, 12000), TypeError);
  assert.equal(released, true);
});

test('reader lock is released when the stream itself errors', async () => {
  const { readLimitedText } = await helperPromise;
  let released = false;
  const body = {
    getReader() {
      return {
        async read() { throw new Error('simulated stream failure'); },
        async cancel() {},
        releaseLock() { released = true; }
      };
    }
  };
  await assert.rejects(readLimitedText(body, null, 12000), /simulated stream failure/);
  assert.equal(released, true);
});

test('multilingual UTF-8 remains intact when network chunks split inside code points', async () => {
  const { readLimitedText } = await helperPromise;
  const payload = 'نبض 🩺 — تعليم طبي متاح للجميع';
  const bytes = encoder.encode(payload);
  const chunks = Array.from(bytes, byte => new Uint8Array([byte]));
  assert.ok(chunks.length > payload.length, 'fixture must include multi-byte UTF-8 characters');
  assert.equal(await readLimitedText(streamFrom(chunks), null, 12000), payload);
});

test('unsafe integer Content-Length values are rejected before reading the stream', async () => {
  const { readLimitedText } = await helperPromise;
  let touched = false;
  const body = { getReader() { touched = true; throw new Error('must not read'); } };
  await assert.rejects(
    readLimitedText(body, '9007199254740992', 12000),
    RangeError
  );
  assert.equal(touched, false);
});


test('reader cancellation is attempted when a stream yields a non-byte chunk', async () => {
  const { readLimitedText } = await helperPromise;
  let cancelled = false;
  let released = false;
  const body = {
    getReader() {
      return {
        async read() { return { done: false, value: 'not bytes' }; },
        async cancel(reason) {
          cancelled = true;
          assert.ok(reason instanceof TypeError);
        },
        releaseLock() { released = true; }
      };
    }
  };

  await assert.rejects(readLimitedText(body, null, 12000), TypeError);
  assert.equal(cancelled, true);
  assert.equal(released, true);
});


test('invalid byte limits are rejected before acquiring the request stream', async () => {
  const { readLimitedText } = await helperPromise;
  for (const limit of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1, NaN]) {
    let touched = false;
    const body = {
      getReader() {
        touched = true;
        throw new Error('must not read');
      }
    };
    await assert.rejects(readLimitedText(body, null, limit), TypeError);
    assert.equal(touched, false);
  }
});
