import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { db, storage } from '../firebase/config';

const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx'];
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export function validateMeetingFile(file) {
  if (!file) return 'Please select a meeting document.';
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    return 'Only PDF (.pdf) and Word (.doc, .docx) documents are supported.';
  }
  if (file.type && !ALLOWED_MIME_TYPES.includes(file.type)) {
    return 'Invalid file content type. Please upload a valid PDF or Word document.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'File size exceeds the 15 MB limit.';
  }
  return null;
}

export async function listMeetings() {
  if (!db) return [];
  const q = query(collection(db, 'meetings'), orderBy('meetingDate', 'desc'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function publishMeeting({
  meetingName,
  meetingDate,
  description = '',
  visibility,
  domainId = null,
  file,
  publisher,
  onProgress,
}) {
  if (!db || !storage) {
    throw new Error('Firebase Firestore or Storage is not configured.');
  }

  const validationError = validateMeetingFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const meetingRef = doc(collection(db, 'meetings'));
  const meetingId = meetingRef.id;
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const documentPath = `meetings/${meetingId}/${safeName}`;
  const storageRef = ref(storage, documentPath);

  await new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'application/octet-stream',
    });

    uploadTask.on(
      'state_changed',
      (snapshot) => {
        if (onProgress && snapshot.totalBytes > 0) {
          const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress(pct);
        }
      },
      (err) => reject(err),
      () => resolve()
    );
  });

  await setDoc(meetingRef, {
    meetingId,
    meetingName: meetingName.trim(),
    meetingDate: Timestamp.fromDate(new Date(meetingDate)),
    description: description.trim(),
    visibility,
    domainId: visibility === 'domain' ? domainId : null,
    documentName: file.name,
    documentPath,
    documentType: file.type || 'application/octet-stream',
    uploadedBy: publisher.uid,
    publisherName: publisher.name,
    publisherRole: publisher.roleLabel,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    status: 'published',
  });

  return meetingId;
}

export async function getMeetingDocumentUrl(documentPath) {
  if (!storage || !documentPath) {
    throw new Error('Document path is unavailable.');
  }
  const storageRef = ref(storage, documentPath);
  return getDownloadURL(storageRef);
}

export async function deleteMeeting(meetingId, documentPath) {
  if (!db) throw new Error('Firestore is not configured.');
  if (storage && documentPath) {
    try {
      await deleteObject(ref(storage, documentPath));
    } catch {
      // Ignore if file already removed
    }
  }
  await deleteDoc(doc(db, 'meetings', meetingId));
}
