# Operational release gates

Baseline: merged PR 47. Source, database and browser workflows passed on its head. These are development checks, not live acceptance evidence.

| Gate | Evidence required | Baseline |
| --- | --- | --- |
| Dependency reproducibility | Committed lockfile and npm ci | Outstanding |
| Hosted infrastructure | Reviewed current configuration and rollback | PR 31 open; reconcile with main |
| Database | Approved isolated database, migrations, least-privilege login, verified TLS and restore test | Outstanding for operational hosting |
| Identity | Approved provider/client, redirect URI, MFA and authorised synthetic users | Outstanding for live service |
| Access | End-to-end login/logout, disabled account, role denial, session expiry and CSRF tests in deployed environment | Outstanding |
| UI | Distinguish fictional Command Centre from persistent workspaces; verify navigation by role | Outstanding |
| Data protection | Church approval, retention, access review, audit and incident response | Outstanding |
| Release | Named approver, staging smoke evidence, rollback plan, no real data until accepted | Outstanding |

## Route boundaries

The hosted preview exposes liveness, deliberately unavailable readiness and disabled login. The local configured operational server exposes authenticated Command Centre at /admin/, persistent operations at /admin/operations and the protected programme workspace. The Command Centre remains fictional even when authenticated; do not infer persistence from sign-in. Public Pages must exclude operational assets and secrets. Never change the hosted preview into an operational service by merely setting credentials.

## Release sequencing

Reconcile staging configuration, verify the hosted preview and public links, then provision an isolated synthetic-only operational environment with approved identity and database settings. Capture deployed acceptance evidence before a separately approved production release. No paid services or production data are authorised by this document.
