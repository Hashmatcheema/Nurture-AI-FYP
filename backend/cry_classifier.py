# backend/cry_classifier.py
# -*- coding: utf-8 -*-
"""
Baby Cry Classification Module
Modified for Flask API integration
Now uses HuggingFace transformers model
"""

import os
import numpy as np
import librosa
import torch
from torchvision import models, transforms
from PIL import Image
import logging
import traceback
from pydub import AudioSegment
import tempfile
import shutil
import glob
from pydub.utils import which

# Configure logging
logger = logging.getLogger(__name__)

# 🔥 Fix FFmpeg path for pydub on Windows
if os.name == 'nt':
    ffmpeg_path_pattern = r"C:\Users\Admin\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-8.0-full_build\bin\ffmpeg.exe"
    
    if which("ffmpeg") is None:
        logger.warning("⚠️ ffmpeg not found in system PATH")
        matches = glob.glob(ffmpeg_path_pattern)
        if matches:
            ffmpeg_exe = matches[0]
            AudioSegment.converter = ffmpeg_exe
            logger.info(f"✅ Set pydub ffmpeg path to: {ffmpeg_exe}")
        else:
            logger.warning("⚠️ Could not find ffmpeg.exe via glob")
    else:
        logger.info("✅ ffmpeg found in system PATH")

# Define the class mapping
class_mapping = {
    'hu': 'hungry',
    'bu': 'needs burping',
    'bp': 'belly pain',
    'dc': 'discomfort',
    'ti': 'tired',
    'dk': 'dont know'
}

# Global variables for lazy loading
cry_pipeline = None
pytorch_model = None

def initialize_huggingface_model():
    """Initialize HuggingFace model on first use"""
    global cry_pipeline
    try:
        logger.info("🔧 Loading HuggingFace baby cry classification model...")
        from transformers import pipeline
        cry_pipeline = pipeline("audio-classification", model="Wiam/baby-cry-classification-finetuned-babycry-v4")
        logger.info("✅ HuggingFace model loaded successfully!")
        return True
    except Exception as e:
        logger.error(f"❌ Failed to load HuggingFace model: {str(e)}")
        logger.error(traceback.format_exc())
        return False

