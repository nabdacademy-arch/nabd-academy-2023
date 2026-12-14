const test = require('node:test');
const assert = require('node:assert/strict');

const { readLimitedText } = await import('../supabase/functions/_shared/read-limited-body.mjs');

test('overflow remains a RangeError when stream cancellation also fails', async () => {
  let cancelCalls = 0;
  let released = false;
  const body = {
    getReader() {
      return {
        async read() {
          return { done: false, value: new Uint8Array(12001) };
        },
        async cancel() {
          cancelCalls += 1;
          throw new Error('simulated cancellation failure');
        },
        releaseLock() {
          released = true;
        }
      };
    }
  };

  await assert.rejects(
    readLimitedText(body, null, 12000),
    error => error instanceof RangeError && error.message === 'Request body exceeds the configured limit'
  );
  assert.equal(cancelCalls, 1);
  assert.equal(released, true);
});
