const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(
  path.join(__dirname, '..', 'supabase/functions/nabd-hope-register/index.ts'),
  'utf8'
);
const reader = fs.readFileSync(
  path.join(__dirname, '..', 'supabase/functions/_shared/read-limited-body.mjs'),
  'utf8'
);

test('NABD Hope registration enforces the streaming byte limit before JSON parsing', () => {
  assert.match(source, /if\(req\.method!==\"POST\"\)return json\(\{error:\"METHOD_NOT_ALLOWED\"\},405\)/);
  assert.match(source, /readLimitedText\(req\.body,req\.headers\.get\(\"Content-Length\"\),12000\)/);
  assert.doesNotMatch(source, /req\.text\s*\(|raw\.length\s*>\s*12000/);
  assert.ok(
    source.indexOf('readLimitedText(req.body') < source.indexOf('JSON.parse(raw)'),
    'the request must be bounded and decoded before JSON parsing'
  );
  assert.match(source, /!\[\"submit\",\"lookup\"\]\.includes\(b\?\.action\)/);
  assert.ok(source.includes('uuid.test(b?.code||"")'), "the registration code must be validated as a UUID");
  assert.ok(source.includes('typeof b?.code!=="string"||!uuid.test(b?.code||"")'),
    "reject arrays and objects before UUID validation can coerce them");
  assert.match(source, /!\/\^\[\^\\s@\]\+@\[\^\\s@\]\+\\\.\[\^\\s@\]\+\$\//);
});

test('the shared reader caps streamed bytes and rejects malformed UTF-8', () => {
  assert.match(reader, /total\s*\+=\s*value\.byteLength/);
  assert.match(reader, /if\s*\(total\s*>\s*maxBytes\)/);
  assert.match(reader, /await\s+reader\.cancel\(/);
  assert.match(reader, /new TextDecoder\(\"utf-8\",\s*\{\s*fatal:\s*true\s*\}\)/);
});

test('NABD Hope registration keeps CAPTCHA bound to the official host and action', () => {
  assert.match(source, /d\.hostname===\"nabdacademy-arch\.github\.io\"/);
  assert.match(source, /d\.action===action/);
  assert.match(source, /AbortSignal\.timeout\(10000\)/);
  assert.match(source, /captcha\(b\.captcha,b\.action===\"submit\"\?\"hope_submit\":\"hope_lookup\"\)/);
});

test('NABD Hope registration uses server-side secrets and the two approved RPCs only', () => {
  assert.match(source, /Deno\.env\.get\(n\)/);
  assert.match(source, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.match(source, /db\.rpc\(\"nabd_hope_lookup_v1\"/);
  assert.match(source, /db\.rpc\(\"nabd_hope_submit_v1\"/);
  assert.doesNotMatch(source, /localStorage|sessionStorage|import\.meta\.env/);
  assert.doesNotMatch(source, /\.from\([\s\S]{0,100}\)\.insert\(/);
});

test('NABD Hope registration returns generic service errors instead of raw backend details', () => {
  assert.match(source, /if\(call\.error\)return json\(\{error:\"SERVICE_UNAVAILABLE\"\},503\)/);
  assert.match(source, /catch\{return json\(\{error:\"SERVICE_UNAVAILABLE\"\},503\);\}/);
  assert.doesNotMatch(source, /console\.(log|error)\(/);
});
