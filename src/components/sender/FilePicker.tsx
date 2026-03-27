import React, { useCallback, useState } from 'react';

interface FilePickerProps {
  onFileSelect: (file: File) => void;
  disabled?: boolean;
}

export function FilePicker({ onFileSelect, disabled }: FilePickerProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = useCallback((file: File) => {
    if (!disabled) {
      onFileSelect(file);
    }
  }, [onFileSelect, disabled]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      className={`
        border-2 border-dashed rounded-2xl p-8 text-center transition-all
        ${isDragging 
          ? 'border-cyan-400 bg-cyan-400/10' 
          : 'border-slate-600 hover:border-slate-500'
        }
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
      `}
    >
      <input
        type="file"
        onChange={handleChange}
        disabled={disabled}
        className="hidden"
        id="file-input"
      />
      <label htmlFor="file-input" className={disabled ? 'cursor-not-allowed' : 'cursor-pointer'}>
        <div className="text-6xl mb-4">📁</div>
        <p className="text-white font-medium mb-2">
          {isDragging ? 'Drop file here' : 'Drag & drop or click to select'}
        </p>
        <p className="text-slate-400 text-sm">
          Any file type accepted
        </p>
      </label>
    </div>
  );
}
