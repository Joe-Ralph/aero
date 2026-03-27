import React from 'react';

interface PermissionModalProps {
  onGrant: () => void;
  onCancel: () => void;
}

export function PermissionModal({ onGrant, onCancel }: PermissionModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-2xl p-6 max-w-sm w-full border border-slate-700">
        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-purple-500/20 flex items-center justify-center">
            <svg className="w-8 h-8 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Microphone Access</h3>
          <p className="text-slate-400 text-sm">
            To receive files via sound waves, we need access to your microphone. 
            The audio is processed entirely in your browser - nothing is sent to any server.
          </p>
        </div>

        <div className="flex gap-4">
          <button
            onClick={onCancel}
            className="flex-1 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onGrant}
            className="flex-1 py-3 bg-purple-500 hover:bg-purple-400 text-white rounded-xl transition-colors"
          >
            Allow Microphone
          </button>
        </div>
      </div>
    </div>
  );
}
