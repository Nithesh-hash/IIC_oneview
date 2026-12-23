import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../firebase/config';

export async function listMembers({ domainId = null, status = null, maxResults = 200 } = {}) {
  if (!db) return [];
  const constraints = [];
  if (domainId) constraints.push(where('domainId', '==', domainId));
  if (status) constraints.push(where('status', '==', status));
  constraints.push(orderBy('name', 'asc'));
  constraints.push(limit(maxResults));

  const q = query(collection(db, 'members'), ...constraints);
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getMemberById(memberId) {
  if (!db || !memberId) return null;
  const snap = await getDoc(doc(db, 'members', memberId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function createMember(payload) {
  if (!db) throw new Error('Firestore is not configured.');
  const normalized = {
    ...payload,
    email: (payload.email || '').trim().toLowerCase(),
    regNo: (payload.regNo || '').trim().toUpperCase(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const ref = await addDoc(collection(db, 'members'), normalized);
  return ref.id;
}

export async function updateMember(memberId, updates) {
  if (!db || !memberId) throw new Error('Firestore is not configured.');
  const ref = doc(db, 'members', memberId);
  await updateDoc(ref, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function assignMemberRole({ memberId, role, domainId }) {
  if (!functions) throw new Error('Cloud Functions not configured.');
  const fn = httpsCallable(functions, 'assignUserRole');
  const result = await fn({ memberId, role, domainId });
  return result.data;
}

export async function listDomains() {
  if (!db) return [];
  const q = query(collection(db, 'domains'), orderBy('name', 'asc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function createDomain(payload) {
  if (!db) throw new Error('Firestore is not configured.');
  const ref = await addDoc(collection(db, 'domains'), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}
