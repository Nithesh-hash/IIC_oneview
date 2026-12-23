import { useState } from 'react';
import { ShieldCheck, AlertCircle, CheckCircle2, Search, ArrowLeft } from 'lucide-react';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../services/firebase/config';
import { useAuth } from '../contexts/AuthContext';
import { IIC_ROSTER } from '../constants/iicRoster';

export function LoginPage() {
  const { signInWithEmail, refreshProfile, isFirebaseConfigured, authError } = useAuth();
  const [view, setView] = useState('login'); // 'login' | 'register'

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register state
  const [regNoInput, setRegNoInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifiedMember, setVerifiedMember] = useState(null);
  const [registerEmail, setRegisterEmail] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await signInWithEmail(loginEmail.trim().toLowerCase(), loginPassword.trim());
    } catch (err) {
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found') {
        setErrorMsg('You have not registered yet, or your password is incorrect. Please click Register below.');
      } else {
        setErrorMsg(err.message || 'Invalid email or registration number.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyRegNo = async () => {
    const normalized = regNoInput.trim().toUpperCase();
    if (!normalized) {
      setErrorMsg('Please enter your Registration Number.');
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setVerifiedMember(null);
    setVerifying(true);
    try {
      if (db) {
        const q = query(collection(db, 'members'), where('regNo', '==', normalized), limit(1));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const docSnap = snap.docs[0];
          const data = docSnap.data();
          setVerifiedMember({ id: docSnap.id, regNo: normalized, ...data });
          if (data.email) setRegisterEmail(data.email);
          return;
        }
      }

      const rosterMatch = IIC_ROSTER[normalized];
      if (rosterMatch) {
        setVerifiedMember({ id: normalized, regNo: normalized, ...rosterMatch });
      } else {
        setErrorMsg(`No IIC member found with Registration Number ${normalized}.`);
      }
    } catch (err) {
      const rosterMatch = IIC_ROSTER[normalized];
      if (rosterMatch) {
        setVerifiedMember({ id: normalized, regNo: normalized, ...rosterMatch });
      } else {
        setErrorMsg(err.message || 'Failed to verify registration number.');
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!verifiedMember) {
      setErrorMsg('Please verify your Registration Number first.');
      return;
    }
    const emailClean = registerEmail.trim().toLowerCase();
    if (!emailClean.endsWith('@vitstudent.ac.in') && !emailClean.endsWith('@vit.ac.in')) {
      setErrorMsg('Please enter your @vitstudent.ac.in or @vit.ac.in email.');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);
    try {
      const defaultPassword = verifiedMember.regNo;
      const cred = await createUserWithEmailAndPassword(auth, emailClean, defaultPassword);
      await updateProfile(cred.user, { displayName: verifiedMember.name });
      await setDoc(
        doc(db, 'members', cred.user.uid),
        {
          uid: cred.user.uid,
          regNo: verifiedMember.regNo,
          name: verifiedMember.name,
          designation: verifiedMember.designation || 'Member',
          domainId: verifiedMember.domainId || 'innovations',
          role: verifiedMember.role || 'member',
          email: emailClean,
          status: 'active',
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      await refreshProfile();
      setSuccessMsg('Account registered and signed in.');
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-navy-950 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">IIC OneView</h1>
            <p className="text-xs text-slate-500">
              Unified IIC Management &amp; Intelligence Platform • VIT
            </p>
          </div>
        </div>

        {(errorMsg || authError) && (
          <div className="mb-4 flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg || authError}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {view === 'login' ? (
          <div className="space-y-4">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Email ID (Username)
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="name@vitstudent.ac.in"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-navy-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Password (Registration Number)
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="24MIS0319"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-navy-700 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !isFirebaseConfigured}
                className="w-full rounded-md bg-navy-950 px-4 py-2 text-sm font-medium text-white hover:bg-navy-900 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? 'Signing in...' : 'Login'}
              </button>
            </form>

            <div className="border-t border-slate-100 pt-4 text-center">
              <p className="mb-2 text-xs text-slate-500">Don&apos;t have an account yet?</p>
              <button
                type="button"
                onClick={() => {
                  setView('register');
                  setErrorMsg(null);
                }}
                className="w-full rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Register
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => {
                setView('login');
                setErrorMsg(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Login
            </button>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Registration Number
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={regNoInput}
                  onChange={(e) => setRegNoInput(e.target.value)}
                  placeholder="24MIS0319"
                  className="flex-1 rounded-md border border-slate-300 px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-navy-700 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleVerifyRegNo}
                  disabled={verifying || !isFirebaseConfigured}
                  className="inline-flex items-center gap-1.5 rounded-md bg-navy-950 px-3 py-2 text-xs font-medium text-white hover:bg-navy-900 disabled:opacity-50"
                >
                  <Search className="h-3.5 w-3.5" />
                  {verifying ? 'Checking...' : 'Verify'}
                </button>
              </div>
            </div>

            {verifiedMember && (
              <form onSubmit={handleRegister} className="space-y-3 border-t border-slate-100 pt-4">
                <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs">
                  <div className="font-semibold text-emerald-900">{verifiedMember.name}</div>
                  <div className="mt-0.5 text-emerald-700">
                    {verifiedMember.designation || 'Member'} • {verifiedMember.domainId || 'IIC'}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    VIT Email (@vitstudent.ac.in)
                  </label>
                  <input
                    type="email"
                    required
                    value={registerEmail}
                    onChange={(e) => setRegisterEmail(e.target.value)}
                    placeholder="name@vitstudent.ac.in"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div className="text-[11px] text-slate-500">
                  Your Registration Number (<span className="font-mono">{verifiedMember.regNo}</span>) will be set as your login password.
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-md bg-navy-950 px-4 py-2 text-sm font-medium text-white hover:bg-navy-900 disabled:opacity-50"
                >
                  {submitting ? 'Registering...' : 'Complete Registration'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
