# Pages deployment
Set Settings > Pages > Source to GitHub Actions. The workflow assembles only six public pages, shared styles/scripts and the approved logo into dist. GitHub Actions deployment is the supported source; do not switch to branch-root deployment. The public URL is https://ebbykay.github.io/gracehillassembly/. Missing gallery and hero imagery is not supplied by this build. Admin and original designs are not included in the artifact; repository visibility is independent.

## Public search metadata

The public build writes sitemap.xml from the same six routes it publishes. Each page includes a canonical link to its published address. The homepage uses the project directory URL. Home and Contact descriptions reuse the visitor information in apps/website/data/visit.json.

The Pages workflow checks the built sitemap, canonical links, page titles and descriptions in Chromium before upload. If the church changes domains, update the public base in scripts/build-pages.mjs and the expected production address in tests/e2e/smoke.spec.cjs. After deployment, open the public sitemap at https://ebbykay.github.io/gracehillassembly/sitemap.xml.
