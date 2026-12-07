import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, EyeOff, Plus, Star, Trash2, X } from 'lucide-react';
import { useReviews } from '../../hooks/useCatalog';
import { deleteReview, saveAdminReview, updateReviewModeration } from '../../lib/api';
import { formatDate } from '../../utils/format';
import type { Review, ReviewStatus } from '../../types/database';
import PageMeta from '../../components/PageMeta';
import MediaUploader from '../../components/admin/MediaUploader';

export default function AdminReviewsPage() {
  const { reviews, loading, error, reload } = useReviews(true);
  const [filter, setFilter] = useState<'all' | ReviewStatus | 'homepage'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [editing, setEditing] = useState<{
    id?: string;
    customer_name: string;
    has_name_consent: boolean;
    location: string;
    project_or_category: string;
    review_text: string;
    photo_url: string;
    review_date: string;
    status: ReviewStatus;
    is_featured: boolean;
    show_on_homepage: boolean;
    sort_order: number;
  } | null>(null);

  const shown = useMemo(() => {
    if (filter === 'all') return reviews;
    if (filter === 'homepage') return reviews.filter((r) => r.show_on_homepage);
    return reviews.filter((r) => r.status === filter);
  }, [reviews, filter]);

  const startNew = () => {
    setEditing({
      customer_name: '',
      has_name_consent: true,
      location: '',
      project_or_category: '',
      review_text: '',
      photo_url: '',
      review_date: new Date().toISOString().slice(0, 10),
      status: 'approved',
      is_featured: false,
      show_on_homepage: false,
      sort_order: reviews.length + 1,
    });
  };

  const startEdit = (r: Review) => {
    setEditing({
      id: r.id,
      customer_name: r.customer_name,
      has_name_consent: r.has_name_consent,
      location: r.location ?? '',
      project_or_category: r.project_or_category ?? '',
      review_text: r.review_text,
      photo_url: r.photo_url ?? '',
      review_date: r.review_date ?? '',
      status: r.status,
      is_featured: r.is_featured,
      show_on_homepage: r.show_on_homepage,
      sort_order: r.sort_order,
    });
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.customer_name.trim() || !editing.review_text.trim()) return;
    setBusyId('form');
    setActionError(null);
    try {
      await saveAdminReview({
        id: editing.id,
        customer_name: editing.customer_name,
        has_name_consent: editing.has_name_consent,
        location: editing.location || null,
        project_or_category: editing.project_or_category || null,
        review_text: editing.review_text,
        photo_url: editing.photo_url || null,
        review_date: editing.review_date || null,
        status: editing.status,
        is_featured: editing.is_featured,
        show_on_homepage: editing.show_on_homepage,
        sort_order: editing.sort_order,
      });
      setEditing(null);
      await reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setBusyId(null);
    }
  };

  const moderate = async (
    id: string,
    patch: Parameters<typeof updateReviewModeration>[1]
  ) => {
    setBusyId(id);
    setActionError(null);
    try {
      await updateReviewModeration(id, patch);
      await reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Moderation failed.');
    } finally {
      setBusyId(null);
    }
  };

  const moveOrder = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= shown.length) return;
    const current = shown[idx];
    const swapWith = shown[target];
    setBusyId(current.id);
    try {
      await Promise.all([
        updateReviewModeration(current.id, { sort_order: swapWith.sort_order }),
        updateReviewModeration(swapWith.id, { sort_order: current.sort_order }),
      ]);
      await reload();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this review permanently?')) return;
    setBusyId(id);
    try {
      await deleteReview(id);
      await reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <PageMeta title="Customer Review Moderation — KJL Admin" />

      <div className="admin-page-head">
        <div>
          <h1>Customer Reviews</h1>
          <p>
            Approve genuine homeowner feedback, manage consent, and feature selected reviews on the
            homepage.
          </p>
        </div>
        <button type="button" className="btn btn--walnut" onClick={startNew}>
          <Plus size={16} /> Add Genuine Review
        </button>
      </div>

      <div className="filter-pills">
        {(['all', 'pending', 'approved', 'homepage', 'hidden', 'rejected'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            className={`pill ${filter === tab ? 'is-active' : ''}`}
            onClick={() => setFilter(tab)}
            style={{ textTransform: 'capitalize' }}
          >
            {tab}
          </button>
        ))}
      </div>

      {(error || actionError) && (
        <div className="notice-banner notice-banner--error" style={{ marginBottom: 18 }}>
          {error || actionError}
        </div>
      )}

      {editing && (
        <form
          className="admin-panel"
          onSubmit={handleSaveForm}
          style={{ display: 'grid', gap: 16, borderColor: 'var(--brass)' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.5rem' }}>
              {editing.id ? 'Edit Customer Review' : 'Add Genuine Customer Review'}
            </h2>
            <button type="button" className="btn btn--outline btn--sm" onClick={() => setEditing(null)}>
              Close
            </button>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label className="field__label" htmlFor="rev-admin-name">
                Customer Name *
              </label>
              <input
                id="rev-admin-name"
                className="input"
                value={editing.customer_name}
                onChange={(e) =>
                  setEditing((r) => (r ? { ...r, customer_name: e.target.value } : r))
                }
                required
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="rev-admin-location">
                Location (Optional)
              </label>
              <input
                id="rev-admin-location"
                className="input"
                value={editing.location}
                onChange={(e) =>
                  setEditing((r) => (r ? { ...r, location: e.target.value } : r))
                }
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label className="field__label" htmlFor="rev-admin-category">
                Project or Furniture Category
              </label>
              <input
                id="rev-admin-category"
                className="input"
                value={editing.project_or_category}
                onChange={(e) =>
                  setEditing((r) => (r ? { ...r, project_or_category: e.target.value } : r))
                }
              />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="rev-admin-date">
                Review Date (Optional)
              </label>
              <input
                id="rev-admin-date"
                type="date"
                className="input"
                value={editing.review_date}
                onChange={(e) =>
                  setEditing((r) => (r ? { ...r, review_date: e.target.value } : r))
                }
              />
            </div>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="rev-admin-text">
              Review Text *
            </label>
            <textarea
              id="rev-admin-text"
              className="textarea"
              value={editing.review_text}
              onChange={(e) =>
                setEditing((r) => (r ? { ...r, review_text: e.target.value } : r))
              }
              required
            />
          </div>

          <MediaUploader
            label="Approved Customer / Furniture Photo (Optional)"
            category="reviews"
            value={editing.photo_url}
            onChange={(url) => setEditing((r) => (r ? { ...r, photo_url: url } : r))}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="checkbox"
                checked={editing.has_name_consent}
                onChange={(e) =>
                  setEditing((r) => (r ? { ...r, has_name_consent: e.target.checked } : r))
                }
              />
              <span>Customer granted permission to publish name</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="checkbox"
                checked={editing.is_featured}
                onChange={(e) =>
                  setEditing((r) => (r ? { ...r, is_featured: e.target.checked } : r))
                }
              />
              <span>Featured</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="checkbox"
                checked={editing.show_on_homepage}
                onChange={(e) =>
                  setEditing((r) => (r ? { ...r, show_on_homepage: e.target.checked } : r))
                }
              />
              <span>Show on Homepage</span>
            </label>
          </div>

          <div className="field" style={{ maxWidth: 220 }}>
            <label className="field__label">Moderation Status</label>
            <select
              className="select"
              value={editing.status}
              onChange={(e) =>
                setEditing((r) =>
                  r ? { ...r, status: e.target.value as ReviewStatus } : r
                )
              }
            >
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="hidden">Hidden</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <button type="submit" className="btn btn--walnut" disabled={busyId === 'form'}>
            {busyId === 'form' ? 'Saving…' : 'Save Customer Review'}
          </button>
        </form>
      )}

      {loading ? (
        <p>Loading reviews…</p>
      ) : shown.length === 0 ? (
        <div className="state-panel">
          <h3>No Reviews in This Filter</h3>
          <p>Add genuine customer feedback collected with permission or review pending submissions.</p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Review</th>
                <th>Status</th>
                <th>Homepage</th>
                <th>Order</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((rev, idx) => (
                <tr key={rev.id}>
                  <td>
                    <strong>{rev.customer_name}</strong>
                    <div className="field__hint">
                      {[rev.project_or_category, rev.location, formatDate(rev.review_date)]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  </td>
                  <td style={{ maxWidth: 380 }}>“{rev.review_text}”</td>
                  <td>
                    <span
                      className={`badge ${
                        rev.status === 'approved'
                          ? 'badge--success'
                          : rev.status === 'pending'
                            ? 'badge--warning'
                            : 'badge--danger'
                      }`}
                    >
                      {rev.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className={`btn btn--sm ${rev.is_featured ? 'btn--brass' : 'btn--outline'}`}
                        disabled={busyId === rev.id}
                        onClick={() =>
                          void moderate(rev.id, { is_featured: !rev.is_featured })
                        }
                        title="Toggle Featured"
                      >
                        <Star size={13} fill={rev.is_featured ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        type="button"
                        className={`btn btn--sm ${
                          rev.show_on_homepage ? 'btn--walnut' : 'btn--outline'
                        }`}
                        disabled={busyId === rev.id}
                        onClick={() =>
                          void moderate(rev.id, { show_on_homepage: !rev.show_on_homepage })
                        }
                      >
                        {rev.show_on_homepage ? 'On Home' : 'Add Home'}
                      </button>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        disabled={idx === 0 || busyId === rev.id}
                        onClick={() => void moveOrder(idx, -1)}
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        disabled={idx === shown.length - 1 || busyId === rev.id}
                        onClick={() => void moveOrder(idx, 1)}
                      >
                        <ArrowDown size={12} />
                      </button>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {rev.status !== 'approved' && (
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          disabled={busyId === rev.id}
                          onClick={() => void moderate(rev.id, { status: 'approved' })}
                          title="Approve"
                        >
                          <Check size={13} />
                        </button>
                      )}
                      {rev.status === 'approved' && (
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          disabled={busyId === rev.id}
                          onClick={() => void moderate(rev.id, { status: 'hidden' })}
                          title="Hide"
                        >
                          <EyeOff size={13} />
                        </button>
                      )}
                      {rev.status !== 'rejected' && (
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          disabled={busyId === rev.id}
                          onClick={() => void moderate(rev.id, { status: 'rejected' })}
                          title="Reject"
                        >
                          <X size={13} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn--outline btn--sm"
                        onClick={() => startEdit(rev)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn--danger btn--sm"
                        disabled={busyId === rev.id}
                        onClick={() => void handleDelete(rev.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
