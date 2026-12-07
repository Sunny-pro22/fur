import React, { useRef, useState } from 'react';
import { ImagePlus, Images } from 'lucide-react';
import { uploadMediaAsset } from '../../lib/api';
import { formatBytes } from '../../utils/format';
import MediaPickerModal from './MediaPickerModal';

interface MediaUploaderProps {
  value: string;
  onChange: (url: string) => void;
  category?: string;
  label?: string;
}

export default function MediaUploader({
  value,
  onChange,
  category = 'general',
  label,
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    setStatusMsg(null);
    try {
      const asset = await uploadMediaAsset(file, { category });
      onChange(asset.public_url);
      setStatusMsg(
        `Optimized & uploaded (${formatBytes(asset.file_size_bytes)}${
          asset.width ? ` · ${asset.width}×${asset.height}` : ''
        })`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="uploader-box">
      {label && <span className="field__label">{label}</span>}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
        {value ? (
          <img src={value} alt="Selected media preview" className="uploader-preview" />
        ) : (
          <div
            className="uploader-preview"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'var(--bg-linen)',
              color: 'var(--muted)',
              fontSize: '0.78rem',
            }}
          >
            No image
          </div>
        )}

        <div style={{ display: 'grid', gap: 8, flex: 1, minWidth: 220 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <label className="btn btn--walnut btn--sm">
              <ImagePlus size={14} />
              <span>{uploading ? 'Optimizing & uploading…' : value ? 'Upload New' : 'Upload Image'}</span>
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleFileChange}
                hidden
                disabled={uploading}
              />
            </label>
            <button
              type="button"
              className="btn btn--outline btn--sm"
              onClick={() => setPickerOpen(true)}
            >
              <Images size={14} /> Choose from Library
            </button>
          </div>

          <input
            type="text"
            className="input"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Or paste an image URL (/images/... or https://...)"
          />
        </div>
      </div>

      {statusMsg && <span className="field__hint" style={{ color: 'var(--success)' }}>{statusMsg}</span>}
      {error && <span className="field__hint" style={{ color: 'var(--danger)' }}>{error}</span>}

      <MediaPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(url) => onChange(url)}
      />
    </div>
  );
}
