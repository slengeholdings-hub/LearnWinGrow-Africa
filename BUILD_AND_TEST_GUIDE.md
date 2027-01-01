# LWGA — Build and test guide

## Why local installation is currently blocked

The current development environment cannot resolve `registry.npmjs.org` (`EAI_AGAIN`). The package manifest and lockfile are consistent, but dependencies cannot be downloaded in this environment. Do not delete or regenerate `package-lock.json` to work around this network issue.

## Reproducible local commands

Use Node.js 22 and npm 10. From the project root:

```bash
node --version
npm --version
npm ci --no-audit --no-fund
npm run lint
npm run build
npm start
```

`npm ci` installs exactly the versions recorded in `package-lock.json`. If it fails with DNS or network errors, resolve registry connectivity first; do not change application dependencies merely to address DNS.

## Hosted build verification

A GitHub Actions workflow is included at `.github/workflows/ci.yml`. Once this development workspace is committed and pushed to a GitHub repository with Actions enabled, it will install dependencies, run the TypeScript check and production build, and verify the expected output files.

The workflow is prepared but has not yet been executed. A green workflow is required before treating the source as build-verified.

## Safety

The temporary deny-all Firestore rules are a protective development measure, not the final access-control design. Do not deploy them as a completed application fix. Do not enable real-user registration until Firebase Authentication, server-side verification, data ownership rules and role-based access have been implemented and tested.
