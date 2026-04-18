import { NavLink } from 'react-router-dom';
import '../styles/navbar.scss';
import { jwtDecode } from "jwt-decode";
import { GoogleLogin } from '@react-oauth/google';
import { useState } from 'react';

const getCookie = name => {
  return document.cookie
    .split('; ')
    .find(row => row.startsWith(name + '='))
    ?.split('=')[1];
};


export default function Navbar() {
  const [open, setOpen] = useState(false);

  const cookieToken = getCookie("loginToken");
  let username = "Guest";

  if (cookieToken) {
    try {
      const token = jwtDecode(cookieToken);
      username = token.name || "Guest";
    } catch (e) {
      username = "Guest";
    }
  }

  const handleLogout = () => {
    document.cookie = 'loginToken=; path=/; max-age=0';
    window.location.reload();
  };

  const handleLogin = (credentialResponse) => {
    const token = credentialResponse.credential;
    document.cookie = `loginToken=${token}; path=/; max-age=3600`;
    window.location.reload();
  };


  return (
    <>
      <button className={`hamburger${open ? ' hamburger--open' : ''}`} onClick={() => setOpen(o => !o)}>
        <span /><span /><span />
      </button>

      {open && <div className="nav-overlay" onClick={() => setOpen(false)} />}

      <nav className={`navbar${open ? ' navbar--open' : ''}`}>
        <div className="user-name">{username}</div>

        <div className="nav-links">
          <NavLink to="/" onClick={() => setOpen(false)}>Upload</NavLink>
          <NavLink to="/descriptions" onClick={() => setOpen(false)}>Descriptions</NavLink>

          {!cookieToken ? (
            <div>
              <GoogleLogin
                onSuccess={(credentialResponse) => {
                  handleLogin(credentialResponse);
                }}
                onError={() => {
                  console.log('Login Failed');
                }}
                shape="regular"
                size="large"
                theme="outline"
                text="signin"
                width="196"
                auto_select={false}
                prompt="select_account"
              />
            </div>
          ) : (
            <>
              <button onClick={handleLogout}><span className="logout-btn">Logout</span></button>
            </>
          )}
        </div>
      </nav>
    </>
  );
}
