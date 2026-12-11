"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const migration = fs.readFileSync(
  path.resolve(__dirname, "../supabase/migrations/20261125151724_nabd_hope_private_enrollment_verification_v3.sql"),
  "utf8"
);

test("NABD Hope verification table stays closed to public and anonymous roles", () => {
  assert.match(migration, /revoke all on public\.nabd_hope_verifications from public,anon,authenticated;/i);
  assert.match(migration, /grant all on public\.nabd_hope_verifications to service_role;/i);
});

test("authenticated reads remain limited to the reviewed non-secret columns", () => {
  assert.match(
    migration,
    /grant select\(application_id,identity_kind,identity_issuer,identity_last4,document_path,document_mime,document_bytes,verification_state,submitted_at,reviewed_at\) on public\.nabd_hope_verifications to authenticated;/i
  );
  assert.doesNotMatch(migration, /grant select\s*\(\s*\*\s*\)/i);
});

test("direct review updates remain restricted to the three review fields and director RLS", () => {
  assert.match(
    migration,
    /grant update\(verification_state,reviewed_at,reviewed_by\) on public\.nabd_hope_verifications to authenticated;/i
  );
  const policy = migration.match(/create policy hope_verification_director_update[\s\S]*?;\s*/i)?.[0] || "";
  assert.match(policy, /for update to authenticated/i);
  assert.match(policy, /public\.is_admin\(\)/i);
  assert.match(policy, /nabd_exam_owner/i);
  assert.match(policy, /reviewed_by=\(select auth\.uid\(\)\)/i);
});

test("director RPC rejects non-directors and unsupported state transitions", () => {
  const fn = migration.match(/create function public\.nabd_hope_director_verify[\s\S]*?end;\$\$;/i)?.[0] || "";
  assert.match(fn, /security invoker set search_path=''/i);
  assert.match(fn, /DIRECTOR_ONLY/i);
  assert.match(fn, /INVALID_STATE/i);
  assert.match(fn, /p_state not in \('verified','needs_correction'\)/i);
  assert.match(fn, /reviewed_at=now\(\),reviewed_by=auth\.uid\(\)/i);
});

test("resubmission clears prior review metadata and returns the record to submitted", () => {
  assert.match(
    migration,
    /verification_state='submitted',submitted_at=now\(\),reviewed_at=null,reviewed_by=null/i
  );
});
