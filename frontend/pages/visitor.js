import { useState } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import dynamic from 'next/dynamic';
import QRCode from 'qrcode';
import { FiCamera, FiUserPlus, FiArrowLeft } from 'react-icons/fi';

const FaceCapture = dynamic(() => import('@/components/FaceCapture'), { ssr: false });
const VisitorPass = dynamic(() => import('@/components/VisitorPass'), { ssr: false });

export default function VisitorRegistration() {
  const { user } = useAuth();
  const router = useRouter();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    aadharNumber: '',
    purpose: 'meeting',
    department: '',
    personToMeet: '',
    photo: null,
  });
  const [photoPreview, setPhotoPreview] = useState(null);
  const [showFaceCapture, setShowFaceCapture] = useState(false);

  const [qrCode, setQrCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [registeredVisitor, setRegisteredVisitor] = useState(null);

  const handlePhotoCapture = (data) => {
    setShowFaceCapture(false);
    setFormData(prev => ({ ...prev, photo: data.photo }));
    setPhotoPreview(data.photo);
  };

  const handleInputChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleFileUpload = (e) => {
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
    reader.onloadend = () => {
      const dataUrl = reader.result;
      setFormData(prev => ({ ...prev, photo: dataUrl }));
      setPhotoPreview(dataUrl);
      setShowFaceCapture(false);
    };
    reader.readAsDataURL(file);
  };

  const generateQR = async (visitorId) => {
    const qrData = JSON.stringify({ id: visitorId });
    const qrSvg = await QRCode.toDataURL(qrData);
    return qrSvg;
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      aadharNumber: '',
      purpose: 'meeting',
      department: '',
      personToMeet: '',
      photo: null,
    });
    setPhotoPreview(null);
    setQrCode('');
    setRegisteredVisitor(null);
    setSuccess(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
        const visitorData = {
          ...formData,
        };

      const visitor = await api.post('/visitor', visitorData);
      const qrSvg = await generateQR(visitor._id);
      setQrCode(qrSvg);
      setRegisteredVisitor(visitor);
      setSuccess(true);
    } catch (error) {
      console.error('Registration error:', error);
      alert(error.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  if (success && registeredVisitor) {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <button onClick={() => router.push('/admin')} style={styles.backBtn}>
            <FiArrowLeft />
          </button>
          <h1 style={styles.title}>Visitor Registration</h1>
        </div>
        <VisitorPass
          visitor={registeredVisitor}
          qrCode={qrCode}
          onBack={resetForm}
        />
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <button onClick={() => router.push('/admin')} style={styles.backBtn}>
          <FiArrowLeft />
        </button>
        <h1 style={styles.title}>Register New Visitor</h1>
      </div>

      <form onSubmit={handleSubmit} style={styles.form}>
        <div style={styles.formGroup}>
          <label>Full Name *</label>
          <input
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            required
            style={styles.input}
          />
        </div>

        <div style={styles.twoCol}>
          <div style={styles.formGroup}>
            <label>Email *</label>
            <input
              name="email"
              type="email"
              value={formData.email}
              onChange={handleInputChange}
              required
              style={styles.input}
            />
          </div>
          <div style={styles.formGroup}>
            <label>Phone *</label>
            <input
              name="phone"
              value={formData.phone}
              onChange={handleInputChange}
              required
              style={styles.input}
            />
          </div>
        </div>

        <div style={styles.twoCol}>
          <div style={styles.formGroup}>
            <label>Aadhar Number</label>
            <input
              name="aadharNumber"
              value={formData.aadharNumber}
              onChange={handleInputChange}
              style={styles.input}
            />
          </div>
          <div style={styles.formGroup}>
            <label>Department</label>
            <input
              name="department"
              value={formData.department}
              onChange={handleInputChange}
              style={styles.input}
            />
          </div>
        </div>

        <div style={styles.formGroup}>
          <label>Purpose *</label>
          <select
            name="purpose"
            value={formData.purpose}
            onChange={handleInputChange}
            required
            style={styles.select}
          >
            <option value="meeting">Meeting</option>
            <option value="official">Official</option>
            <option value="interview">Interview</option>
            <option value="delivery">Delivery</option>
            <option value="personal">Personal</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div style={styles.formGroup}>
          <label>Person to Meet *</label>
          <input
            name="personToMeet"
            value={formData.personToMeet}
            onChange={handleInputChange}
            required
            style={styles.input}
          />
        </div>

        <div style={styles.biometricsSection}>
          <div style={styles.photoCaptureContainer}>
            <h4 style={styles.photoCaptureTitle}>Photo Capture</h4>

            <div style={styles.photoCaptureButtons}>
              <button
                type="button"
                onClick={() => setShowFaceCapture(true)}
                style={styles.cameraBtn}
              >
                <FiCamera style={styles.cameraIcon} />
                📷 Open Camera
              </button>

              <div style={styles.uploadSection}>
                <label style={styles.uploadLabel}>
                  📁 Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    style={styles.fileInput}
                  />
                </label>
                <p style={styles.uploadHint}>PNG/JPG up to 5MB</p>
              </div>
            </div>

            {photoPreview && (
              <div style={styles.photoStatus}>
                <span style={styles.photoStatusBadge}>
                  ✓ Photo captured
                </span>
              </div>
            )}
          </div>
        </div>

        {photoPreview && (
          <div style={styles.photoPreviewSection}>
            <label style={styles.photoPreviewLabel}>Photo Preview</label>
            <div style={styles.photoPreviewContainer}>
              <img
                src={photoPreview}
                alt="Preview"
                style={styles.photoPreviewImg}
              />
            </div>
          </div>
        )}

        <button type="submit" disabled={loading} style={styles.submitBtn}>
          {loading ? 'Registering...' : 'Register Visitor'}
        </button>
      </form>

      {showFaceCapture && (
        <FaceCapture
          onCapture={handlePhotoCapture}
          onClose={() => setShowFaceCapture(false)}
        />
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: '600px',
    margin: '0 auto',
    padding: '20px',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    marginBottom: '32px',
  },
  backBtn: {
    background: 'none',
    border: 'none',
    fontSize: '20px',
    cursor: 'pointer',
    color: '#64748b',
    padding: '8px',
  },
  title: {
    fontSize: '28px',
    fontWeight: '700',
    color: '#1e293b',
    margin: 0,
  },
  form: {
    background: 'white',
    borderRadius: '16px',
    padding: '32px',
    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
  },
  formGroup: {
    marginBottom: '20px',
  },
  twoCol: {
    display: 'flex',
    gap: '16px',
  },
  input: {
    width: '100%',
    padding: '12px 16px',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '16px',
  },
  select: {
    width: '100%',
    padding: '12px 16px',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '16px',
    background: 'white',
  },
  submitBtn: {
    width: '100%',
    padding: '16px',
    background: '#10b981',
    color: 'white',
    border: 'none',
    borderRadius: '12px',
    fontSize: '18px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  biometricsSection: {
    marginTop: '24px',
  },
  photoCaptureContainer: {
    border: '2px dashed #d1d5db',
    borderRadius: '12px',
    padding: '24px',
    backgroundColor: '#f9fafb',
  },
  photoCaptureTitle: {
    fontSize: '18px',
    fontWeight: '600',
    color: '#111827',
    marginBottom: '16px',
    textAlign: 'center',
  },
  photoCaptureButtons: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    backgroundColor: '#3b82f6',
    color: 'white',
    fontWeight: '600',
    padding: '12px 24px',
    borderRadius: '8px',
    border: 'none',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
    width: '100%',
    maxWidth: '200px',
  },
  cameraIcon: {
    width: '20px',
    height: '20px',
  },
  uploadSection: {
    textAlign: 'center',
  },
  uploadLabel: {
    display: 'inline-block',
    backgroundColor: '#f3f4f6',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    padding: '12px 24px',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
  fileInput: {
    display: 'none',
  },
  uploadHint: {
    fontSize: '12px',
    color: '#6b7280',
    marginTop: '4px',
  },
  photoStatus: {
    marginTop: '16px',
    textAlign: 'center',
  },
  photoStatusBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    backgroundColor: '#dcfce7',
    color: '#166534',
    padding: '4px 12px',
    borderRadius: '9999px',
    fontSize: '14px',
    fontWeight: '500',
  },
  photoPreviewSection: {
    marginTop: '24px',
  },
  photoPreviewLabel: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '500',
    color: '#374151',
    marginBottom: '8px',
  },
  photoPreviewContainer: {
    display: 'flex',
    justifyContent: 'center',
  },
  photoPreviewImg: {
    width: '128px',
    height: '128px',
    objectFit: 'cover',
    borderRadius: '8px',
    border: '2px solid #86efac',
    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
  },
  successContainer: {
    textAlign: 'center',
    maxWidth: '500px',
    margin: '0 auto',
    padding: '40px',
  },
  successTitle: {
    fontSize: '28px',
    color: '#10b981',
    marginBottom: '24px',
  },
  visitorPhoto: {
    width: '120px',
    height: '120px',
    borderRadius: '50%',
    objectFit: 'cover',
    marginBottom: '16px',
    border: '4px solid #10b981',
  },
  qrContainer: {
    background: '#f8fafc',
    padding: '24px',
    borderRadius: '12px',
    margin: '32px 0',
  },
  qrCode: {
    width: '200px',
    height: '200px',
    margin: '16px 0',
  },
  btnPrimary: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    background: '#3b82f6',
    color: 'white',
    border: 'none',
    padding: '12px 24px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '16px',
  },
};

