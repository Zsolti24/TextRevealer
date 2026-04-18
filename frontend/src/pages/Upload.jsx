import { useState, useRef, useEffect } from "react";
import axios from "axios";
import Result from "../components/Result";
import { toast } from "react-toastify";
import "../styles/upload.scss";
import Tesseract from "tesseract.js";
import exifr from "exifr";
import { QRCodeSVG } from "qrcode.react";

function preprocessForOCR(blob) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const W = img.naturalWidth;
      const H = img.naturalHeight;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, W, H);
      const d = imageData.data;

      const gray = new Uint8ClampedArray(W * H);
      for (let i = 0; i < W * H; i++) {
        gray[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
      }

      let min = 255, max = 0;
      for (let i = 0; i < gray.length; i++) {
        if (gray[i] < min) min = gray[i];
        if (gray[i] > max) max = gray[i];
      }
      const range = max - min || 1;

      for (let i = 0; i < W * H; i++) {
        const v = Math.round((gray[i] - min) / range * 255);
        d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
      }

      ctx.putImageData(imageData, 0, 0);
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject('preprocess failed')),
        'image/png'
      );
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(blob);
  });
}

async function correctOrientation(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = async () => {
      let rotation = 0;
      try {
        const orientation = await exifr.orientation(src);
        const map = { 3: 180, 6: 90, 8: -90 };
        rotation = map[orientation] || 0;
      } catch (_) {
      }

      const canvas = document.createElement("canvas");
      const swapped = rotation === 90 || rotation === -90;
      canvas.width  = swapped ? image.naturalHeight : image.naturalWidth;
      canvas.height = swapped ? image.naturalWidth  : image.naturalHeight;

      const ctx = canvas.getContext("2d");
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);

      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject("Canvas toBlob failed")),
        "image/jpeg",
        0.95
      );
    };
    image.onerror = reject;
    image.src = src;
  });
}

