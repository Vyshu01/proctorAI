import { useState, useEffect, useRef, useCallback } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as faceLandmarksDetection from '@tensorflow-models/face-landmarks-detection';

export type EyeDirection = 'forward' | 'left' | 'right' | 'up' | 'down' | 'face-covered' | 'no-face';

interface UseEyeTrackingResult {
  eyeDirection: EyeDirection;
  isTracking: boolean;
  consecutiveViolations: number;
  error: string | null;
}

interface UseEyeTrackingOptions {
  videoRef: React.RefObject<HTMLVideoElement>;
  enabled: boolean;
  violationThreshold?: number; // Number of consecutive detections before counting as violation
  detectionInterval?: number; // ms between detections
  onViolation?: (direction: EyeDirection) => void;
}

export const useEyeTracking = ({
  videoRef,
  enabled,
  violationThreshold = 5, // 5 consecutive detections (~2.5 seconds at 500ms interval)
  detectionInterval = 500,
  onViolation,
}: UseEyeTrackingOptions): UseEyeTrackingResult => {
  const [eyeDirection, setEyeDirection] = useState<EyeDirection>('forward');
  const [isTracking, setIsTracking] = useState(false);
  const [consecutiveViolations, setConsecutiveViolations] = useState(0);
  const [error, setError] = useState<string | null>(null);
  
  const detectorRef = useRef<faceLandmarksDetection.FaceLandmarksDetector | null>(null);
  const consecutiveCountRef = useRef(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const hasTriggeredViolation = useRef(false);

  // Initialize TensorFlow and face detector
  useEffect(() => {
    if (!enabled) return;

    const initDetector = async () => {
      try {
        await tf.setBackend('webgl');
        await tf.ready();
        
        const model = faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh;
        const detectorConfig: faceLandmarksDetection.MediaPipeFaceMeshMediaPipeModelConfig = {
          runtime: 'mediapipe',
          solutionPath: 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh',
          refineLandmarks: true,
        };
        
        detectorRef.current = await faceLandmarksDetection.createDetector(model, detectorConfig);
        setIsTracking(true);
        setError(null);
      } catch (err) {
        console.error('Failed to initialize eye tracking:', err);
        setError('Failed to initialize eye tracking');
        setIsTracking(false);
      }
    };

    initDetector();

    return () => {
      if (detectorRef.current) {
        detectorRef.current = null;
      }
    };
  }, [enabled]);

  // Analyze eye direction from face landmarks
  const analyzeEyeDirection = useCallback((faces: faceLandmarksDetection.Face[]): EyeDirection => {
    if (faces.length === 0) {
      return 'no-face';
    }

    const face = faces[0];
    const keypoints = face.keypoints;

    if (!keypoints || keypoints.length < 468) {
      return 'face-covered';
    }

    // Get key facial landmarks
    // Nose tip: 1, Left eye outer: 33, Right eye outer: 263
    // Left eye inner: 133, Right eye inner: 362
    const noseTip = keypoints[1];
    const leftEyeOuter = keypoints[33];
    const rightEyeOuter = keypoints[263];
    const leftEyeInner = keypoints[133];
    const rightEyeInner = keypoints[362];
    const foreheadCenter = keypoints[10];
    const chinCenter = keypoints[152];

    if (!noseTip || !leftEyeOuter || !rightEyeOuter || !leftEyeInner || !rightEyeInner) {
      return 'face-covered';
    }

    // Calculate face center
    const faceCenterX = (leftEyeOuter.x + rightEyeOuter.x) / 2;
    const faceCenterY = (leftEyeOuter.y + rightEyeOuter.y) / 2;

    // Calculate eye center offset from nose
    const eyeCenterX = (leftEyeInner.x + rightEyeInner.x) / 2;
    const noseOffset = noseTip.x - eyeCenterX;

    // Calculate vertical tilt using forehead and chin
    const verticalTilt = foreheadCenter && chinCenter 
      ? (noseTip.y - (foreheadCenter.y + chinCenter.y) / 2)
      : 0;

    // Eye width for normalization
    const eyeWidth = Math.abs(rightEyeOuter.x - leftEyeOuter.x);
    const normalizedHorizontalOffset = noseOffset / eyeWidth;
    
    // Calculate face height for vertical normalization
    const faceHeight = foreheadCenter && chinCenter 
      ? Math.abs(chinCenter.y - foreheadCenter.y)
      : eyeWidth * 1.5;
    const normalizedVerticalOffset = verticalTilt / faceHeight;

    // Thresholds for detection (more lenient to avoid false positives)
    const horizontalThreshold = 0.15;
    const verticalThreshold = 0.12;

    // Determine direction
    if (normalizedHorizontalOffset < -horizontalThreshold) {
      return 'left';
    } else if (normalizedHorizontalOffset > horizontalThreshold) {
      return 'right';
    } else if (normalizedVerticalOffset < -verticalThreshold) {
      return 'up';
    } else if (normalizedVerticalOffset > verticalThreshold) {
      return 'down';
    }

    return 'forward';
  }, []);

  // Run detection loop
  useEffect(() => {
    if (!enabled || !isTracking || !detectorRef.current || !videoRef.current) {
      return;
    }

    const detect = async () => {
      if (!detectorRef.current || !videoRef.current) return;

      const video = videoRef.current;
      
      if (video.readyState < 2) {
        return; // Video not ready
      }

      try {
        const faces = await detectorRef.current.estimateFaces(video, {
          flipHorizontal: false,
        });

        const direction = analyzeEyeDirection(faces);
        setEyeDirection(direction);

        // Track consecutive violations
        if (direction !== 'forward') {
          consecutiveCountRef.current += 1;
          setConsecutiveViolations(consecutiveCountRef.current);

          // Trigger violation only if threshold reached and not already triggered
          if (consecutiveCountRef.current >= violationThreshold && !hasTriggeredViolation.current) {
            hasTriggeredViolation.current = true;
            onViolation?.(direction);
            // Reset after triggering
            consecutiveCountRef.current = 0;
            setConsecutiveViolations(0);
            // Allow new violations after a short cooldown
            setTimeout(() => {
              hasTriggeredViolation.current = false;
            }, 3000);
          }
        } else {
          // Reset on forward look
          consecutiveCountRef.current = 0;
          setConsecutiveViolations(0);
        }
      } catch (err) {
        console.error('Eye tracking detection error:', err);
      }
    };

    intervalRef.current = setInterval(detect, detectionInterval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [enabled, isTracking, videoRef, analyzeEyeDirection, violationThreshold, detectionInterval, onViolation]);

  return {
    eyeDirection,
    isTracking,
    consecutiveViolations,
    error,
  };
};

export default useEyeTracking;
