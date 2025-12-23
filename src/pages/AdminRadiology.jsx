import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchRadiologyTests, createRadiologyTest, updateRadiologyTest, deleteRadiologyTest } from '../api';
import ConfirmModal from '../components/ConfirmModal';
import CreateItemModal from '../components/CreateItemModal';
import { RadiologyIcon } from '../components/Icons';
import LoadingScreen from '../components/LoadingScreen';
import { useToast } from '../contexts/ToastContext';

export default function AdminRadiology(){
  const { show } = useToast();
  const onlyDigits = (s) => String(s || '').replace(/\D/g, '');
  const isValidPhone = (s) => onlyDigits(s).length >= 10;
  const validatePhoneOrToast = (label, s) => {
    if (!s) return true;
    if (!isValidPhone(s)) { show(`${label} must have at least 10 digits`, { type: 'error' }); return false; }
    return true;
  };
  const [tests, setTests] = useState([]);
  const [savingTest, setSavingTest] = useState(false);
  const [deletingTest, setDeletingTest] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalForm, setModalForm] = useState({ name: '', price: 0, lab: '', labPhone: '' });
  const [originalModalData, setOriginalModalData] = useState({});

  async function load(){ setLoading(true); try{ const d = await fetchRadiologyTests(); setTests(d||[]); }catch(e){ console.error(e); show('Failed', { type: 'error' }); } finally{ setLoading(false);} }
  useEffect(()=>{ load(); },[]);

  async function save(){
    if (savingTest) return;
    setSavingTest(true);
    try{
      if(!modalForm.name) { show('Name required', { type: 'error' }); return; }
      if (modalForm.labPhone && !validatePhoneOrToast('Lab phone', modalForm.labPhone)) { setSavingTest(false); return; }
      const payload = { name: modalForm.name, price: Number(modalForm.price||0), lab: modalForm.lab, labPhone: modalForm.labPhone };
      if(editing) await updateRadiologyTest(editing, payload); else await createRadiologyTest(payload);
      await load(); setEditing(null); setModalForm({ name: '', price: 0, lab: '', labPhone: '' }); setModalOpen(false);
    }catch(e){ console.error(e); show('Failed', { type: 'error' }); }
    finally { setSavingTest(false); }
  }

  // modal-driven delete
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toDeleteId, setToDeleteId] = useState(null);
  const [toDeleteName, setToDeleteName] = useState('');
  function askDelete(id, name) { setToDeleteId(id); setToDeleteName(name || 'this test'); setConfirmOpen(true); }
  async function confirmDelete() {
    if (deletingTest) return;
    setDeletingTest(true);
    try { await deleteRadiologyTest(toDeleteId); setConfirmOpen(false); setToDeleteId(null); await load(); } catch(e){ console.error(e); show('Failed', { type: 'error' }); }
    finally { setDeletingTest(false); }
  }

  return (
    <div>
      <header className="bg-blue-600 text-white px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
            <RadiologyIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Radiology Tests</h1>
            <div className="text-sm opacity-90">Manage radiology tests and labs</div>
          </div>
        </div>
        <div>
          <button onClick={() => { setEditing(null); setModalForm({ name: '', price: 0, lab: '', labPhone: '' }); setOriginalModalData({}); setModalOpen(true); }} className="btn bg-white text-blue-600 mr-3">New Test</button>
          <Link to="/admin" className="btn bg-white text-blue-600 mr-3">Admin Panel</Link>
          <Link to="/" className="btn bg-white text-blue-600">Dashboard</Link>
        </div>
      </header>

      <main className="p-4">
  {loading ? <LoadingScreen message="Loading radiology tests…" /> : (
        <div className="overflow-x-auto">
          <table className="min-w-full table-auto border-collapse">
            <thead>
              <tr className="text-left bg-gray-50">
                  <th className="px-3 py-2">Test</th>
                  <th className="px-3 py-2">Price</th>
                  <th className="px-3 py-2">Lab</th>
                  <th className="px-3 py-2">Phone</th>
                  <th className="px-3 py-2"><span className="sr-only">Actions</span></th>
                </tr>
            </thead>
            <tbody>
              {tests.map(t => (
                <tr key={t._id} className="border-t">
                  <td className="px-3 py-2 font-normal">
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 flex items-center justify-center text-gray-600">
                        <RadiologyIcon className="w-4 h-4" />
                      </div>
                      <div>{t.name}</div>
                    </div>
                  </td>
                  <td className="px-3 py-2 font-normal">Rs {t.price}</td>
                  <td className="px-3 py-2 font-normal">{t.lab || '-'}</td>
                  <td className="px-3 py-2 font-normal">{t.labPhone || '-'}</td>
                  <td className="px-3 py-2">
                    <div className="flex gap-2 justify-end">
                      <button onClick={()=>{ setEditing(t._id); setModalForm({ name: t.name, price: t.price||0, lab: t.lab||'', labPhone: t.labPhone||'' }); setOriginalModalData({ name: t.name, price: t.price||0, lab: t.lab||'', labPhone: t.labPhone||'' }); setModalOpen(true); }} className="text-sm btn bg-blue-600 text-white px-2 py-1 rounded">Edit</button>
                      <button onClick={()=>askDelete(t._id, t.name)} className="text-sm btn bg-red-600 text-white px-2 py-1 rounded">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <CreateItemModal
        open={modalOpen}
        title="Radiology Test"
        initialData={modalForm}
        originalData={originalModalData}
        fields={[{ key: 'name', placeholder: 'Name' }, { key: 'price', placeholder: 'Price', type: 'number' }, { key: 'lab', placeholder: 'Lab' }, { key: 'labPhone', placeholder: 'Lab Phone' }]}
        onChange={setModalForm}
        onClose={() => { setModalOpen(false); setEditing(null); setModalForm({ name: '', price: 0, lab: '', labPhone: '' }); setOriginalModalData({}); }}
        onSave={save}
        loading={savingTest}
        editing={!!editing}
        confirmOnClose={true}
      />
      <ConfirmModal open={confirmOpen} title="Delete Radiology Test" message={`Delete ${toDeleteName}?`} onConfirm={confirmDelete} onCancel={() => setConfirmOpen(false)} confirmLoading={deletingTest} />
      </main>
    </div>
  );
}
