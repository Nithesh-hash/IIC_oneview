import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { getStorage } from 'firebase/storage';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let app = null;
let auth = null;
let db = null;
let functions = null;
let storage = null;
let smartAttDb = null;
let odTrackerDb = null;

if (isFirebaseConfigured) {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  auth = getAuth(app);
  db = getFirestore(app);
  functions = getFunctions(app, 'us-central1');
  storage = getStorage(app);

  const appCheckSiteKey = import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY;
  if (appCheckSiteKey && typeof window !== 'undefined') {
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  }
}

if (import.meta.env.VITE_SMART_ATT_API_KEY && import.meta.env.VITE_SMART_ATT_PROJECT_ID) {
  const smartAttApp =
    getApps().find((a) => a.name === 'smart-att-client') ||
    initializeApp(
      {
        apiKey: import.meta.env.VITE_SMART_ATT_API_KEY,
        authDomain: import.meta.env.VITE_SMART_ATT_AUTH_DOMAIN,
        projectId: import.meta.env.VITE_SMART_ATT_PROJECT_ID,
        appId: import.meta.env.VITE_SMART_ATT_APP_ID,
      },
      'smart-att-client'
    );
  smartAttDb = getFirestore(smartAttApp);
}

if (import.meta.env.VITE_OD_TRACKER_API_KEY && import.meta.env.VITE_OD_TRACKER_PROJECT_ID) {
  const odTrackerApp =
    getApps().find((a) => a.name === 'od-tracker-client') ||
    initializeApp(
      {
        apiKey: import.meta.env.VITE_OD_TRACKER_API_KEY,
        authDomain: import.meta.env.VITE_OD_TRACKER_AUTH_DOMAIN,
        projectId: import.meta.env.VITE_OD_TRACKER_PROJECT_ID,
        appId: import.meta.env.VITE_OD_TRACKER_APP_ID,
      },
      'od-tracker-client'
    );
  odTrackerDb = getFirestore(odTrackerApp);
}

export { app, auth, db, functions, storage, smartAttDb, odTrackerDb };
