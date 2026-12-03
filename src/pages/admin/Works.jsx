import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase.js';
import { useWorks } from '../../hooks/useWorks.js';
import { formatDate } from '../../utils/format.js';

export default function AdminWorks() {
  const { works, loading, reload } = useWorks();
  const [busy, setBusy] = useState(null);
  const navigate = useNavigate();
  const del = async (w) => {
    if (!confirm('Delete "' + w.title + '"? This cannot be undone.')) return;
    setBusy(w.id);
    const { error } = await supabase.from('works').delete().eq('id', w.id);
    setBusy(null);
    if (error) return alert(error.message);
    reload();
  };
  return (
    <div className="admin-page">
      <div className="admin-page__head admin-page__head--row">
        <div>
          <h1>Past Works</h1>
          <p>{works.length} commission{works.length === 1 ? '' : 's'} on record.</p>
        </div>
        <button className="btn btn--solid" onClick={() => navigate('/admin/works/new')}>+ New Past Work</button>
      </div>
      {loading ? (
        <div className="admin-loading"><span className="admin-spinner" /> Loading...</div>
      ) : works.length === 0 ? (
        <div className="empty-row">No works yet.</div>
      ) : (
        <table className="admin-table">
          <thead>
            <tr><th>Image</th><th>Title</th><th>Category</th><th>Client</th><th>Date</th><th>Featured</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {works.map((w) => (
              <tr key={w.id}>
                <td><img src={w.cover_image_url} alt="" className="admin-thumb" /></td>
                <td><Link to={'/admin/works/' + w.id}>{w.title}</Link></td>
                <td>{w.category}</td>
                <td>{w.client || '\u2014'}</td>
                <td>{w.completed_on ? formatDate(w.completed_on) : '\u2014'}</td>
                <td>{w.featured ? '\u2605' : '\u2014'}</td>
                <td className="admin-table__actions">
                  <Link to={'/admin/works/' + w.id} className="btn btn--ghost">Edit</Link>
                  <button className="btn btn--ghost admin-btn--danger" onClick={() => del(w)} disabled={busy === w.id}>
                    {busy === w.id ? '...' : 'Delete'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
