"use strict";
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

// The institutional homepage is intentionally frozen by project policy.
// Any homepage change requires an explicit, separate user authorization.
const homepage = fs.readFileSync(path.resolve(__dirname, "../index.html"));
const actual = crypto.createHash("sha256").update(homepage).digest("hex");
const approved = "9204325a4f7734f87440e39daaaf7842f0356d5e";

assert.equal(
  actual,
  approved,
  "index.html changed: preserve the approved homepage byte-for-byte unless the owner explicitly authorizes an exception"
);
assert.ok(homepage.includes(Buffer.from("NABD Academy of Medical Sciences")), "institutional name metadata must remain present");
console.log("NABD homepage freeze guard: PASS");
