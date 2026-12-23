
const admin = require('firebase-admin');

/**
 * Initialise a named Firebase Admin app instance for an external project.
 * Credentials must be provided via Google Cloud IAM or environment secrets,
 * never committed to the repository.
 */
function getExternalApp(appName, projectId) {
  if (!projectId) return null;
  const existing = admin.apps.find((a) => a && a.name === appName);
  if (existing) return existing;

  return admin.initializeApp(
    {
      projectId,
    },
    appName
  );
}

/**
 * Read-only adapter for Smart Attendance Segregator (Project B: smart-att-iic).
 * Verified collection: `event_attendance_records`
 * Fields: regNo, eventId, eventName, eventDate, status, scannedAt, school, branch
 */
async function fetchSmartAttendanceForRegNo(regNo) {
  const projectId = process.env.SMART_ATTENDANCE_PROJECT_ID || 'smart-att-iic';
  const app = getExternalApp('smart-attendance-source', projectId);
  if (!app) {
    return {
      connected: false,
      records: [],
      reason: 'SMART_ATTENDANCE_PROJECT_ID is not configured.',
    };
  }

  const sourceDb = app.firestore();
  const snap = await sourceDb
    .collection('event_attendance_records')
    .where('regNo', '==', String(regNo).trim().toUpperCase())
    .limit(100)
    .get();

  const records = snap.docs.map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      regNo: d.regNo || regNo,
      eventId: d.eventId || null,
      eventName: d.eventName || d.eventId || 'Untitled Event',
      eventDate: d.eventDate || null,
      attendanceStatus: d.status || 'Unknown',
      scannedAt: d.scannedAt || null,
      sourceApp: 'smart_attendance',
    };
  });

  return {
    connected: true,
    records,
    reason: `Fetched ${records.length} attendance record(s) from ${projectId}.`,
  };
}

/**
 * Read-only adapter for OD Tracking System (Project C: od-tracker-iic).
 * Verified collection: `od_records`
 * Fields: registrationNumber, eventId, eventName, odDate, segregationStatus, published, updatedAt
 */
async function fetchOdRecordsForRegNo(regNo) {
  const projectId = process.env.OD_TRACKER_PROJECT_ID || 'od-tracker-iic';
  const app = getExternalApp('od-tracker-source', projectId);
  if (!app) {
    return {
      connected: false,
      records: [],
      reason: 'OD_TRACKER_PROJECT_ID is not configured.',
    };
  }

  const sourceDb = app.firestore();
  const snap = await sourceDb
    .collection('od_records')
    .where('registrationNumber', '==', String(regNo).trim().toUpperCase())
    .limit(100)
    .get();

  const records = snap.docs.map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      regNo: d.registrationNumber || regNo,
      eventId: d.eventId || null,
      eventName: d.eventName || d.eventId || 'Untitled Event',
      odDate: d.odDate || null,
      odStatus: d.segregationStatus || 'Unknown',
      published: Boolean(d.published),
      updatedAt: d.updatedAt || null,
      sourceApp: 'od_tracker',
    };
  });

  return {
    connected: true,
    records,
    reason: `Fetched ${records.length} OD record(s) from ${projectId}.`,
  };
}

module.exports = {
  getExternalApp,
  fetchSmartAttendanceForRegNo,
  fetchOdRecordsForRegNo,
};
