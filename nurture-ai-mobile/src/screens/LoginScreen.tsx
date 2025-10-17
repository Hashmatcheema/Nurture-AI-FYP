// src/screens/LoginScreen.tsx
import React, { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Card, Button, Snackbar } from 'react-native-paper';
import { useAuth } from '../context/AuthContext';
import { colors, typography, spacing, borderRadius } from '../theme';

const LoginScreen: React.FC = () => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSnackbar, setShowSnackbar] = useState(false);

  const { signIn, signUp, error, clearError } = useAuth();

  // Show snackbar when error changes
  React.useEffect(() => {
    console.log('Auth error state:', error); // Debug log
    if (error) {
      setShowSnackbar(true);
    }
  }, [error]);

  const validateForm = (): boolean => {
    console.log('Validating form:', { email, password, confirmPassword, displayName, isSignUp }); // Debug log
    if (!email.trim()) {
      Alert.alert('Validation Error', 'Please enter your email address');
      return false;
    }
    if (!password.trim()) {
      Alert.alert('Validation Error', 'Please enter your password');
      return false;
    }
    if (password.length < 6) {
      Alert.alert('Validation Error', 'Password must be at least 6 characters long');
      return false;
    }
    if (isSignUp) {
      if (!displayName.trim()) {
        Alert.alert('Validation Error', 'Please enter your name');
        return false;
      }
      if (password !== confirmPassword) {
        Alert.alert('Validation Error', 'Passwords do not match');
        return false;
      }
    }
    return true;
  };

  const handleSignIn = async () => {
    console.log('Handle sign-in called'); // Debug log
    if (!validateForm()) return;

    try {
      setIsLoading(true);
      clearError();
      console.log('Calling signIn with:', { email }); // Debug log
      await signIn(email.trim(), password);
      console.log('Sign-in completed'); // Debug log
    } catch (error) {
      console.error('Sign-in failed:', error); // Debug log
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async () => {
    console.log('Handle sign-up called'); // Debug log
    if (!validateForm()) return;

    try {
      setIsLoading(true);
      clearError();
      console.log('Calling signUp with:', { email, displayName }); // Debug log
      await signUp(email.trim(), password, displayName.trim());
      console.log('Sign-up completed'); // Debug log
      Alert.alert('Success', 'Account created successfully! You can now sign in.');
      setIsSignUp(false);
      setDisplayName('');
      setConfirmPassword('');
    } catch (error) {
      console.error('Sign-up failed:', error); // Debug log
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    console.log('Toggling mode to:', !isSignUp); // Debug log
    setIsSignUp(!isSignUp);
    setDisplayName('');
    setConfirmPassword('');
    clearError();
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <Text style={styles.title}>Nurture AI</Text>
      <Text style={styles.subtitle}>
        {isSignUp ? 'Create your account' : 'Welcome back'}
      </Text>
      <Text style={styles.description}>
        {isSignUp 
          ? 'Join us to get personalized baby care assistance'
          : 'Sign in to access your personalized baby care features'
        }
      </Text>
    </View>
  );

  const renderForm = () => (
    <Card style={styles.formCard} elevation={2}>
      <Card.Content style={styles.formContent}>
        {isSignUp && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.textInput}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Enter your full name"
              placeholderTextColor={colors.text.hint}
              autoCapitalize="words"
              autoCorrect={false}
            />
          </View>
        )}

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={styles.textInput}
            value={email}
            onChangeText={setEmail}
            placeholder="Enter your email"
            placeholderTextColor={colors.text.hint}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.textInput}
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            placeholderTextColor={colors.text.hint}
            secureTextEntry
            autoCapitalize="none"
          />
        </View>

        {isSignUp && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirm Password</Text>
            <TextInput
              style={styles.textInput}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Confirm your password"
              placeholderTextColor={colors.text.hint}
              secureTextEntry
              autoCapitalize="none"
            />
          </View>
        )}

        <Button
          mode="contained"
          onPress={isSignUp ? handleSignUp : handleSignIn}
          loading={isLoading}
          disabled={isLoading}
          style={styles.submitButton}
          contentStyle={styles.submitButtonContent}
        >
          {isSignUp ? 'Create Account' : 'Sign In'}
        </Button>
      </Card.Content>
    </Card>
  );

  const renderFooter = () => (
    <View style={styles.footer}>
      <Text style={styles.footerText}>
        {isSignUp ? 'Already have an account?' : "Don't have an account?"}
      </Text>
      <TouchableOpacity onPress={toggleMode} disabled={isLoading}>
        <Text style={styles.footerLink}>
          {isSignUp ? 'Sign In' : 'Sign Up'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {renderHeader()}
          {renderForm()}
          {renderFooter()}
        </ScrollView>
        
        <Snackbar
          visible={showSnackbar}
          onDismiss={() => {
            console.log('Dismissing snackbar'); // Debug log
            setShowSnackbar(false);
            clearError();
          }}
          duration={4000}
          style={styles.snackbar}
        >
          {error || 'An error occurred'}
        </Snackbar>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.lg,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
  },
  title: {
    ...typography.h1,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.h4,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  description: {
    ...typography.body1,
    color: colors.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  formCard: {
    marginBottom: spacing.lg,
    borderRadius: borderRadius.lg,
  },
  formContent: {
    padding: spacing.lg,
  },
  inputGroup: {
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.h6,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  textInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    ...typography.body1,
    backgroundColor: colors.surface,
    color: colors.text.primary,
  },
  submitButton: {
    marginTop: spacing.sm,
    borderRadius: borderRadius.md,
  },
  submitButtonContent: {
    paddingVertical: spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    ...typography.body1,
    color: colors.text.secondary,
    marginRight: spacing.sm,
  },
  footerLink: {
    ...typography.body1,
    color: colors.primary,
    fontWeight: '600',
  },
  snackbar: {
    backgroundColor: colors.error,
  },
});

export default LoginScreen;