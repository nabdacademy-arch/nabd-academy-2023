# NABD OpenScience Intelligence

**Traceable evidence. Human judgment. Offline access.**

Independent research-engineering prototype by **MOHAMMED K.S.ALRJA**, Founder and General Director, NABD Academy for Medical Sciences, Gaza, Palestine. Prepared as a prospective Firecrawl Founding Ambassador contribution. No Firecrawl endorsement or award is claimed.

## Why this exists

Research discovery in low-connectivity settings needs auditable source snapshots, inspectable evidence spans and portable outputs. This prototype collects bounded public sources through Firecrawl, ranks exact lexical evidence spans, and creates an offline report and review queue. Humans must assess scientific meaning.

## Reproduce the demonstration

Python 3.10+, standard library only. In this directory:

```sh
python -m unittest discover -s tests -v
python nabd.py demo --out output
python nabd.py verify output
```

Open output/report.html. Synthetic fixture: three fictional sources, three spans, one review prompt, zero API calls. Do not cite synthetic numbers as research findings.

## Real API (pending live verification)

Configure FIRECRAWL_API_KEY privately in your own shell. Never commit credentials. Live requests consume credits according to provider billing; no automatic retries.

```sh
python nabd.py live 'offline medical education learning retention' --limit 3 --allow-live --out live-output
python nabd.py verify live-output
```

Uses /v2/search and /v2/scrape with HTTPS-domain allowlisting, bounded request count and target-status verification. Only process content you have permission to retain and share. Do not submit patient data or confidential manuscripts. No live API test or Alexandria integration has been completed.

## What the validation proves

18 local software tests passed on the packaged source. The GitHub source is independently hash-checkable; CI is separate. Numerical differences are review prompts, not contradictions. SHA-256 detects modifications relative to a trusted copy, not publisher authenticity. No independent scientific validation, clinical accuracy, or novelty claim.

See VALIDATION_PROTOCOL.md for prospective evaluation. License selection remains pending the author's approval; this public review branch is not a declaration of an open-source license.
