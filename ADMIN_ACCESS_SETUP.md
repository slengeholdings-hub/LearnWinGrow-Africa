# Administrator Access Provisioning — Internal Only

## Purpose

The Admin Portal is protected by a Firebase Authentication custom claim named `admin`. A user is an administrator only when a trusted project owner or operator sets this claim through the Firebase Admin SDK. A registration form, browser setting, URL parameter, local-storage value, or Firestore profile field cannot grant administrator access.

## Current state

- The application checks the signed-in user's Firebase ID token for `admin: true`.
- Unauthenticated and non-administrator users are denied access to the Admin Portal route.
- No administrator email address or account has been provisioned by this change.
- The project owner must decide which named account(s) should receive administrator access before provisioning.
- Never publish service-account private keys or paste them into browser code, GitHub files, chat, or the repository.

## Provision an administrator (trusted operator only)

Use Google Cloud Shell or another trusted environment with the Google Cloud CLI authenticated as a project owner and Application Default Credentials available. Confirm the active project is:

`project-0044d789-65c0-46c4-b20`

Install the Firebase Admin SDK in a temporary working directory:

```bash
mkdir -p ~/lwga-admin-provisioning
cd ~/lwga-admin-provisioning
npm init -y
npm install firebase-admin
```

Create a temporary script named `set-admin.mjs` with the following content. Replace the email with the exact, verified email address of the account approved by the platform owner.

```js
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const projectId = 'project-0044d789-65c0-46c4-b20';
const email = 'REPLACE-WITH-APPROVED-ADMIN-EMAIL';

initializeApp({ credential: applicationDefault(), projectId });

const auth = getAuth();
const user = await auth.getUserByEmail(email);

if (!user.emailVerified) {
  throw new Error('Refusing to grant administrator access to an unverified email.');
}

await auth.setCustomUserClaims(user.uid, { ...(user.customClaims || {}), admin: true });
await auth.revokeRefreshTokens(user.uid);

console.log(`Administrator claim provisioned for ${user.email} (${user.uid}).`);
```

Run it:

```bash
gcloud config set project project-0044d789-65c0-46c4-b20
gcloud auth application-default login
node set-admin.mjs
```

The administrator must sign out and sign in again so Firebase issues a refreshed ID token. Verify the Admin Portal is accessible only to that account.

## Revoke administrator access

Use a trusted Firebase Admin SDK environment and the exact approved administrator account. Remove only the `admin` claim while preserving any other custom claims, then revoke refresh tokens:

```js
const user = await auth.getUserByEmail(email);
const claims = { ...(user.customClaims || {}) };
delete claims.admin;
await auth.setCustomUserClaims(user.uid, claims);
await auth.revokeRefreshTokens(user.uid);
```

## Operational controls

1. Keep the number of administrators to the minimum required.
2. Require strong passwords and multi-factor authentication for administrator Google/Firebase accounts where available.
3. Record who approved each administrator and when access was granted or revoked.
4. Do not grant claims to an account merely because its profile says `role: 'partner'` or `role: 'seeker'`.
5. Revisit this procedure before enabling administrator write operations or connecting the portal to live candidate data.
6. Treat this client-side route gate as one layer. Any future privileged server endpoint must independently verify the Firebase ID token and administrator claim on the server.

## Validation checklist

- [ ] Approved administrator account exists in Firebase Authentication.
- [ ] Email is verified.
- [ ] Administrator claim is set by a trusted Admin SDK operator.
- [ ] Administrator signs out and signs back in.
- [ ] Administrator can open the Admin Portal.
- [ ] A normal verified talent account cannot open the Admin Portal.
- [ ] A signed-out browser cannot open the Admin Portal.
- [ ] No service-account credential or private key is committed to this repository.
