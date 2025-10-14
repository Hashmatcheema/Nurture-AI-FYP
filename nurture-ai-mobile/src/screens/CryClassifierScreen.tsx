import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { classifyCry } from '../services/api';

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

  useEffect(() => {
    // Request microphone permissions on component mount
    requestPermissions();
  }, []);

  const requestPermissions = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      setPermissionResponse({ status });
      
      if (status !== 'granted') {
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

      // Start recording
      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      
      setRecording(newRecording);
      setIsRecording(true);
      setResult(null); // Clear previous result
      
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

  const formatCategory = (category: string): string => {
    // Convert backend category to user-friendly text
    const categoryMap: { [key: string]: string } = {
      'hungry': 'Hungry',
      'needs burping': 'Needs Burping',
      'belly pain': 'Belly Pain',
      'discomfort': 'Discomfort',
      'tired': 'Tired',
      'dont know': 'Unknown',
    };
    
    return categoryMap[category] || category;
  };

  const getCategoryColor = (category: string): string => {
    const colorMap: { [key: string]: string } = {
      'hungry': '#f59e0b',
      'needs burping': '#3b82f6',
      'belly pain': '#ef4444',
      'discomfort': '#8b5cf6',
      'tired': '#10b981',
      'dont know': '#6b7280',
    };
    
    return colorMap[category] || '#6b7280';
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>Cry Classifier</Text>
          <Text style={styles.subtitle}>Record your baby's cry for analysis</Text>
        </View>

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
              <Text style={styles.recordingButtonText}>
                {isRecording ? 'Stop Recording' : 'Start Recording'}
              </Text>
            </TouchableOpacity>
          </View>

          {isRecording && (
            <View style={styles.recordingIndicator}>
              <View style={styles.recordingDot} />
              <Text style={styles.recordingText}>Recording...</Text>
            </View>
          )}

          {isAnalyzing && (
            <View style={styles.analyzingContainer}>
              <ActivityIndicator size="large" color="#6366f1" />
              <Text style={styles.analyzingText}>Analyzing audio...</Text>
            </View>
          )}
        </View>

        {result && (
          <View style={styles.resultSection}>
            <Text style={styles.resultTitle}>Analysis Result</Text>
            <View style={[styles.resultCard, { borderLeftColor: getCategoryColor(result.category) }]}>
              <Text style={styles.resultCategory}>
                {formatCategory(result.category)}
              </Text>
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
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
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
  },
  recordingSection: {
    alignItems: 'center',
    marginBottom: 30,
  },
  recordingButtonContainer: {
    marginBottom: 20,
  },
  recordingButton: {
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 25,
    minWidth: 200,
    alignItems: 'center',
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
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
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
