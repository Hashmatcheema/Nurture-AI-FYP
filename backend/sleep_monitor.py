# backend/sleep_monitor.py
# -*- coding: utf-8 -*-
"""
Sleep Monitoring Module for Flask API
Modified from the original MediaPipe pose detection code
"""

import cv2
import math
import logging
import os
import traceback

# Configure logging
logger = logging.getLogger(__name__)

# Global variables for lazy loading
mp_pose = None
pose_model = None

def initialize_mediapipe():
    """Initialize MediaPipe on first use"""
    global mp_pose, pose_model
    try:
        logger.info("🔧 Loading MediaPipe pose detection...")
        import mediapipe as mp
        mp_pose = mp.solutions.pose
        pose_model = mp_pose.Pose()
        logger.info("✅ MediaPipe pose detection initialized successfully!")
        return True
    except ImportError as e:
        logger.error(f"❌ Missing MediaPipe dependency: {str(e)}")
        logger.error("Please install: pip install mediapipe")
        return False
    except Exception as e:
        logger.error(f"❌ Failed to initialize MediaPipe: {str(e)}")
        logger.error(traceback.format_exc())
        return False

def extract_valid_landmarks(pose_landmarks):
    """Extract landmarks with sufficient visibility"""
    valid_landmarks = [
        (i, lmk) for i, lmk in enumerate(pose_landmarks.landmark)
        if lmk.visibility > 0.4
    ]
    logger.debug(f"🔍 Extracted {len(valid_landmarks)} valid landmarks out of {len(pose_landmarks.landmark)}")
    return valid_landmarks

def calculate_distance(lmk1, lmk2):
    """Calculate distance between two landmarks"""
    distance = math.sqrt((lmk1.x - lmk2.x)**2 + (lmk1.y - lmk2.y)**2)
    return distance

