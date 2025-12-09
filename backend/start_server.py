#!/usr/bin/env python3
"""
Simple server startup script
"""

import sys
import os

# Add current directory to Python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    from app import app
    import config
    
    print("🚀 Starting Nurture AI Backend API...")
    print(f"📡 Server will be available at: http://{config.FLASK_HOST}:{config.FLASK_PORT}")
    print("📋 Available endpoints:")
    print("  GET  /health - Health check")
    print("  POST /audio - Baby cry classification")
    print("  POST /chat - AI chatbot")
    print("  POST /sleep - Sleep monitoring")
    print("  POST /nutrition - Nutrition plan generation")
    print("\n🔧 Starting server...")
    
    app.run(
        host=config.FLASK_HOST, 
        port=config.FLASK_PORT, 
        debug=config.FLASK_DEBUG
    )
    
except KeyboardInterrupt:
    print("\n🛑 Server stopped by user")
except Exception as e:
    print(f"❌ Server startup error: {str(e)}")
    import traceback
    traceback.print_exc()