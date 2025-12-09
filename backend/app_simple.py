# backend/app_simple.py
from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import tempfile
import logging
import traceback
import time

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend integration

# Configuration
UPLOAD_FOLDER = tempfile.gettempdir()
ALLOWED_EXTENSIONS = {'wav', 'mp3', 'm4a', 'flac'}
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'message': 'Nurture AI Backend API is running',
        'version': '1.0.0',
        'features': {
            'cry_classification': 'available',
            'chatbot': 'available',
            'sleep_monitoring': 'available'
        }
    })

@app.route('/audio', methods=['POST'])
def analyze_audio():
    """Analyze baby cry audio and return classification (mock response for now)"""
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No audio file provided'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if not allowed_file(file.filename):
            return jsonify({'error': 'Invalid file type. Please upload WAV, MP3, M4A, or FLAC files'}), 400
        
        # For now, return a mock response
        # TODO: Integrate with actual cry classification model
        mock_categories = ['hungry', 'needs burping', 'belly pain', 'discomfort', 'tired']
        import random
        
        return jsonify({
            'category': random.choice(mock_categories),
            'confidence': round(random.uniform(0.7, 0.95), 3),
            'timestamp': time.time(),
            'status': 'success',
            'note': 'This is a mock response. Install ML dependencies to enable real classification.'
        })
            
    except Exception as e:
        logger.error(f"Audio endpoint error: {str(e)}")
        logger.error(traceback.format_exc())
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/chat', methods=['POST'])
def chat_with_ai():
    """Chat with the AI chatbot (mock response for now)"""
    try:
        data = request.get_json()
        if not data or 'message' not in data:
            return jsonify({'error': 'No message provided'}), 400
        
        user_message = data['message']
        if not user_message.strip():
            return jsonify({'error': 'Empty message'}), 400
        
        # For now, return a mock response
        # TODO: Integrate with RAG chatbot
        mock_responses = [
            "Based on your question about baby care, I recommend consulting with your pediatrician for personalized advice.",
            "That's a great question! For baby sleep patterns, consistency is key. Try to establish a regular bedtime routine.",
            "For feeding concerns, it's important to follow your baby's hunger cues and maintain regular feeding schedules.",
            "If you're worried about your baby's development, I suggest tracking milestones and discussing with your healthcare provider."
        ]
        
        import random
        response = random.choice(mock_responses)
        
        return jsonify({
            'response': response,
            'sources': [],
            'status': 'success',
            'note': 'This is a mock response. Install RAG dependencies to enable real AI chat.'
        })
        
    except Exception as e:
        logger.error(f"Chat endpoint error: {str(e)}")
        logger.error(traceback.format_exc())
        return jsonify({'error': 'Chat service unavailable'}), 500

@app.route('/sleep', methods=['POST'])
def analyze_sleep():
    """Analyze sleep patterns from video (mock response for now)"""
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No video file provided'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        # For now, return a mock response
        # TODO: Integrate with pose detection
        import random
        movement_count = random.randint(0, 10)
        
        return jsonify({
            'movement_count': movement_count,
            'status': 'success',
            'message': f'Detected {movement_count} significant movements during sleep',
            'note': 'This is a mock response. Install computer vision dependencies to enable real sleep monitoring.'
        })
            
    except Exception as e:
        logger.error(f"Sleep endpoint error: {str(e)}")
        logger.error(traceback.format_exc())
        return jsonify({'error': 'Internal server error'}), 500

@app.errorhandler(413)
def too_large(e):
    return jsonify({'error': 'File too large. Maximum size is 16MB'}), 413

@app.errorhandler(404)
def not_found(e):
    return jsonify({'error': 'Endpoint not found'}), 404

@app.errorhandler(500)
def internal_error(e):
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    logger.info("Starting Nurture AI Backend API (Simple Version)...")
    logger.info("Available endpoints:")
    logger.info("  GET  /health - Health check")
    logger.info("  POST /audio - Baby cry classification (mock)")
    logger.info("  POST /chat - AI chatbot (mock)")
    logger.info("  POST /sleep - Sleep monitoring (mock)")
    logger.info("")
    logger.info("Note: This is a simplified version with mock responses.")
    logger.info("Install ML dependencies to enable real AI features.")
    
    app.run(host='0.0.0.0', port=8000, debug=False)
