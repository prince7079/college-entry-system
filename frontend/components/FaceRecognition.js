import { useEffect, useRef, useState, useCallback } from 'react';
import * as faceapi from 'face-api.js';

const FaceRecognition = ({ onCapture, onClose }) => {
  const videoRef = useRef();
  const canvasRef = useRef();
  const [initializing, setInitializing] = useState(true);
  const [detections, setDetections] = useState(null);
const faceMatcher = useRef(null);

  useEffect(() => {
    const loadModels = async () => {
      try {
        await faceapi.nets.tinyFaceDetector.loadFromUri('/models');
        await faceapi.nets.faceLandmark68Net.loadFromUri('/models');
        await faceapi.nets.faceRecognitionNet.loadFromUri('/models');
        setInitializing(false);
      } catch (error) {
        console.error('FaceAPI models failed to load:', error);
        onClose();
      }
    };

    loadModels();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      }
    };
  }, [onClose]);

  const startVideo = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: {} });
      videoRef.current.srcObject = stream;
      
      videoRef.current.onloadedmetadata = () => {
        videoRef.current.play();
      };
    } catch (error) {
      console.error('Camera access denied:', error);
    }
  }, []);

const detectFaces = useCallback(async () => {
    if (initializing || !videoRef.current) return;

    const detections = await faceapi.detectAllFaces(videoRef.current, new faceapi.TinyFaceDetectorOptions())
      .withFaceLandmarks()
      .withFaceDescriptors();

    if (detections.length > 0) {
      setDetections(detections);
      // Capture first face
      const descriptor = Array.from(detections[0].descriptor);
      const canvas = faceapi.createCanvasFromMedia(videoRef.current);
      const context = canvas.getContext('2d');
      context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const imageData = canvas.toDataURL('image/jpeg', 0.8);
      onCapture({ image: imageData, descriptor });
    }
  }, [initializing, onCapture]);

  useEffect(() => {
    if (!initializing) {
      startVideo();
      const interval = setInterval(detectFaces, 1000);
      return () => clearInterval(interval);
    }
  }, [initializing, startVideo, detectFaces]);

  if (initializing) {
    return <div>Loading face recognition...</div>;
  }

  return (
    <div className="face-recognition">
      <video ref={videoRef} style={{width: '320px', height: '240px'}} />
      <div>Looking for faces...</div>
      {detections && <div>Face detected!</div>}
      <button onClick={onClose}>Cancel</button>
    </div>
  );
};

export default FaceRecognition;

