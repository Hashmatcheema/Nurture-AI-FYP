// src/config/environment.ts
import { Platform } from 'react-native';

export const ENV = {
  // Firebase Configuration
  FIREBASE_API_KEY: "AIzaSyBQKbFIyINevO9FM8V_HqOHZu42iSU69mU", // Corrected API key
  FIREBASE_AUTH_DOMAIN: "nurtureai-b990b.firebaseapp.com",
  FIREBASE_DATABASE_URL: "https://nurtureai-b990b-default-rtdb.firebaseio.com",
  FIREBASE_PROJECT_ID: "nurtureai-b990b",
  FIREBASE_STORAGE_BUCKET: "nurtureai-b990b.firebasestorage.app",
  FIREBASE_MESSAGING_SENDER_ID: "563914453423",
  FIREBASE_APP_ID: "1:563914453423:web:a697378e7f57c847cc3f5a",
  FIREBASE_MEASUREMENT_ID: "G-X76WGERN95",
  // API Configuration
  API_URL: __DEV__
    ? Platform.OS === 'web'
      ? 'http://localhost:8000'
      : 'http://172.17.49.5:8000' 
    : 'https://your-production-api.com',
};

export const validateEnvironment = (): boolean => {
  const requiredKeys = [
    'FIREBASE_API_KEY',
    'FIREBASE_AUTH_DOMAIN',
    'FIREBASE_PROJECT_ID',
    'FIREBASE_STORAGE_BUCKET',
    'FIREBASE_MESSAGING_SENDER_ID',
    'FIREBASE_APP_ID'
  ];
  const missingKeys = requiredKeys.filter(key => 
    !ENV[key as keyof typeof ENV] || ENV[key as keyof typeof ENV] === ""
  );
  if (missingKeys.length > 0) {
    console.warn('Missing or invalid environment variables:', missingKeys);
    return false;
  }
  return true;
};