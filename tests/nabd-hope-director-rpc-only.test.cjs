"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const admin = fs.readFileSync(
  path.resolve(__dirname, "../assets/js/nabd-hope-admin.js"),
  "utf8"
);

test("NABD Hope verification reviews use the validated director RPC", () => {
  assert.match(admin, /client\.rpc\(["']nabd_hope_director_verify["']/);
});

test("NABD Hope decisions use the validated director decision RPC", () => {
  assert.match(admin, /client\.rpc\(["']nabd_hope_director_decide["']/);
});

test("browser admin code does not directly update protected Hope review tables", () => {
  const directUpdate = /\.from\(["'](?:nabd_hope_verifications|nabd_hope_applications)["']\)\s*\.update\s*\(/i;
  assert.doesNotMatch(
    admin,
    directUpdate,
    "Sensitive review writes must go through the database-validated director RPCs."
  );
});
