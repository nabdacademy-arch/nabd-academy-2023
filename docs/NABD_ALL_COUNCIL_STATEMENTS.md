# NABD council statements (excluding research)
Eight councils, 24 predefined bilingual statement types. Existing research statements and tokens remain unchanged.
- `council-statements.html?mode=issue`: authenticated designated chair; server returns only authorized councils.
- `council-statements.html?mode=admin`: academy admin appoints exactly one issuer per council after confirming their identity and active chair appointment. Executive Council requires an active founder portal profile. The admin is not automatically an issuer.
- `council-statements.html`: public verification by random UUID, not by enumeration of sequential numbers.
- Each issue records official bilingual names, predefined type, bilingual subject, server date (Asia/Gaza), unique serial and token; names of the chair are snapshotted.
- Do not enter confidential personal, medical, financial, or student-grade data in the public verification fields. Verify each factual claim before issue. These are Academy statements, not regulated qualifications, official university transcripts, licences or external accreditation.
- Print uses the shared electronic seal and printed signatory names. Original handwritten signature assets and final golden artwork require separate authorized review.
- Production migration applied; no issuers auto-assigned. Assign chair accounts via the existing council membership admin workflow and then the new issuer assignment page. Executive portal requires a real founder profile before assignment.
- Database checks: temporary transactions tested all eight councils, idempotent retry, verification, dates, isolation and no direct table permissions; rolled back. Browser print and real account E2E remain to be tested.