def analyze_sleep_movement(video_path, frame_interval_seconds=1.5, movement_threshold=0.15, required_moved_points=2):
    """
    Analyze sleep movement from video file
    
    Args:
        video_path: Path to the video file
        frame_interval_seconds: Interval between frame analysis
        movement_threshold: Threshold for considering a point as moved
        required_moved_points: Minimum points that must move to count as movement
    
    Returns:
        int: Number of significant movements detected
    """
    try:
        logger.info(f"🎥 Starting sleep movement analysis for: {video_path}")
        logger.info(f"⚙️ Parameters - Interval: {frame_interval_seconds}s, Threshold: {movement_threshold}, Required points: {required_moved_points}")
        
        # ✅ LAZY LOAD: Initialize MediaPipe only when needed
        if pose_model is None:
            logger.info("🤖 Initializing MediaPipe pose detection...")
            if not initialize_mediapipe():
                logger.error("❌ Failed to initialize MediaPipe pose detection")
                raise RuntimeError("MediaPipe pose detection initialization failed")
        
        # Initialize tracking variables
        last_landmarks = None
        movement_count = 0
        total_frames_processed = 0
        frames_with_pose = 0
        
        # Open video
        logger.info(f"📁 Opening video file: {video_path}")
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            logger.error(f"❌ Could not open video file: {video_path}")
            raise ValueError(f"Could not open video file: {video_path}")
        
        fps = cap.get(cv2.CAP_PROP_FPS)
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        duration = total_frames / fps if fps > 0 else 0
        
        logger.info(f"📊 Video info - FPS: {fps}, Total frames: {total_frames}, Duration: {duration:.2f}s")
        
        if fps <= 0:
            fps = 30  # Default fallback
            logger.warning(f"⚠️ Invalid FPS, using default: {fps}")
        
        frame_interval = int(frame_interval_seconds * fps)
        if frame_interval < 1:
            frame_interval = 1
            logger.warning(f"⚠️ Frame interval too small, using minimum: {frame_interval}")
            
        frame_counter = 0
        
        logger.info(f"🔢 Analysis setup - Frame interval: {frame_interval} frames")
        
        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                logger.info("📺 End of video reached")
                break
            
            # Analyze every nth frame
            if frame_counter % frame_interval == 0:
                try:
                    total_frames_processed += 1
                    
                    # Convert BGR to RGB for MediaPipe
                    image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                    results = pose_model.process(image_rgb)
                    
                    if results.pose_landmarks:
                        frames_with_pose += 1
                        current_landmarks = extract_valid_landmarks(results.pose_landmarks)
                        
                        if last_landmarks is not None:
                            moved_points = 0
                            last_lmk_dict = dict(last_landmarks)
                            
                            # Check movement for each landmark
                            for idx, curr_lmk in current_landmarks:
                                if idx in last_lmk_dict:
                                    prev_lmk = last_lmk_dict[idx]
                                    dist = calculate_distance(prev_lmk, curr_lmk)
                                    
                                    if dist > movement_threshold:
                                        moved_points += 1
                            
                            # Count as movement if enough points moved
                            if moved_points >= required_moved_points:
                                movement_count += 1
                                logger.info(f"💤 Frame {frame_counter}: Movement detected! Moved points: {moved_points}, Total movements: {movement_count}")
                            else:
                                logger.debug(f"📊 Frame {frame_counter}: No significant movement. Moved points: {moved_points}")
                        else:
                            logger.debug(f"🆕 Frame {frame_counter}: First frame with pose, no comparison")
                        
                        last_landmarks = current_landmarks
                    else:
                        logger.debug(f"❌ Frame {frame_counter}: No pose detected in frame")
                        
                except Exception as e:
                    logger.warning(f"⚠️ Error processing frame {frame_counter}: {str(e)}")
                    continue
            
            frame_counter += 1
            
            # Progress logging
            if frame_counter % (10 * frame_interval) == 0 and total_frames > 0:
                progress = (frame_counter / total_frames) * 100
                logger.info(f"📈 Processing progress: {progress:.1f}% ({frame_counter}/{total_frames} frames)")
        
        # Clean up
        cap.release()
        
        logger.info(f"📊 Analysis summary:")
        logger.info(f"   Total frames processed: {total_frames_processed}")
        logger.info(f"   Frames with pose detected: {frames_with_pose}")
        logger.info(f"   Total movements detected: {movement_count}")
        
        if frames_with_pose == 0:
            logger.warning("⚠️ No poses detected in any frame - check video quality or subject visibility")
        
        logger.info(f"✅ Video analysis complete. Total movements detected: {movement_count}")
        return movement_count
        
    except Exception as e:
        logger.error(f"❌ Error in sleep movement analysis: {str(e)}")
        logger.error(traceback.format_exc())
        raise

