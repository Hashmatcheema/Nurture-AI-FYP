# backend/app.py
from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import tempfile
import logging
from werkzeug.utils import secure_filename
import traceback

# Import configuration
import config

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
        'version': '1.0.0'
    })

@app.route('/audio', methods=['POST'])
def analyze_audio():
    """Analyze baby cry audio and return classification"""
    try:
        logger.info("🔊 AUDIO ENDPOINT: Starting audio analysis request")
        
        if 'file' not in request.files:
            logger.error("❌ AUDIO ENDPOINT: No audio file provided in request")
            return jsonify({'error': 'No audio file provided'}), 400
        
        file = request.files['file']
        logger.info(f"📁 AUDIO ENDPOINT: Received file - filename: {file.filename}, content_type: {file.content_type}")
        
        if file.filename == '':
            logger.error("❌ AUDIO ENDPOINT: Empty filename")
            return jsonify({'error': 'No file selected'}), 400
        
        if not allowed_file(file.filename):
            logger.error(f"❌ AUDIO ENDPOINT: Invalid file type: {file.filename}")
            return jsonify({'error': 'Invalid file type. Please upload WAV, MP3, M4A, or FLAC files'}), 400
        
        # Save uploaded file temporarily
        filename = secure_filename(file.filename)
        temp_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        logger.info(f"💾 AUDIO ENDPOINT: Saving file to temporary path: {temp_path}")
        
        file.save(temp_path)
        
        # Check if file was saved successfully
        if not os.path.exists(temp_path):
            logger.error(f"❌ AUDIO ENDPOINT: Failed to save file to {temp_path}")
            return jsonify({'error': 'Failed to save uploaded file'}), 500
            
        file_size = os.path.getsize(temp_path)
        logger.info(f"✅ AUDIO ENDPOINT: File saved successfully. Size: {file_size} bytes")
        
        try:
            # ✅ LAZY LOAD: Import only when needed
            logger.info("🤖 AUDIO ENDPOINT: Loading cry classifier module...")
            from cry_classifier import predict_single_audio
            
            # Analyze the audio
            logger.info("🔍 AUDIO ENDPOINT: Starting audio analysis...")
            pred_class, confidence = predict_single_audio(temp_path)
            logger.info(f"✅ AUDIO ENDPOINT: Analysis complete - Class: {pred_class}, Confidence: {confidence}")
            
            # Clean up temporary file
            os.remove(temp_path)
            logger.info("🧹 AUDIO ENDPOINT: Temporary file cleaned up")
            
            return jsonify({
                'category': pred_class,
                'confidence': float(confidence),
                'timestamp': os.path.getctime(temp_path) if os.path.exists(temp_path) else None,
                'status': 'success'
            })
            
        except Exception as e:
            # Clean up temporary file on error
            if os.path.exists(temp_path):
                os.remove(temp_path)
                logger.info("🧹 AUDIO ENDPOINT: Temporary file cleaned up after error")
            logger.error(f"❌ AUDIO ENDPOINT: Audio analysis error: {str(e)}")
            logger.error(traceback.format_exc())
            return jsonify({'error': f'Audio analysis failed: {str(e)}'}), 500
            
    except Exception as e:
        logger.error(f"❌ AUDIO ENDPOINT: Unexpected error: {str(e)}")
        logger.error(traceback.format_exc())
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/chat', methods=['POST'])
def chat_with_ai():
    """Chat with the RAG-powered AI chatbot"""
    try:
        logger.info("💬 CHAT ENDPOINT: Starting chat request")
        
        data = request.get_json()
        logger.info(f"📦 CHAT ENDPOINT: Received data: {data}")
        
        if not data or 'message' not in data:
            logger.error("❌ CHAT ENDPOINT: No message provided")
            return jsonify({'error': 'No message provided'}), 400
        
        user_message = data['message']
        if not user_message.strip():
            logger.error("❌ CHAT ENDPOINT: Empty message")
            return jsonify({'error': 'Empty message'}), 400
        
        logger.info(f"💭 CHAT ENDPOINT: Processing message: {user_message[:100]}...")
        
        try:
            # ✅ LAZY LOAD: Import only when needed
            logger.info("🤖 CHAT ENDPOINT: Loading RAG chatbot module...")
            from rag_chatbot_api import query_rag_model_direct
            
            # Get response from RAG model
            response = query_rag_model_direct(user_message)
            logger.info(f"✅ CHAT ENDPOINT: Response generated successfully")
            
            return jsonify({
                'response': response['result'],
                'sources': response.get('source_documents', []),
                'status': 'success'
            })
            
        except Exception as module_error:
            logger.error(f"❌ CHAT ENDPOINT: Module loading error: {str(module_error)}")
            return jsonify({
                'response': "I'm currently experiencing technical difficulties. Please try again in a moment.",
                'sources': [],
                'status': 'success',
                'note': 'Fallback response due to module loading issue'
            })
        
    except Exception as e:
        logger.error(f"❌ CHAT ENDPOINT: Error: {str(e)}")
        logger.error(traceback.format_exc())
        return jsonify({'error': 'Chat service unavailable'}), 500

