# Gracehill Assembly

Public source repository for the church website and developing church administration platform.

## Application structure and current boundaries

| Component | Location | Status |
| --- | --- | --- |
| Public website | apps/website | Static public pages, GitHub Pages |
| Command Centre | apps/administration/admin.html | Fictional demonstration, also served behind authentication in configured runtime |
| Persistent operations UI | apps/administration/operations.* | Authenticated development workspace |
| Programme UI | apps/administration/programmes.* | Authenticated development workspace |
| Operational API | apps/api/src/server.mjs | Local runtime, requires approved database and identity configuration |
| Hosted preview API | apps/api/src/hosted-preview-server.mjs | Public health and disabled login only |
| PostgreSQL | database/migrations | Versioned schema and restricted roles |
| Shared frontend | packages/ui and packages/shared | Shared styles and scripts |

## Development

Use Node.js 24. Run `node scripts/check.mjs`, `node scripts/build-pages.mjs` and `node scripts/build-admin-preview.mjs`. Install backend dependencies with `npm install --prefix apps/api --ignore-scripts`. See the API README and workflows for tests. Public output is dist; the administration preview is separate. Database tests use isolated synthetic data.

## Operational release

See [release gates](docs/operations/RELEASE-GATES.md), [hosted staging](docs/operations/HOSTED-STAGING.md) and [admin runtime](docs/operations/ADMIN-RUNTIME.md). Do not enter real church information into either demonstration or this public repository. The live hosted preview is not an operational deployment. No production activation is implied by passing CI.

Original designs and historical snapshots are preserved in assets and archive.
