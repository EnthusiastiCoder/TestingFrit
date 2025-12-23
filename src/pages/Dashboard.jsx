import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from 'react-router-dom';
import { AuthContext } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { fetchAppointments } from "../api";
import AppointmentList from "../components/AppointmentList";
import AppointmentForm from "../components/AppointmentForm";
import LoadingScreen from "../components/LoadingScreen";
import { useRef } from 'react';
import { FiLogOut, FiEye, FiEyeOff, FiPlus } from 'react-icons/fi';
import { FaStethoscope } from 'react-icons/fa';
import { AdminIcon } from '../components/Icons';

export default function Dashboard({ adminView = false }) {
  const { user, logout } = useContext(AuthContext);
  const { show } = useToast();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [showCompleted, setShowCompleted] = useState(() => {
    try {
      const v = localStorage.getItem('showCompleted');
      return v === null ? false : v === 'true';
    } catch (e) {
      return false;
    }
  });

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchAppointments({ all: adminView || user.role === "admin" });
      // normalize admin grouped response { centers: [ { center, appointments: [...] } ] }
      if (data && typeof data === 'object' && Array.isArray(data.centers)) {
        const flat = data.centers.flatMap(c => (c.appointments || []).map(a => ({ ...a, center: c.center || a.center })));
        setAppointments(flat);
      } else {
        setAppointments(data || []);
      }
    } catch (err) {
      console.error(err);
      show("Failed to load appointments", { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // --- Search state (admin-only UI) ---
  const [search, setSearch] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const lastSearchedRef = useRef('');
  const searchInputRef = useRef(null);

  // wrapper to load with optional q
  const loadWithQ = async (q) => {
    setLoading(true);
    try {
      const data = await fetchAppointments({ all: adminView || user.role === "admin", q });
      if (data && typeof data === 'object' && Array.isArray(data.centers)) {
        const flat = data.centers.flatMap(c => (c.appointments || []).map(a => ({ ...a, center: c.center || a.center })));
        setAppointments(flat);
      } else {
        setAppointments(data || []);
      }
    } catch (err) {
      console.error(err);
      show("Failed to load appointments", { type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // debounce search input
  useEffect(() => {
    const q = (search || '').trim();
    const timer = setTimeout(() => {
      if (q === lastSearchedRef.current) return;
      setSearchLoading(true);
      loadWithQ(q).finally(() => {
        setSearchLoading(false);
        lastSearchedRef.current = q;
      });
    }, 2000); // 2 second debounce per request
    return () => clearTimeout(timer);
  }, [search]);

  // persist showCompleted preference
  useEffect(() => {
    try { localStorage.setItem('showCompleted', showCompleted ? 'true' : 'false'); } catch (e) { /* ignore */ }
  }, [showCompleted]);

  const handleAdd = () => {
    setEditing(null);
    setShowForm(true);
  };

  const handleEdit = (appt) => {
    setEditing(appt);
    setShowForm(true);
  };

  const handleSaved = () => {
    setShowForm(false);
    load();
  };

  return (
    <div className="min-h-screen">
      <header className="bg-blue-600 text-white px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <FaStethoscope className="text-white h-10 w-auto" />
          <div>
            <h1 className="text-xl font-semibold">Medical Dashboard</h1>
            <div className="text-sm opacity-90">{user.name} • {user.center?.name || "No center"}</div>
          </div>
        </div>
        <div className="flex items-center">
          {user && user.role === 'admin' && (
            <button onClick={() => navigate('/admin')} className="btn bg-white text-blue-600 mr-3 flex items-center">
              <AdminIcon className="inline mr-2" />
              <span>Admin Panel</span>
            </button>
          )}
          <button onClick={handleAdd} className="btn bg-white text-blue-600 mr-3 flex items-center">
            <FiPlus className="inline mr-2" />
            <span>Add Event</span>
          </button>
          <button onClick={() => setShowCompleted(s => !s)} className="btn bg-white text-blue-600 mr-3 flex items-center">
            {showCompleted ? <FiEyeOff className="inline mr-2" /> : <FiEye className="inline mr-2" />}
            <span>{showCompleted ? 'Hide Completed' : 'Show Completed'}</span>
          </button>
          <button onClick={() => logout()} className="btn bg-gray-100 text-gray-800 flex items-center">
            <FiLogOut className="inline mr-2" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="p-6">
  <div className="mb-4 flex items-center relative justify-between">
          {/* Left: title (fixed/minimal) */}
          <div className="flex-none">
            <h2 className="text-2xl font-medium">Appointments</h2>
          </div>

          {/* Center: admin-only search (60% width, truly centered) */}
          {user && user.role === 'admin' && (
            <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 w-3/5 max-w-screen-xl z-10">
              <div className="w-full bg-white border border-gray-300 rounded-lg flex items-center px-4 py-0 shadow-sm">
                <button
                  type="button"
                  onClick={() => searchInputRef.current && searchInputRef.current.focus()}
                  className="flex items-center justify-center p-2 mr-2 text-gray-500 hover:text-gray-700"
                  aria-label="Focus search"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
                  </svg>
                </button>
                <input
                  ref={searchInputRef}
                  className="outline-none px-4 py-2 text-xl w-full placeholder-gray-600"
                  placeholder="Search appointments"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { setSearchLoading(true); loadWithQ((search||'').trim()).finally(() => setSearchLoading(false)); lastSearchedRef.current = (search||'').trim(); } }}
                  style={{boxShadow: 'none'}}
                />
                {searchLoading ? (
                  <div className="text-sm text-gray-500 px-3">Searching…</div>
                ) : (
                  <button className="text-lg text-gray-600 px-3 hover:text-gray-800" onClick={() => { setSearch(''); setSearchLoading(true); loadWithQ('').finally(() => setSearchLoading(false)); lastSearchedRef.current = ''; }}>Clear</button>
                )}
              </div>
            </div>
          )}

          {/* Right: scope info (fixed/minimal) */}
          <div className="flex-none ml-4">
            <div className="text-sm text-gray-600">Showing appointments for {adminView || user.role === "admin" ? "all centers" : user.center?.name}</div>
          </div>
        </div>

        {loading ? (
          <LoadingScreen />
        ) : (
          <AppointmentList appointments={appointments.filter(a => showCompleted || !a.completed)} onEdit={handleEdit} />
        )}
      </main>

      {showForm && (
        <AppointmentForm
          open={showForm}
          onClose={() => setShowForm(false)}
          onSaved={handleSaved}
          editData={editing}
        />
      )}
    </div>
  );
}