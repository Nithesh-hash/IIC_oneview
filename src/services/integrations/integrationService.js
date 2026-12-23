import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions, smartAttDb, odTrackerDb } from '../firebase/config';

export async function listEvents({ domainId = null, maxResults = 100 } = {}) {
  if (!db) return [];
  const constraints = [];
  if (domainId) constraints.push(where('domainId', '==', domainId));
  constraints.push(orderBy('date', 'desc'));
  constraints.push(limit(maxResults));
  const q = query(collection(db, 'events'), ...constraints);
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getEventById(eventId) {
  if (!db || !eventId) return null;
  const snap = await getDoc(doc(db, 'events', eventId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function listAttendanceSummaries({ memberId = null, regNo = null, eventId = null, maxResults = 200 } = {}) {
  if (smartAttDb) {
    const constraints = [];
    if (regNo) constraints.push(where('regNo', '==', String(regNo).trim().toUpperCase()));
    if (eventId) constraints.push(where('eventId', '==', eventId));
    constraints.push(limit(maxResults));
    const q = query(collection(smartAttDb, 'event_attendance_records'), ...constraints);
    const snap = await getDocs(q);
    const seen = new Set();
    const results = [];
    for (const d of snap.docs) {
      const data = d.data();
      const item = {
        id: d.id,
        regNo: data.regNo || '',
        eventId: data.eventId || '',
        eventName: data.eventName || data.eventId || 'Untitled Event',
        eventDate: data.eventDate || null,
        attendanceStatus: data.status || 'Unknown',
        sourceApp: 'smart_attendance',
      };
      const key = `${item.regNo.toUpperCase()}::${item.eventName}::${item.eventDate || ''}`;
      if (!seen.has(key)) {
        seen.add(key);
        results.push(item);
      }
    }
    return results;
  }

  if (!db) return [];
  const constraints = [];
  if (memberId) constraints.push(where('memberId', '==', memberId));
  if (regNo) constraints.push(where('regNo', '==', regNo));
  if (eventId) constraints.push(where('eventId', '==', eventId));
  constraints.push(limit(maxResults));
  const q = query(collection(db, 'attendance_summary'), ...constraints);
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function listOdSummaries({ memberId = null, regNo = null, eventId = null, maxResults = 200 } = {}) {
  if (odTrackerDb) {
    const constraints = [];
    if (regNo) constraints.push(where('registrationNumber', '==', String(regNo).trim().toUpperCase()));
    if (eventId) constraints.push(where('eventId', '==', eventId));
    constraints.push(limit(maxResults));
    const q = query(collection(odTrackerDb, 'od_records'), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        regNo: data.registrationNumber || '',
        eventId: data.eventId || '',
        eventName: data.eventName || data.eventId || 'Untitled Event',
        odDate: data.odDate || null,
        startTime: data.startTime || null,
        endTime: data.endTime || null,
        odStatus: data.segregationStatus || 'Unknown',
        updatedAt: data.updatedAt || null,
        sourceApp: 'od_tracker',
      };
    });
  }

  if (!db) return [];
  const constraints = [];
  if (memberId) constraints.push(where('memberId', '==', memberId));
  if (regNo) constraints.push(where('regNo', '==', regNo));
  if (eventId) constraints.push(where('eventId', '==', eventId));
  constraints.push(limit(maxResults));
  const q = query(collection(db, 'od_summary'), ...constraints);
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function listIntegrations() {
  if (!db) return [];
  const snap = await getDocs(collection(db, 'integrations'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function listSyncLogs(maxResults = 50) {
  if (!db) return [];
  const q = query(collection(db, 'sync_logs'), orderBy('startedAt', 'desc'), limit(maxResults));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function listAuditLogs(maxResults = 50) {
  if (!db) return [];
  const q = query(collection(db, 'audit_logs'), orderBy('timestamp', 'desc'), limit(maxResults));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function triggerManualSync(sourceKey) {
  if (!functions) throw new Error('Cloud Functions not configured.');
  const fn = httpsCallable(functions, 'triggerSync');
  const res = await fn({ sourceKey });
  return res.data;
}

export async function fetchLiveMemberInsights(regNo) {
  if (!functions) throw new Error('Cloud Functions not configured.');
  const fn = httpsCallable(functions, 'getLiveMemberInsights');
  const res = await fn({ regNo });
  return res.data;
}
