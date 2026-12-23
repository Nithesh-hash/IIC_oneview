# IIC OneView

**Official Product Description:** Unified IIC Management & Intelligence Platform for the Institution's Innovation Council (IIC) at VIT.

## Architecture Overview

- **Frontend:** React + Vite + JavaScript (ES6+/JSX) + Tailwind CSS + React Router + Recharts + Lucide Icons + React Hook Form
- **Backend & Hosting:** 100% Firebase Ecosystem
  - Firebase Hosting (`dist/`)
  - Firebase Authentication (Email/Password & Google Sign-In)
  - Cloud Firestore (OneView master database)
  - Firebase Cloud Functions 2nd Generation (`functions/`, JavaScript)
  - Firebase Cloud Scheduler (`scheduledSync` every 15 minutes)
  - Firebase App Check (reCAPTCHA v3)

## Cross-Project Integration

IIC OneView is an independent Firebase project (**Project A**) that integrates with:
- **Project B:** Smart Attendance Segregator (`https://smart-att-iic.web.app/`)
- **Project C:** OD Tracking System (`https://od-tracker-iic.web.app/`)

Server-side adapters in `functions/integrations/externalApps.js` use named `firebase-admin` app instances. Configure `SMART_ATTENDANCE_PROJECT_ID` and `OD_TRACKER_PROJECT_ID` in Cloud Functions environment configuration and grant read-only IAM permissions (`roles/datastore.viewer`) to OneView's service account after verifying the source Firestore schemas.

## Local Setup

1. Install frontend dependencies:
   ```bash
   npm install
   ```
2. Install Cloud Functions dependencies:
   ```bash
   cd functions && npm install && cd ..
   ```
3. Copy `.env.example` to `.env.local` and fill in your Firebase Web SDK credentials.
4. Start the development server:
   ```bash
   npm run dev
   ```

## Deployment

> **Billing Note:** Deploying 2nd Generation Cloud Functions and Cloud Scheduler (`scheduledSync`) requires the Firebase **Blaze** (pay-as-you-go) billing plan.

```bash
npm run build
firebase deploy
```
