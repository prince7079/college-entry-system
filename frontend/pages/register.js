import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import { FiArrowLeft, FiCamera, FiUpload, FiUser, FiMail, FiPhone, FiBriefcase, FiCreditCard, FiList, FiUsers, FiCheckCircle, FiAlertCircle, FiLoader } from 'react-icons/fi';
import { MdFingerprint } from 'react-icons/md';
import QRCode from 'qrcode';
import api from '@/services/api';

const FaceCapture = dynamic(() =>
  import('@/components/FaceCapture').then(mod => mod.default),
  { ssr: false }
);

const ThumbprintCapture = dynamic(() =>
  import('@/components/ThumbprintCapture').then(mod => mod.default),
  { ssr: false }
);

const VisitorPass = dynamic(() =>
  import('@/components/VisitorPass').then(mod => mod.default),
  { ssr: false }
);

export default function RegisterVisitorPage() {
  const router = useRouter();
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    aadharNumber: '',
    department: '',
    purpose: 'meeting',
    personToMeet: '',
    photo: null,
    faceDescriptor: [],
  });

  const [errors, setErrors] = useState({});

  const [photoPreview, setPhotoPreview] = useState(null);
  const [faceOk, setFaceOk] = useState(false);
  const [showFaceCapture, setShowFaceCapture] = useState(false);
  const [showThumbprintCapture, setShowThumbprintCapture] = useState(false);
  const [thumbprintData, setThumbprintData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [success, setSuccess] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [registeredVisitor, setRegisteredVisitor] = useState(null);

  const handleInput = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = 'Full name is required';
    if (!form.email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) newErrors.email = 'Invalid email';
    if (!form.phone.trim()) newErrors.phone = 'Phone is required';
    if (!form.personToMeet.trim()) newErrors.personToMeet = 'Person to meet is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getInputClass = (field) => {
    const base = 'w-full pl-12 pr-4 py-4 border-2 rounded-2xl shadow-sm focus:outline-none focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 text-lg font-medium placeholder-gray-400';
    const error = errors[field];
    if (error) return `${base} border-red-500 ring-2 ring-red-200 bg-red-50/50`;
    if (form[field] && !errors[field]) return `${base} border-green-500 ring-2 ring-green-200 bg-green-50/30`;
    return base + ' border-gray-200 hover:border-gray-300';
  };

  const handlePhotoCapture = (data) => {
    setShowFaceCapture(false);
    setPhotoPreview(data.photo);
    setForm((prev) => ({ ...prev, photo: data.photo, faceDescriptor: data.faceDescriptor || [] }));
    if (data.faceDescriptor && data.faceDescriptor.length) {
      setFaceOk(true);
      setMessage({ type: 'success', text: 'Face detected and photo captured.' });
    } else {
      setFaceOk(false);
      setMessage({ type: 'error', text: 'No face detected. Please recapture clearly.' });
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Please upload a valid image file (PNG/JPG).' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'Image must be smaller than 5MB.' });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      const dataUrl = reader.result;
      setPhotoPreview(dataUrl);
      setForm((prev) => ({ ...prev, photo: dataUrl }));

      // Quick face check using tiny face detector
      try {
        const fa = await import('face-api.js');
        await fa.nets.tinyFaceDetector.loadFromUri('/models');
        const img = await fa.fetchImage(dataUrl);
        const detection = await fa.detectSingleFace(img, new fa.TinyFaceDetectorOptions({ scoreThreshold: 0.5 }));
        const hasFace = !!detection;
        setFaceOk(hasFace);
        setMessage({ type: hasFace ? 'success' : 'error', text: hasFace ? 'Face detected in uploaded photo.' : 'No face detected. Please try another photo.' });
      } catch (err) {
        console.error('Face detection error:', err);
        setMessage({ type: 'error', text: 'Could not run face detection on the photo.' });
        setFaceOk(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    if (!form.name || !form.email || !form.phone || !form.personToMeet) {
      return setMessage({ type: 'error', text: 'Please fill all required fields.' });
    }
    if (!form.photo) return setMessage({ type: 'error', text: 'Photo required.' });
    if (!faceOk) return setMessage({ type: 'error', text: 'Face must be detected before submission.' });
    if (!thumbprintData) return setMessage({ type: 'error', text: 'Capture thumbprint first.' });

    setLoading(true);
    try {
      const result = await api.registerVisitor({
        ...form,
        thumbprint: thumbprintData.thumbprint,
        thumbprintTemplate: thumbprintData.thumbprintTemplate,
      });
      const visitor = result.visitor || result;
      // attach captured photo for pass display
      const visitorForPass = { ...visitor, photo: photoPreview || form.photo };
      if (visitor.id) {
        const qr = await QRCode.toDataURL(JSON.stringify({ id: visitor.id, name: visitor.name }));
        setQrCode(qr);
      } else {
        setQrCode('');
      }
      setRegisteredVisitor(visitorForPass);
      setSuccess(true);
      setMessage({ type: 'success', text: 'Visitor registered successfully.' });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: err.message || 'Registration failed.' });
    } finally {
      setLoading(false);
    }
  };

  if (success && registeredVisitor) {
    return (
      <div style={styles.page}>
        <div style={styles.header}>
          <button
            onClick={() => {
              setSuccess(false);
              setRegisteredVisitor(null);
              setQrCode('');
              setForm({ name: '', email: '', phone: '', aadharNumber: '', department: '', purpose: 'meeting', personToMeet: '', photo: null, faceDescriptor: [] });
              setPhotoPreview(null);
              setFaceOk(false);
              setThumbprintData(null);
              setMessage({ type: '', text: '' });
            }}
            style={styles.backBtn}
          >
            <FiArrowLeft />
          </button>
          <h1 style={styles.title}>Visitor Pass</h1>
        </div>
        <VisitorPass
          visitor={registeredVisitor}
          qrCode={qrCode}
          onBack={() => {
            setSuccess(false);
            setRegisteredVisitor(null);
            setQrCode('');
            setForm({ name: '', email: '', phone: '', aadharNumber: '', department: '', purpose: 'meeting', personToMeet: '', photo: null, faceDescriptor: [] });
            setPhotoPreview(null);
            setFaceOk(false);
            setThumbprintData(null);
            setMessage({ type: '', text: '' });
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-emerald-50 p-6 md:p-12">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-12 -mt-12">
          <button 
            onClick={() => router.back()} 
            className="p-3 rounded-2xl bg-white/80 backdrop-blur-sm shadow-xl hover:shadow-2xl hover:bg-white transition-all duration-300 border border-white/50 hover:scale-105 flex items-center gap-2 text-slate-700 font-semibold"
          >
            <FiArrowLeft className="w-6 h-6" />
            Back
          </button>
          <div className="flex-1 text-center">
            <h1 className="text-3xl md:text-5xl font-black bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent drop-shadow-2xl">
              Register Visitor
            </h1>
            <p className="text-xl text-slate-600 mt-2 font-medium">Modern & Secure Registration</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-12">
          <div className="flex justify-between text-sm text-slate-500 mb-2">
            <span>Personal Details</span>
            <span>Visit Info</span>
            <span>Biometrics</span>
          </div>
          <div className="h-3 bg-gradient-to-r from-gray-200 to-gray-300 rounded-full overflow-hidden shadow-inner">
            <div 
              className="h-full bg-gradient-to-r from-emerald-500 via-blue-500 to-purple-600 rounded-full shadow-lg transition-all duration-700 ease-out"
              style={{width: faceOk && thumbprintData ? '100%' : photoPreview ? '66%' : form.name ? '33%' : '10%'}}
            />
          </div>
        </div>

        {/* Main Form Card */}
        <div className="bg-white/80 backdrop-blur-xl shadow-2xl rounded-3xl p-10 md:p-12 border border-white/50 hover:shadow-3xl transition-all duration-500">
          
          {message.text && (
            <div className={`p-6 rounded-2xl border-4 mb-8 transition-all duration-300 transform hover:scale-[1.02] ${
              message.type === 'success' 
                ? 'bg-emerald-50 border-emerald-200 shadow-xl shadow-emerald-200/50' 
                : 'bg-red-50 border-red-200 shadow-xl shadow-red-200/50'
            }`}>
              <div className="flex items-start gap-4">
                {message.type === 'success' ? (
                  <FiCheckCircle className="w-8 h-8 text-emerald-500 flex-shrink-0 mt-0.5" />
                ) : (
                  <FiAlertCircle className="w-8 h-8 text-red-500 flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className={`font-semibold text-lg ${
                    message.type === 'success' ? 'text-emerald-800' : 'text-red-800'
                  }`}>
                    {message.text}
                  </p>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            
            {/* Step 1: Personal Details */}
            <section>
              <h3 className="text-3xl font-bold mb-8 flex items-center gap-4 bg-gradient-to-r from-blue-500 to-indigo-600 bg-clip-text text-transparent">
                <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 font-bold text-xl shadow-lg">1</div>
                Personal Details
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="flex items-center gap-2 text-lg font-semibold text-slate-800 mb-2">
                    <FiUser className="w-6 h-6 text-slate-500" /> Full Name *
                  </label>
                  <input 
                    name="name" 
                    value={form.name} 
                    onChange={handleInput} 
                    className={getInputClass('name')}
                    placeholder="Enter full name"
                    required 
                  />
                  {errors.name && <p className="text-sm text-red-600 font-medium mt-1 flex items-center gap-1"><FiAlertCircle className="w-4 h-4" /> {errors.name}</p>}
                </div>

                <div className="space-y-1">
                  <label className="flex items-center gap-2 text-lg font-semibold text-slate-800 mb-2">
                    <FiMail className="w-6 h-6 text-slate-500" /> Email *
                  </label>
                  <input 
                    name="email" 
                    type="email" 
                    value={form.email} 
                    onChange={handleInput} 
                    className={getInputClass('email')}
                    placeholder="your@email.com"
                    required 
                  />
                  {errors.email && <p className="text-sm text-red-600 font-medium mt-1 flex items-center gap-1"><FiAlertCircle className="w-4 h-4" /> {errors.email}</p>}
                </div>

                <div className="space-y-1">
                  <label className="flex items-center gap-2 text-lg font-semibold text-slate-800 mb-2">
                    <FiPhone className="w-6 h-6 text-slate-500" /> Phone *
                  </label>
                  <input 
                    name="phone" 
                    value={form.phone} 
                    onChange={handleInput} 
                    className={getInputClass('phone')}
                    placeholder="+91 12345 67890"
                    required 
                  />
                  {errors.phone && <p className="text-sm text-red-600 font-medium mt-1 flex items-center gap-1"><FiAlertCircle className="w-4 h-4" /> {errors.phone}</p>}
                </div>

                <div className="space-y-1">
                  <label className="flex items-center gap-2 text-lg font-semibold text-slate-800 mb-2">
                    <FiCreditCard className="w-6 h-6 text-slate-500" /> Aadhar Number
                  </label>
                  <input 
                    name="aadharNumber" 
                    value={form.aadharNumber} 
                    onChange={handleInput} 
                    className={getInputClass('aadharNumber')}
                    placeholder="1234 5678 9012"
                  />
                </div>
              </div>
            </section>

            {/* Step 2: Visit Details */}
            <section>
              <h3 className="text-3xl font-bold mb-8 flex items-center gap-4 bg-gradient-to-r from-emerald-500 to-green-600 bg-clip-text text-transparent">
                <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 font-bold text-xl shadow-lg">2</div>
                Visit Details
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="flex items-center gap-2 text-lg font-semibold text-slate-800 mb-2">
                    <FiBriefcase className="w-6 h-6 text-slate-500" /> Department
                  </label>
                  <input 
                    name="department" 
                    value={form.department} 
                    onChange={handleInput} 
                    className={getInputClass('department')}
                    placeholder="Engineering / HR / Admin"
                  />
                </div>

                <div className="space-y-1">
                  <label className="flex items-center gap-2 text-lg font-semibold text-slate-800 mb-2">
                    <FiList className="w-6 h-6 text-slate-500" /> Purpose *
                  </label>
                  <select 
                    name="purpose" 
                    value={form.purpose} 
                    onChange={handleInput} 
                    className={getInputClass('purpose').replace('pl-12', 'pl-12')}
                    required
                  >
                    <option value="meeting">Meeting</option>
                    <option value="official">Official</option>
                    <option value="interview">Interview</option>
                    <option value="delivery">Delivery</option>
                    <option value="personal">Personal</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="lg:col-span-2 space-y-1">
                  <label className="flex items-center gap-2 text-lg font-semibold text-slate-800 mb-2">
                    <FiUsers className="w-6 h-6 text-slate-500" /> Person to Meet *
                  </label>
                  <input 
                    name="personToMeet" 
                    value={form.personToMeet} 
                    onChange={handleInput} 
                    className={`${getInputClass('personToMeet')} lg:col-span-2`}
                    placeholder="John Doe (CTO) or Engineering Team"
                    required 
                  />
                </div>
              </div>
            </section>

            {/* Step 3: Capture */}
            <section>
              <h3 className="text-3xl font-bold mb-8 flex items-center gap-4 bg-gradient-to-r from-purple-500 to-pink-600 bg-clip-text text-transparent">
                <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600 font-bold text-xl shadow-lg animate-pulse">3</div>
                Biometric Capture
              </h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                <div className="group bg-gradient-to-br from-blue-50 to-indigo-50 p-8 rounded-3xl border-4 border-dashed border-blue-200 hover:border-blue-300 transition-all duration-500 hover:shadow-2xl hover:scale-[1.02]">
                  <div className="text-center mb-6">
                    <div className="w-20 h-20 mx-auto mb-4 bg-blue-200 rounded-3xl flex items-center justify-center group-hover:bg-blue-300 transition-all duration-300 shadow-xl">
                      <FiCamera className="w-10 h-10 text-blue-600" />
                    </div>
                    <h4 className="text-2xl font-bold text-slate-800 mb-2">Photo Capture</h4>
                    <p className="text-slate-600 font-medium">High quality photo for recognition</p>
                  </div>
                  <div className="space-y-3">
                    <button type="button" onClick={() => setShowFaceCapture(true)} className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-4 px-8 rounded-2xl shadow-xl hover:shadow-2xl transform hover:-translate-y-1 hover:scale-105 transition-all duration-300 flex items-center justify-center gap-3 text-lg">
                      <FiCamera className="w-6 h-6" />
                      Open Camera
                    </button>
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="w-full bg-gradient-to-r from-slate-100 to-slate-200 hover:from-slate-200 hover:to-slate-300 border-2 border-slate-300 text-slate-800 font-bold py-4 px-8 rounded-2xl shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex items-center justify-center gap-3 text-lg">
                      <FiUpload className="w-6 h-6" />
                      Upload Photo
                    </button>
                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                    <p className="text-center text-sm text-slate-500 font-medium">PNG/JPG up to 5MB</p>
                  </div>
                  {faceOk && photoPreview && (
                    <div className="mt-6 p-4 bg-emerald-50 border-2 border-emerald-200 rounded-2xl shadow-lg">
                      <p className="flex items-center gap-2 text-emerald-800 font-semibold mb-3">
                        <FiCheckCircle className="w-6 h-6" />
                        Face verified ✓ Photo ready
                      </p>
                      <div className="flex justify-center">
                        <div className="relative">
                          <img src={photoPreview} alt="Preview" className="w-32 h-40 object-cover rounded-2xl ring-4 ring-emerald-400 shadow-2xl hover:scale-105 transition-transform duration-300" />
                          <div className="absolute -top-3 -right-3 bg-emerald-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg">
                            Live Preview
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="group bg-gradient-to-br from-emerald-50 to-green-50 p-8 rounded-3xl border-4 border-dashed border-emerald-200 hover:border-emerald-300 transition-all duration-500 hover:shadow-2xl hover:scale-[1.02]">
                  <div className="text-center mb-6">
                    <div className="w-20 h-20 mx-auto mb-4 bg-emerald-200 rounded-3xl flex items-center justify-center group-hover:bg-emerald-300 transition-all duration-300 shadow-xl">
                      <MdFingerprint className="w-12 h-12 text-emerald-600" />
                    </div>
                    <h4 className="text-2xl font-bold text-slate-800 mb-2">Thumbprint</h4>
                    <p className="text-slate-600 font-medium">Secure biometric verification</p>
                  </div>
                  <button type="button" onClick={() => setShowThumbprintCapture(true)} className="w-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white font-bold py-5 px-8 rounded-2xl shadow-xl hover:shadow-2xl transform hover:-translate-y-1 hover:scale-105 transition-all duration-300 flex items-center justify-center gap-3 text-lg" disabled={!faceOk}>
                    <MdFingerprint className="w-7 h-7" />
                    Capture Thumbprint
                  </button>
                  {thumbprintData && (
                    <div className="mt-6 p-4 bg-emerald-50 border-2 border-emerald-200 rounded-2xl shadow-lg">
                      <p className="flex items-center gap-2 text-emerald-800 font-bold mb-3 text-lg">
                        <FiCheckCircle className="w-7 h-7" />
                        Thumbprint Captured ✓
                      </p>
                    </div>
                  )}
                  {!faceOk && (
                    <p className="mt-4 text-center text-sm text-slate-500 font-medium bg-yellow-50/80 border border-yellow-200 rounded-xl p-3">
                      Complete photo capture first
                    </p>
                  )}
                </div>
              </div>
            </section>

            <button type="submit" disabled={loading || !faceOk || !thumbprintData} className={`w-full py-8 px-12 rounded-3xl font-black text-2xl shadow-2xl transform transition-all duration-300 flex items-center justify-center gap-4 ${loading || !faceOk || !thumbprintData ? 'bg-gradient-to-r from-gray-400 to-gray-500 cursor-not-allowed opacity-75' : 'bg-gradient-to-r from-emerald-500 via-green-600 to-emerald-700 hover:from-emerald-600 hover:via-green-700 hover:to-emerald-800 hover:shadow-3xl hover:-translate-y-2 hover:scale-[1.02] active:scale-[0.98]'} text-white`}>
              {loading ? (
                <>
                  <FiLoader className="w-8 h-8 animate-spin" />
                  Registering Visitor...
                </>
              ) : (
                <>
                  <FiCheckCircle className="w-10 h-10" />
                  Complete Registration
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {showFaceCapture && (
        <FaceCapture onCapture={handlePhotoCapture} onClose={() => setShowFaceCapture(false)} />
      )}

      {showThumbprintCapture && (
        <ThumbprintCapture
          onCapture={(data) => { 
            setThumbprintData(data); 
            setShowThumbprintCapture(false); 
            setMessage({ type: 'success', text: 'Thumbprint captured successfully!' });
          }}
          onClose={() => setShowThumbprintCapture(false)}
        />
      )}
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f7f9fc',
    padding: '24px 16px 48px',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    maxWidth: '720px',
    margin: '0 auto 16px',
  },
  backBtn: {
    background: 'none',
    border: 'none',
    fontSize: '20px',
    cursor: 'pointer',
    color: '#6b7280',
    padding: '8px',
  },
  title: {
    margin: 0,
    fontSize: '22px',
    fontWeight: 700,
    color: '#111827',
  },
  card: {
    maxWidth: '720px',
    margin: '0 auto',
    background: '#fff',
    padding: '28px',
    borderRadius: '16px',
    boxShadow: '0 20px 40px rgba(0,0,0,0.08)',
    display: 'grid',
    gap: '16px',
  },
  grid2: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '14px',
  },
  formGroup: {
    display: 'grid',
    gap: '6px',
  },
  input: {
    padding: '12px 14px',
    borderRadius: '10px',
    border: '1px solid #d1d5db',
    fontSize: '15px',
    width: '100%',
  },
  captureBox: {
    border: '2px dashed #d4d4d8',
    borderRadius: '12px',
    padding: '18px',
    background: '#fafafa',
  },
  captureTitle: {
    textAlign: 'center',
    margin: '0 0 12px 0',
    fontWeight: 700,
    color: '#1f2937',
  },
  captureActions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    alignItems: 'center',
  },
  primaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    background: '#3b82f6',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '12px 16px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  secondaryBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    background: '#f3f4f6',
    color: '#111827',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    padding: '12px 16px',
    cursor: 'pointer',
    fontWeight: 600,
  },
  hint: {
    fontSize: '12px',
    color: '#6b7280',
    margin: 0,
  },
  previewWrap: {
    marginTop: '10px',
    display: 'flex',
    justifyContent: 'center',
  },
  previewImg: {
    width: '140px',
    height: '140px',
    objectFit: 'cover',
    borderRadius: '10px',
    border: '2px solid #3b82f6',
  },
  badgeRow: {
    marginTop: '10px',
    textAlign: 'center',
  },
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    background: '#dcfce7',
    color: '#166534',
    padding: '6px 12px',
    borderRadius: '999px',
    fontWeight: 600,
  },
  submitBtn: {
    width: '100%',
    padding: '14px',
    background: '#10b981',
    color: '#fff',
    border: 'none',
    borderRadius: '10px',
    fontSize: '17px',
    fontWeight: 700,
    cursor: 'pointer',
  },
};
