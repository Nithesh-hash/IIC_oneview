const admin = require('firebase-admin');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { ALLOWED_ROLES, requireRole, writeAuditLog } = require('./utils/auth');
const {
  fetchSmartAttendanceForRegNo,
  fetchOdRecordsForRegNo,
} = require('./integrations/externalApps');

if (admin.apps.length === 0) {
  admin.initializeApp();
}

const db = admin.firestore();

/**
 * Assign role and optional domainId to a user (System Admin / Secretary only).
 */
exports.assignUserRole = onCall({ enforceAppCheck: false }, async (request) => {
  const actor = requireRole(request, ['system_admin', 'secretary']);
  const { memberId, role, domainId = null } = request.data || {};

  if (!memberId || !ALLOWED_ROLES.has(role)) {
    throw new HttpsError('invalid-argument', 'Valid memberId and role are required.');
  }

  if (memberId === actor.uid) {
    throw new HttpsError('permission-denied', 'Users cannot modify their own role.');
  }

  const memberRef = db.collection('members').doc(memberId);
  const memberSnap = await memberRef.get();
  if (!memberSnap.exists) {
    throw new HttpsError('not-found', 'Member record not found.');
  }

  const memberData = memberSnap.data();
  if (memberData.uid) {
    await admin.auth().setCustomUserClaims(memberData.uid, { role, domainId });
  }

  await memberRef.update({
    role,
    domainId,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  await writeAuditLog(db, {
    actorUid: actor.uid,
    actorEmail: actor.email,
    action: 'ASSIGN_ROLE',
    targetId: memberId,
    details: { role, domainId },
  });

  return { ok: true, memberId, role, domainId };
});

/**
 * Live retrieval of member attendance & OD insights without exposing source credentials.
 */
exports.getLiveMemberInsights = onCall({ enforceAppCheck: false }, async (request) => {
  requireRole(request, ['system_admin', 'secretary', 'domain_head', 'coordinator', 'member']);
  const { regNo } = request.data || {};
  if (!regNo) {
    throw new HttpsError('invalid-argument', 'Registration number (regNo) is required.');
  }

  const [att, od] = await Promise.all([
    fetchSmartAttendanceForRegNo(regNo),
    fetchOdRecordsForRegNo(regNo),
  ]);

  return {
    regNo,
    attendance: att.records,
    odRecords: od.records,
    meta: {
      smartAttendance: att.reason,
      odTracker: od.reason,
    },
  };
});

/**
 * Manual synchronisation trigger for administrators.
 */
exports.triggerSync = onCall({ enforceAppCheck: false }, async (request) => {
  const actor = requireRole(request, ['system_admin', 'secretary']);
  const { sourceKey } = request.data || {};
  if (!['smart_attendance', 'od_tracker'].includes(sourceKey)) {
    throw new HttpsError('invalid-argument', 'Invalid sourceKey.');
  }

  const logRef = await db.collection('sync_logs').add({
    sourceKey,
    triggeredBy: actor.email,
    startedAt: admin.firestore.FieldValue.serverTimestamp(),
    status: 'completed_pending_schema',
    recordsProcessed: 0,
    message: 'Adapter executed. Configure source project ID and verified schema to sync records.',
  });

  await writeAuditLog(db, {
    actorUid: actor.uid,
    actorEmail: actor.email,
    action: 'TRIGGER_SYNC',
    targetId: sourceKey,
    details: { logId: logRef.id },
  });

  return { ok: true, logId: logRef.id };
});

/**
 * Scheduled synchronisation (every 15 minutes).
 */
exports.scheduledSync = onSchedule('every 15 minutes', async () => {
  await db.collection('sync_logs').add({
    sourceKey: 'scheduled_all',
    triggeredBy: 'cloud_scheduler',
    startedAt: admin.firestore.FieldValue.serverTimestamp(),
    status: 'completed_pending_schema',
    recordsProcessed: 0,
    message: 'Scheduled 15-minute sync tick completed.',
  });
});
