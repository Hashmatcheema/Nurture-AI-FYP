// src/components/BackendTest.tsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { checkBackendHealth, testBackendConnection } from '../services/api';

const BackendTest: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<string>('Not tested');

  const testConnection = async () => {
    setIsLoading(true);
    try {
      console.log('🧪 Testing backend connection...');
      const isConnected = await testBackendConnection();
      
      if (isConnected) {
        setConnectionStatus('✅ Connected');
        Alert.alert('Success', 'Backend connection successful!');
      } else {
        setConnectionStatus('❌ Failed');
        Alert.alert('Error', 'Backend connection failed. Please check if the server is running.');
      }
    } catch (error: unknown) {
      console.error('Connection test error:', error);
      setConnectionStatus('❌ Error');
      
      // Safe error message extraction
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'Unknown error occurred';
      
      Alert.alert('Error', `Connection test failed: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  };

  const testHealth = async () => {
    setIsLoading(true);
    try {
      console.log('🏥 Testing backend health...');
      const health = await checkBackendHealth();
      setConnectionStatus('✅ Healthy');
      Alert.alert('Health Check', `Status: ${health.status}\nMessage: ${health.message}`);
    } catch (error: unknown) {
      console.error('Health check error:', error);
      setConnectionStatus('❌ Unhealthy');
      
      // Safe error message extraction
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'Unknown error occurred';
      
      Alert.alert('Error', `Health check failed: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Backend Connection Test</Text>
      <Text style={styles.status}>Status: {connectionStatus}</Text>
      
      <TouchableOpacity 
        style={[styles.button, styles.primaryButton]} 
        onPress={testConnection}
        disabled={isLoading}
      >
        <Text style={styles.buttonText}>
          {isLoading ? 'Testing...' : 'Test Connection'}
        </Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={[styles.button, styles.secondaryButton]} 
        onPress={testHealth}
        disabled={isLoading}
      >
        <Text style={styles.buttonText}>
          {isLoading ? 'Checking...' : 'Health Check'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    margin: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 10,
    textAlign: 'center',
  },
  status: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 20,
    textAlign: 'center',
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#3b82f6',
  },
  secondaryButton: {
    backgroundColor: '#10b981',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default BackendTest;