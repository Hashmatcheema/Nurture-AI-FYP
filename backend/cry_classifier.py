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
from transformers import pipeline
import tempfile
import soundfile as sf

# Configure logging
logger = logging.getLogger(__name__)

# Initialize HuggingFace pipeline for baby cry classification
try:
    logger.info("Loading HuggingFace baby cry classification model...")
    cry_pipeline = pipeline("audio-classification", model="Wiam/baby-cry-classification-finetuned-babycry-v4")
    logger.info("HuggingFace model loaded successfully!")
except Exception as e:
    logger.error(f"Failed to load HuggingFace model: {str(e)}")
    cry_pipeline = None

# Define the class mapping
class_mapping = {
    'hu': 'hungry',
    'bu': 'needs burping',
    'bp': 'belly pain',
    'dc': 'discomfort',
    'ti': 'tired',
    'dk': 'dont know'
}

def create_spectrogram(audio_path, n_mels=128, n_fft=2048, hop_length=512):
    """Create a spectrogram from an audio file"""
    try:
        y, sr = librosa.load(audio_path, sr=None)
        mel_spec = librosa.feature.melspectrogram(
            y=y, sr=sr, n_mels=n_mels, n_fft=n_fft, hop_length=hop_length
        )
        log_mel_spec = librosa.power_to_db(mel_spec, ref=np.max)
        return log_mel_spec, sr
    except Exception as e:
        logger.error(f"Error creating spectrogram: {str(e)}")
        raise

def normalize_spectrogram(spec):
    """Normalize spectrogram for image conversion"""
    try:
        spec_norm = (spec - np.min(spec)) / (np.max(spec) - np.min(spec))
        spec_norm = (spec_norm * 255).astype(np.uint8)
        return spec_norm
    except Exception as e:
        logger.error(f"Error normalizing spectrogram: {str(e)}")
        raise

def predict_single_audio(audio_path, model_path='baby_cry_classifier.pth'):
    """
    Make a prediction on a single audio file using HuggingFace transformers
    Falls back to original PyTorch model if HuggingFace model is not available
    """
    try:
        # Check if audio file exists
        if not os.path.exists(audio_path):
            raise FileNotFoundError(f"Audio file not found: {audio_path}")

        # Try HuggingFace model first
        if cry_pipeline is not None:
            try:
                logger.info("Using HuggingFace transformers model for prediction")
                return predict_with_huggingface(audio_path)
            except Exception as hf_error:
                logger.error(f"HuggingFace model failed: {str(hf_error)}")
                logger.warning("Falling back to PyTorch model due to HuggingFace error")
                return predict_with_pytorch(audio_path, model_path)
        else:
            logger.warning("HuggingFace model not available, falling back to PyTorch model")
            return predict_with_pytorch(audio_path, model_path)

    except Exception as e:
        logger.error(f"Error in prediction: {str(e)}")
        raise

def predict_with_huggingface(audio_path):
    """
    Make prediction using HuggingFace transformers pipeline
    Converts audio to proper format for HuggingFace model
    """
    try:
        logger.info(f"Starting HuggingFace prediction for: {audio_path}")
        
        # Load audio with librosa (handles various formats)
        audio_data, sr = librosa.load(audio_path, sr=16000)  # Resample to 16kHz
        logger.info(f"Loaded audio: {len(audio_data)} samples at {sr}Hz")
        
        # Pass audio data directly to pipeline (avoiding ffmpeg requirement)
        logger.info("Calling HuggingFace pipeline with audio data...")
        outputs = cry_pipeline(audio_data)
        logger.info(f"HuggingFace pipeline output: {outputs}")
        
        # Get the top prediction
        top_prediction = outputs[0]
        label = top_prediction['label']
        score = top_prediction['score']
        
        logger.info(f"Raw prediction - Label: {label}, Score: {score}")
        
        # Apply confidence threshold (0.70 as in the provided code)
        if score > 0.70:
            pred_class = label
            confidence = score
        else:
            pred_class = 'dont know'
            confidence = score
        
        logger.info(f"HuggingFace Prediction: {pred_class} (confidence: {confidence:.3f})")
        return pred_class, confidence
        
    except Exception as e:
        logger.error(f"Error in HuggingFace prediction: {str(e)}")
        logger.error(f"Audio path: {audio_path}")
        logger.error(f"Pipeline object: {cry_pipeline}")
        raise

def predict_with_pytorch(audio_path, model_path='baby_cry_classifier.pth'):
    """
    Original PyTorch-based prediction method (commented out logic preserved)
    """
    try:
        # Check if model file exists
        if not os.path.exists(model_path):
            raise FileNotFoundError(f"Model file not found: {model_path}")

        # Set device
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        logger.info(f"Using device: {device}")

        # Create and prepare spectrogram
        spec, sr = create_spectrogram(audio_path)
        spec_norm = normalize_spectrogram(spec)
        spec_image = Image.fromarray(spec_norm).convert('RGB')

        # Apply transformations
        transform = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])
        spec_tensor = transform(spec_image).unsqueeze(0).to(device)

        # Load the model
        model = models.resnet18(pretrained=False)
        # Modify the final layer to match your number of classes
        num_classes = len(class_mapping)
        model.fc = torch.nn.Linear(model.fc.in_features, num_classes)

        # Load the saved weights
        model.load_state_dict(torch.load(model_path, map_location=device))
        model = model.to(device)
        model.eval()

        # Make prediction
        with torch.no_grad():
            output = model(spec_tensor)
            _, predicted = torch.max(output, 1)
            probs = torch.nn.functional.softmax(output, dim=1)

        # Get the prediction and confidence
        pred_idx = predicted.item()

        # Create reverse mapping for label indices
        idx_to_label = {idx: label for idx, label in enumerate(class_mapping.keys())}

        pred_label = idx_to_label[pred_idx]
        pred_class = class_mapping[pred_label]
        confidence = probs[0][pred_idx].item()

        logger.info(f"PyTorch Prediction: {pred_class} (confidence: {confidence:.3f})")
        return pred_class, confidence

    except Exception as e:
        logger.error(f"Error in PyTorch prediction: {str(e)}")
        raise

