# -*- coding: utf-8 -*-
"""
Sleep Monitoring Module for Flask API
Modified from the original MediaPipe pose detection code
"""

import cv2
import math
import mediapipe as mp
import logging
import os

# Configure logging
logger = logging.getLogger(__name__)

def extract_valid_landmarks(pose_landmarks):
    """Extract landmarks with sufficient visibility"""
    return [
        (i, lmk) for i, lmk in enumerate(pose_landmarks.landmark)
        if lmk.visibility > 0.4
    ]

def calculate_distance(lmk1, lmk2):
    """Calculate distance between two landmarks"""
    return math.sqrt((lmk1.x - lmk2.x)**2 + (lmk1.y - lmk2.y)**2)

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
        # Initialize MediaPipe pose
        mp_pose = mp.solutions.pose
        pose = mp_pose.Pose()
        
        # Initialize tracking variables
        last_landmarks = None
        movement_count = 0
        
        # Open video
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            raise ValueError(f"Could not open video file: {video_path}")
        
        fps = cap.get(cv2.CAP_PROP_FPS)
        if fps <= 0:
            fps = 30  # Default fallback
        
        frame_interval = int(frame_interval_seconds * fps)
        frame_counter = 0
        
        logger.info(f"Analyzing video: {video_path}")
        logger.info(f"FPS: {fps}, Frame interval: {frame_interval}")
        
        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break
            
            # Analyze every nth frame
            if frame_counter % frame_interval == 0:
                try:
                    # Convert BGR to RGB for MediaPipe
                    image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                    results = pose.process(image_rgb)
                    
                    if results.pose_landmarks:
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
                                logger.debug(f"Frame {frame_counter}: Movement detected! Total: {movement_count}")
                            else:
                                logger.debug(f"Frame {frame_counter}: No significant movement")
                        else:
                            logger.debug(f"Frame {frame_counter}: First frame, no comparison")
                        
                        last_landmarks = current_landmarks
                    else:
                        logger.debug(f"Frame {frame_counter}: No pose detected")
                        
                except Exception as e:
                    logger.warning(f"Error processing frame {frame_counter}: {str(e)}")
                    continue
            
            frame_counter += 1
        
        # Clean up
        cap.release()
        pose.close()
        
        logger.info(f"Video analysis complete. Total movements detected: {movement_count}")
        return movement_count
        
    except Exception as e:
        logger.error(f"Error in sleep movement analysis: {str(e)}")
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
        # Initialize MediaPipe pose
        mp_pose = mp.solutions.pose
        pose = mp_pose.Pose()
        
        # Initialize tracking variables
        last_landmarks = None
        movement_count = 0
        
        # Open webcam
        cap = cv2.VideoCapture(0)
        if not cap.isOpened():
            raise ValueError("Could not open webcam")
        
        fps = cap.get(cv2.CAP_PROP_FPS)
        if fps <= 0:
            fps = 30  # Default fallback
        
        frame_interval = int(frame_interval_seconds * fps)
        frame_counter = 0
        max_frames = int(duration_seconds * fps)
        
        logger.info(f"Starting webcam analysis for {duration_seconds} seconds")
        logger.info(f"FPS: {fps}, Frame interval: {frame_interval}")
        
        while frame_counter < max_frames:
            ret, frame = cap.read()
            if not ret:
                break
            
            # Analyze every nth frame
            if frame_counter % frame_interval == 0:
                try:
                    # Convert BGR to RGB for MediaPipe
                    image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                    results = pose.process(image_rgb)
                    
                    if results.pose_landmarks:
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
                                logger.debug(f"Frame {frame_counter}: Movement detected! Total: {movement_count}")
                            else:
                                logger.debug(f"Frame {frame_counter}: No significant movement")
                        else:
                            logger.debug(f"Frame {frame_counter}: First frame, no comparison")
                        
                        last_landmarks = current_landmarks
                    else:
                        logger.debug(f"Frame {frame_counter}: No pose detected")
                        
                except Exception as e:
                    logger.warning(f"Error processing frame {frame_counter}: {str(e)}")
                    continue
            
            frame_counter += 1
        
        # Clean up
        cap.release()
        pose.close()
        
        logger.info(f"Webcam analysis complete. Total movements detected: {movement_count}")
        return movement_count
        
    except Exception as e:
        logger.error(f"Error in webcam sleep analysis: {str(e)}")
        raise

