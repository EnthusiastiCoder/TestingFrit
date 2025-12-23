import React, { createContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { login as apiRequestOtp, verifyOtp as apiVerifyOtp, fetchMe as apiFetchMe } from "../api";

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  // user is derived only from server responses (verifyOtp / fetchMe)
  const [user, setUser] = useState(null);
  // token may persist in localStorage to allow session restore, but user object
  // must come from the server response and not be reconstructed client-side.
  const [token, setToken] = useState(() => localStorage.getItem("token") || null);

  useEffect(() => {
    if (token) localStorage.setItem("token", token);
    else localStorage.removeItem("token");
  }, [token]);

  const navigate = useNavigate();

  // helper: decode base64url payload safely
  const decodeJwtPayload = (t) => {
    try {
      const parts = t.split('.');
      if (parts.length !== 3) return null;
      // base64url -> base64
      let payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      // pad
      while (payload.length % 4) payload += '=';
      const json = atob(payload);
      return JSON.parse(json);
    } catch (e) {
      return null;
    }
  };

  // validate token on mount and when token changes. If invalid/expired, clear auth and redirect.
  useEffect(() => {
    const validate = () => {
      if (!token) {
        setUser(null);
        setToken(null);
        // navigate to login if not already there
        try { navigate('/login', { replace: true }); } catch (e) { /* no-op */ }
        return;
      }
      const payload = decodeJwtPayload(token);
      if (!payload || !payload.exp) {
        setUser(null);
        setToken(null);
        try { navigate('/login', { replace: true }); } catch (e) { /* no-op */ }
        return;
      }
      const now = Math.floor(Date.now() / 1000);
      if (now >= payload.exp) {
        // token expired
        setUser(null);
        setToken(null);
        try { navigate('/login', { replace: true }); } catch (e) { /* no-op */ }
      }
    };
    validate();
    // we intentionally do not set an interval here; re-validation occurs on token change and mount.
  }, [token, navigate]);

  // When token exists on mount or changes, fetch latest receptionist info from server
  const applyReceptionistPayload = (data) => {
    if (data && data.receptionist) {
      const receptionist = data.receptionist;
      if (data.referrers) receptionist.referrers = data.referrers;
      if (data.radiologyTests) receptionist.radiologyTests = data.radiologyTests;
      if (data.pathologyTests) receptionist.pathologyTests = data.pathologyTests;
      setUser(receptionist);
      return true;
    }
    setUser(null);
    return false;
  };

  useEffect(() => {
    let cancelled = false;

    const refresh = async () => {
      if (!token) return;
      try {
        const data = await apiFetchMe();
        if (cancelled) return;
        // only accept user from server response; do not synthesize defaults here
        const got = applyReceptionistPayload(data);
        // If we successfully refreshed and the user is currently on the login page,
        // redirect them to the dashboard so logged-in users don't stay on the login screen.
        try {
          if (got && typeof window !== 'undefined' && window.location && window.location.pathname === '/login') {
            navigate('/', { replace: true });
          }
        } catch (e) { /* no-op */ }
      } catch (err) {
        // If the server explicitly rejected the token (401/403), clear auth and redirect to login.
        // For network errors (connection refused, offline), do NOT clear the token so the client
        // retains the session and can recover when connectivity is back.
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          setUser(null);
          setToken(null);
          try { navigate('/login', { replace: true }); } catch (e) { /* no-op */ }
        } else {
          // network / other error: keep token, keep user null for now. Log for visibility.
          // This prevents accidental logout when the backend is temporarily unreachable
          // (e.g., ERR_CONNECTION_REFUSED). The app should retry on next token change or user action.
          // eslint-disable-next-line no-console
          console.warn('Auth refresh failed due to network/server error — keeping token until connectivity returns', err && err.message ? err.message : err);
        }
      }
    };
    refresh();
    return () => { cancelled = true; };
  }, [token, navigate]);

  // requestOtp sends an OTP to the configured recipient (server-side)
  const requestOtp = async (username) => {
    const data = await apiRequestOtp(username);
    return data;
  };

  // verifyOtp exchanges username+otp for a token
  const verifyOtp = async (username, otp) => {
    const data = await apiVerifyOtp(username, otp);
    // Trust server payload as single source of truth for receptionist data
    setToken(data.token);
    const got = (typeof applyReceptionistPayload === 'function') ? applyReceptionistPayload(data) : false;
    try {
      if (got && typeof window !== 'undefined' && window.location && window.location.pathname === '/login') {
        navigate('/', { replace: true });
      }
    } catch (e) { /* no-op */ }
    return data;
  };

  const logout = () => {
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, requestOtp, verifyOtp, logout }}>
      {children}
    </AuthContext.Provider>
  );
}