import React, { useEffect, useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { fetchReceptionists, createReceptionist, updateReceptionist, deleteReceptionist, fetchCenters } from '../api';
import { AuthContext } from '../contexts/AuthContext';
import ConfirmModal from '../components/ConfirmModal';
import { ReceptionistIcon } from '../components/Icons';
import LoadingScreen from '../components/LoadingScreen';
import { useToast } from '../contexts/ToastContext';

export default function AdminReceptionists(){
  const { show } = useToast();
  const { user } = useContext(AuthContext);
  const currentUserId = user ? String(user.id || user._id || '') : '';
  const [list, setList] = useState([]);
  const [centers, setCenters] = useState([]);
  const [savingReceptionist, setSavingReceptionist] = useState(false);
  const [deletingReceptionist, setDeletingReceptionist] = useState(false);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalForm, setModalForm] = useState({ name: '', username: '', center: '' });
  const [editing, setEditing] = useState(null);
  const [originalModalData, setOriginalModalData] = useState({});
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);

  async function load(){
    setLoading(true);
    try{
      const [r, c] = await Promise.all([fetchReceptionists(), fetchCenters()]);
      setList(r || []);
      setCenters(c || []);
    }catch(e){ console.error(e); show('Failed to load', { type: 'error' }); }
    finally{ setLoading(false); }
  }

  useEffect(()=>{ load(); },[]);

  async function save(){
    if (savingReceptionist) return;
    setSavingReceptionist(true);
    try{
      if(!modalForm.name) { show('Name required', { type: 'error' }); return; }
      if(!modalForm.username) { show('Username required', { type: 'error' }); return; }
      if(!modalForm.center) { show('Center required', { type: 'error' }); return; }
      if (editing) {
        await updateReceptionist(editing, { name: modalForm.name, username: modalForm.username, center: modalForm.center });
      } else {
        await createReceptionist({ name: modalForm.name, username: modalForm.username, center: modalForm.center });
      }
      setModalForm({ name: '', username: '' });
      setEditing(null);
      setModalOpen(false);
      await load();
    }catch(e){
      console.error(e);
      const msg = e?.response?.data?.message;
      if (e?.response?.status === 403 && msg) { show(msg, { type: 'error' }); return; }
      show('Failed', { type: 'error' });
    } finally { setSavingReceptionist(false); }
  }

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toDeleteId, setToDeleteId] = useState(null);
  const [toDeleteName, setToDeleteName] = useState('');
  function askDelete(id, name){ setToDeleteId(id); setToDeleteName(name||'this receptionist'); setConfirmOpen(true); }
  async function confirmDelete(){
    if (deletingReceptionist) return;
    setDeletingReceptionist(true);
    try{ await deleteReceptionist(toDeleteId); setConfirmOpen(false); setToDeleteId(null); await load(); }catch(e){ console.error(e); show('Failed', { type: 'error' }); } finally { setDeletingReceptionist(false); } }

  return (
    <div>
      <header className="bg-blue-600 text-white px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
            <ReceptionistIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Receptionists</h1>
            <div className="text-sm opacity-90">Manage receptionists and their center assignment</div>
          </div>
        </div>
        <div>
          <button onClick={() => { setModalForm({ name: '', username: '', center: '' }); setOriginalModalData({}); setEditing(null); setModalOpen(true); }} className="btn bg-white text-blue-600 mr-3">New Receptionist</button>
          <Link to="/admin" className="btn bg-white text-blue-600 mr-3">Admin Panel</Link>
          <Link to="/" className="btn bg-white text-blue-600">Dashboard</Link>
        </div>
      </header>

      <main className="p-4">
  {loading ? <LoadingScreen message="Loading receptionists…" /> : (
          <div className="space-y-2">
            {list.map(r => (
              <div key={r._id} className="flex items-center justify-between border rounded p-2">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 flex items-center justify-center text-gray-600">
                    <ReceptionistIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-medium">{r.name}</div>
                    <div className="text-sm text-gray-600">{r.username} {r.center && <span>• {r.center.name}</span>}</div>
                  </div>
                </div>
                    <div className="flex gap-2">
                      <button onClick={() => { setEditing(r._id); setModalForm({ name: r.name, username: r.username, center: r.center?._id || '' }); setOriginalModalData({ name: r.name, username: r.username, center: r.center?._id || '' }); setModalOpen(true); }} className="text-sm btn bg-blue-600 text-white px-2 py-1 rounded">Edit</button>
                      <button
                        onClick={String(r._id) === currentUserId ? undefined : () => askDelete(r._id, r.name)}
                        disabled={String(r._id) === currentUserId}
                        className={`text-sm btn px-2 py-1 rounded ${String(r._id) === currentUserId ? 'bg-gray-400 text-white cursor-not-allowed opacity-80' : 'bg-red-600 text-white'}`}
                        title={String(r._id) === currentUserId ? 'You cannot delete your own account' : `Delete ${r.name}`}
                      >
                        Delete
                      </button>
                    </div>
              </div>
            ))}
          </div>
        )}

        {/* simple modal for receptionist create */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black opacity-30" onClick={() => {
              // attempt close with confirmation when dirty
              try {
                if (JSON.stringify(originalModalData || {}) !== JSON.stringify(modalForm || {})) setConfirmCloseOpen(true);
                else { setModalOpen(false); setEditing(null); setModalForm({ name: '', username: '', center: '' }); }
              } catch (e) { setModalOpen(false); setEditing(null); setModalForm({ name: '', username: '', center: '' }); }
            }}></div>
            <div className="bg-white rounded shadow-lg z-10 max-w-md w-full p-4">
              <div className="mb-3"><h3 className="text-lg font-semibold">{editing ? 'Edit Receptionist' : 'Create Receptionist'}</h3></div>
                  <div className="grid gap-3">
                    <input placeholder="Name" value={modalForm.name || ''} onChange={e => setModalForm(prev=>({...prev, name: e.target.value}))} className="border rounded px-3 py-2" />
                    <input placeholder="Username (login)" value={modalForm.username || ''} onChange={e => setModalForm(prev=>({...prev, username: e.target.value}))} className="border rounded px-3 py-2" />
                    <select value={modalForm.center || ''} onChange={e => setModalForm(prev=>({...prev, center: e.target.value}))} className="border rounded px-3 py-2">
                      <option value="" disabled>-- choose center --</option>
                      {centers.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                    </select>
                  </div>
              <div className="flex justify-end gap-2 mt-4">
                <button onClick={() => {
                  try {
                    if (JSON.stringify(originalModalData || {}) !== JSON.stringify(modalForm || {})) setConfirmCloseOpen(true);
                    else { setModalOpen(false); setEditing(null); setModalForm({ name: '', username: '', center: '' }); }
                  } catch (e) { setModalOpen(false); setEditing(null); setModalForm({ name: '', username: '', center: '' }); }
                }} className="btn bg-gray-200 px-3 py-1 rounded">Cancel</button>
                <button
                  onClick={save}
                  disabled={savingReceptionist}
                  className={`btn px-3 py-1 rounded ${savingReceptionist ? 'bg-gray-400 text-white cursor-not-allowed opacity-90' : 'bg-blue-600 text-white'}`}>
                  {savingReceptionist ? (editing ? 'Saving' : 'Creating') : (editing ? 'Save' : 'Create')}
                </button>
              </div>
            </div>
          </div>
        )}

  <ConfirmModal open={confirmOpen} title="Delete Receptionist" message={`Delete ${toDeleteName}?`} onConfirm={confirmDelete} onCancel={() => setConfirmOpen(false)} confirmLoading={deletingReceptionist} />
        <ConfirmModal open={confirmCloseOpen} title="Discard changes?" message="You have unsaved changes. Discard them?" onConfirm={() => { setConfirmCloseOpen(false); setModalOpen(false); setEditing(null); setModalForm({ name: '', username: '', center: '' }); setOriginalModalData({}); }} onCancel={() => setConfirmCloseOpen(false)} />
      </main>
    </div>
  );
}
