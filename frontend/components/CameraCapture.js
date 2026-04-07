import { useEffect, useRef, useState } from 'react';

// Lightweight camera + upload component with face detection using face-api.js
// Emits base64 image via onImageReady and a boolean via onFaceCheck
const MODEL_URL = '/models';

export default function CameraCapture({ onImageReady, onFaceCheck, onError }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [faceapi, setFaceapi] = useState(null);
  const [preview, setPreview] = useState('');
  const [loadingModels, setLoadingModels] = useState(true);

  useEffect(() => {
    let stream;
    const start = async () => {
      try {
        const fa = await import('face-api.js');
        await fa.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
        setFaceapi(fa);
        setLoadingModels(false);
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (err) {
        console.error('Camera/model error', err);
        onError && onError('Camera/model load failed: ' + err.message);
      }
    };
    start();
    return () => {
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [onError]);

  const detectFace = async (imgEl) => {
    if (!faceapi) return false;
    const detection = await faceapi.detectSingleFace(
      imgEl,
      new faceapi.TinyFaceDetectorOptions()
    );
    return !!detection;
  };

  const handleCapture = async () => {
    if (!videoRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg');
    setPreview(dataUrl);
    const hasFace = await detectFace(canvas);
    onFaceCheck && onFaceCheck(hasFace);
    if (!hasFace) {
      onError && onError('No face detected');
      return;
    }
    onImageReady && onImageReady(dataUrl);
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result;
      setPreview(dataUrl);
      const img = new Image();
      img.onload = async () => {
        const hasFace = await detectFace(img);
        onFaceCheck && onFaceCheck(hasFace);
        if (!hasFace) {
          onError && onError('No face detected');
          return;
        }
        onImageReady && onImageReady(dataUrl);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="capture-box">
      <div className="camera">
        <video ref={videoRef} autoPlay muted playsInline className="video" />
        <button onClick={handleCapture} disabled={loadingModels}>
          {loadingModels ? 'Loading models…' : 'Capture'}
        </button>
      </div>

      <div className="upload">
        <label className="upload-label">
          Upload photo
          <input type="file" accept="image/*" onChange={handleUpload} />
        </label>
      </div>

      <canvas ref={canvasRef} style={{ display: 'none' }} />
      {preview && (
        <div className="preview">
          <img src={preview} alt="preview" />
        </div>
      )}

      <style jsx>{`
        .capture-box { display:grid; gap:12px; }
        .camera, .upload { display:flex; gap:8px; align-items:center; }
        .video { width:100%; max-width:360px; border:1px solid #ddd; border-radius:8px; }
        .preview img { width:180px; border-radius:8px; border:1px solid #ccc; }
        button { padding:10px 14px; border-radius:8px; border:1px solid #222; background:#111; color:#fff; cursor:pointer; }
        .upload-label { cursor:pointer; padding:10px 14px; border:1px dashed #888; border-radius:8px; }
        input[type=file] { display:none; }
      `}</style>
    </div>
  );
}

