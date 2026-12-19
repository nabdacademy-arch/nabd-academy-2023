# Scientific Evidence Intelligence — v0.5

**MOHAMMED K.S.ALRJA · NABD Academy for Medical Sciences**

A reproducible, local evidence versioning and correction-review workflow. Snapshots bind a canonical source URL, full retained text, content hash and preceding snapshot ID. A hash-chained event ledger records imports, proposals, reviewer dispositions and resolution. Text differences are presented without classifying them as scientific errors.

## Reproduce

```sh
python -m unittest discover -s tests -v
python scientific_demo.py output/scientific-ledger
python scientific_ledger.py verify output/scientific-ledger/ledger.json --trusted-checkpoint output/scientific-ledger/checkpoint.json
python scientific_ledger.py summary output/scientific-ledger/ledger.json
```

The demonstration contains two **fictional** versions of one source, a fictional correction proposal and fictional review labels. No actual human review or empirical finding is implied.

## Real workflow

Generate an evidence.json bundle with the existing Firecrawl CLI (respect content permissions). Import permitted snapshots using `python scientific_ledger.py import ledger.json evidence.json --actor collector-1`. Subsequent imports of changed content create a new version. Identical content is skipped. Review source IDs and snapshot IDs in your private local ledger. Use `diff` with two snapshot IDs of the same source. Use `propose` to bind a proposed change to the exact character offsets of the current source. Use `review` to record a reasoned disposition and `resolve` to mark it ready for external review only after two distinct supporting labels and no dissent. A superseded snapshot requires a fresh proposal.

## Audit and trust model

Export a checkpoint with `checkpoint ledger.json --out checkpoint.json`; preserve it separately with a trusted auditor or timestamping service before later changes. An independent auditor with the full permitted ledger and a trusted checkpoint can replay the event history and verify the anchored prefix. Without an independently trusted checkpoint, a wholesale rewrite can produce a valid chain. Hashes do not authenticate the publisher or establish actual event time. Actor labels are self-asserted, not cryptographic identities; two labels do not prove independent people. The workflow is not journal peer review or an official erratum. No distributed consensus, signatures, external timestamp service or publisher notification is implemented.

## Privacy and operations

The private ledger retains source snapshots and reviewer notes. Do not publish it or import clinical identifiers, confidential manuscripts, or unlicensed material. The summary omits raw texts and reviewer notes, but source IDs/hashes are not anonymization. Share only after review. Use a single local filesystem; exclusive lock and atomic replacement prevent ordinary concurrent writes, not malicious administrators. The comparison caps the number of lines. No API calls are made by this module. Retention, authentication, and independent scientific evaluation are separate requirements.

`python scientific_ledger.py --help` provides all commands. No external dependencies.
