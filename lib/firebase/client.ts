import { FirebaseApp, FirebaseOptions, getApp, getApps, initializeApp } from "firebase/app";
import { FirebaseStorage, getStorage } from "firebase/storage";

const firebaseConfig: FirebaseOptions = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const requiredConfigKeys: Array<keyof FirebaseOptions> = [
  "apiKey",
  "authDomain",
  "projectId",
  "storageBucket",
  "messagingSenderId",
  "appId",
];

const assertFirebaseConfig = () => {
  const missing = requiredConfigKeys.filter((key) => !firebaseConfig[key]);
  if (missing.length > 0) {
    throw new Error(`Missing Firebase config keys: ${missing.join(", ")}`);
  }
};

export const getFirebaseApp = (): FirebaseApp => {
  assertFirebaseConfig();
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
};

export const getFirebaseStorage = (): FirebaseStorage => getStorage(getFirebaseApp());
