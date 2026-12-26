# Tender Radar AI V7 — Enterprise Pilot

An independent procurement intelligence application, extending V3 with authenticated company workspaces, PDF evidence extraction, optional generative AI, subscription requests and a deployment package. This is an invitation-only pilot candidate, **not a live commercial service**.

## Local launch
Python 3.10+ (tested on 3.13):

```bash
python -m venv .venv
# Linux/macOS
source .venv/bin/activate
# Windows: .venv\Scripts\activate
python -m pip install -r requirements.txt
python app.py --port 8765
```
Open http://127.0.0.1:8765/portal.html. Register a fictional test company with a 12+ character password. The service is local only by default. The legacy radar at `/` is an offline/demo mode using browser storage; use `/company-radar` through the authenticated portal to keep radar state isolated in your company account. Click **Save / حفظ** to persist changes before leaving. This is explicit save, not real-time collaborative sync. Use `/landing.html` for the marketing page and `/legal.html` for the draft pilot notice. `server.py` is the preserved V3 source adapter, not the V7 entrypoint.

## V4: accounts and data
- Server-issued random sessions with hashed tokens; HttpOnly/SameSite Strict cookies, Secure in public mode, scrypt password hashing, expiration, logout, rate limits and same-origin JSON POST checks.
- Each account has a private company profile, saved radar state, subscription and invoice requests. The server derives account identity from the session, never from a client-supplied tenant ID. One account per company in this pilot; no team invitations, email verification, MFA or password recovery yet.
- Default storage is SQLite in `RADAR_DATA_DIR`; an optional PostgreSQL code path uses `DATABASE_URL` and psycopg 3. Install a reviewed pinned psycopg binary release separately. PostgreSQL branch and migrations have **not** been tested on a live instance. SQLite is the tested backend. Public procurement feed cache stays SQLite. Back up the volume and run one application instance for the pilot. No existing NABD database has been modified.
- No secrets are shipped. Don't use the browser demo for shared/sensitive bid data. Use the authenticated radar instead. Account deletion/export, multi-user RBAC, concurrency conflict resolution, external security review, logging/monitoring and recovery process remain release gates.

## V5: PDF and generative AI
- Selectable-text PDFs: 5 MiB, at most 40 pages and 60,000 extracted characters, no OCR or encrypted files. Extracts candidate requirements with original page and extracted line number; SHA-256 identifies the source bytes. Scanned files without text are rejected. PDF bytes are processed in memory; extraction is not a full malware sandbox. Use an isolated worker, timeout and resource quotas before opening uploads to untrusted public users.
- Optional OpenAI Responses API, server-side only. Set `OPENAI_API_KEY` and a supported `OPENAI_MODEL`. Explicit per-request user consent is required. Sends extracted text, not PDF bytes; `store:false` is requested, but provider processing/retention terms still apply. Treats source text as untrusted and validates returned quotations against supplied pages. Summaries still require human review. Quotas per paid plan: 10/50/100 calls per UTC month. Failed provider calls count against quota. No real API call was made; quote verification tested with fixture responses. The free tier includes rule-based extraction.

## V6: pricing and payments
Proposed prices: Starter $29, Professional $99, Enterprise $299 monthly in USD. Plans are hypotheses to validate with customers. Invoice request creates a pending record, not a charge or subscription. After the operator independently verifies lawful settlement, activate access using CLI (test on a fictional receipt first):

```bash
python operator.py requests
python operator.py activate REQUEST_ID --reference VERIFIED_SETTLEMENT_REFERENCE --days 30 --verified-settlement
```
The CLI must be restricted to authorized operators. Do not enter banking or card details into the app. Taxes, accounting, cancellation/refunds, receipts, reconciliation and consumer/commercial terms must be finalized by the operator. Test-mode Stripe Checkout and signed webhook processing are implemented as a sandbox integration; **live keys and live events are rejected**, and sandbox events never activate paid access. For testing only configure `STRIPE_SECRET_KEY=sk_test_...`, `STRIPE_WEBHOOK_SECRET`, three recurring Stripe Price IDs and `RADAR_ORIGIN`. Register `/api/stripe/webhook` for `customer.subscription.*` events, run sandbox integration tests, and verify the hosted checkout. No external checkout or signed provider callback was exercised here. Stripe is not available to businesses everywhere; lawful merchant onboarding and payment provider support must be confirmed. Do not misrepresent country or entity details.

## V7: deployment candidate
- Included Dockerfile (non-root user), `.dockerignore`, `.env.example`, `/healthz`, bilingual pilot portal, landing page and draft privacy/terms. Container build and cloud deploy have not been run. Pin and review dependencies and base image digest for production.
- Choose a dedicated host and persistent disk, never reuse NABD production DB. Configure a private environment variable store, `RADAR_PUBLIC=1`, exact HTTPS `RADAR_ORIGIN`, strong `RADAR_INVITE_CODE`, and `RADAR_DATA_DIR=/data`. Terminate HTTPS at the hosting reverse proxy. Restrict network access to the backend, cap request sizes and concurrency, and configure timeouts. Use a host that supports persistent storage and single replica or managed PostgreSQL after testing. Ensure volume ownership UID 10001. Do not publish `.env` or secrets.
- Example local container build (public mode only behind configured HTTPS): `docker build -t tender-radar-v7 .`; supply environment values and a persistent volume through the chosen host. Do not expose port 8765 directly to untrusted clients. The bundled Python HTTP server is for pilot use, not a hardened high-throughput production server.
- Before onboarding: real TED/UK feed tests, legal merchant/provider approval, invoice/reconciliation workflow, OpenAI budget & privacy, verified operator identity/contact and jurisdiction, data lifecycle policy, monitoring, database backups/restore drill, penetration/security testing, load testing, support and incident response. No public domain or hosting account was created.

## Tests and reproducibility
`python test_commerce.py` (requires reportlab for the synthetic PDF fixture), `python test_v3.py`, `python test_http.py`. 12 + 9 + 2 = 23 local tests passed. Python and JavaScript syntax passed. Chromium DOM + Python HTTP bridge tested registration, company save, invoice request, mobile horizontal fit and no page errors; actual direct Chromium navigation was blocked by administrator policy, so screenshots represent a DOM test bridged to the real local API, not a deployed website. Direct HTTP tests covered authenticated tenant separation, logout and cross-origin rejection. PostgreSQL, cloud deploy, external generative calls, Stripe test checkout and live feeds remain unverified. Screenshots use a fictional company. No paid service was called.

## References
- TED API: https://docs.ted.europa.eu/api/latest/search.html
- UK OCDS: https://www.gov.uk/government/publications/open-contracting
- OpenAI API: https://platform.openai.com/docs
- Stripe checkout: https://docs.stripe.com/api/checkout/sessions/create
- Stripe webhooks: https://docs.stripe.com/billing/subscriptions/webhooks
- Stripe supported countries: https://stripe.com/global

## V8 — conversion experience (additive)
The new `/landing.html` is a bilingual public-facing pilot preview with a sector-specific fictional match demo, editable ROI/time-value calculator, clearly labeled proposed pricing, explicit no-card/no-sign-up preview, workflow and trust/FAQ sections. The pricing links select a plan in the portal after authentication without placing an invoice or starting checkout automatically. Existing `/` remains the legacy radar, so use `/landing.html` as the marketing entry URL. No analytics or tracking scripts, no fictional customer logos, no invented testimonials. `GROWTH_AR.md` includes the launch funnel and measurement plan; the suggested 14-day invited pilot is not an automated entitlement. V7 release blockers still apply. No claims of improved conversion have been tested with real prospects.
