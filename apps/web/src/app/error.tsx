'use client';

import { useEffect } from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Frontend Boundary Caught Error:', error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-sm border border-red-100 text-center">
        <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertTriangle size={32} />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">System Interruption</h2>
        <p className="text-gray-600 text-sm mb-8 leading-relaxed">
          The workspace encountered an unexpected error. Verify your internet connection and reload the module.
        </p>
        <button
          onClick={() => reset()}
          className="w-full bg-[#071321] text-white font-semibold py-3 rounded-xl hover:bg-slate-800 transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <RefreshCcw size={18} />
          Reload Module
        </button>
      </div>
    </div>
  );
}