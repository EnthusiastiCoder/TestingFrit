import React from 'react';
import { MdAutorenew } from 'react-icons/md';

export default function LoadingScreen({ message = 'Loading appointments…' }) {
  return (
    <div className="flex items-center justify-center w-full py-20">
      <div className="flex flex-col items-center gap-4">
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
          <MdAutorenew className="w-12 h-12 text-white animate-spin" aria-hidden="true" />
        </div>

        <div className="text-center">
          <div className="text-lg font-medium text-gray-700">{message}</div>
          <div className="text-sm text-gray-500">Fetching latest data may take a moment.</div>
        </div>
      </div>
    </div>
  );
}
