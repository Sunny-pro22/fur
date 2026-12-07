import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { fetchMediaAssets } from '../../lib/api';
import { formatBytes } from '../../utils/format';
import type { MediaAsset } from '../../types/database';

interface MediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (url: string, asset: MediaAsset) => void;
}

export default function MediaPickerModal({ open, onClose, onSelect }: MediaPickerModalProps) {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    fetchMediaAssets(category)
      .then((rows) => setAssets(rows))
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Unable to load Media Library.')
      )
      .finally(() => setLoading(false));
  }, [open, category]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="modal-card"
        style={{ padding: 24 }}
        data-lenis-prevent
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <div>
            <h3 style={{ fontSize: '1.6rem' }}>Select from Media Library</h3>
            <p className="field__hint">Choose any uploaded photograph from your central library.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close library picker">
            <X size={20} />
          </button>
        </div>

        <div className="filter-pills" style={{ marginBottom: 16 }}>
          {['all', 'products', 'rooms', 'projects', 'reviews', 'homepage', 'general'].map((cat) => (
            <button
              key={cat}
              type="button"
              className={`pill ${category === cat ? 'is-active' : ''}`}
              onClick={() => setCategory(cat)}
              style={{ textTransform: 'capitalize' }}
            >
              {cat}
            </button>
          ))}
        </div>

        {error && <div className="notice-banner notice-banner--error">{error}</div>}

        {loading ? (
          <p style={{ padding: 24, color: 'var(--muted)' }}>Loading media library…</p>
        ) : assets.length === 0 ? (
          <div className="state-panel">
            <p>No uploaded images in this category yet. Upload an image directly instead.</p>
          </div>
        ) : (
          <div className="media-grid">
            {assets.map((asset) => (
              <button
                type="button"
                key={asset.id}
                className="media-card"
                style={{ textAlign: 'left' }}
                onClick={() => {
                  onSelect(asset.public_url, asset);
                  onClose();
                }}
              >
                <div className="media-card__img">
                  <img src={asset.public_url} alt={asset.alt_text || asset.file_name} />
                </div>
                <div className="media-card__body">
                  <strong
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {asset.alt_text || asset.file_name}
                  </strong>
                  <span className="field__hint">
                    {asset.category} · {formatBytes(asset.file_size_bytes)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
