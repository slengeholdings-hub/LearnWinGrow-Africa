# Learn Win Grow Africa — Technical Audit & Implementation Log

**Working copy:** `development/security-remediation`  
**Baseline:** User-supplied `LearnWinGrow-Africa-main (1).zip`  
**Status:** Initial audit and first protective code change; not production-ready.

## 1. What has been done

- Preserved the uploaded source as an unchanged Git baseline commit.
- Created a separate development branch named `development/security-remediation`.
- Applied a first protective change to `firestore.rules`: deny all access until proper Firebase Authentication, server-side role enforcement and data ownership rules are implemented.
- No changes have been made to the user's original ZIP.

## 2. Critical findings confirmed in source

### A. Firestore access rules — critical
The supplied rules permit public document creation, public reads and unrestricted updates in `pre_registrants`. A query limit is not a substitute for access control. This can expose or allow tampering with personal information.

**Action:** A temporary fail-closed rule set is now in the development branch. This intentionally blocks Firestore access until the authentication and authorisation model is completed. It must not be mistaken for a finished application configuration.

### B. Password handling — critical
`src/lib/firebase.ts` writes a password field into a Firestore document. Passwords must never be stored in application profile documents.

**Action required:** Migrate account credentials to Firebase Authentication. Remove password fields from profile data and remove any code that writes or reads them. Existing exposed credentials, if any, must be treated as compromised and reset; the ZIP alone cannot establish whether real users entered credentials.

### C. OTP verification — critical
The current client-side flow generates a six-digit code using `Math.random()`, stores the code in Firestore and accepts a universal `777777` bypass. The registration UI exposes diagnostic/bypass language and can display the verification code. The server accepts a code supplied by the client and logs it.

**Action required:** Generate, store and verify OTPs only on a trusted server; use a cryptographically secure generator, expiry, attempt limits, resend throttling and one-time consumption. Remove the universal bypass and never return or log OTP values. Delivery failures must not be reported as successful verification.

### D. Prototype and simulated data — high
The admin portal seeds realistic-looking candidate records into local storage. The talent dashboard uses local storage as a profile store and displays hard-coded company recommendations. The assessment sub-scores use random values. Brand Hub generates random match rates and featured flags. These are prototype behaviours, not production-grade records or validated assessments.

**Action required:** Separate demo fixtures from live data; label demo mode clearly; replace local-storage persistence with authenticated backend services; use real assessment scoring and traceable results; remove simulated employers and match claims from production views.

## 3. Additional confirmed observations

- The developer sandbox can be unlocked through a query-string value and persists a developer flag in local storage. This is not an acceptable production authorisation mechanism. Replace it with server-verified admin roles and remove the query-string unlock.
- `.gitignore` excludes `.env*` while allowing `.env.example`. No actual `.env` file or Firebase service-account private-key file was found in the ZIP snapshot. This does not inspect Git history or hosting-provider environment variables.
- Firebase browser configuration is present in client-side files. Browser Firebase configuration is not equivalent to a service-account private key, but Firebase API restrictions, authorised domains, Authentication settings and Firestore rules still require review.
- The current server OTP endpoint accepts the verification code from the browser request, logs the code, and includes development fallbacks that can report dispatch without actual delivery.
- The current application is not ready for real personal information or production user onboarding.

## 4. Implementation sequence

1. **Identity and access:** Firebase Authentication, verified email/phone flow, server-side role assignment, secure admin access.
2. **Data model and Firestore rules:** user-owned talent profiles, employer/institution workspaces, least-privilege access, validated server operations.
3. **Registration and OTP:** secure server-generated OTP, expiry, throttling, no bypass, no secrets in logs or browser responses.
4. **Prototype separation:** remove local-storage identity assumptions, seed records and randomised match/assessment outputs from production flows.
5. **Platform modules:** talent profiles, employer brand hub, institutional partnerships, Careers Avalanche, assessments and administration.
6. **Testing and deployment:** automated tests, security rules tests, privacy review, staging deployment and controlled pilot.

