import { createUserWithEmailAndPassword, sendEmailVerification, signInWithEmailAndPassword, signOut, onAuthStateChanged, type User } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getApp } from 'firebase/app';
import { db } from './firebase';

const auth = getAuth(getApp());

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
    await signOut(auth);
    throw new Error('Please verify your email address before signing in. Use the verification link sent to your inbox.');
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
