# NABD SOVEREIGN AI V1
Nine council-specific AI assistants based on the actual codes in `assets/js/councils.js`, plus `main`. Independent server gateway, no homepage/Moodle/CORTEX production changes. It does not impersonate the director. It is not yet deployed or linked to WhatsApp.

## Run locally
Node 22.13+ (built-in SQLite). `node --test engine.test.mjs`, then `node server.mjs` from this directory. Keep the private database outside the public web root; never commit secrets or real group/member IDs. Bind to loopback by default, expose only /webhook behind HTTPS; keep /console and /admin private. Restrict /admin/* to a trusted private network and an authorization token. Back up SQLite securely. Do not deploy to GitHub Pages (static only).

Required server environment (set in a protected secret manager, not chat):
- SOVEREIGN_ADMIN_TOKEN, SOVEREIGN_PRIVACY_KEY, WA_APP_SECRET, WA_VERIFY_TOKEN (strong, unique).
- WA_WABA_ID, WA_PHONE_ID, WA_OWN_NUMBER, WA_ACCESS_TOKEN, WA_GRAPH_VERSION.
- WA_GROUPS_JSON: mapping of one actual Meta Groups API group ID per council, with mode off/review/auto, noticeConfirmed boolean and replyToAll boolean. Example format: {"students":{"groupId":"REPLACE_WITH_REAL_GROUP_ID","mode":"review","noticeConfirmed":false,"replyToAll":false}}. Default {}. Never use personal group IDs or scrape WhatsApp Web.
- WA_SEND_ENABLED defaults false; enable only after verifying account eligibility, group membership, opt-in, pricing and a live pilot.
- OPENAI_API_KEY, SOVEREIGN_MODEL (optional). Group chat text is sent to the model only after participant consent and privacy checks, and no personal contact identifier is sent. Tell participants about the external model before consent. No automatic model-generated replies in V1; review required. Without model key, draft escalation, not fake AI.
- SOVEREIGN_DB (private location), HOST, PORT.

## Official WhatsApp integration
Use Meta's Business Platform Groups API, not personal WhatsApp Web. Existing consumer-created groups are not guaranteed supported; verify Official Business Account eligibility and group size limits with Meta. Create eligible official groups and invite members if needed; no member added without their action. Configure HTTPS webhook URL /webhook and verification token, subscribe messages. Webhook receives group_id and from, validates raw HMAC SHA-256 and WABA/phone IDs; only configured nine council groups accepted. Outbound uses documented recipient_type=group and group ID. Verify against live Meta account before switching WA_SEND_ENABLED=true; API version/config and costs may change.
Reference: https://developers.facebook.com/documentation/business-messaging/whatsapp/overview/
Group schema reference mirror: https://support.chatarchitect.com/books/meta-whatsapp/page/group-messaging-developer-documentation/revisions/237
No QR login or access to DMs, no personal passwords.

## Controls
Open /console on the private gateway for an Arabic command console (token is held only in memory, never browser storage). All admin endpoints require Authorization: Bearer $SOVEREIGN_ADMIN_TOKEN, private TLS access. GET /admin/status returns nine agent readiness rows; GET /admin/queue?council=students displays review drafts/tasks. POST /admin/send-approved {"id":"..."} retries only approved, unattempted items. POST /admin/pause {"paused":true}; POST /admin/note {"council":"students","body":"approved fact"}; POST /admin/decision {"id":"...","action":"approve"} or reject; POST /admin/task {"id":"...","state":"approved","owner":"pseudonym from task","due":"2027-01-01"}. Human approves task and owner. No arbitrary actions or cross-council context. No outbound retry on uncertain network result; operator must verify delivery. Approved FAQ can auto reply only with explicit live consent and auto mode; model replies require review. Task reminders and full inter-agent delegation not implemented. Owner is a council-scoped pseudonym, not verified Academy user ID. Need authorized member-directory mapping before production assignments. No external group member roster sync. No raw chat histories stored; draft replies and task titles retained, inbox/outbox cleanup on status request; no files, health or IDs. Do not assume keyword filter guarantees redaction. All group members may see group replies. Withdraw consent via /إيقاف or /stop, opt in via /موافق or /consent. Announce processing scope beforehand and obtain group notice confirmation. This implementation is a bounded first gateway, not an accredited AI director or fully autonomous system.

## Deployment gates
1. Review code and run CI; deploy single Node instance with durable private volume, HTTPS and restricted admin endpoints.
2. Confirm official Meta access (not personal chat session) and one approved group; test signed webhook + group response; verify consent & delivery with volunteers.
3. Confirm mapping of nine council groups and authorized human leads, model funding, retention policies. Start review mode; enable narrowly approved automatic FAQ only after pilot. No guarantee of free Meta/model usage.
