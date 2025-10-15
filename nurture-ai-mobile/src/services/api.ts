import axios, { AxiosResponse } from 'axios';
import { ENV } from '../config/environment';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: ENV.API_URL,
  timeout: 30000, // Increased from 10s to 30s for AI processing
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response: AxiosResponse) => {
    console.log(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('API Response Error:', error);
    return Promise.reject(error);
  }
);

// Helper function to create FormData for file uploads
const createFileFormData = (uri: string, fieldName: string, fileName: string, mimeType: string): FormData => {
  const formData = new FormData();
  formData.append(fieldName, {
    uri,
    type: mimeType,
    name: fileName,
  } as any);
  return formData;
};

// API service functions
export const apiService = {
  // Audio analysis endpoint
  postAudio: async (audioData: FormData): Promise<AxiosResponse> => {
    return api.post('/audio', audioData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  // Chat endpoint
  postChat: async (message: string): Promise<AxiosResponse> => {
    return api.post('/chat', { message });
  },

  // Sleep analysis endpoint
  postSleep: async (videoData: FormData): Promise<AxiosResponse> => {
    return api.post('/sleep', videoData, {
      headers: { 'Content-Type': 'multipart/form-data' },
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

// Helper functions with better naming and functionality
export const classifyCry = async (audioUri: string): Promise<{
  category: string;
  confidence: number;
  status: string;
  timestamp?: number;
}> => {
  try {
    // Extract the actual file extension from the URI
    const fileExtension = audioUri.split('.').pop()?.toLowerCase() || 'm4a';
    const fileName = `cry_audio.${fileExtension}`;
    const mimeType = fileExtension === 'm4a' ? 'audio/mp4' : `audio/${fileExtension}`;
    
    const formData = createFileFormData(audioUri, 'file', fileName, mimeType);
    const response = await apiService.postAudio(formData);
    
    if (response.data.status === 'success') {
      return {
        category: response.data.category,
        confidence: response.data.confidence,
        status: response.data.status,
        timestamp: response.data.timestamp,
      };
    } else {
      throw new Error(response.data.error || 'Cry classification failed');
    }
  } catch (error) {
    console.error('Error classifying cry:', error);
    throw error;
  }
};

export const analyzeSleep = async (videoUri: string): Promise<{
  movement_count: number;
  status: string;
  message: string;
}> => {
  try {
    const formData = createFileFormData(videoUri, 'file', 'sleep_video.mp4', 'video/mp4');
    const response = await apiService.postSleep(formData);
    
    if (response.data.status === 'success') {
      return {
        movement_count: response.data.movement_count,
        status: response.data.status,
        message: response.data.message,
      };
    } else {
      throw new Error(response.data.error || 'Sleep analysis failed');
    }
  } catch (error) {
    console.error('Error analyzing sleep:', error);
    throw error;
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
  input_data: {
    age: number;
    weight: number;
    feeding_type: string;
    complementary_feeding: string;
    allergies: string;
    goal: string;
  };
  status: string;
}> => {
  try {
    const response = await apiService.postNutrition(data);
    
    if (response.data.status === 'success') {
      return {
        nutrition_plan: response.data.nutrition_plan,
        input_data: response.data.input_data,
        status: response.data.status,
      };
    } else {
      throw new Error(response.data.error || 'Nutrition plan generation failed');
    }
  } catch (error) {
    console.error('Error generating nutrition plan:', error);
    throw error;
  }
};

export const sendChatMessage = async (message: string): Promise<{
  response: string;
  status: string;
  source_documents?: any[];
}> => {
  try {
    const response = await apiService.postChat(message);
    
    if (response.data.status === 'success') {
      return {
        response: response.data.response,
        status: response.data.status,
        source_documents: response.data.source_documents,
      };
    } else {
      throw new Error(response.data.error || 'Chat message failed');
    }
  } catch (error) {
    console.error('Error sending chat message:', error);
    throw error;
  }
};

// Health check helper
export const checkBackendHealth = async (): Promise<{
  status: string;
  message: string;
  timestamp: number;
}> => {
  try {
    const response = await apiService.getHealth();
    return {
      status: response.data.status,
      message: response.data.message,
      timestamp: response.data.timestamp,
    };
  } catch (error) {
    console.error('Error checking backend health:', error);
    throw error;
  }
};

export default api;
