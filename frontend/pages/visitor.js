import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/router';
import api from '@/services/api';
import dynamic from 'next/dynamic';
import { FiUser, FiMail, FiPhone, FiBriefcase, FiUserCheck, FiCamera, FiCheck } from 'react-icons/fi';
import { MdFingerprint } from 'react-icons/md';

// Dynamic imports to avoid SSR issues with browser APIs
const FaceRecognition = dynamic(() => import('@/components/FaceRecognition'), { ssr: false });
const ThumbprintCapture = dynamic(() => import('@/components/ThumbprintCapture'), { ssr: false });

export default function VisitorForm() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    aadharNumber: '',
    purpose: 'official',
    department: '',
    personToMeet: ''
  });
  
  // Photo and biometric data
  const [photo, setPhoto] = useState('');
  const [faceDescriptor, setFaceDescriptor] = useState([]);
  const [thumbprint, setThumbprint] = useState('');
  const [thumbprintTemplate, setThumbprintTemplate] = useState([]);
  
  // UI state
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showCamera, setShowCamera] = useState(false);
  const [showFaceRecognition, setShowFaceRecognition] = useState(false);
  const [showThumbprintCapture, setShowThumbprintCapture] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Handle photo capture from simple camera
  const handlePhotoCapture = () => {
    setShowCamera(true);
  };

  const handlePhotoTaken = (photoData) => {
    setPhoto(photoData);
    setShowCamera(false);
    // Note: Simple camera doesn't capture face descriptor
    // For face verification to work, use "Capture Face (AI)" button
    setFaceDescriptor([]);
  };

  // Handle face capture from FaceRecognition component
  const handleFaceCapture = async (faceData) => {
    console.log('Face captured:', faceData);
    setPhoto(faceData.photo);
    setFaceDescriptor(faceData.descriptor || []);
    setShowFaceRecognition(false);
  };

  // Handle thumbprint capture
  const handleThumbprintCapture = (thumbprintData) => {
    setThumbprint(thumbprintData.thumbprint);
    setThumbprintTemplate(thumbprintData.thumbprintTemplate);
    setShowThumbprintCapture(false);
  };

  // Clear all biometric data
  const clearBiometrics = () => {
    setPhoto('');
    setFaceDescriptor([]);
    setThumbprint('');
    setThumbprintTemplate([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      await api.post('/visitor', {
        ...formData,
        photo,
        faceDescriptor,
        thumbprint,
        thumbprintTemplate
      });
      setMessage({ type: 'success', text: 'Visitor registered successfully!' });
      setTimeout(() => {
        router.push('/visitors');
      }, 2000);
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'Registration failed' });
    } finally {
      setLoading(false);
    }
  };

  // Count how many biometric methods are captured
  const biometricsCount = [photo, thumbprint].filter(Boolean).length;

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>Visitor Registration</h1>
        <p style={styles.subtitle}>Please fill in your details and capture biometrics for verification</p>

        {message.text && (
          <div className={`alert alert-${message.type}`}>
            {message.text}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Biometrics Section */}
          <div style={styles.biometricsSection}>
            <h3 style={styles.sectionTitle}>Biometric Verification</h3>
            <p style={styles.sectionSubtitle}>Capture face photo and/or thumbprint for hybrid verification</p>
            
            <div style={styles.biometricsGrid}>
              {/* Face Photo */}
              <div style={styles.biometricCard}>
                <div style={styles.biometricHeader}>
                  <FiCamera size={24} color="#2563eb" />
                  <span>Face Photo</span>
                </div>
                {photo ? (
                  <div style={styles.biometricPreview}>
                    <img src={photo} alt="Visitor face" style={styles.biometricImage} />
                    <div style={styles.capturedBadge}>
                      <FiCheck size={14} color="white" /> Captured
                    </div>
                    <button 
                      type="button" 
                      onClick={() => { setPhoto(''); setFaceDescriptor([]); }} 
                      style={styles.retakeLink}
                    >
                      Retake
                    </button>
                  </div>
                ) : (
                  <div style={styles.biometricButtons}>
                    <input
                      type="file"
                      accept="image/*"
                      id="photo-upload"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setPhoto(reader.result);
                            setFaceDescriptor([]); // No AI
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      style={{ display: 'none' }}
                    />
                    <label 
                      htmlFor="photo-upload"
                      className="btn btn-outline"
                      style={{ ...styles.biometricBtn, marginBottom: '8px', cursor: 'pointer', textAlign: 'center' }}
                    >
                      <FiCamera style={{ marginRight: '8px' }} /> Upload Photo
                    </label>
                    <button 
                      type="button" 
                      onClick={() => setShowCamera(true)} 
                      className="btn btn-secondary"
                      style={{ ...styles.biometricBtn, marginBottom: '8px' }}
                    >
                      <FiCamera style={{ marginRight: '8px' }} /> Live Capture
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setShowFaceRecognition(true)} 
                      className="btn btn-primary"
                      style={styles.biometricBtn}
                    >
                      <FiCamera style={{ marginRight: '8px' }} /> AI Face Recognition
                    </button>
                  </div>
                )}
              </div>

              {/* Thumbprint */}
              <div style={styles.biometricCard}>
                <div style={styles.biometricHeader}>
                  <MdFingerprint size={24} color="#10b981" />
                  <span>Thumbprint</span>
                </div>
                {thumbprint ? (
                  <div style={styles.biometricPreview}>
                    <img src={thumbprint} alt="Thumbprint" style={styles.biometricImage} />
                    <div style={styles.capturedBadge}>
                      <FiCheck size={14} color="white" /> Captured
                    </div>
                    <button 
                      type="button" 
                      onClick={() => { setThumbprint(''); setThumbprintTemplate([]); }} 
                      style={styles.retakeLink}
                    >
                      Retake
                    </button>
                  </div>
                ) : (
                  <div style={styles.biometricButtons}>
                    <button 
                      type="button" 
                      onClick={() => setShowThumbprintCapture(true)} 
                      className="btn btn-outline"
                      style={styles.biometricBtn}
                    >
                      <MdFingerprint style={{ marginRight: '8px' }} /> Capture Thumbprint
                    </button>
                  </div>
                )}
              </div>
            </div>

            {biometricsCount > 0 && (
              <div style={styles.biometricStatus}>
                <span style={styles.statusText}>
                  {biometricsCount === 2 
                    ? '✓ Both biometrics captured - Maximum security enabled'
                    : '✓ 1 biometric captured - Standard security enabled'}
                </span>
              </div>
            )}
          </div>

          {/* Personal Information */}
          <div style={styles.formSection}>
            <h3 style={styles.sectionTitle}>Personal Information</h3>
            
            <div style={styles.formGrid}>
              <div style={styles.formGroup}>
                <label style={styles.label}>
                  <FiUser style={{ marginRight: '8px' }} /> Full Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  style={styles.input}
                  required
                  placeholder="Enter your full name"
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>
                  <FiMail style={{ marginRight: '8px' }} /> Email *
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  style={styles.input}
                  required
                  placeholder="your@email.com"
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>
                  <FiPhone style={{ marginRight: '8px' }} /> Phone Number *
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  style={styles.input}
                  required
                  placeholder="+91 9876543210"
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Aadhar Number</label>
                <input
                  type="text"
                  name="aadharNumber"
                  value={formData.aadharNumber}
                  onChange={handleChange}
                  style={styles.input}
                  placeholder="1234 5678 9012"
                />
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>
                  <FiBriefcase style={{ marginRight: '8px' }} /> Purpose *
                </label>
                <select
                  name="purpose"
                  value={formData.purpose}
                  onChange={handleChange}
                  style={styles.select}
                >
                  <option value="official">Official</option>
                  <option value="personal">Personal</option>
                  <option value="interview">Interview</option>
                  <option value="meeting">Meeting</option>
                  <option value="delivery">Delivery</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div style={styles.formGroup}>
                <label style={styles.label}>Department</label>
                <input
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  style={styles.input}
                  placeholder="e.g., Computer Science"
                />
              </div>

              <div style={{ ...styles.formGroup, gridColumn: '1 / -1' }}>
                <label style={styles.label}>
                  <FiUserCheck style={{ marginRight: '8px' }} /> Person to Meet *
                </label>
                <input
                  type="text"
                  name="personToMeet"
                  value={formData.personToMeet}
                  onChange={handleChange}
                  style={styles.input}
                  required
                  placeholder="Name of the person you want to meet"
                />
              </div>
            </div>
          </div>

          <button type="submit" style={styles.submitBtn} disabled={loading}>
            {loading ? 'Registering...' : 'Register Visitor'}
          </button>
        </form>
      </div>

      {/* Camera Modal for simple photo capture */}
      {showCamera && (
        <CameraModal onCapture={handlePhotoTaken} onClose={() => setShowCamera(false)} />
      )}

      {/* Face Recognition Modal - AI-powered face detection and capture */}
      {showFaceRecognition && (
        <FaceRecognition
          onCapture={handleFaceCapture}
          onClose={() => setShowFaceRecognition(false)}
        />
      )}

      {/* Thumbprint Capture Modal */}
      {showThumbprintCapture && (
        <ThumbprintCapture 
          onCapture={handleThumbprintCapture} 
          onClose={() => setShowThumbprintCapture(false)} 
        />
      )}
    </div>
  );
}

