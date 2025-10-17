// src/context/AuthContext.tsx
import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { 
  User, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';  
import { auth } from '../services/firebaseConfig';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  error: string | null;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    console.log('Setting up onAuthStateChanged listener'); // Debug log
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      console.log('Auth state changed:', user ? { email: user.email, uid: user.uid } : 'No user'); // Debug log
      setUser(user);
      setLoading(false);
    }, (err: any) => {
      console.error('onAuthStateChanged error:', err); // Debug log
      setError(getErrorMessage(err.code));
      setLoading(false);
    });

    return () => {
      console.log('Cleaning up onAuthStateChanged listener'); // Debug log
      unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, displayName: string) => {
    try {
      console.log('Starting sign-up:', { email, displayName }); // Debug log
      setError(null);
      setLoading(true);
      
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      console.log('Updating profile for:', userCredential.user.email); // Debug log
      await updateProfile(userCredential.user, { displayName });
      
      console.log('Sign-up successful:', { email: userCredential.user.email, uid: userCredential.user.uid }); // Debug log
      setUser(userCredential.user);
    } catch (error: any) {
      console.error('Sign-up error:', error.code, error.message); // Debug log
      setError(getErrorMessage(error.code));
      throw error;
    } finally {
      setLoading(false);
      console.log('Sign-up process completed'); // Debug log
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      console.log('Starting sign-in:', { email }); // Debug log
      setError(null);
      setLoading(true);
      
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      console.log('Sign-in successful:', { email: userCredential.user.email, uid: userCredential.user.uid }); // Debug log
      setUser(userCredential.user);
    } catch (error: any) {
      console.error('Sign-in error:', error.code, error.message); // Debug log
      setError(getErrorMessage(error.code));
      throw error;
    } finally {
      setLoading(false);
      console.log('Sign-in process completed'); // Debug log
    }
  };

  const logout = async () => {
    try {
      console.log('Starting logout'); // Debug log
      setError(null);
      await signOut(auth);
      console.log('Logout successful'); // Debug log
      setUser(null);
    } catch (error: any) {
      console.error('Logout error:', error.code, error.message); // Debug log
      setError(getErrorMessage(error.code));
      throw error;
    }
  };

  const clearError = () => {
    console.log('Clearing error'); // Debug log
    setError(null);
  };

  const getErrorMessage = (errorCode: string): string => {
    console.log('Processing error code:', errorCode); // Debug log
    switch (errorCode) {
      case 'auth/email-already-in-use':
        return 'This email is already registered. Please use a different email or sign in.';
      case 'auth/weak-password':
        return 'Password should be at least 6 characters long.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/user-not-found':
        return 'No account found with this email address.';
      case 'auth/wrong-password':
        return 'Incorrect password. Please try again.';
      case 'auth/invalid-credential':
        return 'Invalid email or password. Please check your credentials.';
      case 'auth/too-many-requests':
        return 'Too many failed attempts. Please try again later.';
      case 'auth/network-request-failed':
        return 'Network error. Please check your internet connection.';
      default:
        return 'An error occurred. Please try again.';
    }
  };

  const value: AuthContextType = {
    user,
    loading,
    signUp,
    signIn,
    logout,
    error,
    clearError,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