def ensure_wav_format(audio_path):
    """
    Robustly convert any supported audio file to a standard PCM WAV file.
    Handles all formats from Expo Go Android (M4A, MP3, WAV, etc.)
    Returns the path to the converted WAV file.
    """
    import time
    
    logger.info(f"🔍 Converting audio file: {audio_path}")
    logger.info(f"📁 Original file size: {os.path.getsize(audio_path)} bytes")
    
    # Generate unique temp file path
    timestamp = int(time.time() * 1000)
    temp_wav_path = os.path.join(tempfile.gettempdir(), f"converted_audio_{timestamp}_{os.getpid()}.wav")
    
    try:
        # Method 1: Try pydub with ffmpeg (most robust)
        try:
            logger.info("🔄 Attempting conversion with pydub + ffmpeg...")
            audio = AudioSegment.from_file(audio_path)
            
            # Convert to mono, 16kHz WAV (standard for audio processing)
            audio = audio.set_channels(1)  # Mono
            audio = audio.set_frame_rate(16000)  # 16kHz
            audio = audio.set_sample_width(2)  # 16-bit
            
            # Export with specific parameters for maximum compatibility
            audio.export(
                temp_wav_path, 
                format="wav",
                parameters=[
                    "-acodec", "pcm_s16le",  # 16-bit PCM
                    "-ac", "1",              # Mono
                    "-ar", "16000"           # 16kHz sample rate
                ]
            )
            logger.info(f"✅ pydub conversion successful: {temp_wav_path}")
            
        except Exception as pydub_error:
            logger.warning(f"⚠️ pydub conversion failed: {pydub_error}")
            
            # Method 2: Try librosa directly (fallback)
            try:
                logger.info("🔄 Attempting conversion with librosa...")
                y, sr = librosa.load(audio_path, sr=16000, mono=True)
                
                # Save as WAV using soundfile
                import soundfile as sf
                sf.write(temp_wav_path, y, 16000, subtype='PCM_16')
                logger.info(f"✅ librosa conversion successful: {temp_wav_path}")
                
            except Exception as librosa_error:
                logger.warning(f"⚠️ librosa conversion failed: {librosa_error}")
                
                # Method 3: Try direct copy if already WAV
                if audio_path.lower().endswith('.wav'):
                    try:
                        logger.info("🔄 Attempting direct WAV copy...")
                        shutil.copy2(audio_path, temp_wav_path)
                        logger.info(f"✅ Direct WAV copy successful: {temp_wav_path}")
                    except Exception as copy_error:
                        logger.error(f"❌ Direct WAV copy failed: {copy_error}")
                        raise Exception(f"All conversion methods failed. Last error: {copy_error}")
                else:
                    raise Exception(f"All conversion methods failed. pydub: {pydub_error}, librosa: {librosa_error}")
        
        # Validate the converted file
        if not os.path.exists(temp_wav_path):
            raise Exception("Converted file was not created")
            
        file_size = os.path.getsize(temp_wav_path)
        if file_size == 0:
            raise Exception("Converted file is empty")
            
        logger.info(f"📁 Converted file size: {file_size} bytes")
        
        # Final validation with librosa
        try:
            y, sr = librosa.load(temp_wav_path, sr=None)
            logger.info(f"✅ Final validation - samples: {len(y)}, sample rate: {sr}")
            
            if len(y) == 0:
                raise Exception("Converted audio has no samples")
                
        except Exception as validation_error:
            logger.error(f"❌ Final validation failed: {validation_error}")
            raise Exception(f"Converted file validation failed: {validation_error}")
        
        return temp_wav_path

    except Exception as e:
        # Clean up on failure
        if os.path.exists(temp_wav_path):
            try:
                os.remove(temp_wav_path)
            except:
                pass
        logger.error(f"❌ Audio conversion failed: {e}")
        raise Exception(f"Audio conversion failed: {e}")

        
def initialize_pytorch_model(model_path='baby_cry_classifier.pth'):
    """Initialize PyTorch model on first use"""
    global pytorch_model
    try:
        logger.info("🔧 Loading PyTorch model...")
        if not os.path.exists(model_path):
            logger.error(f"❌ Model file not found: {model_path}")
            return False
        
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        logger.info(f"⚙️ Using device: {device}")

        model = models.resnet18(pretrained=False)
        num_classes = len(class_mapping)
        model.fc = torch.nn.Linear(model.fc.in_features, num_classes)
        model.load_state_dict(torch.load(model_path, map_location=device))
        model = model.to(device)
        model.eval()
        
        pytorch_model = model
        logger.info("✅ PyTorch model loaded successfully!")
        return True
        
    except Exception as e:
        logger.error(f"❌ Failed to load PyTorch model: {str(e)}")
        logger.error(traceback.format_exc())
        return False

def create_spectrogram(audio_path, n_mels=128, n_fft=2048, hop_length=512):
    """Create a spectrogram from an audio file"""
    try:
        logger.info(f"📊 Creating spectrogram for: {audio_path}")
        y, sr = librosa.load(audio_path, sr=None)
        mel_spec = librosa.feature.melspectrogram(y=y, sr=sr, n_mels=n_mels, n_fft=n_fft, hop_length=hop_length)
        log_mel_spec = librosa.power_to_db(mel_spec, ref=np.max)
        logger.info(f"✅ Spectrogram created - shape: {log_mel_spec.shape}")
        return log_mel_spec, sr
    except Exception as e:
        logger.error(f"❌ Error creating spectrogram: {str(e)}")
        raise

def normalize_spectrogram(spec):
    """Normalize spectrogram for image conversion"""
    try:
        spec_norm = (spec - np.min(spec)) / (np.max(spec) - np.min(spec))
        spec_norm = (spec_norm * 255).astype(np.uint8)
        return spec_norm
    except Exception as e:
        logger.error(f"❌ Error normalizing spectrogram: {str(e)}")
        raise

