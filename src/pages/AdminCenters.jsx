import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchCenters, createCenter, updateCenter, addCenterDoctor, updateCenterDoctor, deleteCenterDoctor } from '../api';
import ConfirmModal from '../components/ConfirmModal';
import CreateCenterModal from '../components/CreateCenterModal';
import CreateItemModal from '../components/CreateItemModal';
import { CenterIcon, DoctorIcon } from '../components/Icons';
import { MdKeyboardArrowDown } from 'react-icons/md';
import LoadingScreen from '../components/LoadingScreen';
import { useToast } from '../contexts/ToastContext';

export default function AdminCenters() {
  const { show } = useToast();
  const [centers, setCenters] = useState([]);
  const [savingCenter, setSavingCenter] = useState(false);
  const [addingDoctorLoading, setAddingDoctorLoading] = useState(false);
  const [saveDoctorLoading, setSaveDoctorLoading] = useState(false);
  const [deleteDoctorLoading, setDeleteDoctorLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  // modal-driven form state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalForm, setModalForm] = useState({ name: '', address: '', doctors: [] });
  const [originalModalData, setOriginalModalData] = useState({});
  const [newDoctor, setNewDoctor] = useState({ name: '', visitAmt: 0 });
  const [doctorModalOpen, setDoctorModalOpen] = useState(false);
  const [doctorModalForm, setDoctorModalForm] = useState({ name: '', visitAmt: 0 });
  const [doctorEditing, setDoctorEditing] = useState({ centerId: null, doctorId: null });
  const [expanded, setExpanded] = useState([]); // list of center ids that are expanded

  async function load() {
    setLoading(true);
    try {
      const data = await fetchCenters();
      setCenters(data || []);
    } catch (e) {
      console.error(e);
      show('Failed to load centers', { type: 'error' });
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openCreate() {
    setEditing(null);
    setModalForm({ name: '', address: '', doctors: [] });
    setOriginalModalData({});
    setModalOpen(true);
  }

  function openEdit(c) {
    setEditing(c._id);
    setModalForm({ name: c.name || '', address: c.address || '', doctors: c.doctors || [] });
    setOriginalModalData({ name: c.name || '', address: c.address || '', doctors: c.doctors || [] });
    setModalOpen(true);
  }

  async function save() {
    if (savingCenter) return;
    setSavingCenter(true);
    try {
      if (!modalForm.name || !modalForm.address) { show('Name and address required', { type: 'error' }); return; }
      if (editing) {
        await updateCenter(editing, { name: modalForm.name, address: modalForm.address, doctors: modalForm.doctors });
      } else {
        await createCenter({ name: modalForm.name, address: modalForm.address, doctors: modalForm.doctors });
      }
      await load();
      setEditing(null);
      setModalForm({ name: '', address: '', doctors: [] });
      setModalOpen(false);
    } catch (e) {
      console.error(e);
      show('Failed to save center', { type: 'error' });
    } finally {
      setSavingCenter(false);
    }
  }

  async function handleAddDoctor(centerId) {
    if (addingDoctorLoading) return;
    if (!newDoctor.name) { show('Doctor name required', { type: 'error' }); return; }
    setAddingDoctorLoading(true);
    try {
      await addCenterDoctor(centerId, newDoctor);
      setNewDoctor({ name: '', visitAmt: 0 });
      await load();
    } catch (e) {
      console.error(e);
      show('Failed to add doctor', { type: 'error' });
    } finally {
      setAddingDoctorLoading(false);
    }
  }

  async function handleDeleteDoctor(centerId, doctorId) {
    // replaced by modal flow (kept for backward compatibility)
    try {
      await deleteCenterDoctor(centerId, doctorId);
      await load();
    } catch (e) {
      console.error(e);
      show('Failed to delete doctor', { type: 'error' });
    }
  }

  // Doctor edit modal handlers
  async function saveDoctor() {
    if (saveDoctorLoading) return;
    if (!doctorModalForm.name) { show('Doctor name required', { type: 'error' }); return; }
    setSaveDoctorLoading(true);
    try {
      const { centerId, doctorId } = doctorEditing;
      if (!centerId || !doctorId) { show('Missing context', { type: 'error' }); return; }
      await updateCenterDoctor(centerId, doctorId, { name: doctorModalForm.name, visitAmt: Number(doctorModalForm.visitAmt || 0) });
      setDoctorModalOpen(false);
      setDoctorEditing({ centerId: null, doctorId: null });
      setDoctorModalForm({ name: '', visitAmt: 0 });
      await load();
    } catch (e) {
      console.error(e);
      show('Failed to save doctor', { type: 'error' });
    } finally {
      setSaveDoctorLoading(false);
    }
  }

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toDelete, setToDelete] = useState(null); // { centerId, doctorId, name }
  function askDeleteDoctor(centerId, doctorId, name) {
    setToDelete({ centerId, doctorId, name });
    setConfirmOpen(true);
  }
  async function confirmDeleteDoctor() {
    if (!toDelete) return setConfirmOpen(false);
    if (deleteDoctorLoading) return;
    setDeleteDoctorLoading(true);
    try {
      await deleteCenterDoctor(toDelete.centerId, toDelete.doctorId);
      setConfirmOpen(false);
      setToDelete(null);
      await load();
    } catch (e) {
      console.error(e);
      show('Failed to delete doctor', { type: 'error' });
    } finally {
      setDeleteDoctorLoading(false);
    }
  }

  function toggleExpand(id) {
    setExpanded(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  return (
    <div>
      <header className="bg-blue-600 text-white px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
            <CenterIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Centers</h1>
            <div className="text-sm opacity-90">Manage centers and doctors</div>
          </div>
        </div>
        <div>
          <button onClick={openCreate} className="btn bg-white text-blue-600 mr-3">New Center</button>
          <Link to="/admin" className="btn bg-white text-blue-600 mr-3">Admin Panel</Link>
          <Link to="/" className="btn bg-white text-blue-600">Dashboard</Link>
        </div>
      </header>

      <main className="p-4">

  {loading ? <LoadingScreen message="Loading centers…" /> : (
        <div className="space-y-4">
          {centers.map(c => {
            const isOpen = expanded.includes(c._id);
            return (
            <div key={c._id} className="border rounded">
              <div className="p-3 flex justify-between items-center cursor-pointer" onClick={() => toggleExpand(c._id)}>
                  <div className="flex items-center gap-3">
                  <div className="w-7 h-7 flex items-center justify-center text-gray-600">
                    <CenterIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-semibold">{c.name}</div>
                    <div className="text-sm text-gray-600">{c.address}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={(e) => { e.stopPropagation(); openEdit(c); }} className="text-sm btn bg-blue-600 text-white px-2 py-1 rounded">Edit</button>
                  <div className={`transform transition-transform ${isOpen ? 'rotate-180' : ''}`}>
                    <MdKeyboardArrowDown className="w-5 h-5 text-gray-500" />
                  </div>
                </div>
              </div>

              <div className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-[800px] opacity-100' : 'max-h-0 opacity-0'} border-t`}>
                <div className="p-3">
                  <div className="font-medium">Doctors</div>
                  <div className="mt-2 space-y-2">
                    {(c.doctors || []).map(d => (
                      <div key={d._id || d.name} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 flex items-center justify-center text-gray-600"><DoctorIcon className="w-4 h-4" /></div>
                          <div>{d.name} • Rs {d.visitAmt}</div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => { setDoctorEditing({ centerId: c._id, doctorId: d._id }); setDoctorModalForm({ name: d.name, visitAmt: d.visitAmt || 0 }); setDoctorModalOpen(true); }}
                            disabled={doctorModalOpen && doctorEditing.doctorId === d._id}
                            className={`text-xs btn px-2 py-1 rounded ${doctorModalOpen && doctorEditing.doctorId === d._id ? 'bg-gray-400 text-white cursor-not-allowed opacity-90' : 'bg-blue-600 text-white'}`}>
                            {doctorModalOpen && doctorEditing.doctorId === d._id ? (saveDoctorLoading ? 'Saving' : 'Editing') : 'Edit'}
                          </button>
                          <button
                            onClick={() => askDeleteDoctor(c._id, d._id, d.name)}
                            className={`text-xs btn px-2 py-1 rounded ${toDelete && toDelete.doctorId === d._id ? 'bg-gray-400 text-white' : 'bg-red-600 text-white'}`}>
                            {deleteDoctorLoading && toDelete && toDelete.doctorId === d._id ? 'Deleting' : 'Delete'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex gap-2">
                    <input placeholder="Doctor name" value={newDoctor.name} onChange={e => setNewDoctor(s => ({...s, name: e.target.value}))} className="border rounded px-2 py-1" />
                    <input placeholder="Visit Amt" value={newDoctor.visitAmt} onChange={e => setNewDoctor(s => ({...s, visitAmt: Number(e.target.value||0)}))} className="border rounded px-2 py-1 w-28" />
                    <button
                      onClick={() => handleAddDoctor(c._id)}
                      disabled={addingDoctorLoading}
                      className={`btn px-3 ${addingDoctorLoading ? 'bg-gray-400 cursor-not-allowed opacity-90 text-white' : 'bg-gray-200'}`}>
                      {addingDoctorLoading ? 'Adding' : 'Add'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit modal */}
      <CreateCenterModal
        open={modalOpen}
        initialData={modalForm}
        originalData={originalModalData}
        onChange={setModalForm}
        onClose={() => { setModalOpen(false); setEditing(null); setModalForm({ name: '', address: '', doctors: [] }); setOriginalModalData({}); }}
          onSave={save}
          loading={savingCenter}
        editing={!!editing}
        confirmOnClose={true}
      />

      {/* Doctor edit modal */}
      <CreateItemModal
        open={doctorModalOpen}
        title="Doctor"
        initialData={doctorModalForm}
        fields={[{ key: 'name', placeholder: 'Doctor name' }, { key: 'visitAmt', placeholder: 'Visit Amount', type: 'number' }]}
        onChange={setDoctorModalForm}
        onClose={() => { setDoctorModalOpen(false); setDoctorEditing({ centerId: null, doctorId: null }); setDoctorModalForm({ name: '', visitAmt: 0 }); }}
        onSave={saveDoctor}
        loading={saveDoctorLoading}
        editing={true}
      />
      <ConfirmModal open={confirmOpen} title="Delete Doctor" message={toDelete ? `Delete ${toDelete.name || 'this doctor'}?` : 'Delete this doctor?'} onConfirm={confirmDeleteDoctor} onCancel={() => setConfirmOpen(false)} confirmLoading={deleteDoctorLoading} />
      </main>
    </div>
  );
}
