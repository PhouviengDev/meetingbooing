
import { initializeApp, getApp, getApps } from 'firebase/app';
import { getFirestore, collection } from 'firebase/firestore';
import { getAuth, GoogleAuthProvider, onAuthStateChanged } from 'firebase/auth';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

// Only initialize Firebase if we have a valid API key
let app, db, auth, googleProvider;

if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "your_actual_api_key_here") {
  try {
    // Initialize Firebase
    app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
    db = getFirestore(app);
    auth = getAuth(app);
    googleProvider = new GoogleAuthProvider();
    console.log('Firebase initialized successfully');
  } catch (error) {
    console.error('Error initializing Firebase:', error);
    app = null;
    db = null;
    auth = null;
    googleProvider = null;
  }
} else {
  console.warn('Firebase not initialized: Missing or invalid environment variables. Please check your .env file.');
  // Create mock objects for development
  app = null;
  db = null;
  auth = null;
  googleProvider = null;
}

// Create safe wrapper functions
export const isFirebaseAvailable = () => !!db && !!auth;

export const safeDb = {
  collection: (path: string) => {
    if (!db) {
      console.warn('Firestore not available');
      return null;
    }
    return collection(db, path);
  }
};

export const safeAuth = {
  onAuthStateChanged: (callback: any) => {
    if (!auth) {
      console.warn('Auth not available');
      return () => {};
    }
    return onAuthStateChanged(auth, callback);
  }
};

// Re-export Firebase services
export { app, db, auth, googleProvider };
