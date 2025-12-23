import React, { useState } from 'react';
import ConfirmModal from './ConfirmModal';

export default function CreateItemModal({ open, title = 'Create', initialData = {}, originalData = {}, fields = [], onChange, onClose, onSave, editing = false, confirmOnClose = false, loading = false }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  if (!open) return null;

  const handleChange = (key) => (e) => {
    const val = e.target.value;
    onChange(prev => ({ ...prev, [key]: val }));
  };

  const isDirty = () => {
    try {
      return JSON.stringify(originalData || {}) !== JSON.stringify(initialData || {});
    } catch (e) { return false; }
  };

  const attemptClose = () => {
    if (confirmOnClose && isDirty()) setConfirmOpen(true);
    else onClose();
  };

  const confirmDiscard = () => { setConfirmOpen(false); onClose(); };

  return (
    <>
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black opacity-30" onClick={attemptClose}></div>
      <div className="bg-white rounded shadow-lg z-10 max-w-lg w-full p-4">
        <div className="mb-3">
          <h3 className="text-lg font-semibold">{editing ? `Edit ${title}` : `Create ${title}`}</h3>
        </div>

        <div className="grid gap-3">
          {fields.map(f => (
            <input
              key={f.key}
              placeholder={f.placeholder}
              type={f.type || 'text'}
              value={initialData[f.key] || ''}
              onChange={handleChange(f.key)}
              className="border rounded px-2 py-2 w-full"
            />
          ))}
        </div>

        <div className="flex justify-end gap-2 mt-4">
          <button onClick={attemptClose} className="btn bg-gray-200 px-3 py-1 rounded">Cancel</button>
          <button
            onClick={onSave}
            disabled={loading}
            className={`btn px-3 py-1 rounded ${loading ? 'bg-gray-400 text-white cursor-not-allowed opacity-90' : 'bg-blue-600 text-white'}`}>
            {loading ? (editing ? 'Saving' : 'Creating') : (editing ? 'Save' : 'Create')}
          </button>
        </div>
      </div>
    </div>
    <ConfirmModal open={confirmOpen} title="Discard changes?" message="You have unsaved changes. Discard them?" onConfirm={confirmDiscard} onCancel={() => setConfirmOpen(false)} />
    </>
  );
}
