import React, { useState, useRef, useCallback, useEffect } from 'react';
import Webcam from 'react-webcam';
import * as faceapi from 'face-api.js';

const FaceCapture = ({ onCapture, onClose }) => {
  const [showCamera, setShowCamera] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fileImage, setFileImage] = useState(null);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const webcamRef = useRef(null);
  const fileInputRef = useRef(null);
  const streamRef = useRef(null);

  const videoConstraints = {
    width: 320,
    height: 240,
    facingMode: 'user'
  };

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Load face-api models once
  useEffect(() => {
    const loadModels = async () => {
      try {
        const base = typeof window !== 'undefined' ? window.location.origin : '';
        const modelsPath = `${base}/models`;
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(modelsPath),
          faceapi.nets.faceLandmark68Net.loadFromUri(modelsPath),
          faceapi.nets.faceRecognitionNet.loadFromUri(modelsPath),
        ]);
        setModelsLoaded(true);
      } catch (err) {
        // Don’t block the camera; just skip descriptors
        console.warn('Face-api models could not be loaded, continuing without descriptors', err);
        setModelsLoaded(false);
      }
    };
    loadModels();
  }, []);

  const extractDescriptorFromImage = useCallback(async (dataUrl) => {
    if (!modelsLoaded) return null;
    try {
      const img = await faceapi.fetchImage(dataUrl);
      const detection = await faceapi.detectSingleFace(img, new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.5 }))
        .withFaceLandmarks()
        .withFaceDescriptor();
      if (detection?.descriptor) {
        return Array.from(detection.descriptor);
      }
    } catch (err) {
      console.error('Face detection error:', err);
    }
    return null;
  }, [modelsLoaded]);

  const startCamera = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      // Request camera permission
      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints
      });

      streamRef.current = stream;

      setTimeout(() => {
        setShowCamera(true);
        setLoading(false);
      }, 300);
    } catch (err) {
      console.error('Camera error:', err);
      setError('Camera access denied. Please allow camera permission and try again.');
      setLoading(false);
    }
  }, []);

  const capturePhoto = useCallback(async () => {
    if (!webcamRef.current) return;
    setLoading(true);
    const imageSrc = webcamRef.current.getScreenshot();
    if (!imageSrc) {
      setError('Unable to capture image. Please try again.');
      setLoading(false);
      return;
    }
    const descriptor = await extractDescriptorFromImage(imageSrc);
    setCapturedImage(imageSrc);
    if (!descriptor && modelsLoaded) {
      setError('No face detected. Photo saved without face data.');
    } else {
      setError('');
    }
    onCapture({ photo: imageSrc, faceDescriptor: descriptor || [] });
    setLoading(false);
  }, [extractDescriptorFromImage, onCapture, modelsLoaded]);

  const closeCamera = useCallback(() => {
    setShowCamera(false);
    // Stop camera stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  }, []);

  // Auto-start camera when modal mounts (best-effort)
  useEffect(() => {
    startCamera();
    return () => closeCamera();
  }, [startCamera, closeCamera]);

  const retake = useCallback(() => {
    setCapturedImage(null);
    setFileImage(null);
    closeCamera();
    setTimeout(() => startCamera(), 100);
  }, [closeCamera, startCamera]);

  const handleFileUpload = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file (PNG/JPG).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image must be smaller than 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      const dataUrl = reader.result;
      const descriptor = await extractDescriptorFromImage(dataUrl);
      setFileImage(dataUrl);
      if (!descriptor && modelsLoaded) {
        setError('No face detected in uploaded photo. Saved without face data.');
      } else {
        setError('');
      }
      onCapture({ photo: dataUrl, faceDescriptor: descriptor || [] });
    };
    reader.readAsDataURL(file);
  }, [extractDescriptorFromImage, onCapture, modelsLoaded]);

  // Loading state
  if (loading) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
        padding: '1rem'
      }}>
        <div style={{
          backgroundColor: 'white',
          borderRadius: '0.75rem',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          maxWidth: '28rem',
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto'
        }}>
          <div style={{ padding: '1.5rem', textAlign: 'center' }}>
            <div style={{
              width: '3rem',
              height: '3rem',
              border: '2px solid #e5e7eb',
              borderTop: '2px solid #3b82f6',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 1rem'
            }}></div>
            <h3 style={{
              fontSize: '1.125rem',
              fontWeight: '600',
              color: '#111827',
              marginBottom: '0.5rem'
            }}>Starting Camera</h3>
            <p style={{ color: '#6b7280' }}>Please wait while we initialize the camera...</p>
          </div>
        </div>
      </div>
    );
  }

  // Preview state (after capture or upload)
  if (capturedImage || fileImage) {
    const preview = capturedImage || fileImage;
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 50,
        padding: '1rem'
      }}>
        <div style={{
          backgroundColor: 'white',
          borderRadius: '0.75rem',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          maxWidth: '28rem',
          width: '100%',
          maxHeight: '90vh',
          overflow: 'auto',
          padding: '1.5rem'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'start',
            justifyContent: 'space-between',
            marginBottom: '1rem'
          }}>
            <h3 style={{
              fontSize: '1.25rem',
              fontWeight: '700',
              color: '#111827'
            }}>Photo Preview</h3>
            <button
              onClick={onClose}
              style={{
                color: '#6b7280',
                fontSize: '1.5rem',
                fontWeight: '700',
                lineHeight: 1,
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              ×
            </button>
          </div>
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            marginBottom: '1.5rem'
          }}>
            <img
              src={preview}
              alt="Preview"
              style={{
                width: '16rem',
                height: '12rem',
                objectFit: 'cover',
                borderRadius: '0.5rem',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.1)',
                border: '2px solid #10b981'
              }}
            />
          </div>
          <div style={{
            display: 'flex',
            gap: '0.75rem'
          }}>
            <button
              onClick={retake}
              style={{
                flex: 1,
                backgroundColor: '#3b82f6',
                color: 'white',
                fontWeight: '600',
                padding: '0.75rem 1.5rem',
                borderRadius: '0.5rem',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.1)'
              }}
            >
              📷 Retake
            </button>
            <button
              onClick={onClose}
              style={{
                flex: 1,
                backgroundColor: '#10b981',
                color: 'white',
                fontWeight: '600',
                padding: '0.75rem 1.5rem',
                borderRadius: '0.5rem',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.1)'
              }}
            >
              ✓ Use Photo
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main modal
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 50,
      padding: '1rem'
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '0.75rem',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        maxWidth: '28rem',
        width: '100%',
        maxHeight: '90vh',
        overflow: 'auto'
      }}>
        <div style={{ padding: '1.5rem' }}>
          <div style={{
            display: 'flex',
            alignItems: 'start',
            justifyContent: 'space-between',
            marginBottom: '1.5rem'
          }}>
            <h3 style={{
              fontSize: '1.25rem',
              fontWeight: '700',
              color: '#111827'
            }}>
              {showCamera ? 'Position Your Face' : 'Capture Visitor Photo'}
            </h3>
            <button
              onClick={onClose}
              style={{
                color: '#6b7280',
                fontSize: '1.5rem',
                fontWeight: '700',
                lineHeight: 1,
                background: 'none',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              ×
            </button>
          </div>

          {error && (
            <div style={{
              backgroundColor: '#fef2f2',
              border: '2px solid #fecaca',
              color: '#dc2626',
              padding: '1rem',
              borderRadius: '0.5rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{
                fontWeight: '600',
                marginBottom: '0.25rem'
              }}>Camera Error</div>
              <div>{error}</div>
              <button
                onClick={startCamera}
                style={{
                  marginTop: '0.5rem',
                  backgroundColor: '#dc2626',
                  color: 'white',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '0.25rem',
                  fontSize: '0.875rem',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Try Again
              </button>
            </div>
          )}

          {showCamera ? (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1rem',
              marginBottom: '1.5rem'
            }}>
              <div style={{
                position: 'relative',
                width: '20rem',
                height: '15rem',
                backgroundColor: '#f9fafb',
                borderRadius: '0.75rem',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
                border: '2px solid #d1d5db',
                overflow: 'hidden'
              }}>
                <Webcam
                  audio={false}
                  ref={webcamRef}
                  screenshotFormat="image/jpeg"
                  width={320}
                  height={240}
                  videoConstraints={videoConstraints}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }}
                  mirrored
                  onUserMediaError={(err) => {
                    console.error('Webcam error:', err);
                    setError('Failed to access camera. Please check permissions.');
                  }}
                />
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'none'
                }}>
                  <div style={{
                    width: '12rem',
                    height: '9rem',
                    backgroundColor: 'transparent',
                    backdropFilter: 'none',
                    borderRadius: '0.75rem',
                    border: '2px solid rgba(59, 130, 246, 0.5)',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.1)'
                  }}></div>
                </div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <p style={{
                  fontSize: '0.875rem',
                  color: '#6b7280',
                  marginBottom: '0.25rem'
                }}>Position face inside frame</p>
                <div style={{
                  width: '6rem',
                  height: '0.25rem',
                  backgroundColor: '#3b82f6',
                  borderRadius: '9999px',
                  margin: '0 auto',
                  animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
                }}></div>
              </div>
              <div style={{
                display: 'flex',
                width: '100%',
                gap: '0.75rem'
              }}>
                <button
                  onClick={closeCamera}
                  style={{
                    flex: 1,
                    backgroundColor: '#6b7280',
                    color: 'white',
                    fontWeight: '600',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.75rem',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.1)',
                    fontSize: '0.875rem'
                  }}
                >
                  ❌ Close
                </button>
                <button
                  onClick={capturePhoto}
                  style={{
                    flex: 1,
                    background: 'linear-gradient(to right, #10b981, #059669)',
                    color: 'white',
                    fontWeight: '700',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.75rem',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.1)',
                    fontSize: '0.875rem'
                  }}
                >
                  📸 Capture
                </button>
              </div>
            </div>
          ) : (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1rem',
              textAlign: 'center'
            }}>
              <div style={{
                width: '6rem',
                height: '6rem',
                background: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)',
                borderRadius: '1rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.1)',
                margin: '0 auto'
              }}>
                <svg style={{
                  width: '3rem',
                  height: '3rem',
                  color: '#3b82f6'
                }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.5h3m1.5-3l-3-3 3-3 3 3z" />
                </svg>
              </div>
              <h4 style={{
                fontSize: '1.125rem',
                fontWeight: '700',
                color: '#111827',
                marginBottom: '0.5rem'
              }}>Take a photo or upload</h4>
              <p style={{
                color: '#6b7280',
                marginBottom: '1rem'
              }}>High quality photo for better recognition</p>
              <button
                onClick={startCamera}
                style={{
                  width: '100%',
                  background: 'linear-gradient(to right, #3b82f6, #2563eb)',
                  color: 'white',
                  fontWeight: '600',
                  padding: '1rem 1.5rem',
                  borderRadius: '0.75rem',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.1)',
                  fontSize: '1.125rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  margin: '0 auto'
                }}
              >
                <svg style={{
                  width: '1.25rem',
                  height: '1.25rem'
                }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                Open Camera
              </button>
              <div style={{
                width: '100%',
                height: '1px',
                backgroundColor: '#e5e7eb',
                margin: '1rem 0'
              }}></div>
              <label style={{
                display: 'block',
                width: '100%',
                background: 'linear-gradient(135deg, #f9fafb 0%, #f3f4f6 100%)',
                border: '2px dashed #d1d5db',
                borderRadius: '0.75rem',
                padding: '2.5rem 1.5rem',
                cursor: 'pointer',
                transition: 'all 0.2s',
                textAlign: 'center'
              }}>
                <div>
                  <svg style={{
                    width: '3rem',
                    height: '3rem',
                    color: '#9ca3af',
                    margin: '0 auto 1rem'
                  }} fill="none" stroke="currentColor" viewBox="0 0 48 48">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v14a6 6 0 0012 0V5a2 2 0 00-2-2H14a2 2 0 00-2 2zm14 0v14a6 6 0 01-12 0V5a2 2 0 012-2h12a2 2 0 012 2zM7 26h30M7 33h30" />
                  </svg>
                  <p style={{
                    fontWeight: '600',
                    color: '#111827',
                    fontSize: '1.125rem',
                    marginBottom: '0.25rem'
                  }}>Upload Photo</p>
                  <p style={{
                    fontSize: '0.875rem',
                    color: '#6b7280'
                  }}>PNG, JPG (max 5MB)</p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FaceCapture;