function CameraModal({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    const initCamera = async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 }
          } 
        });
        setStream(s);
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          setCameraActive(true);
        }
      } catch (err) {
        console.error('Camera error:', err);
        alert('Unable to access camera. Please grant permission.');
        onClose();
      }
    };

    initCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const handleCapture = () => {
    if (!videoRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current || document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    const photoData = canvas.toDataURL('image/jpeg', 0.95);
    
    // Show preview
    setPreview(photoData);
  };

  const handleConfirm = () => {
    if (preview) {
      onCapture(preview);
      // Stop all tracks
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    }
  };

  const handleRetake = () => {
    setPreview(null);
  };

  return (
    <div style={modalStyles.overlay}>
      <div style={modalStyles.largeModal}>
        <div style={modalStyles.header}>
          <h3 style={modalStyles.title}>Live Photo Capture</h3>
          <button 
            onClick={onClose} 
            style={modalStyles.closeBtn}
            type="button"
          >
            ✕
          </button>
        </div>

        {!preview ? (
          <>
            <div style={modalStyles.videoContainer}>
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                style={modalStyles.video} 
              />
              {cameraActive && (
                <div style={modalStyles.captureOverlay}>
                  <div style={modalStyles.facingGuide}>
                    <div style={modalStyles.focusCircle} />
                    <p style={modalStyles.guideText}>Position your face in the circle</p>
                  </div>
                </div>
              )}
            </div>
            <div style={modalStyles.buttons}>
              <button 
                onClick={handleCapture} 
                className="btn btn-primary"
                style={modalStyles.primaryBtn}
              >
                <FiCamera style={{ marginRight: '8px' }} /> Capture Photo
              </button>
              <button 
                onClick={onClose} 
                className="btn btn-secondary"
                style={modalStyles.secondaryBtn}
              >
                Cancel
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={modalStyles.previewContainer}>
              <img src={preview} alt="Captured" style={modalStyles.previewImage} />
              <div style={modalStyles.previewBadge}>
                <FiCheck size={16} color="white" /> Photo Captured
              </div>
            </div>
            <div style={modalStyles.buttons}>
              <button 
                onClick={handleConfirm} 
                className="btn btn-primary"
                style={modalStyles.primaryBtn}
              >
                <FiCheck style={{ marginRight: '8px' }} /> Use Photo
              </button>
              <button 
                onClick={handleRetake} 
                className="btn btn-secondary"
                style={modalStyles.secondaryBtn}
              >
                Retake Photo
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: '800px',
    margin: '0 auto',
    padding: '20px',
  },
  card: {
    background: 'white',
    borderRadius: '12px',
    padding: '32px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)',
  },
  title: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: '8px',
  },
  subtitle: {
    fontSize: '14px',
    color: '#64748b',
    marginBottom: '24px',
  },
  biometricsSection: {
    marginBottom: '32px',
    padding: '24px',
    background: '#f8fafc',
    borderRadius: '12px',
  },
  sectionTitle: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: '8px',
  },
  sectionSubtitle: {
    fontSize: '14px',
    color: '#64748b',
    marginBottom: '20px',
  },
  biometricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '16px',
  },
  biometricCard: {
    background: 'white',
    borderRadius: '12px',
    padding: '20px',
    border: '1px solid #e2e8f0',
  },
  biometricHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '16px',
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: '16px',
  },
  biometricPreview: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px',
  },
  biometricImage: {
    width: '100px',
    height: '100px',
    borderRadius: '8px',
    objectFit: 'cover',
    border: '2px solid #e2e8f0',
  },
  capturedBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    background: '#10b981',
    color: 'white',
    padding: '4px 12px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: '500',
  },
  retakeLink: {
    background: 'none',
    border: 'none',
    color: '#64748b',
    fontSize: '14px',
    cursor: 'pointer',
    textDecoration: 'underline',
  },
  biometricButtons: {
    display: 'flex',
    justifyContent: 'center',
  },
  biometricBtn: {
    width: '100%',
  },
  biometricStatus: {
    marginTop: '16px',
    padding: '12px',
    background: '#ecfdf5',
    borderRadius: '8px',
    textAlign: 'center',
  },
  statusText: {
    color: '#10b981',
    fontSize: '14px',
    fontWeight: '500',
  },
  formSection: {
    marginBottom: '24px',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '16px',
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
  },
  label: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '6px',
    fontSize: '14px',
    fontWeight: '500',
    color: '#1e293b',
  },
  input: {
    padding: '10px 14px',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    fontSize: '14px',
  },
  select: {
    padding: '10px 14px',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    fontSize: '14px',
    background: 'white',
  },
  submitBtn: {
    width: '100%',
    padding: '14px',
    background: '#2563eb',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '500',
    cursor: 'pointer',
    marginTop: '8px',
  },
};

