// src/screens/CryClassifierScreen.tsx
import React, { useState, useEffect, useRef } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, ActivityIndicator, Platform } from 'react-native';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';
import { classifyCry } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface CryAnalysisResult {
  category: string;
  confidence: number;
  timestamp?: number;
  status: string;
}

const CryClassifierScreen: React.FC = () => {
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<CryAnalysisResult | null>(null);
  const [permissionResponse, setPermissionResponse] = useState<Audio.PermissionResponse | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Request microphone permissions on component mount
    requestPermissions();
  }, []);

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const requestPermissions = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      setPermissionResponse(permission);

      if (permission.status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Microphone permission is required to record baby cries. Please enable it in your device settings.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error requesting permissions:', error);
      Alert.alert('Error', 'Failed to request microphone permissions');
    }
  };

  const startRecording = async () => {
    try {
      if (permissionResponse?.status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant microphone permission to record audio');
        return;
      }

      // Configure audio mode for recording
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // Start recording with detailed options
      const newRecording = new Audio.Recording();
      await newRecording.prepareToRecordAsync({
        android: {
          extension: '.wav',
          outputFormat: Audio.AndroidOutputFormat.DEFAULT,
          audioEncoder: Audio.AndroidAudioEncoder.DEFAULT,
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 128000,
        },
        // iOS - Force WAV format  
        ios: {
          extension: '.wav',
          outputFormat: Audio.IOSOutputFormat.LINEARPCM,
          audioQuality: Audio.IOSAudioQuality.HIGH,
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
        web: {
          mimeType: 'audio/webm',
          bitsPerSecond: 128000,
        },
      });
      await newRecording.startAsync();

      setRecording(newRecording);
      setIsRecording(true);
      setResult(null); // Clear previous result
      setRecordingTime(0); // Reset timer

      // Start timer
      intervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

      console.log('Recording started');
    } catch (error) {
      console.error('Failed to start recording:', error);
      Alert.alert('Error', 'Failed to start recording. Please try again.');
    }
  };

  const stopRecording = async () => {
    try {
      if (!recording) return;

      setIsRecording(false);
      
      // Clear timer
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }

      await recording.stopAndUnloadAsync();

      const uri = recording.getURI();
      console.log('Recording stopped and stored at', uri);

      if (uri) {
        await analyzeAudio(uri);
      }

      setRecording(null);
    } catch (error) {
      console.error('Failed to stop recording:', error);
      Alert.alert('Error', 'Failed to stop recording. Please try again.');
    }
  };

  const analyzeAudio = async (audioUri: string) => {
    try {
      setIsAnalyzing(true);

      // Send to backend API using helper function
      const result = await classifyCry(audioUri);
      setResult(result);
    } catch (error) {
      console.error('Error analyzing audio:', error);
      Alert.alert(
        'Analysis Failed',
        'Failed to analyze the audio. Please check your internet connection and try again.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const pickAudioFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['audio/*'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        setSelectedFile(file.uri);
        setResult(null); // Clear previous result
        console.log('Selected audio file:', file.uri);
      }
    } catch (error) {
      console.error('Error picking audio file:', error);
      Alert.alert('Error', 'Failed to pick audio file. Please try again.');
    }
  };

  const analyzeSelectedFile = async () => {
    if (!selectedFile) return;
    
    try {
      setIsAnalyzing(true);
      const result = await classifyCry(selectedFile);
      setResult(result);
    } catch (error) {
      console.error('Error analyzing selected file:', error);
      Alert.alert(
        'Analysis Failed',
        'Failed to analyze the selected audio file. Please try again.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const formatCategory = (category: string): string => {
    const categoryMap: { [key: string]: string } = {
      hungry: 'Hungry',
      'needs burping': 'Needs Burping',
      'belly pain': 'Belly Pain',
      discomfort: 'Discomfort',
      tired: 'Tired',
      'dont know': 'Unknown',
    };

    return categoryMap[category] || category;
  };

  const getCategoryColor = (category: string): string => {
    const colorMap: { [key: string]: string } = {
      hungry: '#f59e0b',
      'needs burping': '#3b82f6',
      'belly pain': '#ef4444',
      discomfort: '#8b5cf6',
      tired: '#10b981',
      'dont know': '#6b7280',
    };

    return colorMap[category] || '#6b7280';
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Cry Classifier</Text>
          <Text style={styles.subtitle}>Record your baby's cry or upload an audio file for analysis</Text>
        </View>

        {/* Recording Section */}
        <View style={styles.recordingSection}>
          <View style={styles.recordingButtonContainer}>
            <TouchableOpacity
              style={[
                styles.recordingButton,
                isRecording ? styles.stopButton : styles.recordButton,
              ]}
              onPress={isRecording ? stopRecording : startRecording}
              disabled={isAnalyzing || permissionResponse?.status !== 'granted'}
            >
              <Ionicons 
                name={isRecording ? 'stop' : 'mic'} 
                size={24} 
                color="#ffffff" 
                style={styles.recordingIcon}
              />
              <Text style={styles.recordingButtonText}>
                {isRecording ? 'Stop Recording' : 'Start Recording'}
              </Text>
            </TouchableOpacity>
          </View>

          {isRecording && (
            <View style={styles.recordingIndicator}>
              <View style={styles.recordingDot} />
              <Text style={styles.recordingText}>Recording... {formatTime(recordingTime)}</Text>
            </View>
          )}

          {isAnalyzing && (
            <View style={styles.analyzingContainer}>
              <ActivityIndicator size="large" color="#6366f1" />
              <Text style={styles.analyzingText}>Analyzing audio...</Text>
            </View>
          )}
        </View>

        {/* Divider */}
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* File Upload Section */}
        <View style={styles.uploadSection}>
          <TouchableOpacity style={styles.uploadButton} onPress={pickAudioFile}>
            <Ionicons name="cloud-upload" size={24} color="#6366f1" />
            <Text style={styles.uploadButtonText}>Upload Audio File</Text>
          </TouchableOpacity>
          
          {selectedFile && (
            <View style={styles.selectedFileContainer}>
              <View style={styles.selectedFileInfo}>
                <Ionicons name="musical-notes" size={20} color="#10b981" />
                <Text style={styles.selectedFileName}>Audio file selected</Text>
              </View>
              <TouchableOpacity 
                style={styles.analyzeFileButton} 
                onPress={analyzeSelectedFile}
                disabled={isAnalyzing}
              >
                <Text style={styles.analyzeFileButtonText}>Analyze File</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {result && (
          <View style={styles.resultSection}>
            <Text style={styles.resultTitle}>Analysis Result</Text>
            <View style={[styles.resultCard, { borderLeftColor: getCategoryColor(result.category) }]}>
              <Text style={styles.resultCategory}>{formatCategory(result.category)}</Text>
              <Text style={styles.resultConfidence}>
                Confidence: {(result.confidence * 100).toFixed(1)}%
              </Text>
              <Text style={styles.resultDescription}>
                {result.category === 'hungry' && 'Your baby might be hungry. Consider feeding time.'}
                {result.category === 'needs burping' && 'Your baby might need to be burped after feeding.'}
                {result.category === 'belly pain' && 'Your baby might be experiencing stomach discomfort.'}
                {result.category === 'discomfort' && 'Your baby might be uncomfortable. Check diaper, temperature, or position.'}
                {result.category === 'tired' && 'Your baby might be tired and need rest or sleep.'}
                {result.category === 'dont know' && 'Unable to determine the specific reason. Try recording again or consult a pediatrician.'}
              </Text>
            </View>
          </View>
        )}

        {permissionResponse?.status !== 'granted' && (
          <View style={styles.permissionSection}>
            <Text style={styles.permissionText}>
              Microphone permission is required to record audio.
            </Text>
            <TouchableOpacity style={styles.permissionButton} onPress={requestPermissions}>
              <Text style={styles.permissionButtonText}>Grant Permission</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 100, // Extra padding to prevent cut-off
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  recordingSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  recordingButtonContainer: {
    marginBottom: 20,
  },
  recordingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
    minWidth: 200,
    justifyContent: 'center',
  },
  recordingIcon: {
    marginRight: 8,
  },
  recordButton: {
    backgroundColor: '#ef4444',
  },
  stopButton: {
    backgroundColor: '#6b7280',
  },
  recordingButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
    marginRight: 8,
  },
  recordingText: {
    color: '#dc2626',
    fontSize: 14,
    fontWeight: '500',
  },
  analyzingContainer: {
    alignItems: 'center',
    backgroundColor: '#f0f9ff',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  analyzingText: {
    color: '#0369a1',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 8,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#d1d5db',
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 14,
    color: '#6b7280',
    fontWeight: '500',
  },
  uploadSection: {
    alignItems: 'center',
    marginBottom: 30,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#6366f1',
    borderStyle: 'dashed',
    minWidth: 200,
    justifyContent: 'center',
  },
  uploadButtonText: {
    color: '#6366f1',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  selectedFileContainer: {
    marginTop: 16,
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d1d5db',
    width: '100%',
    maxWidth: 300,
  },
  selectedFileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  selectedFileName: {
    color: '#10b981',
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
  analyzeFileButton: {
    backgroundColor: '#10b981',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  analyzeFileButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  resultSection: {
    marginBottom: 20,
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  resultCard: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    borderLeftWidth: 4,
    // Web-compatible shadow
    ...(Platform.OS === 'web' ? {
      boxShadow: '0 2px 3.84px rgba(0, 0, 0, 0.1)',
    } : {
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 2,
      },
      shadowOpacity: 0.1,
      shadowRadius: 3.84,
      elevation: 5,
    }),
  },
  resultCategory: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
  },
  resultConfidence: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 12,
  },
  resultDescription: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
  },
  permissionSection: {
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#f59e0b',
  },
  permissionText: {
    fontSize: 16,
    color: '#92400e',
    textAlign: 'center',
    marginBottom: 16,
  },
  permissionButton: {
    backgroundColor: '#f59e0b',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  permissionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CryClassifierScreen;