## 5. Important deployment warning

The deny-all Firestore rules in this branch are a temporary safety measure. They will prevent existing Firestore operations from working until the application is migrated to the new secure model. Do not publish these rules to a live environment as a completed fix, and do not deploy the current app for real-user registration.

## 6. Next technical work

- Complete component-by-component dependency and workflow mapping.
- Design the authenticated user and role model before opening any database access.
- Refactor registration and OTP end-to-end as one tested change rather than applying isolated front-end patches.
- Validate the build and test suite in a controlled environment before any deployment.

## 7. Dependency and build-environment investigation — 1 January 2027

### Results
- The development runtime is Node.js `v22.16.0` with npm `10.9.2`.
- `package.json` and `package-lock.json` are structurally aligned: lockfile version 3, root package name/version match, and the root dependency declarations match the manifest.
- A clean `npm ci --ignore-scripts --no-audit --no-fund --prefer-offline` attempt did not complete.
- npm debug logs show repeated `EAI_AGAIN` failures while resolving package downloads from `registry.npmjs.org`.
- A direct registry probe also failed with DNS resolution error (`Could not resolve host: registry.npmjs.org`).
- The incomplete `node_modules` directory was removed from the development workspace so it cannot be mistaken for a valid installation.
- A global TypeScript compiler is present, but the project type-check cannot be meaningfully completed without the project dependencies and type declarations. The observed missing type-definition errors are a consequence of the incomplete dependency installation, not proof of source-level TypeScript defects.

### Assessment
The current blocker is DNS/network access from the build environment to the npm registry. The available evidence does not establish a package conflict or source-code defect. Repeating `npm ci` in the same network conditions is unlikely to resolve the issue.

### Next actions
1. Retry dependency installation in an environment with working DNS and HTTPS access to `registry.npmjs.org` (or an approved npm mirror/cache).
2. Run `npm ci` from the lockfile, then `npm run lint` and `npm run build`.
3. Resolve any genuine TypeScript/build errors revealed after dependencies are installed.
4. Start the application and test `/api/health`, registration, verification and the principal user journeys.
5. Do not enable real-user registration or deploy the temporary deny-all Firestore rules as a finished solution.

### Current status
**Build not yet verified.** The project source and lockfile have been recovered and inspected; dependency installation is blocked by registry DNS resolution in this environment. No production deployment has been made.

## 7. Dependency and build-environment investigation — 1 January 2027

- Recovered the original source archive and the latest development workspace from the project library.
- Confirmed Node.js 22.16.0 and npm 10.9.2 are available in the current workspace.
- Confirmed `package.json` and `package-lock.json` identify the same project and version; the lockfile is v3 and contains 408 package entries with resolved package locations.
- Confirmed there is no `node_modules` directory and the npm cache is empty in this workspace.
- Repeated `npm ping` and received `EAI_AGAIN` while resolving `registry.npmjs.org`. This is a DNS/network-resolution failure in the current execution environment. It is not evidence of a package conflict or source-code defect.
- Ran the globally available TypeScript compiler as a diagnostic only. It cannot complete because project dependencies and Node type declarations are not installed; the resulting missing-module diagnostics are expected under this condition and are not treated as confirmed source defects.
- Added `.nvmrc` targeting Node 22 and matching Node/npm engine declarations.
- Added a GitHub Actions workflow to run `npm ci`, `npm run lint`, `npm run build`, and verify the Vite and server build outputs in a clean hosted environment. This workflow has been prepared but cannot run until the source is pushed to a GitHub repository with Actions enabled.

**Current status:** Dependency installation and full build remain unverified locally. The new CI workflow provides a reproducible route to test the complete install/build in a network-enabled runner. Do not deploy the application or use it to collect real personal information until CI passes and the security remediation is completed.
