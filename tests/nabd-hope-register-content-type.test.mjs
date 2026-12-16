import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { isJsonContentType } from "../supabase/functions/nabd-hope-register/content-type.mjs";

test("accepts JSON media types with optional parameters", () => {
  for (const value of [
    "application/json",
    "application/json; charset=utf-8",
    " Application/JSON ; charset=UTF-8 "
  ]) assert.equal(isJsonContentType(value), true, value);
});

test("rejects missing, non-JSON, and look-alike media types", () => {
  for (const value of [
    null,
    undefined,
    "",
    "text/plain",
    "application/x-www-form-urlencoded",
    "application/jsonp",
    "application/jsonx",
    "application/problem+json"
  ]) assert.equal(isJsonContentType(value), false, String(value));
});

test("registration checks media type before reading and parsing the body", async () => {
  const source = await readFile(
    new URL("../supabase/functions/nabd-hope-register/index.ts", import.meta.url),
    "utf8"
  );
  const methodGuard = source.indexOf('if(req.method!=="POST")');
  const mediaGuard = source.indexOf("isJsonContentType(req.headers.get(\"Content-Type\"))");
  const bodyRead = source.indexOf("readLimitedText(req.body");
  const parse = source.indexOf("JSON.parse(raw)");
  assert.ok(methodGuard >= 0 && mediaGuard > methodGuard);
  assert.ok(bodyRead > mediaGuard && parse > bodyRead);
  assert.match(source, /UNSUPPORTED_MEDIA_TYPE/);
});
