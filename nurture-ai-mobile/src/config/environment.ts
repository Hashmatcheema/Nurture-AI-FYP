// Environment configuration for the mobile app
// Update these values with your actual Firebase credentials

export const ENV = {
  // Firebase Configuration
  FIREBASE_API_KEY: "AIzaSyAKQzKQRS-ktKCwCGtueerwY4Bu5rMVFUY",
  FIREBASE_AUTH_DOMAIN: "nurtureai-01.firebaseapp.com",
  FIREBASE_DATABASE_URL: "https://nurtureai-01-default-rtdb.firebaseio.com",
  FIREBASE_PROJECT_ID: "nurtureai-01",
  FIREBASE_STORAGE_BUCKET: "nurtureai-01.firebasestorage.app",
  FIREBASE_MESSAGING_SENDER_ID: "874328394533",
  FIREBASE_APP_ID: "1:874328394533:web:1767ecacefe33b7a9b28cc",
  FIREBASE_MEASUREMENT_ID: "G-8Z1WB34YD1",
  
  // API Configuration
  API_URL: "http://192.168.42.62:8000", // Your computer's IP address
};

// Validation function to check if all required environment variables are set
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
