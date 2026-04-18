import { Routes, Route, useLocation } from 'react-router-dom';
import Upload from './pages/Upload';
import Navbar from './components/Navbar';
import './styles/app.scss';
import Description from './pages/Description';
import ToastProvider from "./components/ToastProvider";
import CameraCapture from './pages/CameraCapture';

const getCookie = name =>
  document.cookie.split('; ').find(r => r.startsWith(name + '='))?.split('=')[1];

export default function App() {
  const cookieToken = getCookie('loginToken');
  const user = cookieToken ? { token: cookieToken } : null;
  const location = useLocation();
  const isCamera = location.pathname.startsWith('/camera/');

  if (isCamera) {
    return (
      <Routes>
        <Route path="/camera/:sessionId" element={<CameraCapture />} />
      </Routes>
    );
  }

  return (
    <>
      <Navbar />
      <div className="main-content">
        <ToastProvider />
        <Routes>
          <Route path="/" element={<Upload user={user} />} />
          <Route path="/upload" element={<Upload user={user} />} />
          <Route path="/descriptions" element={<Description />} />
        </Routes>
      </div>
    </>
  );
}