def analyze_webcam_sleep(duration_seconds=60, frame_interval_seconds=1.5, movement_threshold=0.15, required_moved_points=2):
    """
    Analyze sleep movement from webcam feed
    
    Args:
        duration_seconds: How long to analyze
        frame_interval_seconds: Interval between frame analysis
        movement_threshold: Threshold for considering a point as moved
        required_moved_points: Minimum points that must move to count as movement
    
    Returns:
        int: Number of significant movements detected
    """
    try:
        logger.info(f"📷 Starting webcam analysis for {duration_seconds} seconds")
        
        # ✅ LAZY LOAD: Initialize MediaPipe only when needed
        if pose_model is None:
            logger.info("🤖 Initializing MediaPipe pose detection...")
            if not initialize_mediapipe():
                logger.error("❌ Failed to initialize MediaPipe pose detection")
                raise RuntimeError("MediaPipe pose detection initialization failed")
        
        # Initialize tracking variables
        last_landmarks = None
        movement_count = 0
        total_frames_processed = 0
        frames_with_pose = 0
        
        # Open webcam
        logger.info("🔗 Opening webcam...")
        cap = cv2.VideoCapture(0)
        if not cap.isOpened():
            logger.error("❌ Could not open webcam")
            raise ValueError("Could not open webcam")
        
        fps = cap.get(cv2.CAP_PROP_FPS)
        if fps <= 0:
            fps = 30  # Default fallback
            logger.warning(f"⚠️ Invalid FPS, using default: {fps}")
        
        frame_interval = int(frame_interval_seconds * fps)
        if frame_interval < 1:
            frame_interval = 1
            logger.warning(f"⚠️ Frame interval too small, using minimum: {frame_interval}")
            
        frame_counter = 0
        max_frames = int(duration_seconds * fps)
        
        logger.info(f"⚙️ Webcam setup - FPS: {fps}, Max frames: {max_frames}, Frame interval: {frame_interval}")
        
        while frame_counter < max_frames:
            ret, frame = cap.read()
            if not ret:
                logger.error("❌ Failed to read frame from webcam")
                break
            
            # Analyze every nth frame
            if frame_counter % frame_interval == 0:
                try:
                    total_frames_processed += 1
                    
                    # Convert BGR to RGB for MediaPipe
                    image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                    results = pose_model.process(image_rgb)
                    
                    if results.pose_landmarks:
                        frames_with_pose += 1
                        current_landmarks = extract_valid_landmarks(results.pose_landmarks)
                        
                        if last_landmarks is not None:
                            moved_points = 0
                            last_lmk_dict = dict(last_landmarks)
                            
                            # Check movement for each landmark
                            for idx, curr_lmk in current_landmarks:
                                if idx in last_lmk_dict:
                                    prev_lmk = last_lmk_dict[idx]
                                    dist = calculate_distance(prev_lmk, curr_lmk)
                                    
                                    if dist > movement_threshold:
                                        moved_points += 1
                            
                            # Count as movement if enough points moved
                            if moved_points >= required_moved_points:
                                movement_count += 1
                                logger.info(f"💤 Frame {frame_counter}: Movement detected! Moved points: {moved_points}, Total movements: {movement_count}")
                            else:
                                logger.debug(f"📊 Frame {frame_counter}: No significant movement. Moved points: {moved_points}")
                        else:
                            logger.debug(f"🆕 Frame {frame_counter}: First frame with pose, no comparison")
                        
                        last_landmarks = current_landmarks
                    else:
                        logger.debug(f"❌ Frame {frame_counter}: No pose detected in frame")
                        
                except Exception as e:
                    logger.warning(f"⚠️ Error processing frame {frame_counter}: {str(e)}")
                    continue
            
            frame_counter += 1
            
            # Progress logging
            if frame_counter % (10 * frame_interval) == 0:
                progress = (frame_counter / max_frames) * 100
                logger.info(f"📈 Webcam progress: {progress:.1f}% ({frame_counter}/{max_frames} frames)")
        
        # Clean up
        cap.release()
        
        logger.info(f"📊 Webcam analysis summary:")
        logger.info(f"   Total frames processed: {total_frames_processed}")
        logger.info(f"   Frames with pose detected: {frames_with_pose}")
        logger.info(f"   Total movements detected: {movement_count}")
        
        logger.info(f"✅ Webcam analysis complete. Total movements detected: {movement_count}")
        return movement_count
        
    except Exception as e:
        logger.error(f"❌ Error in webcam sleep analysis: {str(e)}")
        logger.error(traceback.format_exc())
        raise

def cleanup():
    """Clean up MediaPipe resources"""
    global pose_model
    if pose_model is not None:
        try:
            pose_model.close()
            logger.info("🧹 MediaPipe pose model cleaned up")
        except Exception as e:
            logger.warning(f"⚠️ Error cleaning up MediaPipe: {str(e)}")
        finally:
            pose_model = None

# Don't auto-initialize on import - use lazy loading
if __name__ != "__main__":
    logger.info("🔧 Sleep monitor will initialize MediaPipe on first use (lazy loading)")