import React, { useContext, useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";

export default function LoginPage() {
  const { requestOtp, verifyOtp } = useContext(AuthContext);
  const [username, setUsername] = useState("");
  const [savedUsernames, setSavedUsernames] = useState(() => {
    try {
      const raw = localStorage.getItem('savedUsernames');
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  });
  const [otp, setOtp] = useState("");
  const [otpEnabled, setOtpEnabled] = useState(false);
  const [expiresAt, setExpiresAt] = useState(null);
  const [expiryLeft, setExpiryLeft] = useState(0);
  const [cooldownEnd, setCooldownEnd] = useState(null);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const { show } = useToast();
  const nav = useNavigate();
  const inputRef = useRef(null);
  const usernameRef = useRef(null);

  const handleRequestOtp = async (e) => {
    e && e.preventDefault();
    if (!username) {
      show('Enter username first', { type: 'error' });
      try { if (usernameRef.current) usernameRef.current.focus(); } catch (e) {}
      return;
    }
    setLoading(true);
    try {
      const data = await requestOtp(username);
      // backend returns expiresAt for the OTP
      const exp = data?.expiresAt ? new Date(data.expiresAt) : null;
      setExpiresAt(exp);
      setOtpEnabled(true);
      // save this username locally for autofill
      try {
        const uname = String(username).trim();
        if (uname) {
          const copy = [uname, ...savedUsernames.filter(u => u !== uname)].slice(0, 10);
          setSavedUsernames(copy);
          localStorage.setItem('savedUsernames', JSON.stringify(copy));
        }
      } catch (e) {
        // ignore storage errors
      }
      // start UI cooldown of 60s for requesting OTP again
      const cdEnd = Date.now() + 60 * 1000;
      setCooldownEnd(cdEnd);
      setCooldownLeft(60);
      setLoading(false);
      show(data?.message || 'OTP sent.', { type: 'success' });
      // focus the hidden OTP input for better UX
      try { if (inputRef.current) inputRef.current.focus(); } catch (e) { /* ignore */ }
    } catch (error) {
      setLoading(false);
      const msg = error.response?.data?.message || 'Failed to request OTP';
      show(msg, { type: 'error' });
      // if user not found, focus username for correction, else focus OTP for quick retry/paste
      try {
        if (error.response?.status === 404) {
          if (usernameRef.current) usernameRef.current.focus();
        } else {
          if (inputRef.current) inputRef.current.focus();
        }
      } catch (e) { /* ignore */ }
    }
  };

  const handleVerifyOtp = async (e) => {
    e && e.preventDefault();
    if (!username || !otp) {
      show('Enter username and OTP', { type: 'error' });
      return;
    }
    setLoading(true);
    try {
      await verifyOtp(username, otp);
      // save username on successful verify as well
      try {
        const uname = String(username).trim();
        if (uname) {
          const copy = [uname, ...savedUsernames.filter(u => u !== uname)].slice(0, 10);
          setSavedUsernames(copy);
          localStorage.setItem('savedUsernames', JSON.stringify(copy));
        }
      } catch (e) {
        // ignore
      }
      setLoading(false);
      nav('/');
    } catch (error) {
      setLoading(false);
      const msg = error.response?.data?.message || 'Verify failed';
      show(msg, { type: 'error' });
      // clear OTP input on wrong attempt to avoid repeated auto-submit
      try {
        setOtp('');
        if (inputRef.current) inputRef.current.focus();
      } catch (e) { /* ignore focus errors */ }
    }
  };

  useEffect(() => {
    let timer = null;
    if (expiresAt || cooldownEnd) {
      timer = setInterval(() => {
        const now = Date.now();
        if (expiresAt) {
          const left = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now) / 1000));
          setExpiryLeft(left);
          if (left <= 0) {
            setOtpEnabled(false);
            setExpiresAt(null);
          }
        }
        if (cooldownEnd) {
          const leftCd = Math.max(0, Math.ceil((cooldownEnd - now) / 1000));
          setCooldownLeft(leftCd);
          if (leftCd <= 0) {
            setCooldownEnd(null);
            setCooldownLeft(0);
          }
        }
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [expiresAt, cooldownEnd]);

  // auto-submit when 6 digits entered
  useEffect(() => {
    if (otp.length === 6 && !loading) {
      // small debounce to allow UI update
      const t = setTimeout(() => {
        handleVerifyOtp();
      }, 150);
      return () => clearTimeout(t);
    }
  }, [otp, loading]);

  function formatSeconds(s) {
    const mm = Math.floor(s / 60).toString().padStart(2, '0');
    const ss = (s % 60).toString().padStart(2, '0');
    return `${mm}:${ss}`;
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[url('/assets/LoginBackground.png')] bg-contain bg-center bg-repeat">
      <div className="w-full max-w-md bg-white/90 backdrop-blur-sm shadow rounded p-6">
        <h2 className="text-2xl font-semibold mb-4 text-center">Receptionist Login</h2>
  
  <form onSubmit={e => e.preventDefault()}>
          <label className="block text-base font-medium">Username</label>
          <input
            ref={usernameRef}
            list="saved-usernames"
            value={username}
            onChange={e => setUsername(e.target.value)}
            className="w-full border rounded px-3 py-2 mb-3"
            placeholder="Enter or choose username"
          />
          <datalist id="saved-usernames">
            {savedUsernames.map(u => <option key={u} value={u} />)}
          </datalist>
          <label className="block text-sm font-medium">OTP</label>
          {/* Hidden input captures keyboard / paste events while visual circles show digits */}
          {/* Use `group` on the wrapper and `group-focus-within` on circles so when the hidden input is focused the circles show focus styles */}
          <div className="relative group">
            <input
              ref={inputRef}
              value={otp}
              onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0,6))}
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              // allow entering OTP anytime (removed gating)
              // visually hidden but focusable and receives paste/keyboard
              className="absolute inset-0 w-full h-full opacity-0"
            />
            <div onClick={() => { if (inputRef.current) inputRef.current.focus(); }}>

          {/* visual OTP boxes */}
          <div className="flex justify-center gap-3 mb-2">
            {[0,1,2,3,4,5].map(i => {
              const ch = otp[i] || '0';
              return (
                <div key={i} className="w-12 h-12 rounded-full border flex items-center justify-center text-lg font-medium group-focus-within:border-[2.5px] group-focus-within:border-black">
                  <span className={` ${otp[i] ? 'text-black' : 'text-gray-300'}`}>{ch}</span>
                </div>
              );
            })}
          </div>

            </div>
          </div>

          {/* expiry and resend cooldown info */}
          <div className="text-center text-sm mb-3">
            {expiryLeft > 0 && (
              <div className="text-gray-600">Expires in {formatSeconds(expiryLeft)}</div>
            )}
          </div>
          {/* messages are shown via toasts */}
          <div className="flex gap-2">
            <button
              type="button"
                onClick={handleRequestOtp}
                className="btn bg-gray-200 text-black w-1/2"
                disabled={loading || cooldownLeft > 0}
            >
              {loading ? 'Requesting...' : (cooldownLeft > 0 ? `Resend in ${cooldownLeft}s` : 'Request OTP')}
            </button>
            <button type="button" onClick={handleVerifyOtp} className="btn bg-blue-600 text-white w-1/2" disabled={loading || !otp}>
              {loading ? 'Processing...' : 'Login'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}