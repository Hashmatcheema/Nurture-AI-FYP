import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export const postAudio = async (audioData) => {
  let formData;
  
  // If it's already a FormData object, use it directly
  if (audioData instanceof FormData) {
    formData = audioData;
  } else {
    // If it's a Blob, create FormData with default filename
    formData = new FormData();
    formData.append('file', audioData, 'cry.wav');
  }
  
  const response = await axios.post(`${API_URL}/audio`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000, // 30 seconds timeout for AI processing
  });
  return response;
};

export const postChat = async (message) => {
  const response = await axios.post(`${API_URL}/chat`, {
    message: message
  }, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000, // 30 seconds timeout for AI processing
  });
  return response;
};

export const postSleep = async (videoData) => {
  let formData;
  
  // If it's already a FormData object, use it directly
  if (videoData instanceof FormData) {
    formData = videoData;
  } else {
    // If it's a Blob, create FormData with default filename
    formData = new FormData();
    formData.append('file', videoData, 'sleep_video.mp4');
  }
  
  const response = await axios.post(`${API_URL}/sleep`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000, // 30 seconds timeout for AI processing
  });
  return response;
};

export const postNutrition = async (nutritionData) => {
  const response = await axios.post(`${API_URL}/nutrition`, nutritionData, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000, // 30 seconds timeout for AI processing
  });
  return response;
};