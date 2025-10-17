//src/screens/SleepMonitorScreen.tsx
import React, { useState, useRef, useEffect } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  Platform,
} from 'react-native';
import { Camera, CameraType, CameraView } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';
import { analyzeSleep } from '../services/api';

interface SleepAnalysisResult {
  movement_count: number;
  status: string;
  message: string;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const SleepMonitorScreen: React.FC = () => {
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [hasMediaLibraryPermission, setHasMediaLibraryPermission] = useState<boolean | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<SleepAnalysisResult | null>(null);
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  
  const cameraRef = useRef<CameraView>(null);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    requestPermissions();
  }, []);

  const requestPermissions = async () => {
    try {
      const cameraPermission = await Camera.requestCameraPermissionsAsync();
      const mediaLibraryPermission = await MediaLibrary.requestPermissionsAsync();
      
      setHasCameraPermission(cameraPermission.status === 'granted');
      setHasMediaLibraryPermission(mediaLibraryPermission.status === 'granted');
      
      if (cameraPermission.status !== 'granted') {
        Alert.alert(
          'Camera Permission Required',
          'Camera permission is required to record sleep videos. Please enable it in your device settings.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error requesting permissions:', error);
      Alert.alert('Error', 'Failed to request camera permissions');
    }
  };

  const startRecording = async () => {
    try {
      if (!cameraRef.current) return;
      
      // Check if recording is supported on this platform
      if (Platform.OS === 'web') {
        Alert.alert(
          'Recording Not Supported',
          'Video recording is not supported in web browsers. Please use the mobile app for full functionality.',
          [{ text: 'OK' }]
        );
        return;
      }
      
      setIsRecording(true);
      setRecordingDuration(0);
      setResult(null);
      
      // Start recording timer
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
      
      const video = await cameraRef.current.recordAsync();
      
      if (video) {
        setVideoUri(video.uri);
        console.log('Video recorded at:', video.uri);
        await analyzeVideo(video.uri);
      }
    } catch (error) {
      console.error('Failed to start recording:', error);
      Alert.alert('Error', 'Failed to start recording. Please try again.');
    } finally {
      setIsRecording(false);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
    }
  };

  const stopRecording = async () => {
    try {
      if (!cameraRef.current || !isRecording) return;
      
      await cameraRef.current.stopRecording();
    } catch (error) {
      console.error('Failed to stop recording:', error);
      Alert.alert('Error', 'Failed to stop recording. Please try again.');
    }
  };

  const analyzeVideo = async (uri: string) => {
    try {
      setIsAnalyzing(true);
      
      // For web/demo purposes, simulate analysis
      if (Platform.OS === 'web') {
        // Simulate API call for web
        setTimeout(() => {
          const simulatedResult: SleepAnalysisResult = {
            movement_count: Math.floor(Math.random() * 20),
            status: 'success',
            message: 'Analysis completed successfully (simulated)'
          };
          setResult(simulatedResult);
          setIsAnalyzing(false);
        }, 2000);
        return;
      }
      
      // Real API call for mobile
      const result = await analyzeSleep(uri);
      setResult(result);
    } catch (error) {
      console.error('Error analyzing video:', error);
      Alert.alert(
        'Analysis Failed',
        'Failed to analyze the video. Please check your internet connection and try again.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getMovementLevel = (count: number): { level: string; color: string; description: string } => {
    if (count === 0) {
      return {
        level: 'Very Still',
        color: '#10b981',
        description: 'Your baby is sleeping very peacefully with minimal movement.'
      };
    } else if (count <= 5) {
      return {
        level: 'Light Movement',
        color: '#3b82f6',
        description: 'Your baby is sleeping well with occasional light movements.'
      };
    } else if (count <= 15) {
      return {
        level: 'Moderate Movement',
        color: '#f59e0b',
        description: 'Your baby is experiencing moderate movement during sleep.'
      };
    } else {
      return {
        level: 'High Movement',
        color: '#ef4444',
        description: 'Your baby is showing significant movement during sleep. Consider checking for discomfort.'
      };
    }
  };

  const renderCameraOverlay = () => {
    return (
      <View style={styles.cameraOverlay}>
        <View style={styles.cameraHeader}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setShowCamera(false)}
          >
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.cameraFooter}>
          <View style={styles.recordingControls}>
            {!isRecording ? (
              <TouchableOpacity
                style={styles.recordButton}
                onPress={startRecording}
              >
                <View style={styles.recordButtonInner} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.stopButton}
                onPress={stopRecording}
              >
                <View style={styles.stopButtonInner} />
              </TouchableOpacity>
            )}
          </View>
          
          {isRecording && (
            <View style={styles.recordingIndicator}>
              <View style={styles.recordingDot} />
              <Text style={styles.recordingText}>
                Recording: {formatDuration(recordingDuration)}
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderCameraView = () => {
    if (!showCamera) return null;

    return (
      <View style={styles.cameraContainer}>
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="back"
        />
        {renderCameraOverlay()}
      </View>
    );
  };

  if (hasCameraPermission === null) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={styles.loadingText}>Requesting permissions...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (hasCameraPermission === false) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionTitle}>Camera Permission Required</Text>
          <Text style={styles.permissionText}>
            Camera permission is required to record sleep videos. Please enable it in your device settings.
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermissions}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {renderCameraView()}
      
      {!showCamera && (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Sleep Monitor</Text>
            <Text style={styles.subtitle}>Record your baby's sleep for movement analysis</Text>
          </View>

          <View style={styles.recordingSection}>
            <TouchableOpacity
              style={styles.startRecordingButton}
              onPress={() => setShowCamera(true)}
              disabled={isAnalyzing}
            >
              <Text style={styles.startRecordingButtonText}>
                {videoUri ? 'Record New Video' : 'Start Recording'}
              </Text>
            </TouchableOpacity>
            
            {videoUri && (
              <TouchableOpacity
                style={styles.analyzeButton}
                onPress={() => analyzeVideo(videoUri)}
                disabled={isAnalyzing}
              >
                <Text style={styles.analyzeButtonText}>Re-analyze Video</Text>
              </TouchableOpacity>
            )}
          </View>

          {Platform.OS === 'web' && (
            <View style={styles.webWarning}>
              <Text style={styles.webWarningText}>
                Note: Video recording is not supported in web browsers. Please use the mobile app for full functionality.
              </Text>
            </View>
          )}

          {isAnalyzing && (
            <View style={styles.analyzingContainer}>
              <ActivityIndicator size="large" color="#6366f1" />
              <Text style={styles.analyzingText}>Analyzing sleep movements...</Text>
            </View>
          )}

          {result && (
            <View style={styles.resultSection}>
              <Text style={styles.resultTitle}>Sleep Analysis Result</Text>
              <View style={styles.resultCard}>
                <View style={styles.movementCountContainer}>
                  <Text style={styles.movementCountLabel}>Total Movements</Text>
                  <Text style={styles.movementCount}>{result.movement_count}</Text>
                </View>
                
                {(() => {
                  const movementInfo = getMovementLevel(result.movement_count);
                  return (
                    <View style={[styles.movementLevelCard, { borderLeftColor: movementInfo.color }]}>
                      <Text style={[styles.movementLevel, { color: movementInfo.color }]}>
                        {movementInfo.level}
                      </Text>
                      <Text style={styles.movementDescription}>
                        {movementInfo.description}
                      </Text>
                    </View>
                  );
                })()}
                
                <Text style={styles.resultMessage}>{result.message}</Text>
              </View>
            </View>
          )}

          <View style={styles.instructionsSection}>
            <Text style={styles.instructionsTitle}>Instructions</Text>
            <View>
              <Text style={styles.instructionsText}>
                • Position your device to capture your baby's full body{'\n'}
                • Record for 30-60 seconds for best results{'\n'}
                • Ensure good lighting for clear video{'\n'}
                • Keep the device steady during recording
              </Text>
            </View>
          </View>
        </ScrollView>
      )}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  permissionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 24,
  },
  permissionButton: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  permissionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  cameraContainer: {
    flex: 1,
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
  },
  cameraHeader: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 20,
    paddingTop: 50,
  },
  closeButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  cameraFooter: {
    alignItems: 'center',
    padding: 20,
    paddingBottom: 40,
  },
  recordingControls: {
    marginBottom: 20,
  },
  recordButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#ffffff',
  },
  recordButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#ef4444',
  },
  stopButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#ffffff',
  },
  stopButtonInner: {
    width: 30,
    height: 30,
    backgroundColor: '#6b7280',
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
    marginRight: 8,
  },
  recordingText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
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
  startRecordingButton: {
    backgroundColor: '#6366f1',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 25,
    marginBottom: 16,
  },
  startRecordingButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  analyzeButton: {
    backgroundColor: '#6b7280',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 20,
  },
  analyzeButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
  },
  webWarning: {
    backgroundColor: '#fef3c7',
    padding: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
    marginBottom: 20,
  },
  webWarningText: {
    color: '#92400e',
    fontSize: 14,
    lineHeight: 20,
  },
  analyzingContainer: {
    alignItems: 'center',
    backgroundColor: '#f0f9ff',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bae6fd',
    marginBottom: 20,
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
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  movementCountContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  movementCountLabel: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 8,
  },
  movementCount: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  movementLevelCard: {
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    marginBottom: 16,
  },
  movementLevel: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  movementDescription: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
  },
  resultMessage: {
    fontSize: 14,
    color: '#6b7280',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  instructionsSection: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    marginTop: 20,
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 12,
  },
  instructionsText: {
    fontSize: 16,
    color: '#6b7280',
    lineHeight: 24,
  },
});

export default SleepMonitorScreen;