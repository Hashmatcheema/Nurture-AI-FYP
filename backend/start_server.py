#!/usr/bin/env python3
"""
Startup script for Nurture AI Backend Server
"""

import sys
import os
import subprocess
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def check_dependencies():
    """Check if required dependencies are installed"""
    try:
        import flask
        import torch
        import librosa
        import mediapipe
        import supabase
        logger.info("✅ All required dependencies are installed")
        return True
    except ImportError as e:
        logger.error(f"❌ Missing dependency: {e}")
        logger.error("Please run: pip install -r requirements.txt")
        return False

def check_model_file():
    """Check if the AI model file exists"""
    model_path = "baby_cry_classifier.pth"
    if os.path.exists(model_path):
        logger.info(f"✅ AI model file found: {model_path}")
        return True
    else:
        logger.error(f"❌ AI model file not found: {model_path}")
        logger.error("Please ensure the model file is in the backend directory")
        return False

def main():
    """Main startup function"""
    logger.info("🚀 Starting Nurture AI Backend Server...")
    
    # Check dependencies
    if not check_dependencies():
        sys.exit(1)
    
    # Check model file
    if not check_model_file():
        sys.exit(1)
    
    # Start the Flask server
    try:
        logger.info("🌐 Starting Flask server on http://localhost:8000")
        logger.info("📡 Available endpoints:")
        logger.info("   GET  /health - Health check")
        logger.info("   POST /audio - Baby cry classification")
        logger.info("   POST /chat - AI chatbot")
        logger.info("   POST /sleep - Sleep monitoring")
        logger.info("")
        logger.info("Press Ctrl+C to stop the server")
        
        # Import and run the app
        from app import app
        app.run(host='0.0.0.0', port=8000, debug=True)
        
    except KeyboardInterrupt:
        logger.info("🛑 Server stopped by user")
    except Exception as e:
        logger.error(f"❌ Error starting server: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()

