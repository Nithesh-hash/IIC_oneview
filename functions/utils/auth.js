const { HttpsError } = require('firebase-functions/v2/https');
const admin = require('firebase-admin');

const ALLOWED_ROLES = new Set([
  'system_admin',
  'secretary',
  'domain_head',
  'coordinator',
  'member',
]);

function requireAuth(request) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication is required.');
  }
  return request.auth;
}

function requireRole(request, allowedRoles) {
  const auth = requireAuth(request);
  const role = auth.token?.role || 'member';
  if (!allowedRoles.includes(role)) {
    throw new HttpsError('permission-denied', 'Insufficient permissions for this operation.');
  }
  return { uid: auth.uid, email: auth.token?.email || '', role };
}

async function writeAuditLog(db, { actorUid, actorEmail, action, targetId, details = {} }) {
  await db.collection('audit_logs').add({
    actorUid,
    actorEmail,
    action,
    targetId,
    details,
    timestamp: admin.firestore.FieldValue.serverTimestamp(),
  });
}

module.exports = {
  ALLOWED_ROLES,
  requireAuth,
  requireRole,
  writeAuditLog,
};
