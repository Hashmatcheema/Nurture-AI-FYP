import { useState, useRef } from "react";
import { motion } from "framer-motion";
import { MoonIcon, VideoCameraIcon, StopIcon, CloudArrowUpIcon, DocumentArrowUpIcon } from "@heroicons/react/24/outline";
import { getAuth } from "firebase/auth";
import { postSleep } from "../services/api";
import Navbar from "./Navbar";
import ReturnButton from "./ReturnButton";

const SleepMonitor = () => {
  const auth = getAuth();
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [error, setError] = useState(null);
  const [uploadMode, setUploadMode] = useState('camera'); // 'camera' or 'upload'
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const mediaRecorderRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  const startRecording = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: true, 
        audio: false 
      });
      
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9'
      });
      
      mediaRecorderRef.current = mediaRecorder;
      const chunks = [];

      mediaRecorder.ondataavailable = (e) => {
        chunks.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        await analyzeVideo(blob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      
      // Auto-stop after 30 seconds for demo
      setTimeout(() => {
        if (isRecording) {
          stopRecording();
        }
      }, 30000);
      
    } catch (err) {
      setError("Camera access denied or unavailable.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    }
  };

  const analyzeVideo = async (videoBlob) => {
    setIsAnalyzing(true);
    setAnalysisResult(null);
    
    try {
      const response = await postSleep(videoBlob);
      setAnalysisResult(response.data);
    } catch (err) {
      setError("Error analyzing video: " + err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('video/')) {
        setError("Please select a valid video file.");
        return;
      }
      
      // Validate file size (max 100MB)
      if (file.size > 100 * 1024 * 1024) {
        setError("Video file is too large. Please select a file smaller than 100MB.");
        return;
      }
      
      setUploadedFile(file);
      setError(null);
      setUploadProgress(0);
    }
  };

  const analyzeUploadedVideo = async () => {
    if (!uploadedFile) return;
    
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setUploadProgress(0);
    
    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);
      
      const response = await postSleep(uploadedFile);
      setUploadProgress(100);
      setAnalysisResult(response.data);
      clearInterval(progressInterval);
    } catch (err) {
      setError("Error analyzing video: " + err.message);
      clearInterval(progressInterval);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetUpload = () => {
    setUploadedFile(null);
    setUploadProgress(0);
    setAnalysisResult(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="sleep-monitor">
      <Navbar user={auth.currentUser} />
      <motion.div className="sleep-monitor-content">
        <div className="sleep-monitor-card">
          <div className="sleep-monitor-header">
            <MoonIcon className="sleep-monitor-icon" />
            <h2 className="sleep-monitor-title">Sleep Monitoring</h2>
          </div>
          
          <p className="sleep-monitor-description">
            Record a video of your baby sleeping or upload an existing video to analyze their movement patterns and sleep quality.
          </p>

          {/* Mode Selection */}
          <div className="mode-selection">
            <button
              className={`mode-button ${uploadMode === 'camera' ? 'active' : ''}`}
              onClick={() => setUploadMode('camera')}
            >
              <VideoCameraIcon className="h-5 w-5" />
              <span>Record Video</span>
            </button>
            <button
              className={`mode-button ${uploadMode === 'upload' ? 'active' : ''}`}
              onClick={() => setUploadMode('upload')}
            >
              <CloudArrowUpIcon className="h-5 w-5" />
              <span>Upload Video</span>
            </button>
          </div>

          {/* Camera Recording Mode */}
          {uploadMode === 'camera' && (
            <div className="video-container">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="sleep-video"
                style={{ display: isRecording ? 'block' : 'none' }}
              />
              {!isRecording && (
                <div className="video-placeholder">
                  <VideoCameraIcon className="video-placeholder-icon" />
                  <p>Camera will appear here when recording</p>
                </div>
              )}
            </div>
          )}

          {/* File Upload Mode */}
          {uploadMode === 'upload' && (
            <div className="upload-container">
              <div className="upload-area">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleFileUpload}
                  className="file-input"
                  id="video-upload"
                />
                <label htmlFor="video-upload" className="upload-label">
                  <DocumentArrowUpIcon className="upload-icon" />
                  <div className="upload-text">
                    <p className="upload-title">Choose Video File</p>
                    <p className="upload-subtitle">or drag and drop here</p>
                    <p className="upload-info">Supports MP4, MOV, AVI, WebM (max 100MB)</p>
                  </div>
                </label>
              </div>
              
              {uploadedFile && (
                <div className="uploaded-file-info">
                  <div className="file-details">
                    <p className="file-name">{uploadedFile.name}</p>
                    <p className="file-size">{(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                  </div>
                  <button onClick={resetUpload} className="remove-file-btn">
                    Remove
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="sleep-monitor-controls">
            {uploadMode === 'camera' ? (
              isRecording ? (
                <button 
                  className="btn btn-danger" 
                  onClick={stopRecording}
                  disabled={isAnalyzing}
                >
                  <StopIcon className="h-6 w-6" />
                  <span>Stop Recording</span>
                </button>
              ) : (
                <button 
                  className="btn btn-primary" 
                  onClick={startRecording}
                  disabled={isAnalyzing}
                >
                  <VideoCameraIcon className="h-6 w-6" />
                  <span>Start Recording</span>
                </button>
              )
            ) : (
              <button 
                className="btn btn-primary" 
                onClick={analyzeUploadedVideo}
                disabled={!uploadedFile || isAnalyzing}
              >
                <CloudArrowUpIcon className="h-6 w-6" />
                <span>Analyze Video</span>
              </button>
            )}
          </div>

          {isAnalyzing && (
            <div className="analysis-loading">
              <div className="loading-spinner"></div>
              <p>Analyzing sleep patterns...</p>
              {uploadMode === 'upload' && uploadProgress > 0 && (
                <div className="upload-progress">
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{ width: `${uploadProgress}%` }}
                    ></div>
                  </div>
                  <p className="progress-text">{uploadProgress}% uploaded</p>
                </div>
              )}
            </div>
          )}

          {analysisResult && (
            <div className="analysis-result">
              <h3>Sleep Analysis Results</h3>
              <div className="result-stats">
                <div className="stat-item">
                  <span className="stat-label">Movements Detected:</span>
                  <span className="stat-value">{analysisResult.movement_count}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Status:</span>
                  <span className="stat-value">{analysisResult.status}</span>
                </div>
              </div>
              <p className="result-message">{analysisResult.message}</p>
            </div>
          )}

          {error && (
            <div className="error-message">
              <p>{error}</p>
            </div>
          )}
        </div>
        <ReturnButton />
      </motion.div>
    </div>
  );
};

export default SleepMonitor;