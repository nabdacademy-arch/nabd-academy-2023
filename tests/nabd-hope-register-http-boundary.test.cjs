const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const sourcePath = path.join(root, 'supabase/functions/nabd-hope-register/index.ts');
const source = fs.readFileSync(sourcePath, 'utf8');

function loadHandler() {
  let handler;
  const helpers = {};
  const contentTypePath = path.join(root, 'supabase/functions/nabd-hope-register/content-type.mjs');
  const bodyReaderPath = path.join(root, 'supabase/functions/_shared/read-limited-body.mjs');

  // Execute the repository's real shared helpers; do not duplicate their logic in this test.
  const contentTypeSource = fs.readFileSync(contentTypePath, 'utf8')
    .replace('export function isJsonContentType', 'function isJsonContentType');
  vm.runInNewContext(contentTypeSource + '\nglobalThis.isJsonContentType = isJsonContentType;', helpers, {
    filename: contentTypePath
  });
  const bodyReaderSource = fs.readFileSync(bodyReaderPath, 'utf8')
    .replace('export async function readLimitedText', 'async function readLimitedText');
  vm.runInNewContext(bodyReaderSource + '\nglobalThis.readLimitedText = readLimitedText;', helpers, {
    filename: bodyReaderPath
  });

  const executable = source
    .replace(/^import .*;\s*$/gm, '')
    .replace('const env=(n:string)', 'const env=(n)')
    .replace('const json=(d:unknown,s=200)', 'const json=(d,s=200)')
    .replace('const str=(v:any,min:number,max:number)', 'const str=(v,min,max)')
    .replace('async function captcha(token:string,action:string)', 'async function captcha(token,action)')
    .replace('let b:any', 'let b')
    .replace('(x:any)=>', '(x)=>');
  const context = {
    ...helpers,
    Deno: { env: { get: () => '' }, serve: fn => { handler = fn; } },
    Request, Response, URLSearchParams, AbortSignal, fetch
  };
  vm.runInNewContext(executable, context, { filename: sourcePath });
  assert.equal(typeof handler, 'function', 'the registration function must register an HTTP handler');
  return handler;
}

test('NABD Hope registration rejects foreign origins before parsing request data', async () => {
  const response = await loadHandler()(new Request('https://local.test/register', {
    method: 'POST',
    headers: { Origin: 'https://attacker.example', 'Content-Type': 'application/json' },
    body: '{not-json'
  }));
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { error: 'ORIGIN_FORBIDDEN' });
});

test('NABD Hope registration answers preflight without invoking protected actions', async () => {
  const response = await loadHandler()(new Request('https://local.test/register', {
    method: 'OPTIONS', headers: { Origin: 'https://nabdacademy-arch.github.io' }
  }));
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'https://nabdacademy-arch.github.io');
  assert.match(response.headers.get('Access-Control-Allow-Methods'), /POST/);
});

test('NABD Hope registration rejects methods other than POST and OPTIONS', async () => {
  const response = await loadHandler()(new Request('https://local.test/register', {
    method: 'GET', headers: { Origin: 'https://nabdacademy-arch.github.io' }
  }));
  assert.equal(response.status, 405);
  assert.deepEqual(await response.json(), { error: 'METHOD_NOT_ALLOWED' });
});

test('NABD Hope registration rejects non-JSON POST bodies before reading them', async () => {
  const response = await loadHandler()(new Request('https://local.test/register', {
    method: 'POST',
    headers: { Origin: 'https://nabdacademy-arch.github.io', 'Content-Type': 'text/plain' },
    body: 'private applicant payload'
  }));
  assert.equal(response.status, 415);
  assert.deepEqual(await response.json(), { error: 'UNSUPPORTED_MEDIA_TYPE' });
});

test('NABD Hope HTTP responses retain no-store and MIME-sniffing protections', async () => {
  const response = await loadHandler()(new Request('https://local.test/register', {
    method: 'GET', headers: { Origin: 'https://nabdacademy-arch.github.io' }
  }));
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(response.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.match(response.headers.get('Content-Type'), /^application\/json;\s*charset=utf-8$/);
});

test('NABD Hope registration rejects preflight requests from foreign origins', async () => {
  const response = await loadHandler()(new Request('https://local.test/register', {
    method: 'OPTIONS',
    headers: { Origin: 'https://attacker.example' }
  }));
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), { error: 'ORIGIN_FORBIDDEN' });
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'https://nabdacademy-arch.github.io');
});

test('NABD Hope registration rejects declared oversized bodies at the HTTP handler boundary', async () => {
  const response = await loadHandler()(new Request('https://local.test/register', {
    method: 'POST',
    headers: {
      Origin: 'https://nabdacademy-arch.github.io',
      'Content-Type': 'application/json',
      'Content-Length': '12001'
    },
    body: '{}'
  }));

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'INVALID_INPUT' });
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
});
