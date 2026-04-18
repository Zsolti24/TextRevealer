import { useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import '../styles/cameraCapture.scss';

function compressImage(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const MAX = 1920;
      let { width, height } = img;
      if (width > MAX || height > MAX) {
        if (width > height) { height = Math.round(height * MAX / width); width = MAX; }
        else { width = Math.round(width * MAX / height); height = MAX; }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.src = dataUrl;
  });
}

export default function CameraCapture() {
  const { sessionId } = useParams();
  const [status, setStatus] = useState('idle');
  const inputRef = useRef();

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setStatus('sending');
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const data = await compressImage(reader.result);
        await axios.post(`/api/camera-session/${sessionId}/image`, { data });
        setStatus('done');
      } catch {
        setStatus('error');
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="capture-page">
      {status === 'idle' && (
        <>
          <p className="capture-hint">Take a photo to send it to your PC</p>
          <button className="capture-btn" onClick={() => inputRef.current.click()}>
            Take Photo
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: 'none' }}
            onChange={handleFile}
          />
        </>
      )}
      {status === 'sending' && <p className="capture-hint">Sending<span className="dots"></span></p>}
      {status === 'done'    && <p className="capture-hint capture-hint--success">Photo sent! You can close this tab.</p>}
      {status === 'error'   && (
        <>
          <p className="capture-hint capture-hint--error">Upload failed. Try again.</p>
          <button className="capture-btn" onClick={() => setStatus('idle')}>Retry</button>
        </>
      )}
    </div>
  );
}