const modalStyles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.9)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  largeModal: {
    background: 'white',
    borderRadius: '16px',
    padding: '24px',
    maxWidth: '600px',
    width: '95%',
    maxHeight: '90vh',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    fontSize: '24px',
    color: '#64748b',
    cursor: 'pointer',
    padding: '0',
    width: '32px',
    height: '32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '8px',
    transition: 'background 0.2s',
  },
  modal: {
    background: 'white',
    borderRadius: '12px',
    padding: '24px',
    maxWidth: '500px',
    width: '90%',
  },
  title: {
    fontSize: '20px',
    fontWeight: '600',
    marginBottom: '0',
    textAlign: 'left',
    color: '#1e293b',
  },
  videoContainer: {
    background: '#000',
    borderRadius: '12px',
    overflow: 'hidden',
    marginBottom: '16px',
    position: 'relative',
    aspectRatio: '16 / 9',
  },
  video: {
    width: '100%',
    height: '100%',
    display: 'block',
    objectFit: 'cover',
  },
  captureOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  facingGuide: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '20px',
  },
  focusCircle: {
    width: '200px',
    height: '200px',
    borderRadius: '50%',
    border: '3px solid rgba(255, 255, 255, 0.6)',
    boxShadow: '0 0 30px rgba(0, 255, 100, 0.3)',
    animation: 'pulse 2s infinite',
  },
  guideText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: '14px',
    fontWeight: '500',
    margin: '0',
  },
  previewContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
    borderRadius: '12px',
    overflow: 'hidden',
    background: '#f8fafc',
    padding: '16px',
  },
  previewImage: {
    width: '100%',
    borderRadius: '8px',
    maxHeight: '400px',
    objectFit: 'cover',
    border: '2px solid #e2e8f0',
  },
  previewBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    background: '#10b981',
    color: 'white',
    padding: '8px 16px',
    borderRadius: '20px',
    fontSize: '14px',
    fontWeight: '500',
  },
  buttons: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'center',
  },
  primaryBtn: {
    flex: 1,
  },
  secondaryBtn: {
    flex: 1,
  },
};