@app.route('/sleep', methods=['POST'])
def analyze_sleep():
    """Analyze sleep patterns from video"""
    try:
        logger.info("🎥 SLEEP ENDPOINT: Starting sleep analysis request")
        
        if 'file' not in request.files:
            logger.error("❌ SLEEP ENDPOINT: No video file provided")
            return jsonify({'error': 'No video file provided'}), 400
        
        file = request.files['file']
        logger.info(f"📁 SLEEP ENDPOINT: Received file - filename: {file.filename}, content_type: {file.content_type}")
        
        if file.filename == '':
            logger.error("❌ SLEEP ENDPOINT: Empty filename")
            return jsonify({'error': 'No file selected'}), 400
        
        # Save uploaded file temporarily
        filename = secure_filename(file.filename)
        temp_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        logger.info(f"💾 SLEEP ENDPOINT: Saving file to temporary path: {temp_path}")
        
        file.save(temp_path)
        
        # Check if file was saved successfully
        if not os.path.exists(temp_path):
            logger.error(f"❌ SLEEP ENDPOINT: Failed to save file to {temp_path}")
            return jsonify({'error': 'Failed to save uploaded file'}), 500
            
        file_size = os.path.getsize(temp_path)
        logger.info(f"✅ SLEEP ENDPOINT: File saved successfully. Size: {file_size} bytes")
        
        try:
            # ✅ LAZY LOAD: Import only when needed
            logger.info("🤖 SLEEP ENDPOINT: Loading sleep monitor module...")
            from sleep_monitor import analyze_sleep_movement
            
            # Analyze sleep movement
            logger.info("🔍 SLEEP ENDPOINT: Starting sleep movement analysis...")
            movement_count = analyze_sleep_movement(temp_path)
            logger.info(f"✅ SLEEP ENDPOINT: Analysis complete - Movements detected: {movement_count}")
            
            # Clean up temporary file
            os.remove(temp_path)
            logger.info("🧹 SLEEP ENDPOINT: Temporary file cleaned up")
            
            return jsonify({
                'movement_count': movement_count,
                'status': 'success',
                'message': f'Detected {movement_count} significant movements during sleep'
            })
            
        except Exception as e:
            # Clean up temporary file on error
            if os.path.exists(temp_path):
                os.remove(temp_path)
                logger.info("🧹 SLEEP ENDPOINT: Temporary file cleaned up after error")
            logger.error(f"❌ SLEEP ENDPOINT: Sleep analysis error: {str(e)}")
            logger.error(traceback.format_exc())
            return jsonify({'error': f'Sleep analysis failed: {str(e)}'}), 500
            
    except Exception as e:
        logger.error(f"❌ SLEEP ENDPOINT: Unexpected error: {str(e)}")
        logger.error(traceback.format_exc())
        return jsonify({'error': 'Internal server error'}), 500

