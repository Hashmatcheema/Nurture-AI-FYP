# backend/config.py
# -*- coding: utf-8 -*-
"""
Configuration file for Nurture AI Backend
"""

import os

# Google AI API Key for RAG Chatbot
GOOGLE_API_KEY = 'AIzaSyDK2R9cpabwy-L8xuK20Cfx9x4XXoe2FP8'

# Supabase Configuration for RAG Chatbot
SUPABASE_URL = 'https://uocignlqjijirtuubxpp.supabase.co'
SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVvY2lnbmxxamlqaXJ0dXVieHBwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MDI4MzQyOSwiZXhwIjoyMDc1ODU5NDI5fQ.454e4BIDfzuaQ0ok07OE2_pGmwv1OREnZIxwUST5LKk'

# Flask Configuration
FLASK_ENV = 'development'
FLASK_DEBUG = True
FLASK_HOST = '0.0.0.0'
FLASK_PORT = 8000

# File Upload Configuration
MAX_CONTENT_LENGTH = 16777216  # 16MB
UPLOAD_FOLDER = 'temp'

# AI Model Configuration
MODEL_PATH = 'baby_cry_classifier.pth'

# Set environment variables
os.environ['GOOGLE_API_KEY'] = GOOGLE_API_KEY
os.environ['SUPABASE_URL'] = SUPABASE_URL
os.environ['SUPABASE_KEY'] = SUPABASE_KEY
