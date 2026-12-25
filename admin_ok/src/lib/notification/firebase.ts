import admin from 'firebase-admin';

function initFirebase(): admin.app.App {
  if (admin.apps.length > 0) {
    return admin.apps[0]!;
  }

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

  if (serviceAccountJson) {
    const serviceAccount = JSON.parse(serviceAccountJson);
    return admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  }

  // Fallback: GOOGLE_APPLICATION_CREDENTIALS env var (auto-detected by SDK)
  return admin.initializeApp({
    credential: admin.credential.applicationDefault(),
  });
}

export const firebaseAdmin = initFirebase();
export const messaging = admin.messaging(firebaseAdmin);
