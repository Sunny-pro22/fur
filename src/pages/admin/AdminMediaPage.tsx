import React, { useEffect, useState } from 'react';
import { Check, Copy, RefreshCw, Trash2, Upload } from 'lucide-react';
import {
  deleteMediaAsset,
  fetchMediaAssets,
  getMediaUsage,
  replaceMediaAsset,
  updateMediaAssetMeta,
  uploadMediaAsset,
} from '../../lib/api';
import { formatBytes } from '../../utils/format';
import type { MediaAsset } from '../../types/database';
import PageMeta from '../../components/PageMeta';

const CATEGORIES = ['all', 'products', 'rooms', 'projects', 'reviews', 'homepage', 'general'];

export default function AdminMediaPage() {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [uploadCategory, setUploadCategory] = useState('products');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchMediaAssets(categoryFilter);
      setAssets(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Media Library.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryFilter]);

  const handleMultiUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploading(true);
    setError(null);
    setMsg(null);
    try {
      for (const f of files) {
        await uploadMediaAsset(f, { category: uploadCategory });
      }
      setMsg(`Uploaded and optimized ${files.length} image${files.length === 1 ? '' : 's'}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAltChange = async (id: string, altText: string) => {
    try {
      await updateMediaAssetMeta(id, { alt_text: altText });
      setAssets((prev) => prev.map((a) => (a.id === id ? { ...a, alt_text: altText } : a)));
      setMsg('Updated alt text.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update alt text.');
    }
  };

  const handleReplace = async (asset: MediaAsset, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setMsg(null);
    try {
      await replaceMediaAsset(asset, file);
      setMsg(`Replaced "${asset.file_name}" and updated all references.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Replace failed.');
    } finally {
      e.target.value = '';
    }
  };

  const handleDelete = async (asset: MediaAsset) => {
    setError(null);
    try {
      const usedIn = await getMediaUsage(asset.public_url);
      if (usedIn.length > 0) {
        const proceed = window.confirm(
          `This image is currently referenced in:\n- ${usedIn.join('\n- ')}\n\nDelete it anyway?`
        );
        if (!proceed) return;
      } else if (!window.confirm(`Delete "${asset.file_name}" permanently?`)) {
        return;
      }

      await deleteMediaAsset(asset);
      setMsg(`Deleted "${asset.file_name}".`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const copyUrl = async (asset: MediaAsset) => {
    try {
      await navigator.clipboard.writeText(asset.public_url);
      setCopiedId(asset.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div>
      <PageMeta title="Media Library — KJL Admin" />

      <div className="admin-page-head">
        <div>
          <h1>Central Media Library</h1>
          <p>
            Automatically optimize photographs for fast web delivery, edit alt text, replace images
            site-wide, or remove unused files.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <select
            className="select"
            style={{ width: 'auto' }}
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value)}
            aria-label="Upload folder category"
          >
            {CATEGORIES.filter((c) => c !== 'all').map((c) => (
              <option key={c} value={c}>
                Folder: {c}
              </option>
            ))}
          </select>

          <label className="btn btn--walnut">
            <Upload size={16} />
            <span>{uploading ? 'Optimizing & Uploading…' : 'Upload Photos'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              hidden
              onChange={handleMultiUpload}
              disabled={uploading}
            />
          </label>
        </div>
      </div>

      <div className="filter-pills">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            className={`pill ${categoryFilter === c ? 'is-active' : ''}`}
            onClick={() => setCategoryFilter(c)}
            style={{ textTransform: 'capitalize' }}
          >
            {c}
          </button>
        ))}
      </div>

      {msg && (
        <div className="notice-banner notice-banner--success" style={{ marginBottom: 18 }}>
          {msg}
        </div>
      )}
      {error && (
        <div className="notice-banner notice-banner--error" style={{ marginBottom: 18 }}>
          {error}
        </div>
      )}

      {loading ? (
        <p>Loading uploaded media…</p>
      ) : assets.length === 0 ? (
        <div className="state-panel">
          <h3>No Images Uploaded Here Yet</h3>
          <p>
            Upload real workshop, furniture, room, or completed project photographs above. Images are
            automatically resized and compressed without visible quality loss.
          </p>
        </div>
      ) : (
        <div className="media-grid">
          {assets.map((asset) => (
            <div className="media-card" key={asset.id}>
              <div className="media-card__img">
                <img src={asset.public_url} alt={asset.alt_text || asset.file_name} loading="lazy" />
              </div>
              <div className="media-card__body">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge">{asset.category}</span>
                  <span className="field__hint">
                    {formatBytes(asset.file_size_bytes)}
                    {asset.width ? ` · ${asset.width}×${asset.height}` : ''}
                  </span>
                </div>

                <input
                  className="input"
                  style={{ padding: '7px 9px', fontSize: '0.8rem' }}
                  defaultValue={asset.alt_text || ''}
                  placeholder="Descriptive alt text…"
                  onBlur={(e) => {
                    if (e.target.value !== (asset.alt_text || '')) {
                      void handleAltChange(asset.id, e.target.value);
                    }
                  }}
                />

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={() => void copyUrl(asset)}
                  >
                    {copiedId === asset.id ? <Check size={13} /> : <Copy size={13} />}
                    <span>{copiedId === asset.id ? 'Copied' : 'URL'}</span>
                  </button>

                  <label className="btn btn--outline btn--sm">
                    <RefreshCw size={13} />
                    <span>Replace</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      hidden
                      onChange={(e) => void handleReplace(asset, e)}
                    />
                  </label>

                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    onClick={() => void handleDelete(asset)}
                    aria-label={`Delete ${asset.file_name}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
