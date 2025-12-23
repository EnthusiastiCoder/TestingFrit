import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchReferrers, createReferrer, updateReferrer, deleteReferrer } from '../api';
import ConfirmModal from '../components/ConfirmModal';
import CreateItemModal from '../components/CreateItemModal';
import { ReferrerIcon } from '../components/Icons';
import LoadingScreen from '../components/LoadingScreen';
import { useToast } from '../contexts/ToastContext';

export default function AdminReferrers(){
  const { show } = useToast();
  const onlyDigits = (s) => String(s || '').replace(/\D/g, '');
  const isValidPhone = (s) => onlyDigits(s).length >= 10;
  const validatePhoneOrToast = (label, s) => {
    if (!s) return true;
    if (!isValidPhone(s)) { show(`${label} must have at least 10 digits`, { type: 'error' }); return false; }
    return true;
  };
  const [list, setList] = useState([]);
  const [savingReferrer, setSavingReferrer] = useState(false);
  const [deletingReferrer, setDeletingReferrer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalForm, setModalForm] = useState({ name: '', phone: '' });
  const [originalModalData, setOriginalModalData] = useState({});

  async function load(){
    setLoading(true);
    try{ const data = await fetchReferrers(); setList(data || []); }catch(e){ console.error(e); show('Failed', { type: 'error' }); } finally{ setLoading(false); }
  }
  useEffect(()=>{ load(); },[]);

  async function save(){
    if (savingReferrer) return;
    setSavingReferrer(true);
    try{
      if (!modalForm.name) { show('Name required', { type: 'error' }); return; }
      if (modalForm.phone && !validatePhoneOrToast('Phone', modalForm.phone)) { setSavingReferrer(false); return; }
      if (editing) await updateReferrer(editing, { name: modalForm.name, phone: modalForm.phone });
      else await createReferrer({ name: modalForm.name, phone: modalForm.phone });
      await load(); setEditing(null); setModalForm({ name: '', phone: '' }); setModalOpen(false);
    }catch(e){ console.error(e); show('Failed', { type: 'error' }); }
    finally { setSavingReferrer(false); }
  }

  // modal-driven delete
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toDeleteId, setToDeleteId] = useState(null);
  const [toDeleteName, setToDeleteName] = useState('');
  function askDelete(id, name) {
    setToDeleteId(id);
    setToDeleteName(name || 'this referrer');
    setConfirmOpen(true);
  }
  async function confirmDelete() {
    if (deletingReferrer) return;
    setDeletingReferrer(true);
    try {
      await deleteReferrer(toDeleteId);
      setConfirmOpen(false);
      setToDeleteId(null);
      await load();
    } catch (e) {
      console.error(e);
      show('Failed', { type: 'error' });
    } finally { setDeletingReferrer(false); }
  }

  return (
    <div>
      <header className="bg-blue-600 text-white px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
            <ReferrerIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Referrers</h1>
            <div className="text-sm opacity-90">Manage referrers used for autofill</div>
          </div>
        </div>
        <div>
          <button onClick={() => { setEditing(null); setModalForm({ name: '', phone: '' }); setOriginalModalData({}); setModalOpen(true); }} className="btn bg-white text-blue-600 mr-3">New Referrer</button>
          <Link to="/admin" className="btn bg-white text-blue-600 mr-3">Admin Panel</Link>
          <Link to="/" className="btn bg-white text-blue-600">Dashboard</Link>
        </div>
      </header>

      <main className="p-4">
  {loading ? <LoadingScreen message="Loading referrers…" /> : (
        <div className="space-y-2">
          {list.map(r => (
            <div key={r._id} className="flex items-center justify-between border rounded p-2">
              <div className="flex items-center gap-3">
                  <div className="w-6 h-6 flex items-center justify-center text-gray-600">
                  <ReferrerIcon className="w-4 h-4" />
                </div>
                <div>{r.name} {r.phone && <span className="text-sm text-gray-600">• {r.phone}</span>}</div>
              </div>
                <div className="flex gap-2">
                <button onClick={() => { setEditing(r._id); setModalForm({ name: r.name, phone: r.phone||'' }); setOriginalModalData({ name: r.name, phone: r.phone||'' }); setModalOpen(true); }} className="text-sm btn bg-blue-600 text-white px-2 py-1 rounded">Edit</button>
                <button onClick={() => askDelete(r._id, r.name)} className="text-sm btn bg-red-600 text-white px-2 py-1 rounded">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <CreateItemModal
        open={modalOpen}
        title="Referrer"
        initialData={modalForm}
        originalData={originalModalData}
        fields={[{ key: 'name', placeholder: 'Name' }, { key: 'phone', placeholder: 'Phone' }]}
        onChange={setModalForm}
        onClose={() => { setModalOpen(false); setEditing(null); setModalForm({ name: '', phone: '' }); setOriginalModalData({}); }}
        onSave={save}
        loading={savingReferrer}
        editing={!!editing}
        confirmOnClose={true}
      />
      <ConfirmModal open={confirmOpen} title="Delete Referrer" message={`Delete ${toDeleteName}?`} onConfirm={confirmDelete} onCancel={() => setConfirmOpen(false)} confirmLoading={deletingReferrer} />
      </main>
    </div>
  );
}
