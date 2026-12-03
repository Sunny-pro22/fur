$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Path "src\components" -Force | Out-Null

function Write-Clean($path, $content) {
  $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText((Join-Path (Get-Location) $path), $content, $utf8NoBom)
  Write-Host ("  OK  {0}" -f $path) -ForegroundColor Green
}

# ---------- src/components/ImageUploader.jsx ----------
Write-Clean "src\components\ImageUploader.jsx" @'
import React, { useRef, useState } from 'react';
import { supabase } from '../lib/supabase.js';

export default function ImageUploader({ value, onChange, bucket = 'product-images' }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const path = Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
      const { error: upErr } = await supabase.storage
        .from(bucket)
        .upload(path, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type,
        });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      onChange(data.publicUrl);
    } catch (err) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="img-up">
      {value ? (
        <img className="img-up__preview" src={value} alt="preview" />
      ) : (
        <div className="img-up__placeholder">No image</div>
      )}
      <div className="img-up__controls">
        <label className={'btn btn--ghost ' + (uploading ? 'is-disabled' : '')}>
          {uploading ? 'Uploading...' : value ? 'Replace image' : 'Upload image'}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            hidden
            disabled={uploading}
          />
        </label>
        <div className="img-up__or">or paste a URL</div>
        <input
          type="url"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://..."
          className="img-up__url"
        />
      </div>
      {error && <p className="img-up__error">{error}</p>}
    </div>
  );
}
'@

# Clear Vite cache
if (Test-Path "node_modules\.vite") {
  Remove-Item -Recurse -Force "node_modules\.vite"
  Write-Host "  OK  Cleared Vite cache" -ForegroundColor Green
}

Write-Host ""
Write-Host "Done. Next:" -ForegroundColor Yellow
Write-Host "  1. Stop dev server (Ctrl+C if running)"
Write-Host "  2. npm run dev"
Write-Host "  3. Hard refresh browser: Ctrl+Shift+R"