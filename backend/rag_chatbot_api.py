# -*- coding: utf-8 -*-
"""
RAG Chatbot Module for Flask API
Modified from the original Colab notebook
"""

import os
import logging
from supabase import create_client, Client
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_google_genai import ChatGoogleGenerativeAI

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
        # Get credentials from environment
        supabase_url = os.getenv('SUPABASE_URL')
        supabase_key = os.getenv('SUPABASE_KEY')
        google_api_key = os.getenv('GOOGLE_API_KEY')
        
        if not all([supabase_url, supabase_key, google_api_key]):
            raise ValueError("Missing required environment variables")
        
        # Initialize Supabase client
        supabase_client = create_client(supabase_url, supabase_key)
        logger.info("Supabase client initialized")
        
        # Initialize embeddings model
        embeddings_model = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
        logger.info("Embeddings model initialized")
        
        # Initialize language model
        llm = ChatGoogleGenerativeAI(model="gemini-2.0-flash-exp")
        logger.info("Language model initialized")
        
        return True
        
    except Exception as e:
        logger.error(f"Error initializing RAG system: {str(e)}")
        return False

def query_rag_model_direct(query, use_selective_rag=False):
    """Query the RAG model with conversation history"""
    global conversation_history
    
    try:
        if not supabase_client or not embeddings_model or not llm:
            if not initialize_rag_system():
                return {
                    'result': "AI service is currently unavailable. Please try again later.",
                    'source_documents': []
                }
        
        # Generate embedding for the query
        query_embedding = embeddings_model.embed_query(query)
        
        # Perform similarity search using Supabase RPC
        try:
            # Use higher threshold for selective RAG (nutrition plans)
            match_threshold = 0.85 if use_selective_rag else 0.7
            match_count = 3 if use_selective_rag else 5
            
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
            
            # For selective RAG, only use documents if they are highly relevant
            if use_selective_rag:
                # Check if we have highly relevant documents
                if not retrieved_docs_content or len(retrieved_docs_content) == 0:
                    logger.info("No highly relevant documents found for nutrition query, using LLM knowledge only")
                    # Use LLM knowledge only
                    prompt = query
                    llm_response = llm.invoke(prompt)
                    
                    return {
                        'result': llm_response.content,
                        'source_documents': []
                    }
                else:
                    logger.info(f"Found {len(retrieved_docs_content)} highly relevant documents for nutrition query")
            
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
                else:
                    # For regular chat, use the original approach
                    prompt = f"{history_prompt}Based on the following information about baby care and parenting, answer the question:\n\nInformation:\n{context}\n\nQuestion: {query}\n\nPlease provide a helpful, accurate response based on the information provided."
            else:
                prompt = f"{history_prompt}Question: {query}\n\nPlease provide helpful advice about baby care and parenting."
            
            # Generate response using LLM
            llm_response = llm.invoke(prompt)
            
            # Update conversation history
            conversation_history.append(f"User: {query}")
            conversation_history.append(f"AI: {llm_response.content}")
            
            # Keep only the last 8 entries (4 turns)
            if len(conversation_history) > 8:
                conversation_history = conversation_history[-8:]
            
            return {
                'result': llm_response.content,
                'source_documents': response.data if response.data else []
            }
            
        except Exception as e:
            logger.error(f"Error in Supabase query: {str(e)}")
            # Fallback to basic LLM response without RAG
            prompt = f"Question: {query}\n\nPlease provide helpful advice about baby care and parenting."
            llm_response = llm.invoke(prompt)
            
            return {
                'result': llm_response.content,
                'source_documents': []
            }
            
    except Exception as e:
        logger.error(f"Error in RAG query: {str(e)}")
        return {
            'result': "I'm sorry, I'm having trouble processing your request right now. Please try again later.",
            'source_documents': []
        }

def clear_conversation_history():
    """Clear the conversation history"""
    global conversation_history
    conversation_history = []
    logger.info("Conversation history cleared")

# Initialize the system when module is imported
if __name__ != "__main__":
    initialize_rag_system()

