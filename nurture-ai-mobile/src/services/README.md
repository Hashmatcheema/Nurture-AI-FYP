# Firebase Configuration

## Setup Instructions

1. **Get Firebase Credentials:**
   - Go to your Firebase Console (https://console.firebase.google.com/)
   - Select your project
   - Go to Project Settings (gear icon)
   - Scroll down to "Your apps" section
   - Click on the web app or create a new one
   - Copy the configuration object

2. **Update firebaseConfig.ts:**
   - Open `src/services/firebaseConfig.ts`
   - Replace the placeholder values in `firebaseConfig` with your actual Firebase project credentials:
     ```typescript
     const firebaseConfig = {
       apiKey: "your-actual-api-key",
       authDomain: "your-project-id.firebaseapp.com",
       databaseURL: "https://your-project-id-default-rtdb.firebaseio.com",
       projectId: "your-project-id",
       storageBucket: "your-project-id.appspot.com",
       messagingSenderId: "your-actual-messaging-sender-id",
       appId: "your-actual-app-id",
       measurementId: "your-actual-measurement-id"
     };
     ```

3. **Available Services:**
   - `auth` - Firebase Authentication
   - `firestore` - Cloud Firestore Database
   - `storage` - Firebase Storage
   - `database` - Realtime Database

## Usage Example

```typescript
import { auth, firestore, storage } from '../services/firebaseConfig';

// Use Firebase services
const user = auth.currentUser;
const docRef = doc(firestore, 'users', userId);
const storageRef = ref(storage, 'images/photo.jpg');
```

## Security Note

- Never commit actual Firebase credentials to version control
- Consider using environment variables for production builds
- Ensure Firebase security rules are properly configured