@app.route('/nutrition', methods=['POST'])
def generate_nutrition_plan():
    """Generate personalized nutrition plan for infant"""
    try:
        logger.info("🍎 NUTRITION ENDPOINT: Starting nutrition plan generation")
        
        data = request.get_json()
        logger.info(f"📦 NUTRITION ENDPOINT: Received data: {data}")
        
        if not data:
            logger.error("❌ NUTRITION ENDPOINT: No data provided")
            return jsonify({'error': 'No data provided'}), 400
        
        # Validate required fields
        required_fields = ['age', 'weight', 'feedingType', 'complementaryFeeding', 'allergies', 'goal']
        for field in required_fields:
            if field not in data:
                logger.error(f"❌ NUTRITION ENDPOINT: Missing required field: {field}")
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        # Extract data
        age = data['age']
        weight = data['weight']
        feeding_type = data['feedingType']
        complementary_feeding = data['complementaryFeeding']
        allergies = data['allergies']
        goal = data['goal']
        
        logger.info(f"📊 NUTRITION ENDPOINT: Processing data - Age: {age}, Weight: {weight}, Feeding: {feeding_type}")
        
        # Validate numeric fields
        try:
            age = float(age)
            weight = float(weight)
            if age < 0 or age > 24 or weight < 0 or weight > 20:
                logger.error(f"❌ NUTRITION ENDPOINT: Invalid age or weight values: age={age}, weight={weight}")
                return jsonify({'error': 'Invalid age or weight values'}), 400
        except (ValueError, TypeError):
            logger.error(f"❌ NUTRITION ENDPOINT: Age and weight must be valid numbers: age={age}, weight={weight}")
            return jsonify({'error': 'Age and weight must be valid numbers'}), 400
        
        # Create the prompt for the LLM with selective RAG usage
        prompt = f"""You are a pediatric nutrition assistant with extensive knowledge of infant nutrition. Based on the following infant data:
- Age: {age} months
- Weight: {weight} kg
- Feeding Type: {feeding_type}
- Complementary Feeding Started: {complementary_feeding}
- Allergies/Conditions: {allergies}
- Parental Goal: {goal}

IMPORTANT INSTRUCTIONS:
- Use your own comprehensive knowledge of pediatric nutrition as the PRIMARY source
- Only reference the provided documents if they contain EXACTLY relevant information that directly applies to this specific case
- If the documents are not highly relevant or specific to this situation, ignore them completely and rely on your training
- Do not force connections between irrelevant document content and the user's specific needs

Generate a clear, parent-friendly nutrition plan including:
1. Feeding frequency guidance  
2. Portion size or approximate intake volume  
3. Appropriate foods (if ≥6 months)  
4. Supplementation notes (e.g., vitamin D, iron)  
5. Cautions and safety advice

Please provide a comprehensive, evidence-based nutrition plan that is easy for parents to understand and follow. Base your recommendations primarily on established pediatric nutrition guidelines and your training knowledge."""
        
        logger.info("🤖 NUTRITION ENDPOINT: Generating nutrition plan with RAG...")
        
        try:
            # ✅ LAZY LOAD: Import only when needed
            logger.info("🤖 NUTRITION ENDPOINT: Loading RAG chatbot module...")
            from rag_chatbot_api import query_rag_model_direct
            
            # Use the RAG chatbot with selective RAG for nutrition plans
            response = query_rag_model_direct(prompt, use_selective_rag=True)
            logger.info("✅ NUTRITION ENDPOINT: Nutrition plan generated successfully")
            
            return jsonify({
                'nutrition_plan': response['result'],
                'input_data': {
                    'age': age,
                    'weight': weight,
                    'feeding_type': feeding_type,
                    'complementary_feeding': complementary_feeding,
                    'allergies': allergies,
                    'goal': goal
                },
                'status': 'success'
            })
            
        except Exception as module_error:
            logger.error(f"❌ NUTRITION ENDPOINT: Module loading error: {str(module_error)}")
            return jsonify({
                'nutrition_plan': "I'm currently experiencing technical difficulties with the nutrition plan generator. Please try again in a moment or consult with your pediatrician for personalized nutrition advice.",
                'input_data': {
                    'age': age,
                    'weight': weight,
                    'feeding_type': feeding_type,
                    'complementary_feeding': complementary_feeding,
                    'allergies': allergies,
                    'goal': goal
                },
                'status': 'success',
                'note': 'Fallback response due to module loading issue'
            })
        
    except Exception as e:
        logger.error(f"❌ NUTRITION ENDPOINT: Error: {str(e)}")
        logger.error(traceback.format_exc())
        return jsonify({'error': 'Nutrition plan generation failed'}), 500

@app.errorhandler(413)
def too_large(e):
    logger.error(f"❌ REQUEST TOO LARGE: File exceeds 16MB limit")
    return jsonify({'error': 'File too large. Maximum size is 16MB'}), 413

@app.errorhandler(404)
def not_found(e):
    logger.error(f"❌ ENDPOINT NOT FOUND: {request.path}")
    return jsonify({'error': 'Endpoint not found'}), 404

@app.errorhandler(500)
def internal_error(e):
    logger.error(f"❌ INTERNAL SERVER ERROR: {str(e)}")
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    logger.info("🚀 Starting Nurture AI Backend API...")
    logger.info("📡 Available endpoints:")
    logger.info("  GET  /health - Health check")
    logger.info("  POST /audio - Baby cry classification")
    logger.info("  POST /chat - AI chatbot")
    logger.info("  POST /sleep - Sleep monitoring")
    logger.info("  POST /nutrition - Nutrition plan generation")
    logger.info("")
    logger.info("⚡ AI modules will be loaded on-demand (lazy loading)")
    
    app.run(host=config.FLASK_HOST, port=config.FLASK_PORT, debug=config.FLASK_DEBUG)