import React, { useEffect, useMemo, useState } from 'react';
import { useSite } from '../../context/SiteContext';
import {
  deleteEnquiry,
  fetchEnquiries,
  resolveEnquiryReferenceUrl,
  updateEnquiry,
} from '../../lib/api';
import { buildWhatsAppUrl, formatDate } from '../../utils/format';
import type { Enquiry, EnquiryStatus } from '../../types/database';
import PageMeta from '../../components/PageMeta';
import WhatsAppIcon from '../../components/WhatsAppIcon';

const STATUSES: EnquiryStatus[] = [
  'new',
  'contacted',
  'in_discussion',
  'quotation_sent',
  'converted',
  'completed',
  'closed',
];

export default function AdminEnquiriesPage() {
  const { settings } = useSite();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | EnquiryStatus>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Enquiry | null>(null);
  const [signedRefUrl, setSignedRefUrl] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<EnquiryStatus>('new');
  const [editNotes, setEditNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchEnquiries();
      setEnquiries(list);
      if (list.length > 0 && !selected) {
        selectEnquiry(list[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load enquiries.');
    } finally {
      setLoading(false);
    }
  };

  const selectEnquiry = (enq: Enquiry) => {
    setSelected(enq);
    setEditStatus(enq.status);
    setEditNotes(enq.internal_notes ?? '');
    setSignedRefUrl(null);
    setMsg(null);
    if (enq.reference_image_url) {
      resolveEnquiryReferenceUrl(enq.reference_image_url).then((url) => setSignedRefUrl(url));
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        e.customer_name,
        e.phone,
        e.email,
        e.product_name,
        e.project_name,
        e.room_name,
        e.zone_name,
        e.message,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [enquiries, statusFilter, search]);

  const handleDelete = async (enq: Enquiry) => {
    if (
      !window.confirm(
        `Delete enquiry from "${enq.customer_name}"? Use this only to clear spam or duplicate submissions.`
      )
    ) {
      return;
    }
    setDeleting(true);
    setError(null);
    setMsg(null);
    try {
      await deleteEnquiry(enq.id);
      const remaining = enquiries.filter((row) => row.id !== enq.id);
      setEnquiries(remaining);
      if (selected?.id === enq.id) {
        if (remaining.length > 0) {
          selectEnquiry(remaining[0]);
        } else {
          setSelected(null);
        }
      }
      setMsg('Enquiry deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete enquiry.');
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError(null);
    setMsg(null);
    try {
      await updateEnquiry(selected.id, {
        status: editStatus,
        internal_notes: editNotes.trim() || null,
      });
      setEnquiries((prev) =>
        prev.map((row) =>
          row.id === selected.id
            ? { ...row, status: editStatus, internal_notes: editNotes.trim() || null }
            : row
        )
      );
      setSelected((prev) =>
        prev ? { ...prev, status: editStatus, internal_notes: editNotes.trim() || null } : prev
      );
      setMsg('Enquiry status and internal notes saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageMeta title="Customer Enquiries — KJL Admin" />

      <div className="admin-page-head">
        <div>
          <h1>Customer Enquiries</h1>
          <p>
            Track custom furniture leads, room &amp; corner selections, measurements, reference
            photos, and workshop follow-up status.
          </p>
        </div>
      </div>

      <div className="filter-bar" style={{ marginBottom: 14 }}>
        <input
          type="search"
          className="input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer, phone, furniture, or project…"
          aria-label="Search customer enquiries"
          style={{ maxWidth: 380 }}
        />
      </div>

      <div className="filter-pills">
        <button
          type="button"
          className={`pill ${statusFilter === 'all' ? 'is-active' : ''}`}
          onClick={() => setStatusFilter('all')}
        >
          All ({enquiries.length})
        </button>
        {STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            className={`pill ${statusFilter === st ? 'is-active' : ''}`}
            onClick={() => setStatusFilter(st)}
            style={{ textTransform: 'capitalize' }}
          >
            {st.replace(/_/g, ' ')} ({enquiries.filter((e) => e.status === st).length})
          </button>
        ))}
      </div>

      {error && (
        <div className="notice-banner notice-banner--error" style={{ marginBottom: 18 }}>
          {error}
        </div>
      )}

      {loading ? (
        <p>Loading enquiries…</p>
      ) : visible.length === 0 ? (
        <div className="state-panel">
          <h3>No Enquiries in This Status</h3>
          <p>Submissions from the Custom Furniture Enquiry and Contact pages appear here.</p>
        </div>
      ) : (
        <div className="admin-dual-pane">
          <div className="admin-panel" style={{ padding: 14, display: 'grid', gap: 8 }}>
            {visible.map((enq) => (
              <button
                type="button"
                key={enq.id}
                onClick={() => selectEnquiry(enq)}
                style={{
                  textAlign: 'left',
                  padding: 12,
                  border: '1px solid var(--line)',
                  backgroundColor:
                    selected?.id === enq.id ? 'var(--walnut-800)' : 'var(--bg-ivory)',
                  color: selected?.id === enq.id ? '#fff' : 'inherit',
                  display: 'grid',
                  gap: 4,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <strong>{enq.customer_name}</strong>
                  <span style={{ fontSize: '0.72rem', opacity: 0.78 }}>
                    {formatDate(enq.created_at)}
                  </span>
                </div>
                <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>
                  {[enq.room_name, enq.zone_name].filter(Boolean).join(' → ') ||
                    (enq.project_name ? `Project: ${enq.project_name}` : '') ||
                    (enq.product_name ? `Piece: ${enq.product_name}` : '') ||
                    'General Enquiry'}
                </div>
                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', opacity: 0.75 }}>
                  {enq.status.replace(/_/g, ' ')}
                </div>
              </button>
            ))}
          </div>

          {selected && (
            <form className="admin-panel" onSubmit={handleSaveStatus} style={{ display: 'grid', gap: 16 }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  paddingBottom: 14,
                  borderBottom: '1px solid var(--line)',
                }}
              >
                <div>
                  <h2 style={{ fontSize: '1.7rem' }}>{selected.customer_name}</h2>
                  <p className="field__hint">
                    {selected.phone} {selected.email ? `· ${selected.email}` : ''} ·{' '}
                    {formatDate(selected.created_at)}
                  </p>
                </div>
                <a
                  href={buildWhatsAppUrl(
                    selected.phone || settings.whatsapp_number,
                    `Hello ${selected.customer_name}, thank you for contacting ${settings.business_name} regarding ${
                      selected.product_name || selected.project_name || selected.room_name || 'custom furniture'
                    }.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn--wa btn--sm"
                >
                  <WhatsAppIcon size={14} /> Reply on WhatsApp
                </a>
              </div>

              <div className="spec-list" style={{ marginBlock: 0 }}>
                <div className="spec-row">
                  <span className="spec-row__label">Room &amp; Corner</span>
                  <span>
                    {[selected.room_name, selected.zone_name].filter(Boolean).join(' → ') || '—'}
                  </span>
                </div>
                <div className="spec-row">
                  <span className="spec-row__label">Furniture Interest</span>
                  <span>{selected.product_name || '—'}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-row__label">Related Project</span>
                  <span>{selected.project_name || '—'}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-row__label">Dimensions</span>
                  <span>{selected.dimensions || '—'}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-row__label">Material / Finish</span>
                  <span>{selected.material_preference || '—'}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-row__label">Budget Range</span>
                  <span>{selected.budget_range || '—'}</span>
                </div>
                {selected.message && (
                  <div className="spec-row">
                    <span className="spec-row__label">Customer Notes</span>
                    <span style={{ whiteSpace: 'pre-line' }}>{selected.message}</span>
                  </div>
                )}
              </div>

              {signedRefUrl && (
                <div>
                  <span className="field__label" style={{ display: 'block', marginBottom: 8 }}>
                    Customer Reference Photo
                  </span>
                  <img
                    src={signedRefUrl}
                    alt="Customer uploaded space reference"
                    style={{ maxWidth: 320, border: '1px solid var(--line)' }}
                  />
                </div>
              )}

              <div className="form-grid-2">
                <div className="field">
                  <label className="field__label" htmlFor="enq-status-select">
                    Enquiry Status
                  </label>
                  <select
                    id="enq-status-select"
                    className="select"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as EnquiryStatus)}
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="field">
                <label className="field__label" htmlFor="enq-internal-notes">
                  Internal Workshop Notes
                </label>
                <textarea
                  id="enq-internal-notes"
                  className="textarea"
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Add measurement follow-ups, quote details, or carpenter notes…"
                />
              </div>

              {msg && <div className="notice-banner notice-banner--success">{msg}</div>}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' }}>
                <button type="submit" className="btn btn--walnut" disabled={saving || deleting}>
                  {saving ? 'Saving…' : 'Update Enquiry'}
                </button>
                <button
                  type="button"
                  className="btn btn--outline"
                  disabled={saving || deleting}
                  onClick={() => void handleDelete(selected)}
                  style={{ color: '#9f2323', borderColor: 'rgba(159, 35, 35, 0.35)' }}
                >
                  {deleting ? 'Deleting…' : 'Delete Enquiry'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
