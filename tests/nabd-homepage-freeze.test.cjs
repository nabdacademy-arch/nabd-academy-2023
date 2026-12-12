"use strict";
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

// Match Git's blob identity so the approved homepage is frozen byte-for-byte.
const homepage = fs.readFileSync(path.resolve(__dirname, "../index.html"));
const header = Buffer.from("blob " + homepage.length + "\0");
const actual = crypto.createHash("sha1").update(Buffer.concat([header, homepage])).digest("hex");
// Owner-authorized editorial homepage redesign, 2026-12-13. Continue freezing the new approved HTML snapshot.
const approved = "cfac77ee166f8647f3ae45722753f9cc240e0511";

assert.equal(
  actual,
  approved,
  "index.html changed: preserve the approved homepage byte-for-byte unless the owner explicitly authorizes an exception"
);
assert.ok(homepage.includes(Buffer.from("NABD Academy of Medical Sciences")), "institutional name metadata must remain present");
console.log("NABD homepage freeze guard: PASS");
