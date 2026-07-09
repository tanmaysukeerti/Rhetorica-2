import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';
import { UserProfile } from '../types';

const firebaseConfig = {
  apiKey: "AIzaSyAV3xoQHCf8cEI2KXDTrGh09ileE4dLIT4",
  authDomain: "planar-domain-0n50x.firebaseapp.com",
  projectId: "planar-domain-0n50x",
  storageBucket: "planar-domain-0n50x.firebasestorage.app",
  messagingSenderId: "143677430786",
  appId: "1:143677430786:web:35da7ad9b7c2194d5e1b1b"
};

const databaseId = "ai-studio-rhetorica-16f0b792-500a-4bc8-911a-51f1322ec8e4";

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth
export const auth = getAuth(app);

// Initialize Firestore with custom databaseId
export const db = getFirestore(app, databaseId || '(default)');

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function applyAdminPrivileges(profile: UserProfile): UserProfile {
  if (profile.email && (profile.email.toLowerCase() === 'admin@rhetorica.com' || profile.email.toLowerCase() === 'tanusukeerti@gmail.com' || profile.email.toLowerCase() === 'rhetorica@gmail.com')) {
    profile.stats.hearts = 9999;
    profile.stats.unlockedModules = [
      'policy_mod1', 'policy_mod2', 'policy_mod3',
      'pf_mod1', 'pf_mod2', 'pf_mod3',
      'ld_mod1', 'ld_mod2', 'ld_mod3',
      'bp_mod1', 'bp_mod2', 'bp_mod3',
      'ws_mod1', 'ws_mod2', 'ws_mod3'
    ];
  }
  return profile;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const docRef = doc(db, 'users', uid);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return applyAdminPrivileges(docSnap.data() as UserProfile);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }
  return null;
}

export async function saveUserProfile(uid: string, profile: UserProfile): Promise<void> {
  try {
    const docRef = doc(db, 'users', uid);
    await setDoc(docRef, applyAdminPrivileges(profile), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export default app;
