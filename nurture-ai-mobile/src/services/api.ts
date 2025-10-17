// src/services/api.ts
import axios, { AxiosResponse } from 'axios';
import { ENV } from '../config/environment';

// Platform-specific URL handling
const getApiBaseUrl = () => {
  // For web development
  if (typeof window !== 'undefined') {
    return ENV.API_URL;
  }
  
  // For React Native - you might need to use your computer's IP
  // return 'http://192.168.1.100:8000'; // Replace with your actual IP
  
  return ENV.API_URL;
};

// Create axios instance with base configuration
const api = axios.create({
  baseURL: getApiBaseUrl(),
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Enhanced request interceptor
api.interceptors.request.use(
  (config) => {
    console.log(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`);
    console.log('📦 Request data:', config.data);
    return config;
  },
  (error) => {
    console.error('❌ API Request Error:', error);
    return Promise.reject({
      message: 'Network request failed',
      originalError: error,
      code: 'REQUEST_FAILED'
    });
  }
);

// Enhanced response interceptor
api.interceptors.response.use(
  (response: AxiosResponse) => {
    console.log(`✅ API Response: ${response.status} ${response.config.url}`);
    console.log('📦 Response data:', response.data);
    return response;
  },
  (error) => {
    console.error('❌ API Response Error:', error);
    
    // Enhanced error handling
    let userMessage = 'Something went wrong';
    let errorCode = 'UNKNOWN_ERROR';
    
    if (error.code === 'ECONNREFUSED') {
      userMessage = 'Cannot connect to server. Please make sure the backend is running.';
      errorCode = 'CONNECTION_REFUSED';
    } else if (error.response) {
      // Server responded with error status
      userMessage = error.response.data?.error || `Server error: ${error.response.status}`;
      errorCode = `HTTP_${error.response.status}`;
    } else if (error.request) {
      // Request made but no response received
      userMessage = 'No response from server. Please check your connection.';
      errorCode = 'NO_RESPONSE';
    }
    
    return Promise.reject({
      message: userMessage,
      code: errorCode,
      originalError: error,
      timestamp: Date.now()
    });
  }
);

// Enhanced file upload helper for React Native with robust format handling
const createFileFormData = async (
  uri: string,
  fieldName: string,
  fileName: string,
  mimeType: string
): Promise<FormData> => {
  const formData = new FormData();

  console.log('📁 Creating FormData with:', {
    uri: uri.substring(0, 50) + '...',
    fileName,
    mimeType,
    fieldName
  });

  // Handle web (blob URIs)
  if (typeof window !== 'undefined' && uri.startsWith('blob:')) {
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      
      // Ensure we have a proper MIME type
      const finalMimeType = blob.type || mimeType || 'audio/wav';
      
      // Convert blob to File (File is a subclass of Blob with name/type)
      const file = new File([blob], fileName, { type: finalMimeType });
      formData.append(fieldName, file, fileName);
      console.log('📁 Web: Appended File object to FormData', {
        size: blob.size,
        type: finalMimeType
      });
    } catch (err) {
      console.error('❌ Failed to fetch blob for upload:', err);
      throw new Error('Failed to prepare audio file for upload');
    }
  } else {
    // Handle native (file:// URIs) with enhanced error handling
    try {
      // Ensure we have a proper MIME type for native files
      let finalMimeType = mimeType;
      
      // Auto-detect MIME type based on file extension if not provided
      if (!finalMimeType || finalMimeType === 'application/octet-stream') {
        const extension = fileName.split('.').pop()?.toLowerCase();
        const mimeTypeMap: { [key: string]: string } = {
          'wav': 'audio/wav',
          'mp3': 'audio/mpeg',
          'm4a': 'audio/mp4',
          'aac': 'audio/aac',
          'flac': 'audio/flac',
          'ogg': 'audio/ogg',
          'webm': 'audio/webm'
        };
        finalMimeType = mimeTypeMap[extension || ''] || 'audio/wav';
      }
      
      // Ensure filename has proper extension
      let finalFileName = fileName;
      if (!finalFileName.includes('.')) {
        finalFileName = `${finalFileName}.wav`;
      }
      
      formData.append(fieldName, {
        uri,
        type: finalMimeType,
        name: finalFileName,
      } as any);
      
      console.log('📁 Native: Appended URI-based file to FormData', {
        finalMimeType,
        finalFileName,
        uriType: uri.startsWith('file:') ? 'file' : 'other'
      });
      
    } catch (err) {
      console.error('❌ Failed to prepare native file for upload:', err);
      throw new Error('Failed to prepare audio file for upload');
    }
  }

  return formData;
};

// API service functions
export const apiService = {
  // Audio analysis endpoint
  postAudio: async (audioData: FormData): Promise<AxiosResponse> => {
    return api.post('/audio', audioData, {
      headers: { 
        'Content-Type': 'multipart/form-data',
        'Accept': 'application/json'
      },
      timeout: 45000, // Longer timeout for audio processing
    });
  },

  // Chat endpoint
  postChat: async (message: string): Promise<AxiosResponse> => {
    return api.post('/chat', { message });
  },

  // Sleep analysis endpoint
  postSleep: async (videoData: FormData): Promise<AxiosResponse> => {
    return api.post('/sleep', videoData, {
      headers: { 
        'Content-Type': 'multipart/form-data',
        'Accept': 'application/json'
      },
      timeout: 60000, // Longer timeout for video processing
    });
  },

  // Nutrition plan generation endpoint
  postNutrition: async (nutritionData: {
    age: number;
    weight: number;
    feedingType: string;
    complementaryFeeding: string;
    allergies: string;
    goal: string;
  }): Promise<AxiosResponse> => {
    return api.post('/nutrition', nutritionData);
  },

  // Health check endpoint
  getHealth: async (): Promise<AxiosResponse> => {
    return api.get('/health');
  },
};

// Enhanced helper functions with better error handling
// Update the classifyCry function in src/services/api.ts
export const classifyCry = async (audioUri: string): Promise<{
  category: string;
  confidence: number;
  status: string;
  timestamp?: number;
}> => {
  try {
    console.log('🎵 Starting cry classification...');
    console.log('📁 Audio URI:', audioUri);
    
    // Enhanced file format detection
    let fileExtension = 'wav'; // Default to WAV for better compatibility
    let mimeType = 'audio/wav'; // Default to WAV
    
    // Extract file extension from URI
    if (audioUri.includes('.')) {
      const uriParts = audioUri.split('.');
      if (uriParts.length > 1) {
        fileExtension = uriParts[uriParts.length - 1].toLowerCase();
      }
    }
    
    // Comprehensive MIME type mapping
    const mimeTypeMap: { [key: string]: string } = {
      'wav': 'audio/wav',
      'mp3': 'audio/mpeg',
      'm4a': 'audio/mp4',
      'mp4': 'audio/mp4',
      'aac': 'audio/aac',
      'flac': 'audio/flac',
      'ogg': 'audio/ogg',
      'webm': 'audio/webm',
      '3gp': 'audio/3gpp',
      'amr': 'audio/amr'
    };
    
    mimeType = mimeTypeMap[fileExtension] || 'audio/wav';
    
    // Generate a unique filename with proper extension
    const timestamp = Date.now();
    const fileName = `cry_audio_${timestamp}.${fileExtension}`;
    
    console.log('📄 Enhanced file details:', {
      originalUri: audioUri.substring(0, 100) + '...',
      detectedExtension: fileExtension,
      mimeType,
      fileName,
      uriType: audioUri.startsWith('blob:') ? 'blob' : 
               audioUri.startsWith('file:') ? 'file' : 
               audioUri.startsWith('http') ? 'http' : 'unknown',
      timestamp
    });
    
    // Create FormData with enhanced error handling
    const formData = await createFileFormData(audioUri, 'file', fileName, mimeType);
    
    console.log('🚀 Sending request to backend...');
    console.log('📦 FormData prepared, sending to /audio endpoint...');
    
    const response = await apiService.postAudio(formData);
    
    console.log('📡 Backend response received:', {
      status: response.status,
      dataKeys: Object.keys(response.data || {}),
      hasCategory: 'category' in (response.data || {}),
      hasConfidence: 'confidence' in (response.data || {})
    });
    
    if (response.data && response.data.status === 'success') {
      console.log('✅ Cry classification successful:', {
        category: response.data.category,
        confidence: response.data.confidence,
        timestamp: response.data.timestamp
      });
      
      return {
        category: response.data.category,
        confidence: response.data.confidence,
        status: response.data.status,
        timestamp: response.data.timestamp,
      };
    } else {
      const errorMsg = response.data?.error || 'Cry classification failed - no success status';
      console.error('❌ Backend returned error:', errorMsg);
      throw new Error(errorMsg);
    }
    
  } catch (error: any) {
    console.error('❌ Error classifying cry:', error);
    
    // Enhanced error logging
    if (error.response) {
      console.error('📡 Backend response error details:', {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data,
        headers: error.response.headers
      });
    }
    
    if (error.request) {
      console.error('📡 Request was made but no response received:', {
        timeout: error.code === 'ECONNABORTED',
        networkError: error.message
      });
    }
    
    // Return structured error
    throw {
      message: error.message || 'Failed to analyze baby cry',
      code: error.code || 'CRY_CLASSIFICATION_FAILED',
      originalError: error,
      backendError: error.response?.data,
      timestamp: Date.now()
    };
  }
};

export const analyzeSleep = async (videoUri: string): Promise<{
  movement_count: number;
  status: string;
  message: string;
}> => {
  try {
    console.log('🎥 Starting sleep analysis...');
    
    const fileName = `sleep_video_${Date.now()}.mp4`;
    const formData = await createFileFormData(videoUri, 'file', fileName, 'video/mp4');
    const response = await apiService.postSleep(formData);
    
    if (response.data.status === 'success') {
      console.log('✅ Sleep analysis successful:', response.data.movement_count, 'movements');
      return {
        movement_count: response.data.movement_count,
        status: response.data.status,
        message: response.data.message,
      };
    } else {
      throw new Error(response.data.error || 'Sleep analysis failed');
    }
  } catch (error: any) {
    console.error('❌ Error analyzing sleep:', error);
    throw {
      message: error.message || 'Failed to analyze sleep video',
      code: error.code || 'SLEEP_ANALYSIS_FAILED',
      originalError: error
    };
  }
};

export const generateNutritionPlan = async (data: {
  age: number;
  weight: number;
  feedingType: string;
  complementaryFeeding: string;
  allergies: string;
  goal: string;
}): Promise<{
  nutrition_plan: string;
  input_data: any;
  status: string;
}> => {
  try {
    console.log('🍎 Generating nutrition plan...');
    
    const response = await apiService.postNutrition(data);
    
    if (response.data.status === 'success') {
      console.log('✅ Nutrition plan generated successfully');
      return {
        nutrition_plan: response.data.nutrition_plan,
        input_data: response.data.input_data,
        status: response.data.status,
      };
    } else {
      throw new Error(response.data.error || 'Nutrition plan generation failed');
    }
  } catch (error: any) {
    console.error('❌ Error generating nutrition plan:', error);
    throw {
      message: error.message || 'Failed to generate nutrition plan',
      code: error.code || 'NUTRITION_PLAN_FAILED',
      originalError: error
    };
  }
};

export const sendChatMessage = async (message: string): Promise<{
  response: string;
  status: string;
  source_documents?: any[];
}> => {
  try {
    console.log('💬 Sending chat message...');
    
    const response = await apiService.postChat(message);
    
    if (response.data.status === 'success') {
      console.log('✅ Chat response received');
      return {
        response: response.data.response,
        status: response.data.status,
        source_documents: response.data.source_documents,
      };
    } else {
      throw new Error(response.data.error || 'Chat message failed');
    }
  } catch (error: any) {
    console.error('❌ Error sending chat message:', error);
    throw {
      message: error.message || 'Failed to send message',
      code: error.code || 'CHAT_FAILED',
      originalError: error
    };
  }
};

// Enhanced health check helper
export const checkBackendHealth = async (): Promise<{
  status: string;
  message: string;
  timestamp?: number;
  features?: any;
}> => {
  try {
    console.log('🏥 Checking backend health...');
    
    const response = await apiService.getHealth();
    
    console.log('✅ Backend health check successful');
    return {
      status: response.data.status,
      message: response.data.message,
      timestamp: response.data.timestamp,
      features: response.data.features,
    };
  } catch (error: any) {
    console.error('❌ Error checking backend health:', error);
    throw {
      message: error.message || 'Backend is not responding',
      code: error.code || 'HEALTH_CHECK_FAILED',
      originalError: error
    };
  }
};

// Connection test utility
export const testBackendConnection = async (): Promise<boolean> => {
  try {
    const health = await checkBackendHealth();
    console.log('🎉 Backend connection test passed!');
    console.log('Backend status:', health);
    return true;
  } catch (error) {
    console.error('💥 Backend connection test failed!');
    console.error('Please ensure:');
    console.error('1. Backend server is running on localhost:8000');
    console.error('2. No firewall is blocking the connection');
    console.error('3. Backend dependencies are properly installed');
    return false;
  }
};

export default api;