import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE,
  timeout: 15000
});

// attach token
API.interceptors.request.use(config => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export async function login(username, password) {
  // Request OTP (legacy name preserved) - sends OTP to configured recipient
  const res = await API.post('/auth/request-otp', { username });
  return res.data;
}

export async function verifyOtp(username, otp) {
  const res = await API.post('/auth/verify-otp', { username, otp });
  return res.data;
}

export async function fetchMe() {
  const res = await API.get('/auth/me');
  return res.data;
}

export async function fetchAppointments({ all = false, q, startDate, endDate, centers, limit } = {}) {
  let url = '/appointments';
  const parts = [];
  if (all) parts.push('all=true');
  if (q) parts.push('q=' + encodeURIComponent(q));
  if (startDate) parts.push('startDate=' + encodeURIComponent(startDate));
  if (endDate) parts.push('endDate=' + encodeURIComponent(endDate));
  if (centers) parts.push('centers=' + encodeURIComponent(centers));
  if (limit) parts.push('limit=' + encodeURIComponent(limit));
  if (parts.length) url += '?' + parts.join('&');
  const res = await API.get(url);
  return res.data;
}

export async function createAppointment(payload) {
  const res = await API.post("/appointments", payload);
  return res.data;
}

export async function updateAppointment(id, payload) {
  const res = await API.patch(`/appointments/${id}`, payload);
  return res.data;
}

export async function fetchPatientsByPhone(phone) {
  const res = await API.get(`/patients?phone=${encodeURIComponent(phone)}`);
  return res.data;
}

export async function createPatient(payload) {
  const res = await API.post("/patients", payload);
  return res.data;
}

export async function fetchDoctors() {
  const res = await API.get("/doctors");
  return res.data;
}
export async function fetchCenters() {
  const res = await API.get('/centers');
  return res.data;
}

export async function createCenter(payload) {
  const res = await API.post('/centers', payload);
  return res.data;
}

export async function updateCenter(id, payload) {
  const res = await API.patch(`/centers/${id}`, payload);
  return res.data;
}

export async function addCenterDoctor(centerId, payload) {
  const res = await API.post(`/centers/${centerId}/doctors`, payload);
  return res.data;
}

export async function updateCenterDoctor(centerId, doctorId, payload) {
  const res = await API.patch(`/centers/${centerId}/doctors/${doctorId}`, payload);
  return res.data;
}

export async function deleteCenterDoctor(centerId, doctorId) {
  const res = await API.delete(`/centers/${centerId}/doctors/${doctorId}`);
  return res.data;
}

export async function uploadFile(file, type, onProgress) {
  const form = new FormData();
  form.append('file', file);
  if (type) form.append('type', type);
  const res = await API.post('/files/single', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (progressEvent) => {
      try {
        if (onProgress && progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      } catch (e) { /* ignore progress errors */ }
    }
  });
  return res.data;
}

export async function deleteFile(publicId) {
  const res = await API.post('/files/delete', { publicId });
  return res.data;
}

export async function getSignedFileUrl(publicId, format = 'pdf') {
  const res = await API.post('/files/signed-url', { publicId, format });
  return res.data;
}

// Receptionists
export async function fetchReceptionists() {
  const res = await API.get('/receptionists');
  return res.data;
}

export async function createReceptionist(payload) {
  const res = await API.post('/receptionists', payload);
  return res.data;
}

export async function deleteReceptionist(id) {
  const res = await API.delete(`/receptionists/${id}`);
  return res.data;
}

export async function updateReceptionist(id, payload) {
  const res = await API.patch(`/receptionists/${id}`, payload);
  return res.data;
}

// Referrers
export async function fetchReferrers() {
  const res = await API.get('/referrers');
  return res.data;
}

export async function createReferrer(payload) {
  const res = await API.post('/referrers', payload);
  return res.data;
}

export async function updateReferrer(id, payload) {
  const res = await API.patch(`/referrers/${id}`, payload);
  return res.data;
}

export async function deleteReferrer(id) {
  const res = await API.delete(`/referrers/${id}`);
  return res.data;
}

// Radiology
export async function fetchRadiologyTests() {
  const res = await API.get('/radiology-tests');
  return res.data;
}

export async function createRadiologyTest(payload) {
  const res = await API.post('/radiology-tests', payload);
  return res.data;
}

export async function updateRadiologyTest(id, payload) {
  const res = await API.patch(`/radiology-tests/${id}`, payload);
  return res.data;
}

export async function deleteRadiologyTest(id) {
  const res = await API.delete(`/radiology-tests/${id}`);
  return res.data;
}

// Pathology
export async function fetchPathologyTests() {
  const res = await API.get('/pathology-tests');
  return res.data;
}

export async function createPathologyTest(payload) {
  const res = await API.post('/pathology-tests', payload);
  return res.data;
}

export async function updatePathologyTest(id, payload) {
  const res = await API.put(`/pathology-tests/${id}`, payload);
  return res.data;
}

export async function deletePathologyTest(id) {
  const res = await API.delete(`/pathology-tests/${id}`);
  return res.data;
}

// Usage logs (admin-only)
export async function fetchUsageLogs({ page = 1, limit = 50, entityType, action, actorId, center } = {}) {
  const parts = [];
  parts.push('page=' + encodeURIComponent(page));
  parts.push('limit=' + encodeURIComponent(limit));
  if (entityType) parts.push('entityType=' + encodeURIComponent(entityType));
  if (action) parts.push('action=' + encodeURIComponent(action));
  if (actorId) parts.push('actorId=' + encodeURIComponent(actorId));
  if (center) parts.push('center=' + encodeURIComponent(center));
  const url = '/usage-logs' + (parts.length ? '?' + parts.join('&') : '');
  const res = await API.get(url);
  return res.data;
}
