import React, { useState } from 'react';
import { FileText, Loader2, Paperclip, Trash2, Upload } from 'lucide-react';
import { uploadService } from '../../services/uploadService';

export function FileUpload({ files = [], onChange, label = 'Supporting Photos & Documents' }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;
    setError('');
    setUploading(true);
    try {
      const uploaded = [];
      for (const file of selected) {
        const res = await uploadService.uploadFile(file);
        uploaded.push(res.data);
      }
      onChange([...files, ...uploaded]);
    } catch (err) {
      setError(err?.message || 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleRemove = (id) => {
    onChange(files.filter((f) => f.id !== id));
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-ink-primary">{label}</label>
      <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-primary/35 bg-background/60 px-4 py-5 cursor-pointer hover:bg-secondary/25 transition-colors">
        {uploading ? (
          <Loader2 className="h-5 w-5 animate-spin text-primary mb-1" />
        ) : (
          <Upload className="h-5 w-5 text-primary mb-1" />
        )}
        <span className="text-xs font-medium text-ink-primary">
          {uploading ? 'Validating & staging file...' : 'Click to attach JPG, PNG, WEBP or PDF (max 5 MB)'}
        </span>
        <span className="text-[11px] text-ink-secondary mt-0.5">
          Client preview in Mock Mode; routes to cloud storage endpoint in API Mode
        </span>
        <input
          type="file"
          className="hidden"
          accept=".jpg,.jpeg,.png,.webp,.pdf"
          multiple
          onChange={handleFileChange}
          disabled={uploading}
        />
      </label>

      {error && <p className="text-xs text-status-danger">{error}</p>}

      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((file) => (
            <li
              key={file.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                {file.previewUrl ? (
                  <img
                    src={file.previewUrl}
                    alt={file.name}
                    className="h-7 w-7 rounded object-cover border border-border shrink-0"
                  />
                ) : file.type === 'application/pdf' ? (
                  <FileText className="h-4 w-4 text-status-info shrink-0" />
                ) : (
                  <Paperclip className="h-4 w-4 text-ink-secondary shrink-0" />
                )}
                <span className="truncate font-medium text-ink-primary">{file.name}</span>
                <span className="text-ink-secondary shrink-0">({file.sizeKb} KB)</span>
              </div>
              <button
                type="button"
                onClick={() => handleRemove(file.id)}
                className="text-ink-secondary hover:text-status-danger p-1"
                aria-label={`Remove ${file.name}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
