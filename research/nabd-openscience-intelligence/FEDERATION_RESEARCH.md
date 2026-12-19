# NABD Scientific Evidence Intelligence — federation research preview v0.6

**Project lead: MOHAMMED K.S.ALRJA · NABD Academy for Medical Sciences**

## Research contribution and comparison

Crossmark and Retraction Watch provide publication-update signals. OpenAlex connects scholarly metadata. W3C PROV models provenance. Sigstore Rekor provides software-signature transparency. NABD explores a complementary question: can source-level evidence changes and proposed corrections be audited across organizations while keeping source snapshots local? This is a research hypothesis, not a claim of world-first novelty or standards compliance.

References: https://www.crossref.org/documentation/crossmark/ ; https://www.crossref.org/documentation/retrieve-metadata/retraction-watch/ ; https://help.openalex.org/data/works/attributes/ ; https://www.w3.org/TR/prov-dm/ ; https://docs.sigstore.dev/logging/overview/ .

## Implemented

- Ed25519 signatures using OpenSSL, with domain-separated canonical payloads. No custom signature algorithm.
- Independently pinned trust registry digest and unique registered public keys.
- Role-based event attestation; proposer, reviewers and resolver must represent different registered organizations for each case.
- Signed checkpoints witnessed by at least two registered organizations.
- Domain-separated binary Merkle tree and selective event inclusion proofs; the count and root are signed together. This is NABD's own format, not an RFC 9162 implementation.
- A same-height fork comparison helper for already authenticated checkpoints.
- Offline verification with synthetic identities and ephemeral keys; no Firecrawl calls.

## Reproduce

Requires Python 3.10+, OpenSSL 3, Node 20+ for browser-engine tests.

```sh
python -m unittest discover -s tests -v
node --test observatory/integrity.test.js
python scientific_demo.py output/scientific-ledger
```

The federation suite generates temporary real Ed25519 keypairs representing fictional organizations and verifies a five-event synthetic correction workflow. No actual institution has signed or adopted it. Private keys are not retained or published.

## Trust boundaries

The registry must be authenticated outside the ledger and its digest independently pinned. A signature proves possession of a private key, not a real-world identity or scientific correctness. Registered organization labels do not themselves prove independence. Key compromise, revocation, rotation, trusted timestamping, witness consistency over time, network transport, distributed consensus and public publisher integration are not implemented. A same-height fork comparison detects a conflict only when both authenticated checkpoints are available; no automatic gossip or consistency proof protocol is provided. Do not use the prototype as a production trust service.

## Prospective research protocol

Pre-register a corpus of at least 100 version pairs drawn from legally retainable sources, including genuine corrections, ordinary editorial updates and unchanged controls. Use two independent domain reviewers blinded to system classification, resolve disagreements through a third reviewer, and report inter-rater agreement. Compare a baseline latest-snapshot hash, an unsigned history chain, and the signed checkpoint approach under declared threat models. Report tamper-detection sensitivity, false rejection, review usefulness, storage overhead, proof size, latency and uncertainty. A separate institutional pilot must validate key custody and organizational independence. Do not count synthetic attacks as clinical or scientific accuracy.

## Prior live results

Firecrawl search and extraction were verified on two public research queries in https://github.com/nabdacademy-arch/nabd-academy-2023/actions/runs/50478194006 (six API requests, four source retrievals, twelve evidence spans, zero local integrity errors). This establishes integration only. Alexandria and independent evaluation remain pending. No ambassador acceptance is claimed.
