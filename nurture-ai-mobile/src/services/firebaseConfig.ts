//src/services/firebaseConfig.ts
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getStorage, FirebaseStorage } from 'firebase/storage';
import { getDatabase, Database } from 'firebase/database';
import { ENV, validateEnvironment } from '../config/environment';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Add this import



// Validate environment variables
if (!validateEnvironment()) {
  console.warn('Firebase configuration may be incomplete. Please check your environment variables.');
}

// Firebase configuration using environment variables
const firebaseConfig = {
  apiKey: ENV.FIREBASE_API_KEY,
  authDomain: ENV.FIREBASE_AUTH_DOMAIN,
  databaseURL: ENV.FIREBASE_DATABASE_URL,
  projectId: ENV.FIREBASE_PROJECT_ID,
  storageBucket: ENV.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: ENV.FIREBASE_MESSAGING_SENDER_ID,
  appId: ENV.FIREBASE_APP_ID,
  measurementId: ENV.FIREBASE_MEASUREMENT_ID
};

// Guard against multiple initializations
let app: FirebaseApp;
let auth: Auth;
let firestore: Firestore;
let storage: FirebaseStorage;
let database: Database;

// Initialize Firebase app
if (getApps().length === 0) {
  try {
    app = initializeApp(firebaseConfig);
    console.log('Firebase app initialized successfully');
  } catch (error) {
    console.error('Firebase initialization error:', error);
    throw error;
  }
} else {
  app = getApps()[0];
  console.log('Using existing Firebase app instance');
}

// Initialize Firebase services
try {
  auth = getAuth(app);
  firestore = getFirestore(app);
  storage = getStorage(app);
  database = getDatabase(app);
  
  console.log('Firebase services initialized successfully');
} catch (error) {
  console.error('Firebase services initialization error:', error);
  throw error;
}

// Export Firebase services
export { app, auth, firestore, storage, database };

// Export default app for convenience
export default app;
