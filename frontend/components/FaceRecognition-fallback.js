import { useState, useEffect } from 'react';
import { FiCamera, FiX } from 'react-icons/fi';

const FaceRecognitionFallback = ({ onCapture, onClose }) => {
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      // Simulate photo capture
      const photoDataUrl = '/api/placeholder-photo'; // Backend provides
      onCapture({ image: photoDataUrl, descriptor: null });
    }
  }, [countdown]);

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        <div style={styles.header}>
          <h2>Face Recognition Fallback</h2>
          <button onClick={onClose} style={styles.closeBtn}>
            <FiX />
          </button>
        </div>
        
        <div style={styles.cameraPlaceholder}>
          <FiCamera size={80} />
          <p>Photo capture simulation</p>
          <div style={styles.countdown}>
            {countdown > 0 ? `${countdown}` : 'Capture!'}
          </div>
        </div>

        <button onClick={onClose} style={styles.btn}>
          Cancel
        </button>
      </div>
    </div>
  );
};

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.8)',
    zIndex: 10000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modal: {
    background: 'white',
    borderRadius: '16px',
    padding: '32px',
    maxWidth: '400px',
    width: '90%',
    textAlign: 'center',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    fontSize: '24px',
    cursor: 'pointer',
    color: '#64748b',
  },
  cameraPlaceholder: {
    width: '100%',
    height: '300px',
    border: '3px dashed #cbd5e1',
    borderRadius: '12px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '24px',
    background: '#f8fafc',
  },
  countdown: {
    fontSize: '48px',
    fontWeight: 'bold',
    color: '#ef4444',
    marginTop: '16px',
  },
  btn: {
    width: '100%',
    padding: '12px',
    border: 'none',
    borderRadius: '8px',
    background: '#3b82f6',
    color: 'white',
    fontSize: '16px',
    cursor: 'pointer',
  },
};

export default FaceRecognitionFallback;

