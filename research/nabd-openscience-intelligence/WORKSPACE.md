# Workspace v0.3 — local browser UI

Python 3.10+, no third-party packages. From the project folder:

```sh
python -m unittest discover -s tests -v
python workspace.py
```

Open http://127.0.0.1:8765/ on the same computer. Synthetic demo requires no credentials or internet. To enable live mode, configure FIRECRAWL_API_KEY privately in the local environment before starting the process. Never paste the key into the browser or a repository file. Live runs require explicit consent. Four live searches per process, up to three API calls each. This is a request guard, not an exact billing limit. Do not restart the process merely to bypass a spending limit.

The workspace binds only to loopback, validates Host/Origin and uses a random request token. It is not a hosted multi-user service. Do not deploy it directly to the internet. Use the existing CLI for offline export and manifest verification.

The initial live smoke test is verified in GitHub Actions run 50477843455. A separate two-query engineering evaluation is defined for the v0.3 branch. Human relevance and scientific correctness remain unvalidated. The core engine version remains 0.1.0; workspace package iteration is 0.3.
