import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchPathologyTests, createPathologyTest, updatePathologyTest, deletePathologyTest } from '../api';
import ConfirmModal from '../components/ConfirmModal';
import CreateItemModal from '../components/CreateItemModal';
import { PathologyIcon } from '../components/Icons';
import LoadingScreen from '../components/LoadingScreen';
import { useToast } from '../contexts/ToastContext';

export default function AdminPathology(){
  const { show } = useToast();
  const onlyDigits = (s) => String(s || '').replace(/\D/g, '');
  const isValidPhone = (s) => onlyDigits(s).length >= 10;
  const validatePhoneOrToast = (label, s) => {
    if (!s) return true;
    if (!isValidPhone(s)) { show(`${label} must have at least 10 digits`, { type: 'error' }); return false; }
    return true;
  };
  const [tests, setTests] = useState([]);
  const [savingPathology, setSavingPathology] = useState(false);
  const [deletingPathology, setDeletingPathology] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalForm, setModalForm] = useState({ name: '', internalPrice: 0, externalPrice: 0, vialRequirement: '', lab: '', labPhone: '' });
  const [originalModalData, setOriginalModalData] = useState({});

  async function load(){ setLoading(true); try{ const d = await fetchPathologyTests(); setTests(d||[]); }catch(e){ console.error(e); show('Failed', { type: 'error' }); } finally{ setLoading(false);} }
  useEffect(()=>{ load(); },[]);

  async function save(){
    if (savingPathology) return;
    setSavingPathology(true);
    try{
      if(!modalForm.name) { show('Name required', { type: 'error' }); return; }
      if (modalForm.labPhone && !validatePhoneOrToast('Lab phone', modalForm.labPhone)) { setSavingPathology(false); return; }
      const payload = {
        name: modalForm.name,
        internalPrice: Number(modalForm.internalPrice||0),
        externalPrice: Number(modalForm.externalPrice||0),
        vialRequirement: modalForm.vialRequirement,
        lab: modalForm.lab,
        labPhone: modalForm.labPhone
      };
      if(editing) await updatePathologyTest(editing, payload); else await createPathologyTest(payload);
      await load(); setEditing(null); setModalForm({ name: '', internalPrice: 0, externalPrice: 0, vialRequirement: '', lab: '', labPhone: '' }); setModalOpen(false);
    }catch(e){ console.error(e); show('Failed', { type: 'error' }); }
    finally { setSavingPathology(false); }
  }

  // modal-driven delete
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toDeleteId, setToDeleteId] = useState(null);
  const [toDeleteName, setToDeleteName] = useState('');
  function askDelete(id, name) { setToDeleteId(id); setToDeleteName(name || 'this test'); setConfirmOpen(true); }
  async function confirmDelete() {
    if (deletingPathology) return;
    setDeletingPathology(true);
    try{ await deletePathologyTest(toDeleteId); setConfirmOpen(false); setToDeleteId(null); await load(); }catch(e){ console.error(e); show('Failed', { type: 'error' }); }
    finally { setDeletingPathology(false); }
  }

  return (
    <div>
      <header className="bg-blue-600 text-white px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
            <PathologyIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Pathology Tests</h1>
            <div className="text-sm opacity-90">Manage pathology tests and vials</div>
          </div>
        </div>
        <div>
          <button onClick={() => { setEditing(null); setModalForm({ name: '', internalPrice: 0, externalPrice: 0, vialRequirement: '', lab: '', labPhone: '' }); setOriginalModalData({}); setModalOpen(true); }} className="btn bg-white text-blue-600 mr-3">New Test</button>
          <Link to="/admin" className="btn bg-white text-blue-600 mr-3">Admin Panel</Link>
          <Link to="/" className="btn bg-white text-blue-600">Dashboard</Link>
        </div>
      </header>

      <main className="p-4">
  {loading ? <LoadingScreen message="Loading pathology tests…" /> : (
        <div className="overflow-x-auto">
          <table className="min-w-full table-auto border-collapse">
            <thead>
              <tr className="text-left bg-gray-50">
                <th className="px-3 py-2">Test</th>
                <th className="px-3 py-2">Internal</th>
                <th className="px-3 py-2">External</th>
                <th className="px-3 py-2">Vial</th>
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
                        <PathologyIcon className="w-4 h-4" />
                      </div>
                      <div>{t.name}</div>
                    </div>
                  </td>
                  <td className="px-3 py-2 font-normal">Rs {t.internalPrice}</td>
                  <td className="px-3 py-2 font-normal">Rs {t.externalPrice}</td>
                  <td className="px-3 py-2 font-normal">{t.vialRequirement || '-'}</td>
                  <td className="px-3 py-2 font-normal">{t.lab || '-'}</td>
                  <td className="px-3 py-2 font-normal">{t.labPhone || '-'}</td>
                  <td className="px-3 py-2">
                    <div className="flex gap-2 justify-end">
                      <button onClick={()=>{ setEditing(t._id); setModalForm({ name: t.name, internalPrice: t.internalPrice||0, externalPrice: t.externalPrice||0, vialRequirement: t.vialRequirement||'', lab: t.lab||'', labPhone: t.labPhone||'' }); setOriginalModalData({ name: t.name, internalPrice: t.internalPrice||0, externalPrice: t.externalPrice||0, vialRequirement: t.vialRequirement||'', lab: t.lab||'', labPhone: t.labPhone||'' }); setModalOpen(true); }} className="text-sm btn bg-blue-600 text-white px-2 py-1 rounded">Edit</button>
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
        title="Pathology Test"
        initialData={modalForm}
        originalData={originalModalData}
        fields={[
          { key: 'name', placeholder: 'Name' },
          { key: 'internalPrice', placeholder: 'Internal Price', type: 'number' },
          { key: 'externalPrice', placeholder: 'External Price', type: 'number' },
          { key: 'vialRequirement', placeholder: 'Vial Requirement' },
          { key: 'lab', placeholder: 'Lab' },
          { key: 'labPhone', placeholder: 'Lab Phone' }
        ]}
        onChange={setModalForm}
        onClose={() => { setModalOpen(false); setEditing(null); setModalForm({ name: '', internalPrice: 0, externalPrice: 0, vialRequirement: '', lab: '', labPhone: '' }); setOriginalModalData({}); }}
        onSave={save}
        loading={savingPathology}
        editing={!!editing}
        confirmOnClose={true}
      />
      <ConfirmModal open={confirmOpen} title="Delete Pathology Test" message={`Delete ${toDeleteName}?`} onConfirm={confirmDelete} onCancel={() => setConfirmOpen(false)} confirmLoading={deletingPathology} />
      </main>
    </div>
  );
}
