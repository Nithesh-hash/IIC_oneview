import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../services/firebase/config';
import { ROLES } from '../constants/roles';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [memberProfile, setMemberProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const loadMemberProfile = useCallback(async (firebaseUser) => {
    if (!db || !firebaseUser) {
      setMemberProfile(null);
      return null;
    }

    try {
      const tokenResult = await firebaseUser.getIdTokenResult();
      const claimRole = tokenResult?.claims?.role || null;
      const claimDomainId = tokenResult?.claims?.domainId || null;

      // First try direct lookup by uid
      const directRef = doc(db, 'members', firebaseUser.uid);
      const directSnap = await getDoc(directRef);

      if (directSnap.exists()) {
        const data = directSnap.data();
        const profile = {
          id: directSnap.id,
          ...data,
          role: claimRole || data.role || ROLES.MEMBER,
          domainId: claimDomainId || data.domainId || null,
        };
        setMemberProfile(profile);
        return profile;
      }

      // Fallback: lookup by email
      if (firebaseUser.email) {
        const q = query(
          collection(db, 'members'),
          where('email', '==', firebaseUser.email.toLowerCase()),
          limit(1)
        );
        const snap = await getDocs(q);
        if (!snap.empty) {
          const matched = snap.docs[0];
          const data = matched.data();
          const profile = {
            id: matched.id,
            ...data,
            role: claimRole || data.role || ROLES.MEMBER,
            domainId: claimDomainId || data.domainId || null,
          };
          setMemberProfile(profile);
          return profile;
        }
      }

      // Authenticated user without a provisioned member record yet
      const fallbackProfile = {
        id: firebaseUser.uid,
        uid: firebaseUser.uid,
        name: firebaseUser.displayName || firebaseUser.email || 'Unprovisioned User',
        email: firebaseUser.email || '',
        role: claimRole || ROLES.MEMBER,
        domainId: claimDomainId || null,
        status: 'pending',
        unprovisioned: true,
      };
      setMemberProfile(fallbackProfile);
      return fallbackProfile;
    } catch (err) {
      setAuthError(err.message || 'Failed to load member profile.');
      setMemberProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setAuthError(null);
      if (firebaseUser) {
        setUser(firebaseUser);
        await loadMemberProfile(firebaseUser);
      } else {
        setUser(null);
        setMemberProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [loadMemberProfile]);

  const signInWithEmail = async (email, password) => {
    if (!auth) throw new Error('Firebase Authentication is not configured.');
    setAuthError(null);
    return signInWithEmailAndPassword(auth, email, password);
  };

  const signInWithGoogle = async () => {
    if (!auth) throw new Error('Firebase Authentication is not configured.');
    setAuthError(null);
    const provider = new GoogleAuthProvider();
    return signInWithPopup(auth, provider);
  };

  const signOut = async () => {
    if (!auth) return;
    await firebaseSignOut(auth);
    setUser(null);
    setMemberProfile(null);
  };

  const refreshProfile = async () => {
    if (user) {
      await loadMemberProfile(user);
    }
  };

  const value = {
    user,
    memberProfile,
    role: memberProfile?.role || ROLES.MEMBER,
    domainId: memberProfile?.domainId || null,
    loading,
    authError,
    isFirebaseConfigured,
    signInWithEmail,
    signInWithGoogle,
    signOut,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