def predict_with_huggingface(audio_path):
    try:
        logger.info(f"🤖 Starting HuggingFace prediction for: {audio_path}")
        audio_data, sr = librosa.load(audio_path, sr=16000)
        outputs = cry_pipeline(audio_data)
        top_prediction = outputs[0]
        label = top_prediction['label']
        score = top_prediction['score']
        
        if score > 0.70:
            pred_class = label
            confidence = score
        else:
            pred_class = 'dont know'
            confidence = score
        
        logger.info(f"🎯 HuggingFace Prediction: {pred_class} (confidence: {confidence:.3f})")
        return pred_class, confidence
        
    except Exception as e:
        logger.error(f"❌ Error in HuggingFace prediction: {str(e)}")
        logger.error(traceback.format_exc())
        raise

def predict_with_pytorch(audio_path, model_path='baby_cry_classifier.pth'):
    try:
        logger.info("🧠 Using PyTorch model for prediction")
        if pytorch_model is None:
            if not initialize_pytorch_model(model_path):
                raise RuntimeError("Failed to initialize PyTorch model")
        if not os.path.exists(model_path):
            raise FileNotFoundError(f"Model file not found: {model_path}")

        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        spec, sr = create_spectrogram(audio_path)
        spec_norm = normalize_spectrogram(spec)
        spec_image = Image.fromarray(spec_norm).convert('RGB')
        transform = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])
        spec_tensor = transform(spec_image).unsqueeze(0).to(device)

        with torch.no_grad():
            output = pytorch_model(spec_tensor)
            _, predicted = torch.max(output, 1)
            probs = torch.nn.functional.softmax(output, dim=1)

        pred_idx = predicted.item()
        idx_to_label = {idx: label for idx, label in enumerate(class_mapping.keys())}
        pred_label = idx_to_label[pred_idx]
        pred_class = class_mapping[pred_label]
        confidence = probs[0][pred_idx].item()

        logger.info(f"🎯 PyTorch Prediction: {pred_class} (confidence: {confidence:.3f})")
        return pred_class, confidence

    except Exception as e:
        logger.error(f"❌ Error in PyTorch prediction: {str(e)}")
        logger.error(traceback.format_exc())
        raise

def predict_single_audio(audio_path, model_path='baby_cry_classifier.pth'):
    """
    Make a prediction on a single audio file using HuggingFace transformers
    Falls back to original PyTorch model if HuggingFace model is not available
    """
    wav_path = None
    temp_wav_created = False
    
    try:
        logger.info(f"🎵 Starting prediction for audio: {audio_path}")
        
        # Check if audio file exists
        if not os.path.exists(audio_path):
            logger.error(f"❌ Audio file not found: {audio_path}")
            raise FileNotFoundError(f"Audio file not found: {audio_path}")

        # Convert to WAV format
        wav_path = ensure_wav_format(audio_path)
        temp_wav_created = True  # Always a new file now
        logger.info(f"✅ Audio converted to WAV: {wav_path}")

        # Try HuggingFace model first
        if cry_pipeline is not None:
            try:
                logger.info("🤖 Using HuggingFace transformers model for prediction")
                result = predict_with_huggingface(wav_path)
                logger.info(f"✅ HuggingFace prediction successful: {result}")
                return result
            except Exception as hf_error:
                logger.error(f"❌ HuggingFace model failed: {str(hf_error)}")
                logger.warning("🔄 Falling back to PyTorch model due to HuggingFace error")
        else:
            logger.warning("🤖 HuggingFace model not available, using PyTorch model")
        
        # Fallback to PyTorch model
        result = predict_with_pytorch(wav_path, model_path)
        logger.info(f"✅ PyTorch prediction successful: {result}")
        return result

    except Exception as e:
        logger.error(f"❌ Error in prediction: {str(e)}")
        logger.error(traceback.format_exc())
        raise
    finally:
        # Clean up temporary file
        if temp_wav_created and wav_path and os.path.exists(wav_path):
            try:
                os.unlink(wav_path)
                logger.info(f"🧹 Cleaned up converted WAV: {wav_path}")
            except Exception as e:
                logger.warning(f"⚠️ Failed to delete temp file {wav_path}: {e}")

        