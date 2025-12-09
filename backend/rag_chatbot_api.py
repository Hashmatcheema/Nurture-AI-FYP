# backend/rag_chatbot_api.py
# -*- coding: utf-8 -*-
"""
RAG Chatbot Module for Flask API
Modified from the original Colab notebook
"""

import os
import logging
import traceback

# Configure logging
logger = logging.getLogger(__name__)

# Initialize global variables
supabase_client = None
embeddings_model = None
llm = None
conversation_history = []

def initialize_rag_system():
    """Initialize the RAG system with credentials"""
    global supabase_client, embeddings_model, llm
    
    try:
        logger.info("🔧 Initializing RAG system...")
        
        # ✅ LAZY LOAD: Import dependencies only when needed
        logger.info("📦 Loading required packages...")
        from supabase import create_client, Client
        from langchain_community.embeddings import HuggingFaceEmbeddings
        from langchain_google_genai import ChatGoogleGenerativeAI
        
        # Get credentials from environment
        supabase_url = os.getenv('SUPABASE_URL')
        supabase_key = os.getenv('SUPABASE_KEY')
        google_api_key = os.getenv('GOOGLE_API_KEY')
        
        logger.info(f"🔑 Checking environment variables...")
        logger.info(f"   Supabase URL: {'✅ Set' if supabase_url else '❌ Missing'}")
        logger.info(f"   Supabase Key: {'✅ Set' if supabase_key else '❌ Missing'}")
        logger.info(f"   Google API Key: {'✅ Set' if google_api_key else '❌ Missing'}")
        
        if not all([supabase_url, supabase_key, google_api_key]):
            logger.error("❌ Missing required environment variables")
            raise ValueError("Missing required environment variables")
        
        # Initialize Supabase client
        logger.info("🔗 Connecting to Supabase...")
        supabase_client = create_client(supabase_url, supabase_key)
        logger.info("✅ Supabase client initialized")
        
        # Initialize embeddings model
        logger.info("🤖 Loading embeddings model...")
        embeddings_model = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
        logger.info("✅ Embeddings model initialized")
        
        # Initialize language model
        logger.info("🧠 Initializing language model...")
        llm = ChatGoogleGenerativeAI(model="gemini-2.0-flash-exp")
        logger.info("✅ Language model initialized")
        
        logger.info("🎉 RAG system initialized successfully!")
        return True
        
    except ImportError as e:
        logger.error(f"❌ Missing required dependency: {str(e)}")
        logger.error("Please install required packages: pip install supabase langchain-community langchain-google-genai")
        return False
    except Exception as e:
        logger.error(f"❌ Error initializing RAG system: {str(e)}")
        logger.error(traceback.format_exc())
        return False

def query_rag_model_direct(query, use_selective_rag=False):
    """Query the RAG model with conversation history"""
    global conversation_history
    
    try:
        logger.info(f"💬 RAG Query: '{query[:100]}...'")
        logger.info(f"⚙️ Selective RAG: {use_selective_rag}")
        
        if not supabase_client or not embeddings_model or not llm:
            logger.warning("⚠️ RAG system not initialized, attempting initialization...")
            if not initialize_rag_system():
                logger.error("❌ RAG system initialization failed")
                return {
                    'result': "AI service is currently unavailable. Please try again later.",
                    'source_documents': []
                }
        
        # Generate embedding for the query
        logger.info("🔍 Generating query embedding...")
        query_embedding = embeddings_model.embed_query(query)
        logger.info(f"✅ Query embedding generated - length: {len(query_embedding)}")
        
        # Perform similarity search using Supabase RPC
        try:
            # Use higher threshold for selective RAG (nutrition plans)
            match_threshold = 0.85 if use_selective_rag else 0.7
            match_count = 3 if use_selective_rag else 5
            
            logger.info(f"🔎 Searching documents - threshold: {match_threshold}, count: {match_count}")
            
            response = supabase_client.rpc(
                'match_documents',
                {
                    'query_embedding': query_embedding,
                    'match_threshold': match_threshold,
                    'match_count': match_count
                }
            ).execute()
            
            # Extract content from retrieved documents
            retrieved_docs_content = [doc['content'] for doc in response.data] if response.data else []
            logger.info(f"📚 Retrieved {len(retrieved_docs_content)} documents")
            
            # For selective RAG, only use documents if they are highly relevant
            if use_selective_rag:
                # Check if we have highly relevant documents
                if not retrieved_docs_content or len(retrieved_docs_content) == 0:
                    logger.info("ℹ️ No highly relevant documents found for nutrition query, using LLM knowledge only")
                    # Use LLM knowledge only
                    prompt = query
                    llm_response = llm.invoke(prompt)
                    
                    return {
                        'result': llm_response.content,
                        'source_documents': []
                    }
                else:
                    logger.info(f"✅ Found {len(retrieved_docs_content)} highly relevant documents for nutrition query")
            
            # Combine retrieved content with conversation history
            context = "\n\n".join(retrieved_docs_content)
            
            # Build prompt with conversation history
            history_prompt = "\n".join(conversation_history[-8:])  # Last 4 turns
            if history_prompt:
                history_prompt = "Conversation History:\n" + history_prompt + "\n\n"
            
            # Create the prompt
            if context:
                if use_selective_rag:
                    # For nutrition plans, the prompt already contains instructions about selective usage
                    prompt = f"{history_prompt}{query}"
                    logger.info("📝 Using selective RAG prompt (nutrition)")
                else:
                    # For regular chat, use the original approach
                    prompt = f"{history_prompt}Based on the following information about baby care and parenting, answer the question:\n\nInformation:\n{context}\n\nQuestion: {query}\n\nPlease provide a helpful, accurate response based on the information provided."
                    logger.info("📝 Using standard RAG prompt")
            else:
                prompt = f"{history_prompt}Question: {query}\n\nPlease provide helpful advice about baby care and parenting."
                logger.info("📝 Using fallback prompt (no context)")
            
            logger.info(f"🧠 Generating response with LLM...")
            # Generate response using LLM
            llm_response = llm.invoke(prompt)
            logger.info("✅ LLM response generated")
            
            # Update conversation history
            conversation_history.append(f"User: {query}")
            conversation_history.append(f"AI: {llm_response.content}")
            
            # Keep only the last 8 entries (4 turns)
            if len(conversation_history) > 8:
                conversation_history = conversation_history[-8:]
            
            logger.info(f"💬 Response generated successfully")
            return {
                'result': llm_response.content,
                'source_documents': response.data if response.data else []
            }
            
        except Exception as e:
            logger.error(f"❌ Error in Supabase query: {str(e)}")
            logger.error(traceback.format_exc())
            # Fallback to basic LLM response without RAG
            prompt = f"Question: {query}\n\nPlease provide helpful advice about baby care and parenting."
            llm_response = llm.invoke(prompt)
            logger.info("🔄 Using fallback LLM response")
            
            return {
                'result': llm_response.content,
                'source_documents': []
            }
            
    except Exception as e:
        logger.error(f"❌ Error in RAG query: {str(e)}")
        logger.error(traceback.format_exc())
        return {
            'result': "I'm sorry, I'm having trouble processing your request right now. Please try again later.",
            'source_documents': []
        }

def clear_conversation_history():
    """Clear the conversation history"""
    global conversation_history
    conversation_history = []
    logger.info("🧹 Conversation history cleared")

# Don't auto-initialize on import anymore - use lazy loading
if __name__ != "__main__":
    logger.info("🔧 RAG system will initialize on first use (lazy loading)")