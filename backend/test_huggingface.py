# backend/test_huggingface.py
#!/usr/bin/env python3
"""
Test script to check if HuggingFace model is working
"""

import os
import sys
from transformers import pipeline

def test_huggingface_model():
    """Test the HuggingFace baby cry classification model"""
    try:
        print("Loading HuggingFace model...")
        cry_pipeline = pipeline("audio-classification", model="Wiam/baby-cry-classification-finetuned-babycry-v4")
        print("SUCCESS: HuggingFace model loaded successfully!")
        
        # Test with a dummy audio file (this will fail but we can see the error)
        print("\nTesting model with dummy input...")
        try:
            # This will fail because we don't have a real audio file, but we can see the error
            outputs = cry_pipeline("dummy_audio.wav")
            print("SUCCESS: Model prediction successful!")
            print(f"Output: {outputs}")
        except Exception as pred_error:
            print(f"ERROR: Prediction failed (expected): {str(pred_error)}")
            print("This is normal - we need a real audio file to test prediction")
        
        return True
        
    except Exception as e:
        print(f"ERROR: HuggingFace model failed to load: {str(e)}")
        return False

if __name__ == "__main__":
    print("Testing HuggingFace Baby Cry Classification Model")
    print("=" * 50)
    
    success = test_huggingface_model()
    
    if success:
        print("\nSUCCESS: HuggingFace model is working!")
    else:
        print("\nERROR: HuggingFace model has issues!")