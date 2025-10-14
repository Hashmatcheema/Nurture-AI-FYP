import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { getDatabase, ref, push } from "firebase/database";
import { getAuth } from "firebase/auth";
import { postAudio } from "../services/api";
import { motion } from "framer-motion";
import Navbar from "./Navbar";
import { MicrophoneIcon, StopIcon, CloudArrowUpIcon, DocumentArrowUpIcon } from "@heroicons/react/24/outline";
import ReturnButton from "./ReturnButton";

const CryRecorder = () => {
  const [recording, setRecording] = useState(false);
  const [cries, setCries] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploadMode, setUploadMode] = useState('record'); // 'record' or 'upload'
  const [uploadedFile, setUploadedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const mediaRecorderRef = useRef(null);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();
  const auth = getAuth();
  const db = getDatabase();

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      navigate("/");
    }
  }, [auth, navigate]);

  // Helper function to save cry data (with Firebase fallback)
  const saveCryData = async (cryData) => {
    const user = auth.currentUser;
    if (user) {
      try {
        await push(ref(db, `users/${user.uid}/cries`), cryData);
        console.log("Cry data saved to Firebase successfully");
      } catch (firebaseError) {
        console.warn("Could not save to Firebase:", firebaseError.message);
        console.log("This is normal if Firebase is not configured or permissions are restricted");
      }
    }
    // Always add to local state regardless of Firebase status
    setCries((prev) => [cryData, ...prev]);
  };

  const startRecording = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      const chunks = [];

      mediaRecorderRef.current.ondataavailable = (e) => chunks.push(e.data);
      mediaRecorderRef.current.onstop = async () => {
        setLoading(true);
        const blob = new Blob(chunks, { type: "audio/wav" });
        const formData = new FormData();
        formData.append("file", blob, "recording.wav");

        try {
          const response = await postAudio(formData);
          const { category, confidence, timestamp } = response.data;
          const cryData = { category, confidence, timestamp };
          
          await saveCryData(cryData);
        } catch (err) {
          setError("Error processing audio: " + err.message);
        } finally {
          setLoading(false);
        }
      };

      mediaRecorderRef.current.start();
      setRecording(true);
      setTimeout(() => stopRecording(), 30000);
    } catch (err) {
      setError("Microphone access denied or unavailable.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('audio/')) {
        setError("Please select a valid audio file.");
        return;
      }
      
      // Validate file size (max 50MB for audio)
      if (file.size > 50 * 1024 * 1024) {
        setError("Audio file is too large. Please select a file smaller than 50MB.");
        return;
      }
      
      setUploadedFile(file);
      setError(null);
      setUploadProgress(0);
    }
  };

  const analyzeUploadedAudio = async () => {
    if (!uploadedFile) return;
    
    setLoading(true);
    setError(null);
    setUploadProgress(0);
    
    let progressInterval = null;
    
    try {
      // Simulate upload progress
      progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);
      
      const formData = new FormData();
      formData.append("file", uploadedFile);
      
      const response = await postAudio(formData);
      setUploadProgress(100);
      
      const { category, confidence, timestamp } = response.data;
      const cryData = { category, confidence, timestamp };
      
      await saveCryData(cryData);
      
      if (progressInterval) {
        clearInterval(progressInterval);
      }
    } catch (err) {
      setError("Error processing audio: " + err.message);
      if (progressInterval) {
        clearInterval(progressInterval);
      }
    } finally {
      setLoading(false);
    }
  };

  const resetUpload = () => {
    setUploadedFile(null);
    setUploadProgress(0);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="cry-recorder">
      <Navbar user={auth.currentUser} />
      <motion.div className="cry-recorder-content">
        <div className="cry-recorder-card">
          <h2 className="cry-recorder-title">Cry Classification</h2>
          <p className="cry-recorder-description">
            Record your baby's cry or upload an existing audio file to analyze what they need.
          </p>

          {/* Mode Selection */}
          <div className="mode-selection">
            <button
              className={`mode-button ${uploadMode === 'record' ? 'active' : ''}`}
              onClick={() => setUploadMode('record')}
            >
              <MicrophoneIcon className="h-5 w-5" />
              <span>Record Audio</span>
            </button>
            <button
              className={`mode-button ${uploadMode === 'upload' ? 'active' : ''}`}
              onClick={() => setUploadMode('upload')}
            >
              <CloudArrowUpIcon className="h-5 w-5" />
              <span>Upload Audio</span>
            </button>
          </div>

          {/* Recording Mode */}
          {uploadMode === 'record' && (
            <div className="cry-recorder-controls">
              {recording ? (
                <button className="btn btn-danger" disabled={loading} onClick={stopRecording}>
                  <StopIcon className="h-6 w-6" />
                  <span>Stop Recording</span>
                </button>
              ) : (
                <button className="btn btn-primary" disabled={loading} onClick={startRecording}>
                  <MicrophoneIcon className="h-6 w-6" />
                  <span>Start Recording</span>
                </button>
              )}
            </div>
          )}

          {/* Upload Mode */}
          {uploadMode === 'upload' && (
            <div className="upload-container">
              <div className="upload-area">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleFileUpload}
                  className="file-input"
                  id="audio-upload"
                />
                <label htmlFor="audio-upload" className="upload-label">
                  <DocumentArrowUpIcon className="upload-icon" />
                  <div className="upload-text">
                    <p className="upload-title">Choose Audio File</p>
                    <p className="upload-subtitle">or drag and drop here</p>
                    <p className="upload-info">Supports MP3, WAV, M4A, OGG (max 50MB)</p>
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

              <div className="cry-recorder-controls">
                <button 
                  className="btn btn-primary" 
                  onClick={analyzeUploadedAudio}
                  disabled={!uploadedFile || loading}
                >
                  <CloudArrowUpIcon className="h-6 w-6" />
                  <span>Analyze Audio</span>
                </button>
              </div>
            </div>
          )}

          {loading && (
            <div className="cry-recorder-loading">
              <div className="loading-spinner"></div>
              <p>Processing audio...</p>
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
          {error && <p className="cry-recorder-error">{error}</p>}
        </div>

        <div className="cry-recorder-card">
          <h2 className="cry-recorder-title">Cry History</h2>
          <p className="cry-recorder-history-note">
            Results are saved locally. Firebase integration is optional.
          </p>
          {cries.length === 0 ? (
            <p className="cry-recorder-no-history">No cry history available.</p>
          ) : (
            <ul className="cry-recorder-history">
              {cries.map((cry, index) => (
                <li key={index} className="cry-recorder-history-item">
                  <p className="cry-recorder-history-category">
                    <span>Category:</span> {cry.category}
                  </p>
                  <p className="cry-recorder-history-confidence">
                    <span>Confidence:</span> {(cry.confidence * 100).toFixed(2)}%
                  </p>
                  <p className="cry-recorder-history-time">
                    <span>Time:</span>{" "}
                    {new Date(parseFloat(cry.timestamp) * 1000).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <ReturnButton />
      </motion.div>
    </div>
  );
};

export default CryRecorder;