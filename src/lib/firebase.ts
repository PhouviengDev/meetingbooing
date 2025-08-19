
import { initializeApp, getApp, getApps } from 'firebase/app';
import { getFirestore, collection } from 'firebase/firestore';
import { getAuth, GoogleAuthProvider, onAuthStateChanged } from 'firebase/auth';

// For development, you can use these placeholder values
// In production, make sure to set proper environment variables
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyBUfUFkUI8JuEzKhEL2F-b9Uf271HSAT3I",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "meetingbooking-suzh3.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "meetingbooking-suzh3",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "meetingbooking-suzh3.appspot.com",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "58505511899",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:58505511899:web:a95997862cdfeeaf035dfe",
};

// Only initialize Firebase if we have a valid API key
let app, db, auth, googleProvider;

if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "placeholder-api-key") {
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
  console.warn('Firebase not initialized: Missing or invalid API key. Please check your environment variables.');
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
