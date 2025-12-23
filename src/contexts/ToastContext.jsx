import React, { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

let idCounter = 1;

// position: 'top-center' | 'center' (defaults to 'top-center')
export function ToastProvider({ children, position = 'top-center' }) {
  const [toasts, setToasts] = useState([]);

  const show = useCallback((message, { type = 'info', duration = 4000 } = {}) => {
    const id = idCounter++;
    setToasts(t => [...t, { id, message, type }]);
    setTimeout(() => {
      setToasts(t => t.filter(x => x.id !== id));
    }, duration);
  }, []);

  const remove = useCallback((id) => setToasts(t => t.filter(x => x.id !== id)), []);

  // compute container classes based on requested position
  let containerClass = 'fixed z-50 space-y-2 pointer-events-none';
  if (position === 'center') {
    containerClass += ' inset-0 flex items-center justify-center';
  } else {
    // top-center
    containerClass += ' left-0 right-0 top-6 flex justify-center';
  }

  return (
    <ToastContext.Provider value={{ show, remove }}>
      {children}
      <div aria-live="polite" className={containerClass}>
        <div className="px-4">
          <div className="flex flex-col items-center">
            {toasts.map(t => (
              <div key={t.id} className={`inline-block max-w-[90vw] pointer-events-auto mb-2 px-4 py-2 rounded shadow-md text-white text-center transform transition-all duration-300 ${t.type === 'error' ? 'bg-red-600' : t.type === 'success' ? 'bg-green-600' : 'bg-gray-800'}`}>
                {t.message}
              </div>
            ))}
          </div>
        </div>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

export default ToastContext;
