import { createUserWithEmailAndPassword, sendEmailVerification, signInWithEmailAndPassword, signOut, onAuthStateChanged, reload, sendPasswordResetEmail, type User } from 'firebase/auth';
import { doc, setDoc, updateDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from './firebase';

export interface TalentAccountProfile {
  name: string;
  role: 'seeker' | 'partner';
  province?: string;
  phone?: string;
}

/**
 * Creates a Firebase Authentication account and a private talent profile.
 * Passwords are handled only by Firebase Authentication and are never written
 * to Firestore. This uses a new collection and does not modify legacy records.
 */
export async function createTalentAccount(
  email: string,
  password: string,
  profile: TalentAccountProfile
): Promise<User> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || password.length < 8 || !profile.name.trim()) {
    throw new Error('Please provide a valid email, a password of at least 8 characters, and your name.');
  }

  const credential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
  try {
    await setDoc(doc(db, 'talent_profiles', credential.user.uid), {
      uid: credential.user.uid,
      email: normalizedEmail,
      name: profile.name.trim(),
      role: profile.role,
      ...(profile.province ? { province: profile.province } : {}),
      ...(profile.phone ? { phone: profile.phone.trim() } : {}),
      emailVerified: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    await sendEmailVerification(credential.user);
    return credential.user;
  } catch (error) {
    // Keep the Auth account available for recovery; do not silently delete it
    // if a profile write or email delivery fails.
    throw error;
  }
}

/** Signs in using Firebase Authentication; no password lookup in Firestore. */
export async function signInTalentAccount(email: string, password: string): Promise<User> {
  const credential = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  if (!credential.user.emailVerified) {
    await sendEmailVerification(credential.user);
    await signOut(auth);
    throw new Error('Your email is not verified yet. We have sent a fresh verification link. Please check your inbox and then sign in again.');
  }
  return credential.user;
}

export async function resendTalentVerification(user: User): Promise<void> {
  if (!user.emailVerified) await sendEmailVerification(user);
}

export async function signOutTalentAccount(): Promise<void> {
  await signOut(auth);
}

export function observeTalentAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}


export interface ExtendedTalentProfile {
  ageRange?: string;
  race?: string;
  nationality?: string;
  careerInterest?: string;
  bio?: string;
  qualification?: string;
  skills?: string[];
  avatar?: string;
}

/** Refreshes Firebase's verification state after the user follows the email link. */
export async function refreshTalentVerification(): Promise<User | null> {
  const user = auth.currentUser;
  if (!user) return null;
  await reload(user);
  return auth.currentUser;
}

/** Saves the extended profile only after Firebase confirms the email is verified. */
export async function completeTalentProfile(
  user: User,
  profile: ExtendedTalentProfile
): Promise<void> {
  await reload(user);
  await user.getIdToken(true);
  if (!auth.currentUser?.emailVerified) {
    throw new Error('Please verify your email address before completing your profile.');
  }
  const allowedProfile = {
    ...(profile.ageRange ? { ageRange: profile.ageRange } : {}),
    ...(profile.race ? { race: profile.race } : {}),
    ...(profile.nationality ? { nationality: profile.nationality } : {}),
    ...(profile.careerInterest ? { careerInterest: profile.careerInterest } : {}),
    ...(profile.bio ? { bio: profile.bio.trim().slice(0, 1000) } : {}),
    ...(profile.qualification ? { qualification: profile.qualification } : {}),
    ...(profile.skills ? { skills: profile.skills.slice(0, 5) } : {}),
    ...(profile.avatar ? { avatar: profile.avatar } : {}),
    emailVerified: true,
    profileCompleted: true,
    updatedAt: serverTimestamp()
  };
  await updateDoc(doc(db, 'talent_profiles', user.uid), allowedProfile);
}

/** Reads only the authenticated user's own profile. */
export async function getTalentProfile(user: User): Promise<Record<string, unknown> | null> {
  const snapshot = await getDoc(doc(db, 'talent_profiles', user.uid));
  return snapshot.exists() ? snapshot.data() : null;
}


/** Sends a Firebase-managed password reset email. */
export async function requestTalentPasswordReset(email: string): Promise<void> {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new Error('Enter a valid email address to request a password reset.');
  }
  await sendPasswordResetEmail(auth, normalizedEmail);
}


/** Updates editable basic details on the signed-in user's own profile. */
export async function updateTalentBasicProfile(
  user: User,
  profile: { name: string; province: string; ageRange?: string; race?: string; nationality?: string }
): Promise<void> {
  if (auth.currentUser?.uid !== user.uid || !user.emailVerified) {
    throw new Error('A verified signed-in account is required to update this profile.');
  }
  await updateDoc(doc(db, 'talent_profiles', user.uid), {
    name: profile.name.trim().slice(0, 120),
    province: profile.province,
    ...(profile.ageRange ? { ageRange: profile.ageRange } : {}),
    ...(profile.race ? { race: profile.race } : {}),
    ...(profile.nationality ? { nationality: profile.nationality } : {}),
    updatedAt: serverTimestamp()
  });
}
