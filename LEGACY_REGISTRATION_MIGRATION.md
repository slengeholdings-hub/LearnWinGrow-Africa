# Legacy Registration Migration — Controlled Runbook

**Status:** Preparation and read-only audit only  
**Branch:** development  
**Target Firebase project:** `project-0044d789-65c0-46c4-b20`  
**Target Firestore database:** `ai-studio-learnwingrowafri-bae74cec-df87-4216-849a-2c5d25cd5a95`  
**Source collection:** `pre_registrants`  
**Destination collection:** `talent_profiles`

## 1. Non-negotiable safeguards

- Do not delete, rename, overwrite, or bulk-update any document in `pre_registrants`.
- Do not copy legacy plaintext passwords, OTPs, verification codes, referral secrets, or other credential material into Firebase Authentication or `talent_profiles`.
- A legacy `verified: true` flag is not proof of current email ownership. Every migrated account must complete Firebase email verification.
- Do not create accounts or send activation messages until the project owner has approved the lawful basis, privacy notice, communication wording, and contact list.
- Never place service-account JSON, private keys, passwords, exported personal data, or recipient lists in this Git repository or in a chat.
- Keep this migration read-only until the approval gates below have been completed.

## 2. Stage 1 — Read-only inventory (implemented)

The script `scripts/legacy-registration-audit.mjs` reads the source collection and checks:
- Total source document count.
- Missing and malformed email addresses.
- Duplicate email groups.
- Missing names and unrecognised roles.
- Presence of legacy credential fields (counts only; values are never printed).
- Legacy verification-flag counts.
- Whether matching Firebase Authentication accounts already exist.

It prints aggregate counts only. It does not print names, email addresses, document contents, passwords, OTPs, or other personal identifiers. It does not modify Firestore, create accounts, or send messages.

### Run the audit in Google Cloud Shell

Use an account authorised to read the named Firebase project. Confirm the active project before running anything.

```bash
gcloud config set project project-0044d789-65c0-46c4-b20
gcloud auth application-default login
mkdir -p ~/lwga-legacy-audit
cd ~/lwga-legacy-audit
npm init -y
npm install firebase-admin
```

Copy the script from the `development` branch into this temporary Cloud Shell directory as `legacy-registration-audit.mjs`, then run:

```bash
node legacy-registration-audit.mjs
```

The report is aggregate-only. Share the counts and any errors, not an export of the underlying records. If the script cannot access the named non-default Firestore database, stop and have the Firebase administrator confirm the database ID and IAM permissions; do not substitute the default database.

## 3. Stage 2 — Protected backup and data-quality review (not yet authorised)

Before any write operation:
1. Confirm the Firebase project and database with the project owner.
2. Create and verify a Firestore backup/export in a restricted Google Cloud Storage location with access limited to authorised administrators.
3. Record the backup timestamp, export operation status, retention period, and restoration procedure.
4. Confirm the four records are the complete intended migration cohort; the current count may change and must be rechecked.
5. Review duplicate, missing, invalid and mismatched email cases without placing personal data in GitHub.
6. Confirm the privacy notice, original registration consent, retention purpose and lawful basis for contacting each registrant about account activation.
7. Decide whether each record is eligible, requires manual review, or should remain archived.

A backup is not complete merely because an export command was started. Verify that the export operation completed successfully and that a restoration path exists.

## 4. Stage 3 — Account activation design (not yet implemented)

For each individually approved record:
1. Match by a normalised email address; never infer identity from name alone.
2. Check for an existing Firebase Authentication account and resolve conflicts manually.
3. Create a Firebase Authentication account using a cryptographically random, unshared temporary credential generated only in a trusted server-side environment. Never reuse a legacy Firestore password.
4. Create a destination `talent_profiles/{uid}` record using the immutable Firebase UID, approved name, role and only the minimum necessary profile fields.
5. Set `emailVerified: false` and do not carry forward the legacy verification flag as proof.
6. Send an approved account-activation / password-reset link through a configured transactional email provider. Do not send credentials.
7. Require the registrant to set their own password and verify email through Firebase.
8. Keep a restricted migration ledger containing source document ID, destination UID, status, timestamps and non-secret error codes. Do not log passwords, reset links, OTPs or full profile payloads.
9. Make the operation idempotent: rerunning it must not create duplicate accounts or overwrite an existing profile.

No activation email provider or server-side migration endpoint is configured in this repository at present. Do not run account creation from the browser.

## 5. Stage 4 — Reconciliation and cutover (not yet authorised)

- Reconcile source count, eligible records, created accounts, activation messages accepted by the provider, duplicate cases and failures.
- Confirm users can activate, verify, sign in, reset passwords and access only their own profiles.
- Keep source records read-only and retained under the approved retention policy.
- Do not delete the source collection as part of cutover.
- Only consider archival or deletion after explicit owner approval, legal/privacy review, verified backup and a documented retention decision.

## 6. Current implementation status

| Control | Status |
|---|---|
| Source collection preserved | Yes |
| Anonymous client access to legacy collection denied in proposed rules | Yes — rules are not deployed from this repository |
| Read-only aggregate audit script | Added |
| Backup and restore evidence | Pending |
| Privacy / contact approval | Pending |
| Per-record eligibility review | Pending |
| Trusted account creation and activation service | Not implemented |
| End-to-end migration test | Pending |
| Production migration | Not authorised |

## 7. Stop conditions

Stop without making changes if the project/database identity is uncertain, backup cannot be verified, records contain conflicting identities, email ownership cannot be established, consent/lawful basis is unclear, IAM access is insufficient, or an account already exists and cannot be confidently matched.

**The migration is not complete until each registrant activates and verifies their own account.**
