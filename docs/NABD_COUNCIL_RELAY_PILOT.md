# NABD Council Relay · Pilot 01

## What works

- An existing administrator session opens the pilot through the Councils workspace. The pilot confirms identity with the existing Auth service and calls the existing `nabd_agent_admin_info` authorization RPC; it does not assign or elevate roles.
- The synthetic histology case passes a single, versioned file through Academic → Research → Quality → Digital → simulated human approval. The empty-evidence scenario goes back to Academic and requires a corrected revision before review can continue.
- A backup may produce the Academic or Digital artifact only. A missing Research or Quality reviewer blocks the workflow; restoring the reviewer resumes the same step. A stale action cannot commit twice to a version.
- The browser stores the scenario and accepted synthetic commands in its tab session. It replays those commands on refresh, rather than trusting a serialized stage or fabricated approval. An account-scoped digest prevents another account in the same tab from inheriting the scenario; sign-out clears it.

## Scope and limitations

The deterministic exercise is a simulation, not autonomous council work. The HTML, rules, and all fixture data are public static assets; admin gating controls the intended UI and advisor use, not confidentiality of fixture code. No live case is read from or written to council records. No student, patient, exam, certificate, permissions, publication, or Moodle data is touched. The final button does not approve anything outside the simulation.

The optional advisor sends only a fixed synthetic prompt via the existing CORTEX function, with `dispatch:false`. Clicking it may create the ordinary CORTEX internal run/task log (not a council record). It never changes the state of the exercise, schedules work, or enables CORTEX. If CORTEX is disabled or not available, the deterministic exercise still works. The UI distinguishes a model response from policy-only fallback. Do not represent a fixture response as a production provider check.

Before enabling genuine multi-council collaboration, implement durable server-authorized case versions and audit, an allowlist of role-specific transitions/mutations, identity separation for reviews, bounded scheduling, data-minimized payloads, and explicit human approval for any action outside the permitted internal preparation. Do not store live cases in the pilot's tab storage.

## Tests

`node --test tests/nabd-council-pilot.test.mjs`. The browser test exercises scope denial, transfer, recovery after refreshing, advisory isolation, and no unauthorized escalation, using a local mocked Auth/CORTEX client. No database migration or production switch is required.

## Manager controls and automatic playback

After signing in on `admin.html`, open **تشغيل وإيقاف مختبر تكامل المجالس** to mount the existing pilot in the manager's page. The iframe does its own administrator check. **تشغيل تلقائي** advances the current synthetic task while that tab/container is present. **إيقاف** cancels the timer and preserves the accepted task history. The runner never sends a CORTEX request, attaches missing evidence, restores a reviewer, or grants approval. It stops on a missing item, lack of an authorized reviewer, the human gate, tab visibility loss, closed panel, or sign-out. Refresh restores the workflow but not the RUN state. There is no background job, real council write, or CORTEX switch change. Browser regression: `tests/nabd-council-auto-browser.cjs`.
