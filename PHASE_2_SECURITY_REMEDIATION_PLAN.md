# Phase 2 — Security Remediation and Platform Stabilisation

**Status:** Assessment and implementation plan  
**Branch:** development  
**Scope:** Registration, authentication, OTP delivery, Firestore access, administrative access and prototype data  
**Important:** This document is not a declaration that the application is production-secure. Real personal information must not be entered until the controls below are implemented and independently tested.

## 1. Confirmed source-code findings

The following findings were verified in the current `development` branch.

| Area | Current implementation | Required correction |
|---|---|---|
| Registration records | `src/lib/firebase.ts` writes pre-registration records directly from the browser | Move trusted writes and validation behind authenticated/server-controlled operations; minimise collected data |
| Passwords | `completeRegistrantProfile` writes a plaintext `password` field to Firestore | Remove password fields from profile records and use Firebase Authentication |
| OTP generation | OTP is generated in browser code with `Math.random()` | Generate OTP only on trusted server infrastructure using a cryptographically secure random generator |
| OTP storage and verification | OTP is stored in the registration document and verified by a client-side Firestore query/update | Store only a protected OTP verifier or use a managed identity verification flow; enforce expiry, one-time use and attempt limits server-side |
| OTP bypass | `777777` is accepted as a universal verification code | Remove all universal and diagnostic bypasses from deployed code |
| OTP dispatch | `/api/send-otp` accepts the code supplied by the browser | The server must generate and own the OTP; the client must never submit the code to be sent |
| OTP delivery status | SMTP/SMS fallback paths can return success without actual delivery | Return success only after the configured provider confirms acceptance; otherwise return a clear failure/pending status |
| Sensitive logging | OTP values and recipient details are logged in `server.ts` | Remove OTP and unnecessary personal-data logging; use redacted operational logs |
| Firestore rules | `firestore.rules` allows public create/get/update and broadly permissive list queries for `pre_registrants` | Deny by default, then grant narrowly scoped access after the application migration is ready |
| Profile lookup | Client queries registration records by email | Use Firebase Authentication UID as the ownership key; do not expose public email-based profile enumeration |
| Referral tracking | Browser code increments referral counts directly | Validate referral claims and update counts in a trusted server transaction; prevent self-referral and duplicate attribution |
| Admin access | `src/App.tsx` unlocks developer mode through a query-string value and localStorage flag | Remove client-side privilege claims; enforce server-verified admin roles and audit privileged actions |
| Admin data | `src/components/AdminPortal.tsx` seeds realistic-looking sample people into localStorage | Move clearly labelled synthetic fixtures into a demo-only data source; never mix them with real user records |
| Employer onboarding | `src/components/BrandHub.tsx` stores partner records in localStorage and creates random match/featured values | Replace with authenticated organisation onboarding, review/approval and transparent matching logic |

## 2. Migration sequence

### Stage A — Identity and data model
1. Confirm Firebase project ownership, enabled Authentication providers, authorised domains and current deployment environments.
2. Define identity roles: talent, employer user, institution user, platform administrator and support operator.
3. Use Firebase Authentication for credentials; associate application profiles with immutable Firebase UIDs.
4. Define separate profile, organisation, membership, verification and audit records.
5. Establish data minimisation, consent, retention and deletion requirements, including additional safeguards where children or minors may participate.

### Stage B — Secure verification
1. Move OTP generation and verification to trusted server-side code, or adopt an appropriate managed Firebase verification flow.
2. Enforce expiry, one-time consumption, attempt limits, resend cooldowns and abuse protection.
3. Configure real email/SMS providers through deployment secrets, never source files.
4. Escape user-controlled values in email templates and avoid leaking account existence.
5. Test success, failure, expiry, replay, throttling and provider outage cases.

### Stage C — Firestore authorisation
1. Inventory every collection and every client read/write.
2. Design rules around authenticated UID, organisation membership and role.
3. Keep privileged operations server-side using narrowly scoped service credentials.
4. Test rules with the Firebase Emulator Suite and automated positive/negative access tests.
5. Deploy rules only after the new client and server flows are compatible.

### Stage D — Application and operational hardening
1. Remove query-string/localStorage developer privilege.
2. Separate demo fixtures from real data.
3. Replace simulated/random assessment and employer-match outputs with explicitly labelled demo data until validated models exist.
4. Add request validation, rate limiting, secure headers, safe error responses and redacted logs.
5. Verify production deployment configuration, secret management, backups and monitoring.

## 3. Information required before live identity integration

Do not paste secrets, passwords, API tokens, service-account JSON or OTP provider credentials into GitHub issues or chat.

Before implementing and testing the live identity flow, the project owner or Firebase administrator must confirm:
- The Firebase project and database are the intended production/test projects.
- Firebase Authentication is enabled and which sign-in methods are approved.
- The deployment host and its environment-variable/secret-management facility.
- The approved transactional email and/or SMS provider.
- Whether existing Firestore records contain real people’s information and whether they must be migrated or retained.

Credentials should be configured directly in the relevant provider's secure console or deployment secret store.

## 4. Acceptance criteria

This phase is not complete until:
- No application password is stored in Firestore.
- No universal OTP or client-generated OTP remains.
- OTP codes are not logged or returned to the browser except through the intended delivery channel.
- Verification expires, is single-use and is rate-limited.
- Anonymous users cannot read or modify another person's profile.
- Users cannot grant themselves employer, institution or administrator roles.
- Privileged access is enforced server-side and auditable.
- Firestore rules pass automated allow/deny tests.
- Demo records are visibly synthetic and isolated from real records.
- Registration, login, recovery and role-based journeys pass end-to-end tests.
- Build and deployment checks pass in the target hosting environment.

## 5. Change control

- Work only on the `development` branch.
- Do not merge to `main` or deploy new Firestore rules until migration and tests pass.
- Preserve existing production data and useful functionality.
- Use synthetic test data during development.
- Record each implementation change and its test evidence in this repository.
