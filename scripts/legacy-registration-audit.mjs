import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const PROJECT_ID = 'project-0044d789-65c0-46c4-b20';
const DATABASE_ID = 'ai-studio-learnwingrowafri-bae74cec-df87-4216-849a-2c5d25cd5a95';
const COLLECTION = 'pre_registrants';

initializeApp({ credential: applicationDefault(), projectId: PROJECT_ID });
// Named-database access is used intentionally; never fall back to (default).
const db = getFirestore(DATABASE_ID);
const auth = getAuth();

const snapshot = await db.collection(COLLECTION).get();
const docs = snapshot.docs.map((document) => document.data());

const emailCounts = new Map();
let missingEmail = 0;
let invalidEmail = 0;
let missingName = 0;
let missingRole = 0;
let sensitiveCredentialFields = 0;
let verifiedLegacyFlag = 0;
let unverifiedLegacyFlag = 0;
let unknownVerificationFlag = 0;
let existingAuthAccounts = 0;
let missingAuthAccounts = 0;
let authLookupErrors = 0;

for (const record of docs) {
  const email = typeof record.email === 'string' ? record.email.trim().toLowerCase() : '';
  if (!email) {
    missingEmail++;
  } else {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalidEmail++;
    emailCounts.set(email, (emailCounts.get(email) || 0) + 1);
  }

  if (typeof record.name !== 'string' || !record.name.trim()) missingName++;
  if (!['seeker', 'partner'].includes(record.role)) missingRole++;

  const sensitiveKeyPattern = /(password|passcode|otp|one.?time|verification.?code|verify.?code|credential|secret|token)/i;
  if (Object.keys(record).some((key) => sensitiveKeyPattern.test(key))) {
    sensitiveCredentialFields++;
  }

  if (record.verified === true) verifiedLegacyFlag++;
  else if (record.verified === false) unverifiedLegacyFlag++;
  else unknownVerificationFlag++;
}

for (const email of emailCounts.keys()) {
  try {
    await auth.getUserByEmail(email);
    existingAuthAccounts++;
  } catch (error) {
    if (error?.code === 'auth/user-not-found') missingAuthAccounts++;
    else authLookupErrors++;
  }
}

const duplicateEmailGroups = [...emailCounts.values()].filter((count) => count > 1).length;
const report = {
  mode: 'READ_ONLY_DRY_RUN',
  projectId: PROJECT_ID,
  databaseId: DATABASE_ID,
  collection: COLLECTION,
  scannedAt: new Date().toISOString(),
  totals: {
    documents: docs.length,
    uniqueNonEmptyEmails: emailCounts.size,
    duplicateEmailGroups,
    recordsMissingEmail: missingEmail,
    recordsWithInvalidEmailFormat: invalidEmail,
    recordsMissingName: missingName,
    recordsWithUnrecognisedRole: missingRole,
    recordsContainingLegacyCredentialFields: sensitiveCredentialFields,
    legacyVerifiedFlagTrue: verifiedLegacyFlag,
    legacyVerifiedFlagFalse: unverifiedLegacyFlag,
    legacyVerificationStatusUnknown: unknownVerificationFlag,
    matchingFirebaseAuthAccounts: existingAuthAccounts,
    noMatchingFirebaseAuthAccount: missingAuthAccounts,
    authenticationLookupErrors: authLookupErrors
  },
  migrationPolicy: {
    automaticMigrationPerformed: false,
    firestoreRecordsChanged: false,
    authenticationAccountsCreated: false,
    emailsSent: false,
    passwordsOrOtpValuesDisplayed: false,
    personalIdentifiersDisplayed: false,
    legacyVerificationAcceptedAsProof: false
  },
  nextGate: 'Review the protected Firestore backup, data quality report, privacy/consent basis and account-matching exceptions before authorising any migration.'
};

console.log(JSON.stringify(report, null, 2));
