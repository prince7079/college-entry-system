import { useState } from 'react';
import CameraCapture from './CameraCapture';
import api from '@/services/api';

const PURPOSES = ['Meeting', 'Delivery', 'Interview', 'Maintenance', 'Other'];

export default function VisitorForm() {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    purpose: PURPOSES[0],
    personToMeet: '',
  });
  const [photo, setPhoto] = useState('');
  const [faceOk, setFaceOk] = useState(false);
  const [thumb, setThumb] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  const update = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const simulateThumb = () => {
    const id = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : `thumb-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
    setThumb(id);
    setMsg({ type: 'info', text: `Thumbprint captured (id: ${id.slice(0, 8)})` });
  };

  const submit = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });

    if (!form.name || !form.phone || !form.email || !form.personToMeet) {
      return setMsg({ type: 'error', text: 'All fields are required.' });
    }
    if (!photo) return setMsg({ type: 'error', text: 'Photo required.' });
    if (!faceOk) return setMsg({ type: 'error', text: 'Face must be detected before submission.' });
    if (!thumb) return setMsg({ type: 'error', text: 'Capture thumbprint first.' });

    setSubmitting(true);
    try {
      const data = await api.post('/visitor', {
        ...form,
        photo,
        thumbprint: thumb,
      });
      setMsg({ type: 'success', text: 'Visitor registered successfully.' });
      setPhoto('');
      setFaceOk(false);
      setThumb('');
      setForm({ name: '', phone: '', email: '', purpose: PURPOSES[0], personToMeet: '' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Registration failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="card" onSubmit={submit}>
      <h2>Visitor Registration</h2>
      <div className="grid">
        <label>Full Name<input value={form.name} onChange={(e) => update('name', e.target.value)} /></label>
        <label>Phone Number<input value={form.phone} onChange={(e) => update('phone', e.target.value)} /></label>
        <label>Email<input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} /></label>
        <label>Purpose
          <select value={form.purpose} onChange={(e) => update('purpose', e.target.value)}>
            {PURPOSES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <label>Person/Department to Meet
          <input value={form.personToMeet} onChange={(e) => update('personToMeet', e.target.value)} />
        </label>
      </div>

      <CameraCapture
        onImageReady={setPhoto}
        onFaceCheck={setFaceOk}
        onError={(t) => setMsg({ type: 'error', text: t })}
      />

      <div className="thumb">
        <button type="button" onClick={simulateThumb}>Capture Thumbprint</button>
        {thumb && <span className="pill">Captured</span>}
      </div>

      <button type="submit" disabled={submitting}>
        {submitting ? 'Submitting…' : 'Register'}
      </button>

      {msg.text && <p className={`msg ${msg.type}`}>{msg.text}</p>}

      <style jsx>{`
        .card { max-width:760px; margin:0 auto; padding:20px; border:1px solid #e5e5e5; border-radius:14px; background:#fafafa; display:grid; gap:16px; }
        h2 { margin:0; }
        .grid { display:grid; gap:12px; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); }
        label { display:grid; gap:6px; font-weight:600; }
        input, select { padding:10px; border-radius:8px; border:1px solid #ccc; }
        .thumb { display:flex; align-items:center; gap:10px; }
        .pill { background:#e0ffe3; color:#0a7a2d; padding:6px 10px; border-radius:12px; font-weight:600; }
        .msg { margin:0; padding:10px 12px; border-radius:10px; }
        .msg.error { background:#ffe8e6; color:#a0211d; }
        .msg.success { background:#e6ffef; color:#11622e; }
        .msg.info { background:#eaf3ff; color:#0d4a9b; }
        button[type=submit] { padding:12px 16px; border:none; border-radius:10px; background:#111; color:#fff; font-weight:700; cursor:pointer; }
      `}</style>
    </form>
  );
}
