// src/hooks/useAudioRecording.ts
import { useState, useCallback } from 'react';
import { Audio } from 'expo-av'; 
import { Alert } from 'react-native';
import { getOptimalRecordingSettings, logAudioFileInfo, generateAudioFileName } from '../utils/audioUtils';

interface UseAudioRecordingReturn {
  recording: Audio.Recording | null;
  isRecording: boolean;
  permissionResponse: Audio.PermissionResponse | null;
  startRecording: () => Promise<void>;
  stopRecording: () => Promise<string | null>;
  requestPermissions: () => Promise<void>;
}

export const useAudioRecording = (): UseAudioRecordingReturn => {
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [permissionResponse, setPermissionResponse] = useState<Audio.PermissionResponse | null>(null);

  const requestPermissions = useCallback(async () => {
    try {
      console.log('🔑 Requesting audio recording permissions...');
      const response = await Audio.requestPermissionsAsync();
      setPermissionResponse(response);

      console.log(`📋 Permission response: ${response.status}`);
      
      if (response.status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Microphone permission is required to record audio. Please enable it in your device settings.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('❌ Error requesting permissions:', error);
      Alert.alert('Error', 'Failed to request microphone permissions');
    }
  }, []);

  const startRecording = useCallback(async () => {
    try {
      console.log('🎙️ Starting recording process...');
      
      if (permissionResponse?.status !== 'granted') {
        console.log('❌ Permission not granted, requesting...');
        await requestPermissions();
        return;
      }

      console.log('⚙️ Configuring audio mode...');
      // Configure audio mode for recording
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      // Create new recording instance
      console.log('📱 Creating recording instance...');
      const newRecording = new Audio.Recording();
      
      // Use optimal recording settings for maximum compatibility
      console.log('🎚️ Preparing optimal recording options...');
      const recordingOptions = getOptimalRecordingSettings();

      console.log('📝 Recording options:', JSON.stringify(recordingOptions, null, 2));
      
      await newRecording.prepareToRecordAsync(recordingOptions);

      // Start recording
      console.log('🎵 Starting recording...');
      await newRecording.startAsync();

      setRecording(newRecording);
      setIsRecording(true);

      console.log('✅ Recording started successfully');
    } catch (error) {
      console.error('❌ Failed to start recording:', error);
      Alert.alert('Recording Error', 'Failed to start recording. Please try again.');
    }
  }, [permissionResponse?.status, requestPermissions]);

  const stopRecording = useCallback(async (): Promise<string | null> => {
    try {
      if (!recording) {
        console.log('⚠️ No active recording to stop');
        return null;
      }

      console.log('🛑 Stopping recording...');
      setIsRecording(false);
      await recording.stopAndUnloadAsync();

      const uri = recording.getURI();
      console.log('✅ Recording stopped and stored at:', uri);
      
      // Log audio file information for debugging
      if (uri) {
        logAudioFileInfo(uri, generateAudioFileName(uri, 'recording'));
      }

      setRecording(null);
      
      // Reset audio mode
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: false,
      });

      return uri;
    } catch (error) {
      console.error('❌ Failed to stop recording:', error);
      Alert.alert('Recording Error', 'Failed to stop recording. Please try again.');
      return null;
    }
  }, [recording]);

  return {
    recording,
    isRecording,
    permissionResponse,
    startRecording,
    stopRecording,
    requestPermissions,
  };
};