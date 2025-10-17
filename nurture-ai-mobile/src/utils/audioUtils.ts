// src/utils/audioUtils.ts
/**
 * Audio utility functions for format conversion and validation
 */

import { Audio } from 'expo-av';

export interface AudioFormatInfo {
  extension: string;
  mimeType: string;
  isSupported: boolean;
}

/**
 * Get audio format information from URI
 */
export const getAudioFormatInfo = (uri: string): AudioFormatInfo => {
  const extension = uri.split('.').pop()?.toLowerCase() || 'wav';
  
  const formatMap: { [key: string]: AudioFormatInfo } = {
    'wav': { extension: 'wav', mimeType: 'audio/wav', isSupported: true },
    'mp3': { extension: 'mp3', mimeType: 'audio/mpeg', isSupported: true },
    'm4a': { extension: 'm4a', mimeType: 'audio/mp4', isSupported: true },
    'mp4': { extension: 'mp4', mimeType: 'audio/mp4', isSupported: true },
    'aac': { extension: 'aac', mimeType: 'audio/aac', isSupported: true },
    'flac': { extension: 'flac', mimeType: 'audio/flac', isSupported: true },
    'ogg': { extension: 'ogg', mimeType: 'audio/ogg', isSupported: true },
    'webm': { extension: 'webm', mimeType: 'audio/webm', isSupported: true },
    '3gp': { extension: '3gp', mimeType: 'audio/3gpp', isSupported: true },
    'amr': { extension: 'amr', mimeType: 'audio/amr', isSupported: true }
  };
  
  return formatMap[extension] || { extension: 'wav', mimeType: 'audio/wav', isSupported: false };
};

/**
 * Validate if audio format is supported by the backend
 */
export const isAudioFormatSupported = (uri: string): boolean => {
  const formatInfo = getAudioFormatInfo(uri);
  return formatInfo.isSupported;
};

/**
 * Get optimal recording settings for maximum compatibility
 */
export const getOptimalRecordingSettings = (): Audio.RecordingOptions => {
  return {
    android: {
      extension: '.wav',
      outputFormat: Audio.AndroidOutputFormat.DEFAULT,
      audioEncoder: Audio.AndroidAudioEncoder.DEFAULT,
      sampleRate: 16000,
      numberOfChannels: 1,
      bitRate: 128000,
    },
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
      mimeType: 'audio/wav',
      bitsPerSecond: 128000,
    },
  };
};

/**
 * Log audio file information for debugging
 */
export const logAudioFileInfo = (uri: string, fileName?: string) => {
  const formatInfo = getAudioFormatInfo(uri);
  
  console.log('🎵 Audio File Information:', {
    uri: uri.substring(0, 100) + '...',
    fileName: fileName || 'Unknown',
    extension: formatInfo.extension,
    mimeType: formatInfo.mimeType,
    isSupported: formatInfo.isSupported,
    uriType: uri.startsWith('blob:') ? 'blob' : 
             uri.startsWith('file:') ? 'file' : 
             uri.startsWith('http') ? 'http' : 'unknown'
  });
};

/**
 * Generate a standardized filename for audio uploads
 */
export const generateAudioFileName = (uri: string, prefix: string = 'audio'): string => {
  const formatInfo = getAudioFormatInfo(uri);
  const timestamp = Date.now();
  return `${prefix}_${timestamp}.${formatInfo.extension}`;
};

/**
 * Check if audio file needs conversion (for future use)
 */
export const needsAudioConversion = (uri: string): boolean => {
  const formatInfo = getAudioFormatInfo(uri);
  
  // For now, we assume all formats are supported by the backend
  // This can be enhanced to check specific format requirements
  return !formatInfo.isSupported;
};

/**
 * Get error message for unsupported audio formats
 */
export const getUnsupportedFormatMessage = (uri: string): string => {
  const formatInfo = getAudioFormatInfo(uri);
  return `Audio format '${formatInfo.extension}' is not supported. Please record in WAV, MP3, or M4A format.`;
};
