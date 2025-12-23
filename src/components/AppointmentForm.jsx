import React, { useEffect, useState, useContext, useRef } from "react";
import { AuthContext } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import dayjs from "dayjs";
import ConfirmModal from '../components/ConfirmModal';
  import {
    fetchPatientsByPhone,
    createAppointment,
    updateAppointment,
    uploadFile,
    deleteFile
  } from "../api";

function Checkbox({ label, checked, onChange }) {
  return (
    <label className="inline-flex items-center space-x-2">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

function MultiSearchSelect({ options = [], selected = [], onChange, placeholder = '', onChipDoubleClick, selectedMeta = {} }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const ref = React.useRef();

  useEffect(() => {
    const onDocClick = (e) => {
      if (!ref.current) return;
      if (!ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const matches = options.filter(o => (o.name || '').toLowerCase().includes(query.toLowerCase()));

  const toggle = (id) => {
    if (selected.includes(id)) onChange(selected.filter(s => s !== id));
    else onChange([...selected, id]);
  };
  
  // clear query when an option is selected/removed so the input shows empty text
  const toggleAndClear = (id) => { toggle(id); setQuery(''); };

  // NOTE: avoid falling back to raw id strings in the UI; prefer empty label when missing
  // Prefer the option name when available; otherwise fall back to the raw id string so
  // saved snapshot values (like a deleted doctor's name) continue to display.
  const getName = (id) => {
    const opt = options.find(o => o.key === id);
    const meta = selectedMeta && selectedMeta[id];
    // If metadata exists (e.g. pathology selectedType), prefer a formatted label showing the selected type and price
    if (meta && (meta.selectedType)) {
      const type = meta.selectedType === 'internal' ? 'I' : 'E';
      const price = (meta.selectedType === 'internal') ? (meta.internalPrice || meta.internalprice || 0) : (meta.externalPrice || meta.externalprice || 0);
      const lab = meta.lab || (opt && opt.lab) || '';
      const name = meta.name || (opt && opt.name) || id;
      return `${lab ? lab + ': ' : ''}${name} : ${price} : ${type}`;
    }
    if (opt && opt.name) return opt.name;
    // if id is a string (e.g. saved doctor name), show it so deleted doctors remain visible
    if (typeof id === 'string') return id;
    return '';
  };

  return (
    <div className="relative" ref={ref}>
      <div className="border rounded px-2 py-1 flex flex-wrap items-center gap-1" onClick={() => setOpen(true)}>
        {selected.map(id => {
          const opt = options.find(o => o.key === id);
          const isFlagged = opt && (opt.isDeleted || opt.isChanged);
          const chipClass = `${isFlagged ? 'bg-red-100 text-red-800' : 'bg-gray-200 text-gray-800'} px-2 py-1 rounded text-sm flex items-center gap-2`;
          const title = opt ? (opt.isDeleted ? 'Doctor no longer present in center' : (opt.isChanged ? 'Visit fee differs from current center value' : '')) : '';
          return (
            <span key={id} className={chipClass} title={title} onDoubleClick={() => onChipDoubleClick && onChipDoubleClick(id)}>
              {getName(id)}
              <button type="button" onClick={(e) => { e.stopPropagation(); toggle(id); }} className="ml-1 text-xs">✕</button>
            </span>
          );
        })}
        <input
          value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          className="flex-1 min-w-[80px] px-2 py-1 outline-none"
        />
      </div>

      {open && (
        <div className="absolute z-20 left-0 right-0 bg-white border rounded mt-1 max-h-48 overflow-auto">
          {matches.length ? matches.map(o => (
            <div key={o.key} className="px-2 py-2 hover:bg-gray-100 flex items-center justify-between cursor-pointer" onClick={() => toggleAndClear(o.key)}>
              <div>{o.name}</div>
              <div className="text-sm text-gray-600">{selected.includes(o.key) ? 'Selected' : ''}</div>
            </div>
          )) : (
            <div className="px-2 py-2 text-sm text-gray-500">No matches</div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AppointmentForm({ open, onClose, onSaved, editData }) {
  const isEdit = Boolean(editData);
  const [loading, setLoading] = useState(false);

  const [patientPhone, setPatientPhone] = useState("");
  const [patientName, setPatientName] = useState("");
  const [patientGender, setPatientGender] = useState("Male");
  const [patientDOB, setPatientDOB] = useState("");
  const [patientAge, setPatientAge] = useState("");
  const [certainDOB, setCertainDOB] = useState(false);
  const [address, setAddress] = useState("");

  // no referrer id: we use snapshot { name, phone } only
  const [referrerPhone, setReferrerPhone] = useState("");
  const [referrerName, setReferrerName] = useState("");
  const [referrerSuggestions, setReferrerSuggestions] = useState([]);

  const [remark, setRemark] = useState("");
  const [opdDoctors, setOpdDoctors] = useState([]);
  const [savedOpdDoctorAmounts, setSavedOpdDoctorAmounts] = useState({});
  const [radiologyTests, setRadiologyTests] = useState([]);
  const [savedRadiologySnapshots, setSavedRadiologySnapshots] = useState({});
  const [pathSamples, setPathSamples] = useState([]);
  const [pathologyOptions, setPathologyOptions] = useState([]);
  const [pathologySelections, setPathologySelections] = useState([]); // {test, selectedType}
  const [savedPathologySnapshots, setSavedPathologySnapshots] = useState({});
  const [pathologyBarcode, setPathologyBarcode] = useState("");

  const [appointmentDate, setAppointmentDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [appointmentTime, setAppointmentTime] = useState(dayjs().format("HH:mm"));
  const [completed, setCompleted] = useState(false);

  const [centers, setCenters] = useState([]);
  const [selectedCenter, setSelectedCenter] = useState(null);

  const [radiologyFinalAmt, setRadiologyFinalAmt] = useState(0);
  const [pathologyFinalAmt, setPathologyFinalAmt] = useState(0);
  const [visitingFinalAmt, setVisitingFinalAmt] = useState(0);

  // files: { id, type, url, originalName, publicId, uploading, progress, deleting, error }
  const [files, setFiles] = useState([]);

  const [billing, setBilling] = useState({ billAmt: 0, finalAmt: 0, payments: [] });

  // doctors collection removed; centers now provide doctors with name+visitAmt
  const [radiologyOptions, setRadiologyOptions] = useState([]);
  const [referrers, setReferrers] = useState([]);

  const { user } = useContext(AuthContext);
  const { show } = useToast();
  const originalSnapshotRef = useRef(null);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  // Phone helpers: accept any input but validation requires at least 10 digits.
  const onlyDigits = (s) => (String(s || '')).replace(/\D/g, '');
  const isValidPhone = (s) => onlyDigits(s).length >= 10;
  const validatePhoneOrToast = (label, s) => {
    if (!s) return true; // empty allowed in some flows
    if (!isValidPhone(s)) {
      show(`${label} must contain at least 10 digits`, { type: 'error' });
      return false;
    }
    return true;
  };

  const serializeCurrent = () => {
    try {
      return JSON.stringify({
        patientPhone,
        patientName,
        patientGender,
        patientDOB,
        certainDOB,
        address,
        remark,
        opdDoctors,
        radiologyTests,
        pathologySelections,
        pathologyBarcode,
        appointmentDate,
        appointmentTime,
        completed,
        radiologyFinalAmt,
        pathologyFinalAmt,
        billingFinal: billing?.finalAmt || 0
      });
    } catch (e) { return null; }
  };

  useEffect(() => {
    if (open) {
      // schedule snapshot after other effects run / state initializes
      setTimeout(() => { originalSnapshotRef.current = serializeCurrent(); }, 0);
    } else {
      originalSnapshotRef.current = null;
    }
  }, [open]);

  const attemptClose = () => {
    try {
      const current = serializeCurrent();
      if (originalSnapshotRef.current && current !== originalSnapshotRef.current) setConfirmCloseOpen(true);
      else onClose();
    } catch (e) { onClose(); }
  };

  useEffect(() => {
    // populate options from authenticated /auth/me payload (AuthContext stores them on user)
    if (user) {
      try { setRadiologyOptions(user.radiologyTests || []); } catch (e) { setRadiologyOptions([]); }
      try { setReferrers(user.referrers || []); } catch (e) { setReferrers([]); }
      try { setPathologyOptions(user.pathologyTests || []); } catch (e) { setPathologyOptions([]); }
      // set center from user
      try {
        if (user.center) {
          setCenters([user.center]);
          setSelectedCenter(user.center);
        } else {
          setCenters([]);
          setSelectedCenter(null);
        }
      } catch (e) { setCenters([]); setSelectedCenter(null); }
    } else {
      setRadiologyOptions([]);
      setReferrers([]);
      setPathologyOptions([]);
      setCenters([]);
      setSelectedCenter(null);
    }
  }, [user]);

  // Derived option labels for chips inside inputs
  // Use `key` so MultiSearchSelect can identify options; key is the doctor's name (server provides names)
  // Build doctor options from current center plus any saved doctors (deleted or not present).
  // For display we prefer the saved snapshot visit amount if present (so the form shows
  // the original fee saved with the appointment even if the center's fee changed).
  const doctorOptionsForSelect = (() => {
    const base = (selectedCenter?.doctors || []).map((ent, idx) => {
      const nameKey = ent.name || `doc-${idx}`;
      const savedAmt = (savedOpdDoctorAmounts && typeof savedOpdDoctorAmounts[nameKey] !== 'undefined') ? savedOpdDoctorAmounts[nameKey] : undefined;
      const centerAmt = (ent.visitAmt != null) ? Number(ent.visitAmt) : undefined;
      const displayAmt = (typeof savedAmt !== 'undefined') ? savedAmt : (centerAmt != null ? centerAmt : 0);
      const isChanged = (typeof savedAmt !== 'undefined') && (centerAmt != null) && (Number(savedAmt) !== Number(centerAmt));
      return { key: nameKey, name: `${ent.name} Rs ${displayAmt}`, isDeleted: false, isChanged };
    });
    // merge saved snapshot doctor names (so deleted doctors show up with their saved visitAmt)
    for (const [name, amt] of Object.entries(savedOpdDoctorAmounts || {})) {
      if (!base.find(o => o.key === name)) base.push({ key: name, name: `${name} Rs ${amt}`, isDeleted: true, isChanged: false });
    }
    return base;
  })();
  // Build radiology options, merging saved snapshots so deleted tests remain visible and
  // we can mark changed prices.
  const radiologyOptionsForSelect = (() => {
    const base = (radiologyOptions || []).map(r => ({ key: r.key, name: `${r.lab || 'Lab'}: ${r.name} : ${r.price || 0}`, price: Number(r.price || 0), lab: r.lab || '' }));
    // include saved snapshots (could be deleted or missing in current options)
    for (const [id, snap] of Object.entries(savedRadiologySnapshots || {})) {
      if (!base.find(b => b.key === id)) {
        const price = Number(snap.price || 0);
        base.push({ key: id, name: `${snap.lab || 'Lab'}: ${snap.name} : ${price}`, price, lab: snap.lab || '', isDeleted: true });
      } else {
        // if present, see if price changed
        const found = base.find(b => b.key === id);
        const savedPrice = Number(snap.price || 0);
        if (found && Number(found.price) !== savedPrice) found.isChanged = true;
      }
    }
    return base;
  })();

  const pathologyOptionsForSelect = (() => {
    const base = (pathologyOptions || []).map(p => ({ key: p.key, name: `${p.lab || 'Lab'}: ${p.name} : ${p.internalPrice || 0} : I / ${p.externalPrice || 0} : E`, internalPrice: Number(p.internalPrice||0), externalPrice: Number(p.externalPrice||0), lab: p.lab || '' }));
    for (const [id, snap] of Object.entries(savedPathologySnapshots || {})) {
      if (!base.find(b => b.key === id)) {
        // pick a display price (use internalPrice or externalPrice if present on snapshot)
        const internal = Number(snap.internalPrice || snap.internalprice || 0);
        const external = Number(snap.externalPrice || snap.externalprice || 0);
        const display = internal || external || 0;
        base.push({ key: id, name: `${snap.lab || 'Lab'}: ${snap.name} : ${display}`, internalPrice: internal, externalPrice: external, lab: snap.lab || '', isDeleted: true });
      } else {
        const found = base.find(b => b.key === id);
        const savedInternal = Number(snap.internalPrice || snap.internalprice || 0);
        const savedExternal = Number(snap.externalPrice || snap.externalprice || 0);
        if (found && (Number(found.internalPrice) !== savedInternal || Number(found.externalPrice) !== savedExternal)) found.isChanged = true;
      }
    }
    return base;
  })();

  useEffect(() => {
    // helper to find option keys from saved snapshots
    const findRadiologyKey = (snap) => {
      if (!snap) return null;
      if (snap.key) return snap.key;
      const found = radiologyOptions.find(r => r && r.name === snap.name && Number(r.price) === Number(snap.price) && (r.lab || '') === (snap.lab || ''));
      return found ? found.key : null;
    };

    const findPathologyKey = (snap) => {
      if (!snap) return null;
      if (snap.key) return snap.key;
      const found = pathologyOptions.find(p => p && p.name === snap.name && (Number(p.internalPrice) === Number(snap.internalPrice) || Number(p.externalPrice) === Number(snap.externalPrice)));
      return found ? found.key : null;
    };

  if (isEdit && editData) {
      // appointment `patient` is now a snapshot object stored on the server
  const snap = editData.patient || {};
      setPatientPhone(snap?.phone || "");
      setPatientName(snap?.name || "");
  setPatientGender(snap?.gender || "Male");
      // If the saved snapshot marks DOB as uncertain, prefer filling the Age field
      const snapCertain = typeof snap?.certainDOB === 'boolean' ? snap.certainDOB : false;
      if (snap?.dob && snapCertain) {
        setPatientDOB(dayjs(snap.dob).format("YYYY-MM-DD"));
        setPatientAge(dayjs().diff(dayjs(snap.dob), 'year') || '');
      } else if (snap?.dob && !snapCertain) {
        // dob exists but not certain: populate Age and leave DOB empty
        setPatientDOB('');
        setPatientAge(dayjs().diff(dayjs(snap.dob), 'year') || '');
      } else {
        setPatientDOB('');
        setPatientAge('');
      }
      setCertainDOB(snapCertain);
      setAddress(snap?.address || "");
      setRemark(editData.remark || "");
      // editData.opdDoctors may contain objects { doctorName, visitAmt }
      const savedMap = {};
      const namesList = (editData.opdDoctors || []).map(d => {
        const name = (d && (d.doctorName || d.name || d)) || d;
        const amt = d && (d.visitAmt || d.visitamt || d.visitAmount || d.visit_amount);
        if (name && typeof amt !== 'undefined') savedMap[name] = Number(amt || 0);
        return name;
      }).filter(Boolean);
      setOpdDoctors(namesList || []);
      setSavedOpdDoctorAmounts(savedMap);
    // In edit mode, map saved radiology tests (snapshots) to current option keys when possible
    // Preserve saved snapshots when the current options don't contain them.
    const radMap = {};
    const radSelected = (editData.radiologyTests || []).map(t => {
      const key = findRadiologyKey(t);
      const id = key || (t && (t.name || t));
      if (t && id) radMap[id] = { name: t.name, price: t.price, lab: t.lab, key };
      return id;
    }).filter(Boolean);
    setRadiologyTests(radSelected || []);
    setSavedRadiologySnapshots(radMap);
      setPathSamples(editData.pathologySample || []);
      // pathologySelections from snapshot
  // In edit mode, map pathology snapshot tests to option keys when possible and preserve selectedType.
  // Keep saved snapshots for missing tests so they remain visible and selectable.
  const pathMap = {};
  const pathSelections = (editData.pathologyTests || []).map(t => {
    const key = findPathologyKey(t);
    const id = key || (t && (t.name || t));
    if (t && id) pathMap[id] = { name: t.name, internalPrice: t.internalPrice, externalPrice: t.externalPrice, lab: t.lab, key };
    return { test: id, selectedType: t.selectedType || 'external' };
  }).filter(p => p && p.test);
  setPathologySelections(pathSelections || []);
  setSavedPathologySnapshots(pathMap);
      setPathologyBarcode(editData.pathologyBarcode || "");
      setAppointmentDate(dayjs(editData.appointmentDate).format("YYYY-MM-DD"));
      setAppointmentTime(editData.appointmentTime || (editData.appointmentDate ? dayjs(editData.appointmentDate).format("HH:mm") : dayjs().format('HH:mm')));
      setCompleted(Boolean(editData.completed));
  // legacy referrer id removed; rely on snapshot fields only
      setReferrerName(editData.referrerSnapshot?.name || editData.referrer?.name || "");
      setReferrerPhone(editData.referrerSnapshot?.phone || editData.referrer?.phone || "");
      // Normalize saved files into our richer client format so each has a unique id and
      // uploading/progress state. Saved appointments may not store Cloudinary public_id,
      // so publicId will be null for those entries.
      const normalizedFiles = (editData.files || []).map((f, idx) => ({
        id: f.id || `s_${Date.now()}_${idx}`,
        type: f.type,
        url: f.url,
        originalName: f.originalName || f.name || `file-${idx}`,
        publicId: f.publicId || null,
        uploading: false,
        progress: 100,
        deleting: false,
        error: null
      }));
      setFiles(normalizedFiles);
  // Prefer saved per-section finals from billing when available (backend persists these inside billing)
  setRadiologyFinalAmt((editData.billing && typeof editData.billing.radiologyFinalAmt !== 'undefined') ? editData.billing.radiologyFinalAmt : (editData.radiologyFinalAmt || 0));
  setPathologyFinalAmt((editData.billing && typeof editData.billing.pathologyFinalAmt !== 'undefined') ? editData.billing.pathologyFinalAmt : (editData.pathologyFinalAmt || 0));
  setVisitingFinalAmt((editData.billing && typeof editData.billing.visitingFinalAmt !== 'undefined') ? editData.billing.visitingFinalAmt : (Array.isArray(editData.opdDoctors) ? (editData.opdDoctors.reduce((s,d) => s + (Number(d.visitAmt)||0), 0)) : 0));
  setBilling(editData.billing || { billAmt: editData.billing?.billAmt || 0, finalAmt: editData.billing?.finalAmt || 0, payments: editData.billing?.payments || [] });
    } else {
      // reset
    setPatientPhone("");
  setPatientName("");
  setPatientGender("Male");
    setPatientDOB("");
    setPatientAge("");
    setCertainDOB(false);
      setAddress("");
      setRemark("");
      setOpdDoctors([]);
      setRadiologyTests([]);
      setPathSamples([]);
      setAppointmentDate(dayjs().format("YYYY-MM-DDTHH:mm"));
      setCompleted(false);
      setReferrerPhone("");
    }
  }, [editData, isEdit, radiologyOptions, pathologyOptions]);

  // autofill by phone
  const searchByPhone = async (phone) => {
    if (!phone) return;
    try {
      const list = await fetchPatientsByPhone(phone);
        if (list && list.length === 1) {
        const p = list[0];
        setPatientName(p.name);
        setPatientGender(p.gender || 'Male');
        // If patient DOB isn't certain, populate age instead of the DOB field
        const pCertain = typeof p.certainDOB === 'boolean' ? p.certainDOB : false;
        if (p.dob && pCertain) {
          setPatientDOB(dayjs(p.dob).format("YYYY-MM-DD"));
          setPatientAge(dayjs().diff(dayjs(p.dob), 'year') || '');
        } else if (p.dob && !pCertain) {
          setPatientDOB('');
          setPatientAge(dayjs().diff(dayjs(p.dob), 'year') || '');
        } else {
          setPatientDOB('');
          setPatientAge('');
        }
        setCertainDOB(pCertain);
        setAddress(p.address || "");
      } else if (list && list.length > 1) {
        // prefer exact phone/name match
        const exact = list.find(p => p.phone === phone);
        if (exact) {
      setPatientName(exact.name);
      setPatientGender(exact.gender || 'Male');
      const eCertain = typeof exact.certainDOB === 'boolean' ? exact.certainDOB : false;
      if (exact.dob && eCertain) {
        setPatientDOB(dayjs(exact.dob).format("YYYY-MM-DD"));
        setPatientAge(dayjs().diff(dayjs(exact.dob), 'year') || '');
      } else if (exact.dob && !eCertain) {
        setPatientDOB('');
        setPatientAge(dayjs().diff(dayjs(exact.dob), 'year') || '');
      } else {
        setPatientDOB('');
        setPatientAge('');
      }
      setCertainDOB(eCertain);
      setAddress(exact.address || "");
    }
      } else {
  // no patient found — proceed without a patient id; server will create by snapshot
      }
    } catch (e) {
      console.error(e);
    }
  };

  const togglePathSample = (sample) => {
    setPathSamples(prev => prev.includes(sample) ? prev.filter(s => s !== sample) : [...prev, sample]);
  };

  // Age/DOB sync: if user enters age, compute DOB and mark certainDOB=false
  const handleAgeChange = (age) => {
    setPatientAge(age);
    const n = Number(age);
    if (!isNaN(n) && n > 0) {
      const dob = dayjs().subtract(n, 'year').format('YYYY-MM-DD');
      setPatientDOB(dob);
      setCertainDOB(false);
    }
  };

  const handleDobChange = (val) => {
    setPatientDOB(val);
    if (val) {
      const age = dayjs().diff(dayjs(val), 'year');
      setPatientAge(age || '');
      setCertainDOB(true);
    } else {
      setPatientAge('');
    }
  };

  const handleReferrerNameChange = (name) => {
  setReferrerName(name);
  if (!name) { setReferrerSuggestions([]); setReferrerPhone(''); return; }
    // guard: some referrer entries might be missing `name` — use defensive checks
    const q = (name || '').toLowerCase();
    const sugg = (referrers || []).filter(r => (r && (r.name || '')).toLowerCase().includes(q));
    setReferrerSuggestions(sugg.slice(0,10));
  };

  const showAllReferrers = () => {
    setReferrerSuggestions(((referrers || []).slice(0, 10)));
  };

  const pickReferrer = (r) => {
    setReferrerName(r.name);
    setReferrerPhone(r.phone || '');
    setReferrerSuggestions([]);
  };

  const handlePathologyToggle = (testId) => {
    setPathologySelections(prev => {
      const found = prev.find(p => p.test === testId);
      if (found) return prev.filter(p => p.test !== testId);
      return [...prev, { test: testId, selectedType: 'external' }];
    });
  };

  const setPathologyType = (testId, type) => {
    setPathologySelections(prev => prev.map(p => p.test === testId ? { ...p, selectedType: type } : p));
  };

  // Sync pathology selections when a multiselect of test ids changes
  const handlePathologySelectChange = (ids) => {
    setPathologySelections(prev => {
      // keep existing selectedType where possible
      const map = {};
      for (const p of prev) map[p.test] = p.selectedType || 'external';
      const next = ids.map(id => ({ test: id, selectedType: map[id] || 'external' }));
      return next;
    });
  };

  const computeRadiologyBill = () => {
    let sum = 0;
    for (const id of (radiologyTests || [])) {
      const found = radiologyOptions.find(r => r.key === id);
      if (found) sum += Number(found.price || 0);
      else if (savedRadiologySnapshots && savedRadiologySnapshots[id]) sum += Number(savedRadiologySnapshots[id].price || 0);
    }
    return sum;
  };

  // Auto-copy computed radiology bill into radiologyFinalAmt whenever selection changes
  useEffect(() => {
    try {
      const amt = computeRadiologyBill();
      // only auto-fill when radiologyFinalAmt is unset (preserve saved billing values)
      setRadiologyFinalAmt(prev => (prev ? prev : amt));
    } catch (e) { /* ignore */ }
  }, [radiologyTests, radiologyOptions]);

  // When visiting selection changes, if visitingFinalAmt is unset (0) keep it synced to computed visiting bill
  useEffect(() => {
    try {
      const v = computeVisitingBill();
      // only auto-update when visitingFinalAmt is falsy (treat 0 as unset)
      setVisitingFinalAmt(prev => (prev ? prev : v));
    } catch (e) { /* ignore */ }
  }, [opdDoctors, selectedCenter]);

  // get per-doctor visit amount by doctor name.
  // Prefer saved snapshot amounts (savedOpdDoctorAmounts) when present so the form
  // displays the fee that was saved with the appointment even if the center updated it.
  // Falls back to the center's visitAmt if no saved snapshot exists. Returns undefined
  // when neither source provides a value.
  const getVisitAmtForDoctorName = (doctorName) => {
    if (savedOpdDoctorAmounts && typeof savedOpdDoctorAmounts[doctorName] !== 'undefined') {
      return Number(savedOpdDoctorAmounts[doctorName] || 0);
    }
    if (!selectedCenter?.doctors) return undefined;
    const found = selectedCenter.doctors.find(ent => ent && ent.name === doctorName);
    if (!found) return undefined;
    return (typeof found.visitAmt !== 'undefined') ? Number(found.visitAmt) : undefined;
  };

  const computeVisitingBill = () => {
    if (!opdDoctors || !opdDoctors.length) return 0;
    return opdDoctors.reduce((s, name) => {
      const amt = getVisitAmtForDoctorName(name);
      return s + (Number(amt || 0));
    }, 0);
  };

  const computePathologyBill = () => {
    if (!pathologySelections.length) return 0;
    let sum = 0;
    for (const sel of pathologySelections) {
      const test = pathologyOptions.find(p => p.key === sel.test);
      if (test) {
        sum += (sel.selectedType === 'internal' ? (test.internalPrice||0) : (test.externalPrice||0));
        continue;
      }
      // fallback to saved snapshot price
      const snap = (savedPathologySnapshots || {})[sel.test];
      if (snap) {
        const price = sel.selectedType === 'internal' ? (Number(snap.internalPrice||snap.internalprice||0)) : (Number(snap.externalPrice||snap.externalprice||0));
        sum += price;
      }
    }
    return sum;
  };

  // Auto-copy computed pathology bill into pathologyFinalAmt whenever selection changes
  useEffect(() => {
    try {
      const amt = computePathologyBill();
      // only auto-fill when pathologyFinalAmt is unset (preserve saved billing values)
      setPathologyFinalAmt(prev => (prev ? prev : amt));
    } catch (e) { /* ignore */ }
  }, [pathologySelections, pathologyOptions]);

  const computeVials = () => {
    const setV = new Set();
    for (const sel of pathologySelections) {
      const t = pathologyOptions.find(p => p.key === sel.test);
      if (t && t.vialRequirement) setV.add(t.vialRequirement);
    }
    return Array.from(setV);
  };

  // Build a metadata map for selected pathology tests so the MultiSearchSelect
  // can render the chip label with the currently selected type (I/E) and price.
  const pathologySelectedMeta = (() => {
    const m = {};
    for (const sel of pathologySelections || []) {
      const id = sel.test;
      if (!id) continue;
      const opt = pathologyOptionsForSelect.find(p => p.key === id);
      if (opt) {
        m[id] = { selectedType: sel.selectedType || 'external', internalPrice: opt.internalPrice, externalPrice: opt.externalPrice, lab: opt.lab, name: opt.name };
      } else if (savedPathologySnapshots && savedPathologySnapshots[id]) {
        const snap = savedPathologySnapshots[id];
        m[id] = { selectedType: sel.selectedType || 'external', internalPrice: Number(snap.internalPrice || snap.internalprice || 0), externalPrice: Number(snap.externalPrice || snap.externalprice || 0), lab: snap.lab || '', name: snap.name || '' };
      } else {
        m[id] = { selectedType: sel.selectedType || 'external' };
      }
    }
    return m;
  })();

  const handleFileSelected = async (file, type='photo') => {
    // create a temporary entry so UI can show progress
    const localId = `f_${Date.now()}_${Math.round(Math.random()*10000)}`;
    const temp = { id: localId, type, url: null, originalName: file.name, publicId: null, uploading: true, progress: 0, deleting: false, error: null };
    setFiles(prev => [...prev, temp]);

    try {
      const res = await uploadFile(file, type, (percent) => {
        setFiles(prev => prev.map(f => f.id === localId ? { ...f, progress: percent } : f));
      });

      const url = res.url || res.secure_url || res?.raw?.secure_url;
      // cloudinary public_id is in raw.public_id
      const publicId = res?.raw?.public_id || res?.public_id || null;

      setFiles(prev => prev.map(f => f.id === localId ? { ...f, url, publicId, uploading: false, progress: 100 } : f));
    } catch (e) {
      console.error('upload failed', e);
      setFiles(prev => prev.map(f => f.id === localId ? { ...f, uploading: false, error: 'Upload failed' } : f));
      show('File upload failed', { type: 'error' });
    }
  };

  const handleDeleteFile = async (fileEntry) => {
    // If file is currently uploading, just cancel UI entry (we don't have cancel token implemented)
    if (!fileEntry) return;
    if (!fileEntry.publicId) {
      // not uploaded yet or no publicId — just remove from UI
      setFiles(prev => prev.filter(f => f.id !== fileEntry.id));
      return;
    }

    setFiles(prev => prev.map(f => f.id === fileEntry.id ? { ...f, deleting: true } : f));
    try {
      await deleteFile(fileEntry.publicId);
      setFiles(prev => prev.filter(f => f.id !== fileEntry.id));
    } catch (e) {
      console.error('delete failed', e);
      setFiles(prev => prev.map(f => f.id === fileEntry.id ? { ...f, deleting: false } : f));
      show('Failed to delete file', { type: 'error' });
    }
  };

  const removePayment = (index) => {
    setBilling(b => ({ ...b, payments: (b.payments || []).filter((_,i) => i !== index) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return; // guard against double-submit
    setLoading(true);

    try {
      // validate phones before continuing
      if (!validatePhoneOrToast('Phone', patientPhone)) { setLoading(false); return; }
      if (referrerPhone && !validatePhoneOrToast('Referrer phone', referrerPhone)) { setLoading(false); return; }
      // Create patient if not exists (use name+phone uniqueness server-side)
      // We no longer create patient on the client or send a patient id.
      // Server will find/create patient by exact name+phone and validate required fields.

      // compute bills
      const radiologyBill = computeRadiologyBill();
      const pathologyBill = computePathologyBill();

      // normalize payments: { amount, mode/ method, at/date }
      const normalizedPayments = (billing.payments || []).map(p => ({
        amount: Number(p.amount || 0),
        method: p.method || p.mode || 'cash',
        date: p.date ? new Date(p.date) : (p.at ? new Date(p.at) : new Date()),
        txnId: p.txnId || undefined
      }));

  // opdDoctors should be array of { doctorName, visitAmt }
  const normalizedOpdDoctors = (opdDoctors || []).map(name => ({ doctorName: name, visitAmt: (typeof getVisitAmtForDoctorName(name) !== 'undefined') ? getVisitAmtForDoctorName(name) : (Number(savedOpdDoctorAmounts[name] || 0)) }));

      // radiologyTests: send snapshot objects (no ids)
      // Only accept radiology test keys provided by the server. Skip any unknown entries.
      const normalizedRadiologyTests = (radiologyTests || []).map(key => {
        const t = radiologyOptions.find(r => r.key === key);
        if (t) {
          const name = t.name;
          const price = Number(t.price || 0);
          // validate lab phone if present
          if (t.labPhone && !isValidPhone(t.labPhone)) { show(`Radiology lab phone for ${t.name} is invalid (must be ≥10 digits)`, { type: 'error' }); throw new Error('invalid-lab-phone'); }
          return { name, price, lab: t.lab || t.labName || '', labPhone: t.labPhone || '' };
        }
        // use saved snapshot when option not present
        const snap = (savedRadiologySnapshots || {})[key];
        if (snap) {
          if (snap.labPhone && !isValidPhone(snap.labPhone)) { show(`Radiology lab phone for ${snap.name} is invalid (must be ≥10 digits)`, { type: 'error' }); throw new Error('invalid-lab-phone'); }
          return { name: snap.name, price: Number(snap.price||0), lab: snap.lab || '', labPhone: snap.labPhone || '' };
        }
        return null;
      }).filter(Boolean);

      // pathologyTests: snapshot with selectedType and price
      // Only accept pathology test keys provided by the server. Skip unknown tests.
      const normalizedPathologyTests = (pathologySelections || []).map(p => {
        const t = pathologyOptions.find(x => x.key === p.test);
        if (t) {
          const price = p.selectedType === 'internal' ? (t.internalPrice || 0) : (t.externalPrice || 0);
          const name = t.name;
          if (t.labPhone && !isValidPhone(t.labPhone)) { show(`Pathology lab phone for ${t.name} is invalid (must be ≥10 digits)`, { type: 'error' }); throw new Error('invalid-lab-phone'); }
          return {
            name,
            vial: t.vialRequirement || t.vial || '',
            internalPrice: Number(t.internalPrice || 0),
            externalPrice: Number(t.externalPrice || 0),
            selectedType: p.selectedType,
            price,
            lab: t.lab || '',
            labPhone: t.labPhone || ''
          };
        }
        // fallback to saved snapshot when test not present in current options
        const snap = (savedPathologySnapshots || {})[p.test];
        if (snap) {
          if (snap.labPhone && !isValidPhone(snap.labPhone)) { show(`Pathology lab phone for ${snap.name} is invalid (must be ≥10 digits)`, { type: 'error' }); throw new Error('invalid-lab-phone'); }
          const price = p.selectedType === 'internal' ? (Number(snap.internalPrice||snap.internalprice||0)) : (Number(snap.externalPrice||snap.externalprice||0));
          return {
            name: snap.name,
            vial: snap.vial || snap.vialRequirement || '',
            internalPrice: Number(snap.internalPrice||snap.internalprice||0),
            externalPrice: Number(snap.externalPrice||snap.externalprice||0),
            selectedType: p.selectedType,
            price,
            lab: snap.lab || '',
            labPhone: snap.labPhone || ''
          };
        }
        return null;
      }).filter(Boolean);

  const apptDateTime = new Date(`${appointmentDate}T${appointmentTime}`);

  const genderToSend = patientGender || 'Male';

      const computedBillTotal = Number(computeVisitingBill() + computeRadiologyBill() + computePathologyBill());

    const payload = {
    // send patient snapshot (server will find/create Patient by name+phone). Do NOT send patient id.
    patient: { name: patientName, phone: patientPhone, gender: genderToSend, dob: patientDOB, certainDOB, address },
    remark,
    opdDoctors: normalizedOpdDoctors,
    radiologyTests: normalizedRadiologyTests,
    radiologyFinalAmt: radiologyFinalAmt || 0,
    pathologySample: pathSamples,
    pathologyTests: normalizedPathologyTests,
    pathologyBarcode,
    pathologyFinalAmt: pathologyFinalAmt || 0,
    appointmentDate: apptDateTime.toISOString(),
    appointmentTime,
    completed,
    // referrer: either null or { name, phone }
    referrer: (referrerName || referrerPhone) ? { name: (referrerName||'').trim(), phone: (referrerPhone||'').trim() } : null,
  files: (files || []).filter(f => f && f.url).map(f => ({ type: f.type, url: f.url, originalName: f.originalName, publicId: f.publicId || null })),
      billing: {
        billAmt: billing.billAmt || computedBillTotal,
        // If billing.finalAmt is falsy (unset), use computed total so the displayed value is actually sent.
        finalAmt: (billing && billing.finalAmt) ? billing.finalAmt : computedBillTotal,
        visitingFinalAmt: Number(visitingFinalAmt || 0),
        radiologyFinalAmt: Number(radiologyFinalAmt || 0),
        pathologyFinalAmt: Number(pathologyFinalAmt || 0),
        payments: normalizedPayments
      }
  };

      if (isEdit && editData) {
        await updateAppointment(editData._id, payload);
      } else {
        await createAppointment(payload);
      }

      setLoading(false);
      onSaved();
    } catch (err) {
      console.error(err);
      setLoading(false);
      show("Failed to save appointment", { type: 'error' });
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-6">
      <div className="absolute inset-0 bg-black opacity-30" onClick={attemptClose}></div>

  <div className="relative bg-white w-[90vw] max-w-none rounded shadow-lg p-6 overflow-y-auto max-h-[96vh]">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold">{isEdit ? "Edit Medical Event" : "Add New Medical Event"}</h3>
          <button onClick={onClose} className="text-gray-600">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Row 1: Phone, Name, Gender, Age/DOB, Appointment Date & Time */}
          <div className="grid gap-4" style={{ gridTemplateColumns: '2fr 2fr 1fr 2fr 2fr' }}>
            <div>
              <label className="block text-sm">Phone *</label>
              <input value={patientPhone} onBlur={() => { searchByPhone(patientPhone); validatePhoneOrToast('Phone', patientPhone); }} onChange={e => setPatientPhone(e.target.value)} className="w-full border rounded px-3 py-2" />
            </div>

            <div>
              <label className="block text-sm">Name *</label>
              <input value={patientName} onChange={e => setPatientName(e.target.value)} className="w-full border rounded px-3 py-2" />
            </div>

            <div>
              <label className="block text-sm">Gender</label>
              <select value={patientGender} onChange={e => setPatientGender(e.target.value)} className="w-full border rounded px-3 py-2">
                {['Male','Female','Others'].map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm">Age / DOB</label>
              <div className="flex gap-3">
                <input placeholder="Age" value={patientAge} onChange={e => handleAgeChange(e.target.value)} className="border rounded px-3 py-2 w-20" />
                <input type="date" value={patientDOB} onChange={e => handleDobChange(e.target.value)} className="border rounded px-3 py-2 flex-1" />
              </div>
            </div>

            <div>
              <label className="block text-sm">Appointment Date & Time</label>
              <div className="flex gap-3 items-center">
                <input type="date" value={appointmentDate} onChange={e => setAppointmentDate(e.target.value)} className="border rounded px-3 py-2 max-w-[160px]" />
                <input type="time" value={appointmentTime} onChange={e => setAppointmentTime(e.target.value)} className="border rounded px-3 py-2 w-28" />
              </div>
            </div>
          </div>

          {/* Row 2: Referrer Name, Referrer Phone, Address (single-line), Note (single-line) */}
          <div className="grid grid-cols-4 gap-4" style={{ gridTemplateColumns: '1fr 1fr 2fr 2fr' }}>
            <div>
              <label className="block text-sm">Referrer Name</label>
              <input value={referrerName} onChange={e => handleReferrerNameChange(e.target.value)} onFocus={() => { if (!referrerName) showAllReferrers(); }} onClick={() => { if (!referrerName) showAllReferrers(); }} className="w-full border rounded px-3 py-2" />
              {referrerSuggestions.length > 0 && (
                <div className="border rounded mt-1 max-h-40 overflow-auto bg-white">
                  {referrerSuggestions.map((r) => (
                    <div key={r.key} className="px-2 py-1 hover:bg-gray-100 cursor-pointer" onClick={() => pickReferrer(r)}>{r.name} • {r.phone}</div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm">Referrer Phone</label>
              <input value={referrerPhone} onBlur={() => validatePhoneOrToast('Referrer phone', referrerPhone)} onChange={e => setReferrerPhone(e.target.value)} className="w-full border rounded px-3 py-2" />
            </div>

            <div>
              <label className="block text-sm">Address</label>
              <input value={address} onChange={e => setAddress(e.target.value)} className="w-full border rounded px-3 py-2" />
            </div>

            <div>
              <label className="block text-sm">Note</label>
              <input value={remark} onChange={e => setRemark(e.target.value)} className="w-full border rounded px-3 py-2" />
            </div>

            {/* Center is chosen from receptionist context or defaults to the first center; not editable here */}
          </div>

          {/* Row 4: OPD Doctor and Visiting Bill */}
          <div className="grid gap-4 items-center" style={{ gridTemplateColumns: '3fr 1fr 1fr 2fr 2fr' }}>
            <div>
              <label className="block text-sm">OPD Doctor(s)</label>
              <MultiSearchSelect options={doctorOptionsForSelect} selected={opdDoctors} onChange={setOpdDoctors} placeholder="Search doctors..." />
            </div>

            <div>
              <label className="block text-sm">Visit Bill</label>
              <div className="mt-2">{computeVisitingBill()}</div>
            </div>

            <div>
              <label className="block text-sm">Visit Final</label>
              <div className="mt-2">
                <input type="number" value={visitingFinalAmt} onChange={e => setVisitingFinalAmt(Number(e.target.value||0))} className="w-full border rounded px-3 py-2" />
              </div>
            </div>

            <div>
              <label className="block text-sm">Upload Prescription</label>
              {/* hidden native input; single visible button triggers it and we show filename */}
              <input type="file" id="prescriptionInput" accept=".pdf,image/*" style={{ display: 'none' }} onChange={async e => { const f = e.target.files?.[0]; if (f) { await handleFileSelected(f, 'prescription'); } e.target.value = null; }} />
              <div className="flex flex-col gap-2">
                <div className="flex gap-2 items-center">
                  <button type="button" className="bg-gray-200 px-3 py-2 rounded text-sm" onClick={() => document.getElementById('prescriptionInput').click()}>Choose File</button>
                  <span className="text-sm text-gray-600">{(files.find(f => f.type === 'prescription')?.originalName) || 'No file chosen'}</span>
                </div>
                {/* show list of prescription files (usually one) with progress and delete */}
                <div className="flex flex-wrap gap-2">
                  {(files.filter(f => f.type === 'prescription')).map(f => (
                    <span key={f.id} className="inline-flex items-center gap-2 bg-gray-100 px-2 py-1 rounded text-sm">
                      <span className="max-w-[220px] truncate">{f.originalName}</span>
                      {f.uploading && <span className="text-xs text-gray-500">{f.progress}%</span>}
                      {f.error && <span className="text-xs text-red-600">!</span>}
                      <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteFile(f); }} disabled={f.deleting} className="ml-1 text-xs text-gray-600 hover:text-red-600">✕</button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm">Patient Photo</label>
              <input type="file" accept="image/*" id="photoInput" style={{ display: 'none' }} onChange={async e => { const f = e.target.files?.[0]; if (f) { await handleFileSelected(f, 'photo'); } e.target.value = null; }} />
              <div className="flex flex-col gap-2">
                <div className="flex gap-2 items-center">
                  <button type="button" className="bg-gray-200 px-3 py-2 rounded text-sm" onClick={() => document.getElementById('photoInput').click()}>Choose Photo</button>
                  <span className="text-sm text-gray-600">{(files.find(f => f.type === 'photo')?.originalName) || 'No file chosen'}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(files.filter(f => f.type === 'photo')).map(f => (
                    <span key={f.id} className="inline-flex items-center gap-2 bg-gray-100 px-2 py-1 rounded text-sm">
                      <span className="max-w-[220px] truncate">{f.originalName}</span>
                      {f.uploading && <span className="text-xs text-gray-500">{f.progress}%</span>}
                      {f.error && <span className="text-xs text-red-600">!</span>}
                      <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteFile(f); }} disabled={f.deleting} className="ml-1 text-xs text-gray-600 hover:text-red-600">✕</button>
                    </span>
                  ))}
                </div>
              </div>

            </div>
          </div>

          {/* Row 5: Radiology Tests, Radiology Phone, Radiology Bill and Final Amt */}
          <div className="grid gap-4" style={{ gridTemplateColumns: '5fr 2fr 1fr 1fr' }}>
            <div>
              <label className="block text-sm">Radiology Tests</label>
              <MultiSearchSelect options={radiologyOptionsForSelect} selected={radiologyTests} onChange={setRadiologyTests} placeholder="Search radiology tests..." />
            </div>
            <div>
              <label className="block text-sm">Radiology Phone</label>
              <div className="mt-2 text-sm text-gray-700">
                {(() => {
                  const sels = radiologyOptions.filter(r => radiologyTests.includes(r.key));
                  const phones = Array.from(new Set(sels.map(s => s.labPhone).filter(Boolean)));
                  if (phones.length === 0) return '-';
                  if (phones.length === 1) return phones[0];
                  return phones.join(', ');
                })()}
              </div>
            </div>
            <div>
              <label className="block text-sm">Radiology Bill</label>
              <div className="mt-2">{computeRadiologyBill()}</div>
            </div>
            <div>
              <label className="block text-sm">Radiology Final Amt</label>
              <input type="number" value={radiologyFinalAmt} onChange={e => setRadiologyFinalAmt(Number(e.target.value||0))} className="w-full border rounded px-3 py-2" />
            </div>
          </div>

          {/* Row 6: Pathology Tests, Pathology Vials, Barcode, Pathology Bill & Final */}
          <div className="grid gap-4" style={{ gridTemplateColumns: '5fr 1fr 1fr 1fr 1fr' }}>
            <div>
              <label className="block text-sm">Pathology Tests</label>
              <div>
                <MultiSearchSelect options={pathologyOptionsForSelect} selected={pathologySelections.map(p => p.test)} onChange={handlePathologySelectChange} placeholder="Search pathology tests..." onChipDoubleClick={(id) => {
                  const cur = pathologySelections.find(s => s.test === id);
                  const newType = cur?.selectedType === 'internal' ? 'external' : 'internal';
                  setPathologyType(id, newType);
                }} selectedMeta={pathologySelectedMeta} />

                {/* No inline list below input — users will toggle type by double-clicking the chip in the input field */}
              </div>
            </div>

            <div>
              <label className="block text-sm">Pathology Vials</label>
              <div className="mt-2 text-sm text-gray-700">{computeVials().join(', ') || '-'}</div>
            </div>

            <div>
              <label className="block text-sm">Pathology Barcode</label>
              <input value={pathologyBarcode} onChange={e => setPathologyBarcode(e.target.value)} className="w-full border rounded px-3 py-2" />
            </div>

            <div>
              <label className="block text-sm">Pathology Bill</label>
              <div className="mt-2">{computePathologyBill()}</div>
            </div>

            <div>
              <label className="block text-sm">Pathology Final Amt</label>
              <input type="number" value={pathologyFinalAmt} onChange={e => setPathologyFinalAmt(Number(e.target.value||0))} className="w-full border rounded px-3 py-2" />
            </div>
          </div>

          

          {/* Row 9: Billing and payments */}
          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="block text-sm">Bill Amount</label>
              <div className="mt-2">{computeVisitingBill() + computeRadiologyBill() + computePathologyBill()}</div>
            </div>
            <div>
              <label className="block text-sm">Final Amount</label>
              <input type="number" value={billing.finalAmt || (computeVisitingBill() + computeRadiologyBill() + computePathologyBill())} onChange={e => setBilling(b => ({ ...b, finalAmt: Number(e.target.value||0) }))} className="w-full border rounded px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm">Add Payment</label>
              <div className="flex gap-2">
                <input type="number" placeholder="Amount" id="payAmt" className="border rounded px-3 py-2 w-32" />
                <select id="payMode" className="border rounded px-3 py-2">
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="upi">UPI</option>
                </select>
                <button type="button" className="btn bg-green-500 text-white" onClick={() => {
                  const amt = Number(document.getElementById('payAmt').value || 0);
                  const mode = document.getElementById('payMode').value;
                  if (amt <= 0) { show('Enter amount', { type: 'error' }); return; }
                  setBilling(b => ({ ...b, payments: [...(b.payments||[]), { amount: amt, method: mode, date: new Date().toISOString() }] }));
                  document.getElementById('payAmt').value = '';
                }}>Add</button>
              </div>
            </div>
            <div>
              <label className="block text-sm">Due Amount</label>
              <div className="mt-2">{(billing.finalAmt || (computeVisitingBill() + computeRadiologyBill() + computePathologyBill())) - ((billing.payments||[]).reduce((s,p)=>s+(p.amount||0),0))}</div>
            </div>
          </div>

          {/* Payments Timeline: label inline with chips */}
          <div className="flex items-center gap-4 h-4">
            <label className="text-sm">Payments Timeline</label>
            <div className="flex flex-wrap items-center gap-2">
              {(billing.payments || []).map((p,i) => {
                const method = p.method || p.mode || '';
                const date = p.date || p.at || '';
                return (
                <div key={i} className="flex items-center gap-2">
                  <span
                    title={`${p.amount} • ${method} • ${date ? dayjs(date).format('YYYY-MM-DD HH:mm') : ''}`}
                    className={`px-2 py-1 rounded text-sm ${
                      (method === 'cash' && 'bg-green-100 text-green-800') ||
                      (method === 'card' && 'bg-blue-100 text-blue-800') ||
                      (method === 'upi' && 'bg-purple-100 text-purple-800') ||
                      'bg-gray-100 text-gray-800'
                    }`}
                    style={{ cursor: 'default' }}
                  >
                    {`Rs ${p.amount} ${String(method || '').toUpperCase()}`}
                  </span>
                  <button type="button" onClick={() => removePayment(i)} className="text-xs text-gray-500 hover:text-red-600" title="Remove payment">✕</button>
                </div>
                );
              })}
            </div>
          </div>

          {/* Row 10: Mark as completed & actions */}
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-3 rounded px-4 py-2 cursor-pointer bg-blue-600 text-white select-none">
              <input id="completedCheckbox" type="checkbox" checked={completed} onChange={e => setCompleted(e.target.checked)} className="mr-2" />
              <span>Mark as Completed</span>
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="btn bg-gray-200">Cancel</button>
                <button
                  type="submit"
                  disabled={loading}
                  className={`btn px-4 py-2 ${loading ? 'bg-gray-400 text-white cursor-not-allowed opacity-90' : 'bg-blue-600 text-white'}`}>
                  {loading ? (isEdit ? 'Saving...' : 'Saving...') : (isEdit ? 'Save Changes' : 'Save Appointment')}
                </button>
            </div>
          </div>
        </form>
      </div>
      <ConfirmModal open={confirmCloseOpen} title="Discard changes?" message="You have unsaved changes. Discard them?" onConfirm={() => { setConfirmCloseOpen(false); onClose(); }} onCancel={() => setConfirmCloseOpen(false)} />
    </div>
  );
}