export default function Upload({ user }) {
  const [text, setText] = useState('');
  const [selected, setSelected] = useState([]);
  const [results, setResults] = useState([]);
  const [sliderValue, setSliderValue] = useState(0);
  const [images, setImages] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastReadIndex, setLastReadIndex] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ visible: false, index: null });
  const [qrModal, setQrModal] = useState({ visible: false, sessionId: null, url: null });

  const fileInputRef = useRef();
  const cameraInputRef = useRef();
  const textareaRef = useRef();
  const workerRef = useRef(null);
  const cancelledRef = useRef(false);
  const pollRef = useRef(null);

  const authHeaders = user ? { Authorization: `Bearer ${user.token}` } : {};

  useEffect(() => {
    if (user) {
      axios.get('/api/images', { headers: authHeaders })
        .then(res => setImages(res.data))
        .catch(() => toast.error("Failed to load images!"));
    } else {
      const savedImages = localStorage.getItem('uploadedImages');
      if (savedImages) {
        try {
          const parsed = JSON.parse(savedImages);
          setImages(parsed.map(data => ({ _id: null, data })));
        } catch (e) {
          console.error(e);
        }
      }
    }

    const container = document.querySelector(".uploadedImages");
    const onWheel = (e) => {
      if (container) {
        e.preventDefault();
        container.scrollLeft += e.deltaY;
      }
    };

    if (container) {
      container.addEventListener("wheel", onWheel, { passive: false });
    }

    return () => {
      if (container) container.removeEventListener("wheel", onWheel);
    };
  }, [user]);

  const closeQrModal = () => {
    clearInterval(pollRef.current);
    setQrModal({ visible: false, sessionId: null, url: null });
  };

  const handleCameraClick = async () => {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isMobile) {
      cameraInputRef.current.click();
      return;
    }

    try {
      const { data } = await axios.post('/api/camera-session');
      const url = `${window.location.origin}/camera/${data.sessionId}`;
      setQrModal({ visible: true, sessionId: data.sessionId, url });

      pollRef.current = setInterval(async () => {
        try {
          const res = await axios.get(`/api/camera-session/${data.sessionId}/image`);
          if (res.data.ready) {
            clearInterval(pollRef.current);
            setQrModal({ visible: false, sessionId: null, url: null });

            const base64 = await compressImage(res.data.data);
            if (user) {
              const saved = await axios.post('/api/images', { data: base64 }, { headers: authHeaders });
              setImages(prev => [...prev, saved.data]);
            } else {
              setImages(prev => {
                const next = [...prev, { _id: null, data: base64 }];
                localStorage.setItem('uploadedImages', JSON.stringify(next.map(i => i.data)));
                return next;
              });
            }
            toast.success("Image received from phone!");
          }
        } catch (_) {}
      }, 2000);
    } catch {
      toast.error("Could not start camera session!");
    }
  };

  const handleImageClick = async (imgData, idx) => {
    cancelledRef.current = false;
    setIsProcessing(true);
    setLastReadIndex(idx);

    try {
      const correctedBlob = await correctOrientation(imgData);
      const processedBlob = await preprocessForOCR(correctedBlob);

      const worker = await Tesseract.createWorker('eng');
      workerRef.current = worker;
      await worker.setParameters({
        tessedit_pageseg_mode: '6',
        preserve_interword_spaces: '1',
      });

      const { data: { text } } = await worker.recognize(processedBlob);
      if (cancelledRef.current) return;
      setText(text);
      toast.success("Text extracted!");

      setTimeout(() => {
        const el = textareaRef.current;
        if (el) {
          el.style.height = "auto";
          el.style.height = el.scrollHeight + "px";
        }
      }, 0);

      await worker.terminate();
      workerRef.current = null;
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong!");
    } finally {
      setIsProcessing(false);
    }
  };

  const cancelOCR = async () => {
    cancelledRef.current = true;
    if (workerRef.current) {
      await workerRef.current.terminate();
      workerRef.current = null;
    }
    setIsProcessing(false);
    toast.info("Cancelled");
  };

  const handleTextChange = (e) => {
    setText(e.target.value);
    const el = textareaRef.current;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  };

  const handleEncode = async () => {
    if (!text.trim()) {
      toast.warning("Please enter some text first!");
      return;
    }
    const payload = selected.map(method => ({ method, text }));
    try {
      const res = await axios.post(`/api/encode/multiple`, payload);
      setResults(res.data);
    } catch (error) {
      console.error(error);
      toast.error("Encoding failed!");
    }
  };

  const compressImage = (dataUrl) =>
    new Promise((resolve) => {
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

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = await compressImage(reader.result);

      if (user) {
        try {
          const res = await axios.post('/api/images', { data: base64 }, { headers: authHeaders });
          setImages(prev => [...prev, res.data]);
          toast.success("Image uploaded!");
        } catch {
          toast.error("Upload failed!");
        }
      } else {
        const newImages = [...images, { _id: null, data: base64 }];
        setImages(newImages);
        localStorage.setItem('uploadedImages', JSON.stringify(newImages.map(img => img.data)));
        toast.success("Kép feltöltve!");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = null;
  };

  const deleteImage = async (index) => {
    const img = images[index];

    if (user) {
      try {
        await axios.delete(`/api/images/${img._id}`, { headers: authHeaders });
        setImages(prev => prev.filter((_, i) => i !== index));
        toast.success("Image deleted!");
      } catch {
        toast.error("Delete failed!");
      }
    } else {
      const newImages = images.filter((_, i) => i !== index);
      setImages(newImages);
      localStorage.setItem('uploadedImages', JSON.stringify(newImages.map(img => img.data)));
      toast.success("Image deleted!");
    }
  };

  return (
    <div className="uploadPage">

      {isProcessing && (
        <div className="ocrOverlay">
          <div className="ocrBox">
            <p className="loadingText">Reading text<span className="dots"></span></p>
            <button onClick={cancelOCR}>Cancel</button>
          </div>
        </div>
      )}

      {deleteModal.visible && (
        <div className="modalOverlay" onClick={() => setDeleteModal({ visible: false, index: null })}>
          <div className="modalBox" onClick={e => e.stopPropagation()}>
            <p>Are you sure you want to delete this image?</p>
            <div className="modalButtons">
              <button
                className="confirmBtn"
                onClick={() => {
                  deleteImage(deleteModal.index);
                  setDeleteModal({ visible: false, index: null });
                }}
              >
                Yes
              </button>
              <button
                className="cancelBtn"
                onClick={() => setDeleteModal({ visible: false, index: null })}
              >
                No
              </button>
            </div>
          </div>
        </div>
      )}

      {qrModal.visible && (
        <div className="modalOverlay" onClick={closeQrModal}>
          <div className="modalBox qrModal" onClick={e => e.stopPropagation()}>
            <p>Scan with your phone to take a photo</p>
            <div className="qrCode">
              <QRCodeSVG value={qrModal.url} size={200} bgColor="#111" fgColor="#e0e0e0" />
            </div>
            <p className="qrWaiting">Waiting for photo<span className="dots"></span></p>
            <button className="cancelBtn" onClick={closeQrModal}>Cancel</button>
          </div>
        </div>
      )}

      <textarea
        value={text}
        ref={textareaRef}
        onChange={handleTextChange}
        placeholder="Text.."
        className="text-input"
      />

      <div className="imageBorder">
        <div className="uploadedImages">
          <div className="uploadNew">
            <div className="uploadNewBtn" onClick={() => fileInputRef.current.click()}>Upload</div>
            <div className="uploadNewBtn" onClick={handleCameraClick}>Camera</div>
          </div>
          {images.map((img, idx) => (
            <div
              key={img._id ?? idx}
              className={`uploadImageContainer ${lastReadIndex === idx ? 'highlighted' : ''}`}
            >
              <img
                src={img.data}
                alt=""
                className="uploadedImage"
                onClick={() => handleImageClick(img.data, idx)}
              />
              <button
                onClick={() => setDeleteModal({ visible: true, index: idx })}
                className="deleteImgButton"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>

      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
      <input
        type="file"
        accept="image/*"
        capture="environment"
        ref={cameraInputRef}
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      <div className="checkboxes">
        {['caesar', 'atbash', 'ascii'].map(method => (
          <label key={method} className={`check ${selected.includes(method) ? 'check--active' : ''}`}>
            <input
              type="checkbox"
              value={method}
              onChange={e => {
                const val = e.target.value;
                setSelected(s => s.includes(val) ? s.filter(x => x !== val) : [...s, val]);
              }}
            />
            {method.charAt(0).toUpperCase() + method.slice(1)}
          </label>
        ))}
      </div>

      <button onClick={handleEncode} className="decode-button" disabled={selected.length === 0 || !text.trim()}>Encode</button>

      <div className="filter-section">
        <div className="filter-header">
          <span className="filter-label">Minimum Accuracy</span>
          <span className="filter-value">{sliderValue}%</span>
        </div>
        <div
          className="custom-slider-track"
          onPointerDown={e => {
            const track = e.currentTarget;
            const update = (ev) => {
              const rect = track.getBoundingClientRect();
              const pct = Math.min(100, Math.max(0, Math.round((ev.clientX - rect.left) / rect.width * 100)));
              setSliderValue(pct);
            };
            update(e);
            const onMove = (ev) => update(ev);
            const onUp = () => {
              window.removeEventListener('pointermove', onMove);
              window.removeEventListener('pointerup', onUp);
            };
            window.addEventListener('pointermove', onMove);
            window.addEventListener('pointerup', onUp);
          }}
        >
          <div className="custom-slider-fill" style={{ width: `${sliderValue}%` }} />
          <div className="custom-slider-thumb" style={{ left: `${sliderValue}%` }} />
        </div>
      </div>

      <div>
        {results.map(r =>
          <Result
            key={r.name}
            name={r.name.charAt(0).toUpperCase() + r.name.slice(1)}
            value={r.value}
            minimum={sliderValue}
          />
        )}
      </div>

    </div>
  );
}
