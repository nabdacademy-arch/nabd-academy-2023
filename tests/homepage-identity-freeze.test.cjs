const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const homepagePath = path.join(__dirname, '..', 'index.html');
const homepage = fs.readFileSync(homepagePath);
const gitBlob = Buffer.concat([
  Buffer.from(`blob ${homepage.length}\0`, 'utf8'),
  homepage
]);
const actualBlobSha = crypto.createHash('sha1').update(gitBlob).digest('hex');

test('approved NABD homepage remains byte-for-byte unchanged', () => {
  assert.equal(
    actualBlobSha,
    'a7612960ce692b43e3ab5bf6de9a2d6b8c9d310c',
    'index.html changed: require explicit homepage authorization before merging'
  );
});

test('official academy name remains present in Arabic', () => {
  const html = homepage.toString('utf8');
  assert.ok(
    html.includes('أكاديمية نبض للعلوم الطبية'),
    'the official academy name must remain unchanged'
  );
});
