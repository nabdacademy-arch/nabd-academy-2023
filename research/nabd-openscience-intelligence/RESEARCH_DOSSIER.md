# NABD-SEI v0.7 — research evidence dossier

Project lead: **MOHAMMED K.S.ALRJA**, NABD Academy for Medical Sciences.

## Prior art and falsifiable research gap
Crossmark and Retraction Watch describe reported scholarly updates; OpenAlex describes scholarly entities. Nanopublications and Trusty URIs already provide signed, content-addressed decentralized assertions with provenance; this is particularly close prior art. RFC 9162 defines Merkle inclusion and consistency proofs for certificate transparency. Signed data citations are also established. NABD does not claim invention of any of these primitives, nor that other systems lack versioning or signatures. Hypothesis: an offline source-snapshot correction workflow with separately pinned checkpoints and role-constrained organizational attestations can offer useful, independently reproducible audit guarantees for resource-constrained researchers. Interoperability with nanopublications and Crossref is a research direction, not implemented conformance.

References:
- Crossref Crossmark: https://www.crossref.org/documentation/crossmark/
- Retraction Watch: https://www.crossref.org/documentation/retrieve-metadata/retraction-watch/
- Nanopublications: https://nanopub.net/
- Kuhn & Dumontier (2015), Making Digital Artifacts on the Web Verifiable and Reliable, https://doi.org/10.1109/TKDE.2015.2419657
- Signing data citations enables data verification and citation persistence (2023), https://doi.org/10.1038/s41597-023-02230-y
- RFC 9162: https://www.rfc-editor.org/rfc/rfc9162.html
- W3C PROV-DM: https://www.w3.org/TR/prov-dm/

## Experiment A — deterministic synthetic adversarial benchmark
Run `python research_benchmark.py output/benchmark.json`. Seed 20261219; 100 generated histories, two snapshots per history. Compare latest-snapshot hash, unanchored chain, externally pinned chain and signed checkpoint against four common perturbations and unchanged controls; assess signature corruption separately. Report per-method denominators, rejection counts and median local verification time. This is a mechanism comparison, NOT a head-to-head test of Crossref, Nanopublications, Sigstore or other external software. An attacker may rewrite content and recompute unsigned hashes but cannot replace an independently trusted digest or obtain the witness private key. Latest-hash baseline checks newest text only. A pinned history head and signed checkpoint should have the same common-attack detection under this trust model; the latter makes transferable key-authenticated evidence possible. Timing includes implementation and OpenSSL process overhead, not asymptotic performance. The script retains detailed synthetic rows.

## Experiment B — public metadata feasibility pilot
Run `python crossref_pilot.py output/crossref-pilot.json`. At most one Crossref request, 20 correction-filtered records for 2024. Store the notice DOI, related DOI and reported update type only, with timestamp, query and raw-response SHA-256. Credit Crossref and Retraction Watch (where represented). Results are metadata, not two full-text article versions, not a random representative sample and not independent scientific validation. No Firecrawl credits.

## Experiment C — planned independent validation
Recruit two domain reviewers and one adjudicator; preregister before examining final outcomes. Select 100 legally retainable version pairs with real corrections, routine changes and unchanged controls, matched by field and document type. Preserve inclusion/exclusion rules, version URLs, permissions, dates and content hashes. Define a correction at claim level independently of text change. Reviewers blinded to system output annotate change significance, relevance and context; record Cohen's kappa and adjudication. Compare retrieval precision/recall, false alerts, audit completion time, overhead and confidence intervals. Separate development and held-out sets; disclose all missing pairs. Do not extrapolate synthetic detection to scientific accuracy. Seek ethics determination if involving human participants. No preregistration, reviewer acceptance or dataset of 100 real version pairs is claimed.

## Independent reproducibility invitation
Request a read-only technical review of the public repository, a rerun of the benchmark, and critique of the threat model. No fees, signatures, institutional endorsement or obligation are requested. Recognize contributions only with consent. Actual institutions are not participants unless they explicitly agree.
