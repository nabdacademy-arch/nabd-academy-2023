const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(
  path.join(__dirname, '..', 'assets/js/nabd-hope-applications.js'),
  'utf8'
);

test('NABD Hope result rendering inserts server-derived text only as text nodes', () => {
  const match = source.match(
    /function renderResult\\(\\)\\s*\\{([\\s\\S]*?)\\n\\}\\nfunction showResult/
  );
  assert.ok(match, 'result renderer must remain available for review');

  const renderer = match[1];
  assert.match(renderer, /box\\.replaceChildren\\(\\)/,
    'old result nodes must be cleared without parsing markup');
  for (const node of ['icon', 'label', 'title', 'detail']) {
    assert.match(renderer, new RegExp(node + '\\\\.textContent\\s*='),
      node + ' must be assigned through textContent');
  }
  assert.doesNotMatch(renderer, /\\b(?:innerHTML|outerHTML|insertAdjacentHTML)\\b/,
    'result rendering must not use HTML-parsing DOM sinks');
});

test('NABD Hope result error messages remain selected from the local allowlist', () => {
  const match = source.match(
    /function errorText\\(code\\)\\s*\\{([^}]+)\\}/
  );
  assert.ok(match, 'error message resolver must remain available');
  assert.match(match[1], /errors\\[code\\]\\s*\\|\\|\\s*errors\\.SERVICE_UNAVAILABLE/,
    'unknown server error codes must fall back to a fixed local message');
  assert.doesNotMatch(match[1], /return\\s+code|return\\s+String\\(code\\)/,
    'raw server error codes must never become user-facing markup or text');
});
