import React from 'react';

export default function ConfirmModal({ open, title = 'Confirm', message, onConfirm, onCancel, confirmLoading = false, confirmLabel = 'Delete' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black opacity-30" onClick={onCancel}></div>
      <div className="bg-white rounded shadow-lg z-10 max-w-sm w-full p-4">
        <div className="mb-3">
          <h3 className="text-lg font-semibold">{title}</h3>
        </div>
        <div className="mb-4 text-sm text-gray-700">{message}</div>
        <div className="flex justify-end gap-2">
          <button onClick={onCancel} className="btn bg-gray-200 px-3 py-1 rounded">Cancel</button>
          <button
            onClick={onConfirm}
            disabled={confirmLoading}
            className={`btn px-3 py-1 rounded ${confirmLoading ? 'bg-gray-400 text-white cursor-not-allowed opacity-90' : 'bg-red-600 text-white'}`}>
            {confirmLoading ? (confirmLabel === 'Delete' ? 'Deleting' : confirmLabel) : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
